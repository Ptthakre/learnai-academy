import { useEffect, useState, useCallback } from 'react';

export interface QuizAttempt {
  quizId: string;
  selectedIndex: number;
  isCorrect: boolean;
  attempts: number;
  updatedAt: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  isAdmin: boolean;
}

const COMPLETED_KEY = 'learnai_completed_lessons';
const QUIZZES_KEY = 'learnai_quiz_attempts';
const EXERCISES_KEY = 'learnai_exercise_runs';
const VISITOR_KEY = 'learnai_visitor_id';
const PROMPT_DISMISSED_KEY = 'learnai_auth_prompt_seen';

const PROGRESS_EVENT = 'learnai:progress-change';
const AUTH_EVENT = 'learnai:auth-change';
const MODAL_EVENT = 'learnai:auth-modal';

let currentUser: AuthUser | null = null;
let authResolved = false;
let authInitPromise: Promise<void> | null = null;
let pageviewSentPath: string | null = null;

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
}

export function getVisitorId(): string {
  if (!isBrowser()) return 'ssr';
  try {
    let vid = localStorage.getItem(VISITOR_KEY);
    if (!vid) {
      vid = typeof crypto?.randomUUID === 'function' ? crypto.randomUUID() : `v_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(VISITOR_KEY, vid);
    }
    return vid;
  } catch {
    return 'anon';
  }
}

export function getCompletedLessons(): string[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(COMPLETED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function getQuizAttempts(): Record<string, QuizAttempt> {
  if (!isBrowser()) return {};
  try {
    const raw = localStorage.getItem(QUIZZES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getExerciseRuns(): Record<string, number> {
  if (!isBrowser()) return {};
  try {
    const raw = localStorage.getItem(EXERCISES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalProgress(progress: {
  completedLessons?: string[];
  quizAttempts?: Record<string, QuizAttempt>;
  exerciseRuns?: Record<string, number>;
}) {
  if (!isBrowser()) return;
  try {
    if (Array.isArray(progress.completedLessons)) {
      localStorage.setItem(COMPLETED_KEY, JSON.stringify(progress.completedLessons));
    }
    if (progress.quizAttempts && typeof progress.quizAttempts === 'object') {
      localStorage.setItem(QUIZZES_KEY, JSON.stringify(progress.quizAttempts));
    }
    if (progress.exerciseRuns && typeof progress.exerciseRuns === 'object') {
      localStorage.setItem(EXERCISES_KEY, JSON.stringify(progress.exerciseRuns));
    }
  } catch {
    // Ignore storage quota errors
  }
  window.dispatchEvent(new CustomEvent(PROGRESS_EVENT));
}

export function sendAnalyticsEvent(
  eventType: 'pageview' | 'lesson_complete' | 'quiz_pass' | 'quiz_attempt' | 'lab_run',
  path?: string
): void {
  if (!isBrowser()) return;
  const targetPath = path ?? window.location.pathname;
  const payload = JSON.stringify({
    visitorId: getVisitorId(),
    eventType,
    path: targetPath,
    referrer: document.referrer ? document.referrer.slice(0, 180) : '',
  });

  try {
    if (typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'application/json' });
      navigator.sendBeacon('/api/analytics/event', blob);
      return;
    }
    void fetch('/api/analytics/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    });
  } catch {
    // Never break UX on analytics failure
  }
}

async function syncProgressAction(body: Record<string, unknown>): Promise<void> {
  if (!isBrowser() || !currentUser) return;
  try {
    const res = await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        progress?: {
          completedLessons?: string[];
          quizAttempts?: Record<string, QuizAttempt>;
          exerciseRuns?: Record<string, number>;
        };
      };
      if (data.progress) {
        writeLocalProgress(data.progress);
      }
    }
  } catch {
    // Keep local state if offline
  }
}

export async function initAuthSession(): Promise<void> {
  if (!isBrowser()) return;
  if (pageviewSentPath !== window.location.pathname) {
    pageviewSentPath = window.location.pathname;
    sendAnalyticsEvent('pageview', window.location.pathname);
  }
  if (authInitPromise) return authInitPromise;

  authInitPromise = (async () => {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
      if (res.ok) {
        const data = (await res.json()) as {
          user: AuthUser | null;
          progress: {
            completedLessons?: string[];
            quizAttempts?: Record<string, QuizAttempt>;
            exerciseRuns?: Record<string, number>;
          } | null;
        };
        currentUser = data.user;
        if (data.user && data.progress) {
          writeLocalProgress(data.progress);
        }
      }
    } catch {
      // Graceful fallback when running pure static preview without Worker
    } finally {
      authResolved = true;
      window.dispatchEvent(new CustomEvent(AUTH_EVENT));
    }
  })();

  return authInitPromise;
}

export function openAuthModal(mode: 'login' | 'register' = 'register'): void {
  if (!isBrowser()) return;
  window.dispatchEvent(new CustomEvent(MODAL_EVENT, { detail: { open: true, mode } }));
}

export function dismissFirstVisitPrompt(): void {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(PROMPT_DISMISSED_KEY, '1');
  } catch {
    // ignore
  }
}

export function shouldShowFirstVisitPrompt(): boolean {
  if (!isBrowser()) return false;
  if (currentUser) return false;
  if (window.location.pathname.startsWith('/admin')) return false;
  try {
    return !localStorage.getItem(PROMPT_DISMISSED_KEY);
  } catch {
    return false;
  }
}

export async function registerUser(
  name: string,
  email: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  const localProgress = {
    completedLessons: getCompletedLessons(),
    quizAttempts: getQuizAttempts(),
    exerciseRuns: getExerciseRuns(),
  };

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, localProgress }),
    });
    const data = (await res.json()) as {
      error?: string;
      user?: AuthUser;
      progress?: {
        completedLessons?: string[];
        quizAttempts?: Record<string, QuizAttempt>;
        exerciseRuns?: Record<string, number>;
      };
    };
    if (!res.ok || !data.user) {
      return { ok: false, error: data.error ?? 'Could not create account.' };
    }
    currentUser = data.user;
    dismissFirstVisitPrompt();
    if (data.progress) writeLocalProgress(data.progress);
    window.dispatchEvent(new CustomEvent(AUTH_EVENT));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Unable to reach account server.' };
  }
}

export async function loginUser(
  email: string,
  password: string
): Promise<{ ok: boolean; error?: string }> {
  const localProgress = {
    completedLessons: getCompletedLessons(),
    quizAttempts: getQuizAttempts(),
    exerciseRuns: getExerciseRuns(),
  };

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, localProgress }),
    });
    const data = (await res.json()) as {
      error?: string;
      user?: AuthUser;
      progress?: {
        completedLessons?: string[];
        quizAttempts?: Record<string, QuizAttempt>;
        exerciseRuns?: Record<string, number>;
      };
    };
    if (!res.ok || !data.user) {
      return { ok: false, error: data.error ?? 'Invalid credentials.' };
    }
    currentUser = data.user;
    dismissFirstVisitPrompt();
    if (data.progress) writeLocalProgress(data.progress);
    window.dispatchEvent(new CustomEvent(AUTH_EVENT));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Unable to reach account server.' };
  }
}

export async function logoutUser(): Promise<void> {
  try {
    await fetch('/api/auth/logout', { method: 'POST' });
  } catch {
    // ignore
  }
  currentUser = null;
  if (isBrowser()) {
    try {
      localStorage.removeItem(COMPLETED_KEY);
      localStorage.removeItem(QUIZZES_KEY);
      localStorage.removeItem(EXERCISES_KEY);
    } catch {
      // ignore
    }
    window.dispatchEvent(new CustomEvent(PROGRESS_EVENT));
    window.dispatchEvent(new CustomEvent(AUTH_EVENT));
  }
}

export function toggleLessonCompletion(slug: string): string[] {
  const current = getCompletedLessons();
  const isNowDone = !current.includes(slug);
  const next = isNowDone ? [...current, slug] : current.filter((item) => item !== slug);

  writeLocalProgress({ completedLessons: next });
  if (isNowDone) {
    sendAnalyticsEvent('lesson_complete', `/lessons/${slug}`);
  }
  void syncProgressAction({ action: 'toggle_lesson', slug, completed: isNowDone });
  return next;
}

export function saveQuizAttempt(
  quizId: string,
  selectedIndex: number,
  isCorrect: boolean
): QuizAttempt {
  const all = getQuizAttempts();
  const prev = all[quizId];
  const updated: QuizAttempt = {
    quizId,
    selectedIndex,
    isCorrect,
    attempts: (prev?.attempts ?? 0) + 1,
    updatedAt: new Date().toISOString(),
  };
  all[quizId] = updated;
  writeLocalProgress({ quizAttempts: all });

  sendAnalyticsEvent(isCorrect ? 'quiz_pass' : 'quiz_attempt');
  void syncProgressAction({
    action: 'save_quiz',
    quizId,
    selectedIndex,
    isCorrect,
    attempts: updated.attempts,
  });
  return updated;
}

export function recordExerciseRun(exerciseId: string): number {
  const all = getExerciseRuns();
  const nextCount = (all[exerciseId] ?? 0) + 1;
  all[exerciseId] = nextCount;
  writeLocalProgress({ exerciseRuns: all });

  sendAnalyticsEvent('lab_run');
  void syncProgressAction({ action: 'record_exercise', exerciseId, runs: nextCount });
  return nextCount;
}

export function resetAllProgress(): void {
  if (!isBrowser()) return;
  try {
    localStorage.removeItem(COMPLETED_KEY);
    localStorage.removeItem(QUIZZES_KEY);
    localStorage.removeItem(EXERCISES_KEY);
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent(PROGRESS_EVENT));
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(currentUser);
  const [resolved, setResolved] = useState<boolean>(authResolved);

  useEffect(() => {
    void initAuthSession();
    const sync = () => {
      setUser(currentUser);
      setResolved(authResolved);
    };
    sync();
    window.addEventListener(AUTH_EVENT, sync);
    return () => window.removeEventListener(AUTH_EVENT, sync);
  }, []);

  return {
    user,
    resolved,
    login: loginUser,
    register: registerUser,
    logout: logoutUser,
    openModal: openAuthModal,
  };
}

export function useLearningProgress() {
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<Record<string, QuizAttempt>>({});
  const [exerciseRuns, setExerciseRuns] = useState<Record<string, number>>({});
  const [hydrated, setHydrated] = useState(false);

  const sync = useCallback(() => {
    setCompletedLessons(getCompletedLessons());
    setQuizAttempts(getQuizAttempts());
    setExerciseRuns(getExerciseRuns());
  }, []);

  useEffect(() => {
    void initAuthSession();
    sync();
    setHydrated(true);

    const onProgress = () => sync();
    const onStorage = (e: StorageEvent) => {
      if (e.key === COMPLETED_KEY || e.key === QUIZZES_KEY || e.key === EXERCISES_KEY) {
        sync();
      }
    };

    window.addEventListener(PROGRESS_EVENT, onProgress);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, onProgress);
      window.removeEventListener('storage', onStorage);
    };
  }, [sync]);

  return {
    completedLessons,
    quizAttempts,
    exerciseRuns,
    hydrated,
    toggleLesson: toggleLessonCompletion,
    recordQuiz: saveQuizAttempt,
    recordExercise: recordExerciseRun,
    resetAll: resetAllProgress,
  };
}
