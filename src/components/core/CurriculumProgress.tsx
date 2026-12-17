import { useState, useMemo } from 'react';
import { CheckCircle2, RotateCcw, Award, Terminal, Search } from 'lucide-react';
import { useLearningProgress } from '../../lib/learningStore';

interface LessonMeta {
  slug: string;
  title: string;
  moduleNumber: number;
  phase: string;
  durationMinutes: number;
  description: string;
  keyOutcomes: string[];
  tags: string[];
  hasPythonLab: boolean;
}

interface CurriculumProgressProps {
  lessons: LessonMeta[];
}

const STAGE_STYLES: Record<string, { badge: string; dot: string; short: string }> = {
  'Stage 0: Conceptual Foundations & Taxonomy of AI': {
    badge: 'bg-brand-soft text-brand-ink border border-brand/20',
    dot: 'bg-brand',
    short: 'Stage 0',
  },
  'Stage 1: Mathematical & Programming Foundations': {
    badge: 'bg-accent-soft text-accent-ink border border-accent/20',
    dot: 'bg-accent',
    short: 'Stage 1',
  },
  'Stage 2: Classical Machine Learning & Search': {
    badge: 'bg-warn-soft text-warn-ink border border-warn/20',
    dot: 'bg-warn',
    short: 'Stage 2',
  },
  'Stage 3: Deep Learning Fundamentals': {
    badge: 'bg-ok-soft text-ok-ink border border-ok/20',
    dot: 'bg-ok',
    short: 'Stage 3',
  },
  'Stage 4: Modern Frontier AI (LLMs, Multimodal & RL)': {
    badge: 'bg-violetBrand-soft text-violetBrand-ink border border-violetBrand/20',
    dot: 'bg-violetBrand',
    short: 'Stage 4',
  },
  'Stage 5: Production Systems, Optimization & Governance': {
    badge: 'bg-danger-soft text-danger-ink border border-danger/20',
    dot: 'bg-danger',
    short: 'Stage 5',
  },
};

const STAGES = Object.keys(STAGE_STYLES);

export default function CurriculumProgress({ lessons }: CurriculumProgressProps) {
  const { completedLessons, quizAttempts, exerciseRuns, resetAll, hydrated } =
    useLearningProgress();
  const [query, setQuery] = useState('');
  const [activeStage, setActiveStage] = useState<string>('ALL');

  const totalLessons = lessons.length;
  const completedCount = hydrated
    ? lessons.filter((l) => completedLessons.includes(l.slug)).length
    : 0;
  const progressPct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  const solvedQuizzes = hydrated
    ? Object.values(quizAttempts).filter((q) => q.isCorrect).length
    : 0;
  const totalExercisesRun = hydrated
    ? Object.values(exerciseRuns).reduce((acc, n) => acc + n, 0)
    : 0;

  const filteredLessons = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lessons.filter((l) => {
      if (activeStage !== 'ALL' && l.phase !== activeStage) return false;
      if (!q) return true;
      return (
        l.title.toLowerCase().includes(q) ||
        l.description.toLowerCase().includes(q) ||
        l.tags.some((t) => t.toLowerCase().includes(q)) ||
        l.keyOutcomes.some((o) => o.toLowerCase().includes(q))
      );
    });
  }, [lessons, query, activeStage]);

  return (
    <div className="space-y-8">
      {/* Progress Overview */}
      <div className="rounded-2xl border border-line bg-surface p-6 shadow-card-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand">
              Your Learning Progress
            </span>
            <h2 className="mt-1 text-xl sm:text-2xl font-bold text-ink">
              {completedCount} of {totalLessons} Modules Completed ({progressPct}%)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-full border border-line bg-surface2 px-3.5 py-1.5 text-xs font-semibold text-body">
              <Award className="h-3.5 w-3.5 text-ok" />
              <span>Quizzes Passed: {solvedQuizzes}</span>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-line bg-surface2 px-3.5 py-1.5 text-xs font-semibold text-body">
              <Terminal className="h-3.5 w-3.5 text-brand" />
              <span>Python Labs Run: {totalExercisesRun}</span>
            </div>
            {hydrated && (completedCount > 0 || solvedQuizzes > 0 || totalExercisesRun > 0) && (
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted hover:border-danger hover:text-danger-ink transition"
                title="Reset learning progress"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-surface2">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand via-violetBrand to-accent transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Topic Search & Stage Filter */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-2xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any AI topic (e.g. Turing Test, SVD, A*, XGBoost, FlashAttention, LoRA, MCP, EU AI Act)..."
            aria-label="Search curriculum topics"
            className="w-full rounded-full border border-line bg-surface py-2.5 pl-11 pr-4 text-sm text-ink placeholder-muted focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25 shadow-card-sm"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveStage('ALL')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              activeStage === 'ALL'
                ? 'bg-brand-solid text-white shadow-card-sm'
                : 'border border-line bg-surface text-muted hover:bg-surface2 hover:text-ink'
            }`}
          >
            All ({lessons.length})
          </button>
          {STAGES.map((stage) => {
            const st = STAGE_STYLES[stage];
            const active = activeStage === stage;
            return (
              <button
                key={stage}
                type="button"
                onClick={() => setActiveStage(stage)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-ink text-page shadow-card-sm'
                    : 'border border-line bg-surface text-muted hover:bg-surface2 hover:text-ink'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${st.dot}`} />
                <span>{st.short}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grouped by Stage (Adaptive 1 -> 2 -> 3 Columns) */}
      {filteredLessons.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-8 text-center text-sm text-muted">
          No modules matched &ldquo;{query}&rdquo;. Try clearing your search filter.
        </div>
      ) : (
        STAGES.map((stage) => {
          const stageLessons = filteredLessons.filter((l) => l.phase === stage);
          if (stageLessons.length === 0) return null;
          const style = STAGE_STYLES[stage];

          return (
            <section key={stage} className="space-y-4">
              <div className="flex items-center justify-between border-b border-line pb-2.5">
                <div className="flex items-center gap-2.5">
                  <span className={`h-2.5 w-2.5 rounded-full ${style.dot}`} />
                  <h3 className="text-base sm:text-lg font-bold text-ink">{stage}</h3>
                </div>
                <span className="text-xs font-mono text-muted">
                  {stageLessons.length} {stageLessons.length === 1 ? 'Module' : 'Modules'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {stageLessons.map((lesson) => {
                  const isDone = hydrated && completedLessons.includes(lesson.slug);
                  const padded = String(lesson.moduleNumber).padStart(2, '0');

                  return (
                    <a
                      key={lesson.slug}
                      href={`/lessons/${lesson.slug}`}
                      className="group flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6 hover:border-brand/50 hover:shadow-card-md transition-all"
                    >
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${style.badge}`}>
                            Module {padded}
                          </span>
                          <div className="flex items-center gap-2 text-xs text-muted">
                            <span>{lesson.durationMinutes} min</span>
                            {lesson.hasPythonLab && (
                              <span className="rounded-full bg-surface2 border border-line px-2 py-0.5 text-[11px] font-medium text-body">
                                Python Lab
                              </span>
                            )}
                          </div>
                        </div>

                        <h4 className="text-lg font-bold text-ink group-hover:text-brand transition-colors">
                          {lesson.title}
                        </h4>

                        <p className="text-sm text-muted leading-relaxed">
                          {lesson.description}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-line flex items-center justify-between gap-3">
                        <span className="text-[11px] font-mono text-muted">5 Practice MCQs</span>
                        {isDone ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-ok/30 bg-ok-soft px-3 py-1 text-xs font-semibold text-ok-ink">
                            <CheckCircle2 className="h-3.5 w-3.5 text-ok" />
                            Completed
                          </span>
                        ) : (
                          <span className="rounded-full border border-line bg-surface2 px-3.5 py-1 text-xs font-semibold text-brand group-hover:bg-brand-soft transition-colors">
                            Start Module &rarr;
                          </span>
                        )}
                      </div>
                    </a>
                  );
                })}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
