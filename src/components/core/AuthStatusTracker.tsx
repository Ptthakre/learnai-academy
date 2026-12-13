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
          className="hidden sm:inline-flex items-center gap-2 rounded-full border border-[#dadce0] bg-[#f8f9fa] px-3 py-1.5 text-xs font-medium text-[#3c4043] hover:border-[#1a73e8]/50 hover:bg-[#e8f0fe]/50 transition"
        >
          <span className="inline-flex h-2 w-2 rounded-full bg-[#34a853]" />
          <span>
            {completedCount}/{totalModules}
          </span>
          <span className="h-1.5 w-10 overflow-hidden rounded-full bg-[#e8eaed]">
            <span
              className="block h-full rounded-full bg-[#1a73e8] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </span>
          <span className="text-[11px] font-mono text-[#5f6368]">{pct}%</span>
        </a>

        {/* Auth Button / User Menu */}
        {!resolved ? (
          <div className="h-8 w-20 animate-pulse rounded-full bg-[#f1f3f4]" />
        ) : user ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              className="inline-flex items-center gap-2 rounded-full border border-[#dadce0] bg-white pl-1.5 pr-3 py-1 text-xs font-medium text-[#202124] hover:bg-[#f8f9fa] shadow-google-sm transition"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1a73e8] text-[11px] font-semibold text-white">
                {user.name.charAt(0).toUpperCase()}
              </span>
              <span className="max-w-[96px] truncate hidden md:inline">{user.name}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#5f6368]" />
            </button>

            {menuOpen && (
              <div
                onMouseLeave={() => setMenuOpen(false)}
                className="absolute right-0 mt-2 w-64 rounded-2xl border border-[#dadce0] bg-white p-3 shadow-google-md z-50"
              >
                <div className="border-b border-[#e8eaed] pb-2.5 px-1">
                  <div className="text-sm font-semibold text-[#202124] truncate">{user.name}</div>
                  <div className="text-xs text-[#5f6368] truncate">{user.email}</div>
                </div>

                <div className="my-2.5 rounded-xl bg-[#f8f9fa] p-2.5 text-xs text-[#3c4043]">
                  <div className="flex items-center justify-between">
                    <span>Modules Completed</span>
                    <span className="font-semibold text-[#1a73e8]">
                      {completedCount} / {totalModules}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <span>Quizzes Passed</span>
                    <span className="font-semibold text-[#137333]">{quizzesPassed}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <a
                    href="/curriculum"
                    className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-[#3c4043] hover:bg-[#f1f3f4]"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[#1a73e8]" />
                    <span>My Progress Roadmap</span>
                  </a>

                  {user.isAdmin && (
                    <a
                      href="/admin"
                      className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-[#1967d2] bg-[#e8f0fe]/70 hover:bg-[#e8f0fe]"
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
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-[#c5221f] hover:bg-[#fce8e6]/60 text-left"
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
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1a73e8] px-3 py-1.5 sm:px-4 text-[11px] sm:text-xs font-semibold text-white hover:bg-[#1557b0] shadow-google-sm transition whitespace-nowrap"
          >
            <User className="h-3.5 w-3.5" />
            <span>Sign In</span>
          </button>
        )}
      </div>

      {/* First-Visit & Auth Modal (Portaled to document.body outside header backdrop-blur) */}
      {modalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/45 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
          >
            <div className="relative my-auto w-full max-w-md rounded-3xl border border-[#dadce0] bg-white p-6 sm:p-8 shadow-2xl">
            <button
              type="button"
              onClick={handleCloseModal}
              aria-label="Close sign-in modal"
              className="absolute right-4 top-4 rounded-full p-2 text-[#5f6368] hover:bg-[#f1f3f4] hover:text-[#202124]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#e8f0fe] px-3 py-1 text-xs font-semibold text-[#1967d2]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Track Your AI Journey</span>
            </div>

            <h2 id="auth-modal-title" className="text-2xl font-bold text-[#202124]">
              {mode === 'register' ? 'Create your free account' : 'Welcome back'}
            </h2>
            <p className="mt-1.5 text-sm text-[#5f6368]">
              {mode === 'register'
                ? 'Save completed modules, quiz scores, and Python lab runs across devices.'
                : 'Sign in to sync your learning progress and continue where you left off.'}
            </p>

            {/* Mode Switcher Tabs */}
            <div className="mt-5 grid grid-cols-2 rounded-full border border-[#dadce0] bg-[#f8f9fa] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg('');
                }}
                className={`rounded-full py-1.5 text-xs font-semibold transition ${
                  mode === 'register' ? 'bg-white text-[#1a73e8] shadow-google-sm' : 'text-[#5f6368]'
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
                  mode === 'login' ? 'bg-white text-[#1a73e8] shadow-google-sm' : 'text-[#5f6368]'
                }`}
              >
                Sign In
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-[#3c4043] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ada Lovelace"
                    className="w-full rounded-xl border border-[#dadce0] bg-white px-3.5 py-2.5 text-sm text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-2 focus:ring-[#1a73e8]/20"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#3c4043] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#dadce0] bg-white px-3.5 py-2.5 text-sm text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-2 focus:ring-[#1a73e8]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3c4043] mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full rounded-xl border border-[#dadce0] bg-white px-3.5 py-2.5 text-sm text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-2 focus:ring-[#1a73e8]/20"
                />
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-[#fad2cf] bg-[#fce8e6] px-3.5 py-2 text-xs font-medium text-[#c5221f]">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1a73e8] py-2.5 text-sm font-semibold text-white hover:bg-[#1557b0] disabled:opacity-60 transition"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{mode === 'register' ? 'Create Account & Start' : 'Sign In'}</span>
              </button>
            </form>

            <button
              type="button"
              onClick={handleCloseModal}
              className="mt-4 w-full text-center text-xs font-medium text-[#5f6368] hover:text-[#202124]"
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
