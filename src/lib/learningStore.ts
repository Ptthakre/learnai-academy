import { useEffect, useState, useCallback } from 'react';

export interface QuizAttempt {
  quizId: string;
  selectedIndex: number;
  isCorrect: boolean;
  attempts: number;
  updatedAt: string;
}

const COMPLETED_KEY = 'learnai_completed_lessons';
const QUIZZES_KEY = 'learnai_quiz_attempts';
const EXERCISES_KEY = 'learnai_exercise_runs';

const PROGRESS_EVENT = 'learnai:progress-change';

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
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

export function toggleLessonCompletion(slug: string): string[] {
  const current = getCompletedLessons();
  const next = current.includes(slug)
    ? current.filter((item) => item !== slug)
    : [...current, slug];
  if (isBrowser()) {
    try {
      localStorage.setItem(COMPLETED_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    window.dispatchEvent(new CustomEvent(PROGRESS_EVENT));
  }
  return next;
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
  if (isBrowser()) {
    try {
      localStorage.setItem(QUIZZES_KEY, JSON.stringify(all));
    } catch {
      // Ignore storage quota errors
    }
    window.dispatchEvent(new CustomEvent(PROGRESS_EVENT));
  }
  return updated;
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

export function recordExerciseRun(exerciseId: string): number {
  const all = getExerciseRuns();
  const nextCount = (all[exerciseId] ?? 0) + 1;
  all[exerciseId] = nextCount;
  if (isBrowser()) {
    try {
      localStorage.setItem(EXERCISES_KEY, JSON.stringify(all));
    } catch {
      // Ignore storage quota errors
    }
    window.dispatchEvent(new CustomEvent(PROGRESS_EVENT));
  }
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
