interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run<T = unknown>(): Promise<{ success: boolean; meta?: Record<string, unknown>; results?: T[] }>;
  all<T = Record<string, unknown>>(): Promise<{ success: boolean; results: T[] }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<Array<{ success: boolean; results?: T[] }>>;
  exec(query: string): Promise<unknown>;
}

interface Env {
  ASSETS: { fetch(request: Request | string): Promise<Response> };
  DB: D1Database;
  SESSION_SECRET?: string;
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

interface SessionPayload {
  uid: string;
  email: string;
  name: string;
  exp: number;
}

const ADMIN_EMAIL = "udyamanbharat@gmail.com";
const SESSION_COOKIE = "learnai_session";
const SESSION_TTL_SEC = 60 * 60 * 24 * 30; // 30 days
const PBKDF2_ITERATIONS = 100_000;

let schemaReadyPromise: Promise<void> | null = null;
let cachedSecretPromise: Promise<string> | null = null;

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(str: string): Uint8Array<ArrayBuffer> {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function ensureSchema(db: D1Database): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await db.batch([
        db.prepare(
          `CREATE TABLE IF NOT EXISTS app_config (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
          )`
        ),
        db.prepare(
          `CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            salt TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'learner',
            created_at TEXT NOT NULL,
            last_seen_at TEXT NOT NULL
          )`
        ),
        db.prepare(
          `CREATE TABLE IF NOT EXISTS user_progress (
            user_id TEXT NOT NULL,
            item_type TEXT NOT NULL,
            item_key TEXT NOT NULL,
            payload TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            PRIMARY KEY (user_id, item_type, item_key)
          )`
        ),
        db.prepare(
          `CREATE TABLE IF NOT EXISTS analytics_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            visitor_id TEXT NOT NULL,
            user_id TEXT,
            event_type TEXT NOT NULL,
            path TEXT NOT NULL,
            referrer TEXT,
            created_at TEXT NOT NULL
          )`
        ),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_events_created ON analytics_events(created_at)`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_events_type_path ON analytics_events(event_type, path)`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_events_visitor ON analytics_events(visitor_id)`),
      ]);
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

async function getSessionSecret(env: Env): Promise<string> {
  if (env.SESSION_SECRET && env.SESSION_SECRET.length >= 16) {
    return env.SESSION_SECRET;
  }
  if (!cachedSecretPromise) {
    cachedSecretPromise = (async () => {
      const existing = await env.DB.prepare("SELECT value FROM app_config WHERE key = ?")
        .bind("session_secret")
        .first<{ value: string }>();
      if (existing?.value) return existing.value;

      const randomBytes = new Uint8Array(32);
      crypto.getRandomValues(randomBytes);
      const generated = toBase64Url(randomBytes);
      await env.DB.prepare("INSERT OR IGNORE INTO app_config (key, value) VALUES (?, ?)")
        .bind("session_secret", generated)
        .run();
      const row = await env.DB.prepare("SELECT value FROM app_config WHERE key = ?")
        .bind("session_secret")
        .first<{ value: string }>();
      return row?.value ?? generated;
    })().catch((err) => {
      cachedSecretPromise = null;
      throw err;
    });
  }
  return cachedSecretPromise;
}

async function hashPassword(password: string, saltBytes?: Uint8Array<ArrayBuffer>): Promise<{ hash: string; salt: string }> {
  const salt = saltBytes ?? crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16)));
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derived = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    keyMaterial,
    256
  );
  return {
    hash: toBase64Url(new Uint8Array(derived)),
    salt: toBase64Url(salt),
  };
}

async function verifyPassword(password: string, storedHash: string, storedSalt: string): Promise<boolean> {
  const { hash } = await hashPassword(password, fromBase64Url(storedSalt));
  return constantTimeEqual(fromBase64Url(hash), fromBase64Url(storedHash));
}

async function signToken(payload: SessionPayload, secret: string): Promise<string> {
  const body = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return `${body}.${toBase64Url(new Uint8Array(sig))}`;
}

async function verifyToken(token: string, secret: string): Promise<SessionPayload | null> {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sigStr] = parts;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const expectedSig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body)));
  const actualSig = fromBase64Url(sigStr);
  if (!constantTimeEqual(expectedSig, actualSig)) return null;

  try {
    const decoded = JSON.parse(new TextDecoder().decode(fromBase64Url(body))) as SessionPayload;
    if (!decoded.uid || !decoded.email || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function getCookie(request: Request, name: string): string | null {
  const header = request.headers.get("Cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const k = part.slice(0, eq).trim();
    if (k === name) {
      return decodeURIComponent(part.slice(eq + 1).trim());
    }
  }
  return null;
}

function buildSessionCookie(token: string, request: Request, clear = false): string {
  const isHttps = new URL(request.url).protocol === "https:";
  const secure = isHttps ? "; Secure" : "";
  if (clear) {
    return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
  }
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SEC}${secure}`;
}

async function getAuthenticatedUser(request: Request, env: Env) {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const secret = await getSessionSecret(env);
  const session = await verifyToken(token, secret);
  if (!session) return null;
  const user = await env.DB.prepare("SELECT id, email, name, role, created_at FROM users WHERE id = ?")
    .bind(session.uid)
    .first<{ id: string; email: string; name: string; role: string; created_at: string }>();
  if (!user) return null;
  return {
    ...user,
    isAdmin: user.email.toLowerCase() === ADMIN_EMAIL,
  };
}

async function readUserProgress(db: D1Database, userId: string) {
  const rows = await db
    .prepare("SELECT item_type, item_key, payload FROM user_progress WHERE user_id = ?")
    .bind(userId)
    .all<{ item_type: string; item_key: string; payload: string }>();

  const completedLessons: string[] = [];
  const quizAttempts: Record<string, unknown> = {};
  const exerciseRuns: Record<string, number> = {};

  for (const row of rows.results) {
    try {
      const data = JSON.parse(row.payload);
      if (row.item_type === "lesson" && data?.completed) {
        completedLessons.push(row.item_key);
      } else if (row.item_type === "quiz") {
        quizAttempts[row.item_key] = data;
      } else if (row.item_type === "exercise" && typeof data?.runs === "number") {
        exerciseRuns[row.item_key] = data.runs;
      }
    } catch {
      // Ignore malformed row
    }
  }

  return { completedLessons, quizAttempts, exerciseRuns };
}

async function mergeProgressToDb(
  db: D1Database,
  userId: string,
  incoming: {
    completedLessons?: string[];
    quizAttempts?: Record<string, { selectedIndex: number; isCorrect: boolean; attempts: number; updatedAt: string }>;
    exerciseRuns?: Record<string, number>;
  }
) {
  const now = new Date().toISOString();
  const stmts: D1PreparedStatement[] = [];

  if (Array.isArray(incoming.completedLessons)) {
    for (const slug of incoming.completedLessons.slice(0, 50)) {
      if (typeof slug !== "string" || !slug) continue;
      stmts.push(
        db
          .prepare(
            `INSERT INTO user_progress (user_id, item_type, item_key, payload, updated_at)
             VALUES (?, 'lesson', ?, ?, ?)
             ON CONFLICT(user_id, item_type, item_key) DO NOTHING`
          )
          .bind(userId, slug, JSON.stringify({ completed: true }), now)
      );
    }
  }

  if (incoming.quizAttempts && typeof incoming.quizAttempts === "object") {
    for (const [quizId, val] of Object.entries(incoming.quizAttempts).slice(0, 50)) {
      if (!val || typeof val.selectedIndex !== "number") continue;
      stmts.push(
        db
          .prepare(
            `INSERT INTO user_progress (user_id, item_type, item_key, payload, updated_at)
             VALUES (?, 'quiz', ?, ?, ?)
             ON CONFLICT(user_id, item_type, item_key) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`
          )
          .bind(userId, quizId, JSON.stringify(val), now)
      );
    }
  }

  if (incoming.exerciseRuns && typeof incoming.exerciseRuns === "object") {
    for (const [exId, runs] of Object.entries(incoming.exerciseRuns).slice(0, 50)) {
      if (typeof runs !== "number" || runs <= 0) continue;
      stmts.push(
        db
          .prepare(
            `INSERT INTO user_progress (user_id, item_type, item_key, payload, updated_at)
             VALUES (?, 'exercise', ?, ?, ?)
             ON CONFLICT(user_id, item_type, item_key) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`
          )
          .bind(userId, exId, JSON.stringify({ runs }), now)
      );
    }
  }

  if (stmts.length > 0) {
    await db.batch(stmts);
  }
}

async function readJsonBody<T>(request: Request, maxBytes = 65536): Promise<T | null> {
  const len = Number(request.headers.get("content-length") ?? "0");
  if (len > maxBytes) return null;
  try {
    const text = await request.text();
    if (text.length > maxBytes) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (!url.pathname.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }

    try {
      await ensureSchema(env.DB);

      if (url.pathname === "/api/health" && request.method === "GET") {
        await env.DB.prepare("SELECT 1 AS ok").first();
        return json({ ok: true, db: "connected" });
      }

      if (url.pathname === "/api/auth/register" && request.method === "POST") {
        const body = await readJsonBody<{
          name?: string;
          email?: string;
          password?: string;
          localProgress?: Parameters<typeof mergeProgressToDb>[2];
        }>(request);
        if (!body) return json({ error: "Invalid request payload." }, 400);

        const name = (body.name ?? "").trim();
        const email = (body.email ?? "").trim().toLowerCase();
        const password = body.password ?? "";

        if (name.length < 2 || name.length > 80) {
          return json({ error: "Please enter your name (2–80 characters)." }, 400);
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
          return json({ error: "Please enter a valid email address." }, 400);
        }
        if (password.length < 6 || password.length > 128) {
          return json({ error: "Password must be at least 6 characters." }, 400);
        }

        const existing = await env.DB.prepare("SELECT id FROM users WHERE email = ?")
          .bind(email)
          .first();
        if (existing) {
          return json({ error: "An account with this email already exists. Please sign in." }, 409);
        }

        const userId = crypto.randomUUID();
        const now = new Date().toISOString();
        const { hash, salt } = await hashPassword(password);
        const role = email === ADMIN_EMAIL ? "admin" : "learner";

        await env.DB.prepare(
          `INSERT INTO users (id, email, name, password_hash, salt, role, created_at, last_seen_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(userId, email, name, hash, salt, role, now, now)
          .run();

        if (body.localProgress) {
          await mergeProgressToDb(env.DB, userId, body.localProgress);
        }

        const secret = await getSessionSecret(env);
        const token = await signToken(
          { uid: userId, email, name, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC },
          secret
        );
        const progress = await readUserProgress(env.DB, userId);

        return json(
          {
            user: { id: userId, name, email, isAdmin: email === ADMIN_EMAIL },
            progress,
          },
          201,
          { "Set-Cookie": buildSessionCookie(token, request) }
        );
      }

      if (url.pathname === "/api/auth/login" && request.method === "POST") {
        const body = await readJsonBody<{
          email?: string;
          password?: string;
          localProgress?: Parameters<typeof mergeProgressToDb>[2];
        }>(request);
        if (!body) return json({ error: "Invalid request payload." }, 400);

        const email = (body.email ?? "").trim().toLowerCase();
        const password = body.password ?? "";
        const row = await env.DB.prepare(
          "SELECT id, email, name, password_hash, salt FROM users WHERE email = ?"
        )
          .bind(email)
          .first<{ id: string; email: string; name: string; password_hash: string; salt: string }>();

        if (!row || !(await verifyPassword(password, row.password_hash, row.salt))) {
          return json({ error: "Invalid email or password." }, 401);
        }

        const now = new Date().toISOString();
        await env.DB.prepare("UPDATE users SET last_seen_at = ? WHERE id = ?")
          .bind(now, row.id)
          .run();

        if (body.localProgress) {
          await mergeProgressToDb(env.DB, row.id, body.localProgress);
        }

        const secret = await getSessionSecret(env);
        const token = await signToken(
          {
            uid: row.id,
            email: row.email,
            name: row.name,
            exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
          },
          secret
        );
        const progress = await readUserProgress(env.DB, row.id);

        return json(
          {
            user: {
              id: row.id,
              name: row.name,
              email: row.email,
              isAdmin: row.email.toLowerCase() === ADMIN_EMAIL,
            },
            progress,
          },
          200,
          { "Set-Cookie": buildSessionCookie(token, request) }
        );
      }

      if (url.pathname === "/api/auth/logout" && request.method === "POST") {
        return json({ ok: true }, 200, { "Set-Cookie": buildSessionCookie("", request, true) });
      }

      if (url.pathname === "/api/auth/me" && request.method === "GET") {
        const user = await getAuthenticatedUser(request, env);
        if (!user) return json({ user: null, progress: null });

        ctx.waitUntil(
          env.DB.prepare("UPDATE users SET last_seen_at = ? WHERE id = ?")
            .bind(new Date().toISOString(), user.id)
            .run()
        );
        const progress = await readUserProgress(env.DB, user.id);
        return json({
          user: { id: user.id, name: user.name, email: user.email, isAdmin: user.isAdmin },
          progress,
        });
      }

      if (url.pathname === "/api/progress" && request.method === "POST") {
        const user = await getAuthenticatedUser(request, env);
        if (!user) return json({ error: "Authentication required." }, 401);

        const body = await readJsonBody<{
          action?: "toggle_lesson" | "save_quiz" | "record_exercise" | "sync";
          slug?: string;
          completed?: boolean;
          quizId?: string;
          selectedIndex?: number;
          isCorrect?: boolean;
          attempts?: number;
          exerciseId?: string;
          runs?: number;
          localProgress?: Parameters<typeof mergeProgressToDb>[2];
        }>(request);
        if (!body) return json({ error: "Invalid payload." }, 400);

        const now = new Date().toISOString();

        if (body.action === "toggle_lesson" && body.slug) {
          if (body.completed) {
            await env.DB.prepare(
              `INSERT INTO user_progress (user_id, item_type, item_key, payload, updated_at)
               VALUES (?, 'lesson', ?, ?, ?)
               ON CONFLICT(user_id, item_type, item_key) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`
            )
              .bind(user.id, body.slug, JSON.stringify({ completed: true }), now)
              .run();
          } else {
            await env.DB.prepare(
              "DELETE FROM user_progress WHERE user_id = ? AND item_type = 'lesson' AND item_key = ?"
            )
              .bind(user.id, body.slug)
              .run();
          }
        } else if (body.action === "save_quiz" && body.quizId) {
          await env.DB.prepare(
            `INSERT INTO user_progress (user_id, item_type, item_key, payload, updated_at)
             VALUES (?, 'quiz', ?, ?, ?)
             ON CONFLICT(user_id, item_type, item_key) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`
          )
            .bind(
              user.id,
              body.quizId,
              JSON.stringify({
                quizId: body.quizId,
                selectedIndex: body.selectedIndex ?? 0,
                isCorrect: Boolean(body.isCorrect),
                attempts: body.attempts ?? 1,
                updatedAt: now,
              }),
              now
            )
            .run();
        } else if (body.action === "record_exercise" && body.exerciseId) {
          await env.DB.prepare(
            `INSERT INTO user_progress (user_id, item_type, item_key, payload, updated_at)
             VALUES (?, 'exercise', ?, ?, ?)
             ON CONFLICT(user_id, item_type, item_key) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`
          )
            .bind(user.id, body.exerciseId, JSON.stringify({ runs: body.runs ?? 1 }), now)
            .run();
        } else if (body.action === "sync" && body.localProgress) {
          await mergeProgressToDb(env.DB, user.id, body.localProgress);
        }

        const progress = await readUserProgress(env.DB, user.id);
        return json({ ok: true, progress });
      }

      if (url.pathname === "/api/analytics/event" && request.method === "POST") {
        const body = await readJsonBody<{
          visitorId?: string;
          eventType?: string;
          path?: string;
          referrer?: string;
        }>(request, 4096);
        if (!body || !body.eventType || !body.path) {
          return json({ ok: false }, 400);
        }

        const allowed = new Set(["pageview", "lesson_complete", "quiz_pass", "quiz_attempt", "lab_run"]);
        if (!allowed.has(body.eventType)) {
          return json({ ok: false }, 400);
        }

        const user = await getAuthenticatedUser(request, env);
        const visitorId = (body.visitorId ?? "anon").slice(0, 64);
        const safePath = body.path.slice(0, 200);
        const safeRef = (body.referrer ?? "").slice(0, 200);
        const now = new Date().toISOString();

        ctx.waitUntil(
          env.DB.prepare(
            `INSERT INTO analytics_events (visitor_id, user_id, event_type, path, referrer, created_at)
             VALUES (?, ?, ?, ?, ?, ?)`
          )
            .bind(visitorId, user?.id ?? null, body.eventType, safePath, safeRef, now)
            .run()
        );

        return json({ ok: true }, 202);
      }

      if (url.pathname === "/api/admin/metrics" && request.method === "GET") {
        const user = await getAuthenticatedUser(request, env);
        if (!user) return json({ error: "Please sign in as the site owner." }, 401);
        if (!user.isAdmin) {
          return json({ error: "Forbidden: restricted to site owner." }, 403);
        }

        const since7d = new Date(Date.now() - 7 * 86400_000).toISOString();
        const since14d = new Date(Date.now() - 14 * 86400_000).toISOString();

        const [
          usersCountRow,
          active7dRow,
          pvRow,
          visitorsRow,
          completionsRow,
          quizStatsRows,
          labRows,
          dailyRows,
          dailySignupsRows,
          topPagesRows,
          recentUsersRows,
        ] = await Promise.all([
          env.DB.prepare("SELECT COUNT(*) AS count FROM users").first<{ count: number }>(),
          env.DB.prepare("SELECT COUNT(*) AS count FROM users WHERE last_seen_at >= ?")
            .bind(since7d)
            .first<{ count: number }>(),
          env.DB.prepare("SELECT COUNT(*) AS count FROM analytics_events WHERE event_type = 'pageview'").first<{
            count: number;
          }>(),
          env.DB.prepare("SELECT COUNT(DISTINCT visitor_id) AS count FROM analytics_events").first<{
            count: number;
          }>(),
          env.DB.prepare("SELECT COUNT(*) AS count FROM user_progress WHERE item_type = 'lesson'").first<{
            count: number;
          }>(),
          env.DB.prepare("SELECT payload FROM user_progress WHERE item_type = 'quiz'").all<{ payload: string }>(),
          env.DB.prepare("SELECT payload FROM user_progress WHERE item_type = 'exercise'").all<{ payload: string }>(),
          env.DB.prepare(
            `SELECT substr(created_at, 1, 10) AS day,
                    COUNT(*) AS pageviews,
                    COUNT(DISTINCT visitor_id) AS visitors
             FROM analytics_events
             WHERE event_type = 'pageview' AND created_at >= ?
             GROUP BY substr(created_at, 1, 10)
             ORDER BY day ASC`
          )
            .bind(since14d)
            .all<{ day: string; pageviews: number; visitors: number }>(),
          env.DB.prepare(
            `SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS signups
             FROM users
             WHERE created_at >= ?
             GROUP BY substr(created_at, 1, 10)`
          )
            .bind(since14d)
            .all<{ day: string; signups: number }>(),
          env.DB.prepare(
            `SELECT path,
                    COUNT(*) AS views,
                    COUNT(DISTINCT visitor_id) AS unique_visitors
             FROM analytics_events
             WHERE event_type = 'pageview'
             GROUP BY path
             ORDER BY views DESC
             LIMIT 20`
          ).all<{ path: string; views: number; unique_visitors: number }>(),
          env.DB.prepare(
            `SELECT u.id, u.name, u.email, u.created_at, u.last_seen_at,
                    (SELECT COUNT(*) FROM user_progress p WHERE p.user_id = u.id AND p.item_type = 'lesson') AS completed_count
             FROM users u
             ORDER BY u.created_at DESC
             LIMIT 25`
          ).all<{
            id: string;
            name: string;
            email: string;
            created_at: string;
            last_seen_at: string;
            completed_count: number;
          }>(),
        ]);

        let quizPassed = 0;
        const totalQuizzes = quizStatsRows.results.length;
        for (const r of quizStatsRows.results) {
          try {
            if (JSON.parse(r.payload)?.isCorrect) quizPassed++;
          } catch {
            // ignore
          }
        }

        let totalLabRuns = 0;
        for (const r of labRows.results) {
          try {
            const n = JSON.parse(r.payload)?.runs;
            if (typeof n === "number") totalLabRuns += n;
          } catch {
            // ignore
          }
        }

        const signupMap = new Map(dailySignupsRows.results.map((r) => [r.day, r.signups]));
        const dailyTraffic = dailyRows.results.map((r) => ({
          day: r.day,
          pageviews: r.pageviews,
          visitors: r.visitors,
          signups: signupMap.get(r.day) ?? 0,
        }));

        const lessonCompletionsRows = await env.DB.prepare(
          `SELECT item_key AS slug, COUNT(*) AS completions
           FROM user_progress
           WHERE item_type = 'lesson'
           GROUP BY item_key
           ORDER BY completions DESC`
        ).all<{ slug: string; completions: number }>();

        return json({
          owner: user.email,
          summary: {
            totalUsers: usersCountRow?.count ?? 0,
            activeUsers7d: active7dRow?.count ?? 0,
            totalPageviews: pvRow?.count ?? 0,
            uniqueVisitors: visitorsRow?.count ?? 0,
            totalCompletions: completionsRow?.count ?? 0,
            totalQuizzes,
            quizPassRate: totalQuizzes > 0 ? Math.round((quizPassed / totalQuizzes) * 100) : 0,
            totalLabRuns,
          },
          dailyTraffic,
          topPages: topPagesRows.results,
          lessonCompletions: lessonCompletionsRows.results,
          recentUsers: recentUsersRows.results,
        });
      }

      return json({ error: "API route not found." }, 404);
    } catch (err) {
      console.error("Worker error:", err instanceof Error ? err.message : String(err));
      return json({ error: "Internal server error." }, 500);
    }
  },
};
