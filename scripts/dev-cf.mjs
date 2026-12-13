import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const workerPath = path.join(root, ".cloudflare", "output", "v1", "workers", "default", "bundle", "worker.js");
const assetsDir = path.join(root, ".cloudflare", "output", "v1", "workers", "default", "assets");
const stateDir = path.join(root, ".cloudflare", "state");
fs.mkdirSync(stateDir, { recursive: true });

const sqlite = new DatabaseSync(path.join(stateDir, "local-d1.sqlite"));

function createD1Adapter(db) {
  const wrapStmt = (sql, params = []) => ({
    bind(...values) {
      return wrapStmt(sql, values);
    },
    async first(colName) {
      const row = db.prepare(sql).get(...params) ?? null;
      if (!row) return null;
      return colName ? row[colName] ?? null : row;
    },
    async run() {
      const res = db.prepare(sql).run(...params);
      return { success: true, meta: { changes: Number(res.changes ?? 0) } };
    },
    async all() {
      const results = db.prepare(sql).all(...params);
      return { success: true, results };
    },
    _execSync() {
      return db.prepare(sql).run(...params);
    },
  });

  return {
    prepare(sql) {
      return wrapStmt(sql);
    },
    async batch(stmts) {
      db.exec("BEGIN");
      try {
        const out = stmts.map((s) => {
          s._execSync();
          return { success: true };
        });
        db.exec("COMMIT");
        return out;
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
    },
    async exec(sql) {
      db.exec(sql);
      return { count: 1 };
    },
  };
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".png": "image/png",
  ".md": "text/markdown; charset=utf-8",
};

async function serveAsset(request) {
  const url = new URL(request.url);
  let rel = decodeURIComponent(url.pathname).replace(/^\/+/, "");
  const candidates = [];
  if (!rel) {
    candidates.push("index.html");
  } else {
    candidates.push(rel);
    if (!rel.endsWith("/")) candidates.push(path.join(rel, "index.html"));
    else candidates.push(path.join(rel, "index.html"));
    if (!path.extname(rel)) candidates.push(`${rel}.html`);
  }

  for (const cand of candidates) {
    const full = path.resolve(assetsDir, cand);
    if (!full.startsWith(assetsDir)) continue;
    if (fs.existsSync(full) && fs.statSync(full).isFile()) {
      const ext = path.extname(full).toLowerCase();
      const body = fs.readFileSync(full);
      return new Response(body, {
        status: 200,
        headers: {
          "Content-Type": MIME[ext] ?? "application/octet-stream",
          "Cache-Control": rel.startsWith("_astro/") ? "public, max-age=31536000, immutable" : "no-cache",
        },
      });
    }
  }

  const notFoundFile = path.join(assetsDir, "404.html");
  if (fs.existsSync(notFoundFile)) {
    return new Response(fs.readFileSync(notFoundFile), {
      status: 404,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }
  return new Response("Not Found", { status: 404 });
}

const workerMod = await import(pathToFileURL(workerPath).href);
const worker = workerMod.default;
const env = {
  DB: createD1Adapter(sqlite),
  ASSETS: { fetch: (req) => serveAsset(typeof req === "string" ? new Request(req) : req) },
};

const pendingWaitUntil = [];
const ctx = {
  waitUntil(promise) {
    const p = Promise.resolve(promise).catch(() => {});
    pendingWaitUntil.push(p);
  },
  passThroughOnException() {},
};

const server = http.createServer(async (req, res) => {
  try {
    const fullUrl = `http://${req.headers.host || "127.0.0.1:4321"}${req.url || "/"}`;
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = chunks.length > 0 && req.method !== "GET" && req.method !== "HEAD" ? Buffer.concat(chunks) : undefined;

    const webReq = new Request(fullUrl, {
      method: req.method,
      headers: req.headers,
      body,
    });

    const webRes = await worker.fetch(webReq, env, ctx);
    res.statusCode = webRes.status;
    webRes.headers.forEach((value, key) => {
      if (key.toLowerCase() === "set-cookie") {
        const existing = res.getHeader("set-cookie");
        const arr = Array.isArray(existing) ? existing : existing ? [String(existing)] : [];
        res.setHeader("set-cookie", [...arr, value]);
      } else {
        res.setHeader(key, value);
      }
    });
    const outBuf = Buffer.from(await webRes.arrayBuffer());
    res.end(outBuf);
  } catch (err) {
    console.error(err);
    res.statusCode = 500;
    res.end("Internal Server Error");
  }
});

server.listen(4321, "127.0.0.1", () => {
  console.log("LearnAI full-stack Worker + SQLite D1 server ready at http://127.0.0.1:4321/");
});
