import { useState, useEffect, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  User,
  LogOut,
  BarChart3,
  CheckCircle2,
  X,
  Sparkles,
  Loader2,
  ChevronDown,
} from 'lucide-react';
import {
  useAuth,
  useLearningProgress,
  shouldShowFirstVisitPrompt,
  dismissFirstVisitPrompt,
} from '../../lib/learningStore';

interface AuthStatusTrackerProps {
  totalModules: number;
}

export default function AuthStatusTracker({ totalModules }: AuthStatusTrackerProps) {
  const { user, resolved, login, register, logout } = useAuth();
  const { completedLessons, quizAttempts, hydrated } = useLearningProgress();

  const [modalOpen, setModalOpen] = useState(false);
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [menuOpen, setMenuOpen] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Auto-prompt first-time unauthenticated visitors
  useEffect(() => {
    if (resolved && !user && shouldShowFirstVisitPrompt()) {
      const timer = setTimeout(() => {
        setMode('register');
        setModalOpen(true);
      }, 450);
      return () => clearTimeout(timer);
    }
  }, [resolved, user]);

  // Listen to explicit modal open events from other pages (e.g. /admin lock screen)
  useEffect(() => {
    const onOpenModal = (e: Event) => {
      const custom = e as CustomEvent<{ open?: boolean; mode?: 'login' | 'register' }>;
      if (custom.detail?.mode) setMode(custom.detail.mode);
      setErrorMsg('');
      setModalOpen(custom.detail?.open ?? true);
    };
    window.addEventListener('learnai:auth-modal', onOpenModal);
    return () => window.removeEventListener('learnai:auth-modal', onOpenModal);
  }, []);

  const completedCount = hydrated ? completedLessons.length : 0;
  const pct = totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0;
  const quizzesPassed = hydrated
    ? Object.values(quizAttempts).filter((q) => q.isCorrect).length
    : 0;

  const handleCloseModal = () => {
    dismissFirstVisitPrompt();
    setModalOpen(false);
    setErrorMsg('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    const res =
      mode === 'register'
        ? await register(name, email, password)
        : await login(email, password);

    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Something went wrong.');
      return;
    }

    setModalOpen(false);
    setPassword('');
  };

  return (
    <>
      <div className="relative flex items-center gap-2">
        {/* Live Progress Status Tracker Pill */}
        <a
          href="/curriculum"
          title={`Learning Progress: ${completedCount} of ${totalModules} modules completed`}
          className="hidden sm:inline-flex items-center gap-2 rounded-full border border-line bg-surface2/80 px-3 py-1.5 text-xs font-medium text-body hover:border-brand/50 hover:bg-brand-soft/60 transition"
        >
          <span className="inline-flex h-2 w-2 rounded-full bg-ok" />
          <span>
            {completedCount}/{totalModules}
          </span>
          <span className="h-1.5 w-10 overflow-hidden rounded-full bg-line">
            <span
              className="block h-full rounded-full bg-gradient-to-r from-brand to-accent transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </span>
          <span className="text-[11px] font-mono text-muted">{pct}%</span>
        </a>

        {/* Auth Button / User Menu */}
        {!resolved ? (
          <div className="h-8 w-16 sm:w-20 animate-pulse rounded-full bg-surface2" />
        ) : user ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              className="inline-flex items-center gap-1 sm:gap-2 rounded-full border border-line bg-surface pl-1 pr-2 sm:pl-1.5 sm:pr-3 py-1 text-xs font-medium text-ink hover:bg-surface2 shadow-card-sm transition"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-solid text-[11px] font-bold text-white">
                {user.name.charAt(0).toUpperCase()}
              </span>
              <span className="max-w-[96px] truncate hidden md:inline">{user.name}</span>
              <ChevronDown className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-muted" />
            </button>

            {menuOpen && (
              <div
                onMouseLeave={() => setMenuOpen(false)}
                className="absolute right-0 mt-2 w-64 rounded-2xl border border-line bg-surface p-3 shadow-card-md z-50"
              >
                <div className="border-b border-line pb-2.5 px-1">
                  <div className="text-sm font-bold text-ink truncate">{user.name}</div>
                  <div className="text-xs text-muted truncate">{user.email}</div>
                </div>

                <div className="my-2.5 rounded-xl bg-surface2/80 p-2.5 text-xs text-body">
                  <div className="flex items-center justify-between">
                    <span>Modules Completed</span>
                    <span className="font-semibold text-brand">
                      {completedCount} / {totalModules}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span>Quizzes Passed</span>
                    <span className="font-semibold text-ok-ink">{quizzesPassed}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <a
                    href="/curriculum"
                    className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-body hover:bg-surface2 hover:text-ink"
                  >
                    <CheckCircle2 className="h-4 w-4 text-brand" />
                    <span>My Progress Roadmap</span>
                  </a>

                  {user.isAdmin && (
                    <a
                      href="/admin"
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-brand-ink bg-brand-soft/80 hover:bg-brand-soft"
                    >
                      <BarChart3 className="h-4 w-4" />
                      <span>Owner Analytics Dashboard</span>
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={async () => {
                      setMenuOpen(false);
                      await logout();
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-danger-ink hover:bg-danger-soft/80 text-left"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-solid px-2.5 py-1.5 sm:px-4 text-[11px] sm:text-xs font-semibold text-white hover:bg-brand-hover shadow-card-sm transition whitespace-nowrap"
          >
            <User className="hidden sm:inline-block h-3.5 w-3.5" />
            <span>Sign In</span>
          </button>
        )}
      </div>

      {/* First-Visit & Auth Modal */}
      {modalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/55 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
          >
            <div className="relative my-auto w-full max-w-md rounded-3xl border border-line bg-surface p-6 sm:p-8 shadow-2xl">
              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Close sign-in modal"
                className="absolute right-4 top-4 rounded-full p-2 text-muted hover:bg-surface2 hover:text-ink transition"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-ink">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Track Your AI Journey</span>
              </div>

              <h2 id="auth-modal-title" className="text-2xl font-bold text-ink">
                {mode === 'register' ? 'Create your free account' : 'Welcome back'}
              </h2>
              <p className="mt-1.5 text-sm text-muted">
                {mode === 'register'
                  ? 'Save completed modules, quiz scores, and Python lab runs across devices.'
                  : 'Sign in to sync your learning progress and continue where you left off.'}
              </p>

              {/* Mode Switcher Tabs */}
              <div className="mt-5 grid grid-cols-2 rounded-full border border-line bg-surface2 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setErrorMsg('');
                  }}
                  className={`rounded-full py-1.5 text-xs font-semibold transition ${
                    mode === 'register' ? 'bg-surface text-brand shadow-card-sm' : 'text-muted'
                  }`}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMsg('');
                  }}
                  className={`rounded-full py-1.5 text-xs font-semibold transition ${
                    mode === 'login' ? 'bg-surface text-brand shadow-card-sm' : 'text-muted'
                  }`}
                >
                  Sign In
                </button>
              </div>

              <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-medium text-body mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ada Lovelace"
                      className="w-full rounded-xl border border-line bg-page px-3.5 py-2.5 text-sm text-ink placeholder-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-body mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-line bg-page px-3.5 py-2.5 text-sm text-ink placeholder-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-body mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-xl border border-line bg-page px-3.5 py-2.5 text-sm text-ink placeholder-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
                  />
                </div>

                {errorMsg && (
                  <div className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2 text-xs font-medium text-danger-ink">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-solid py-2.5 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60 transition shadow-card-sm"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{mode === 'register' ? 'Create Account & Start' : 'Sign In'}</span>
                </button>
              </form>

              <button
                type="button"
                onClick={handleCloseModal}
                className="mt-4 w-full text-center text-xs font-medium text-muted hover:text-ink"
              >
                Continue as Guest (progress saved on this device only)
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
