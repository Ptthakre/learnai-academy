import { CheckCircle2, RotateCcw, Award, Terminal } from 'lucide-react';
import { useLearningProgress } from '../../lib/learningStore';

interface LessonMeta {
  slug: string;
  title: string;
  moduleNumber: number;
  phase: string;
  durationMinutes: number;
  description: string;
  keyOutcomes: string[];
  hasPythonLab: boolean;
}

interface CurriculumProgressProps {
  lessons: LessonMeta[];
}

const PHASE_STYLES: Record<string, { badge: string; dot: string }> = {
  'Phase 1: Foundations': {
    badge: 'bg-[#e8f0fe] text-[#1967d2]',
    dot: 'bg-[#4285f4]',
  },
  'Phase 2: Deep Learning & Transformers': {
    badge: 'bg-[#fce8e6] text-[#c5221f]',
    dot: 'bg-[#ea4335]',
  },
  'Phase 3: Applied AI & Agents': {
    badge: 'bg-[#e6f4ea] text-[#137333]',
    dot: 'bg-[#34a853]',
  },
  'Phase 4: Production Systems': {
    badge: 'bg-[#fef7e0] text-[#b06000]',
    dot: 'bg-[#fbbc04]',
  },
};

const PHASES = Object.keys(PHASE_STYLES);

export default function CurriculumProgress({ lessons }: CurriculumProgressProps) {
  const { completedLessons, quizAttempts, exerciseRuns, resetAll, hydrated } =
    useLearningProgress();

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

  return (
    <div className="space-y-10">
      {/* Progress Overview */}
      <div className="rounded-2xl border border-[#dadce0] bg-[#f8f9fa] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#1a73e8]">
              Your Learning Progress
            </span>
            <h2 className="mt-1 text-xl font-bold text-[#202124]">
              {completedCount} of {totalLessons} Modules Completed ({progressPct}%)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-full border border-[#dadce0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#3c4043]">
              <Award className="h-3.5 w-3.5 text-[#34a853]" />
              <span>Quizzes Passed: {solvedQuizzes}</span>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-[#dadce0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#3c4043]">
              <Terminal className="h-3.5 w-3.5 text-[#1a73e8]" />
              <span>Python Labs Run: {totalExercisesRun}</span>
            </div>
            {hydrated && (completedCount > 0 || solvedQuizzes > 0 || totalExercisesRun > 0) && (
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 rounded-full border border-[#dadce0] bg-white px-3 py-1.5 text-xs font-medium text-[#5f6368] hover:border-[#ea4335] hover:text-[#c5221f] transition"
                title="Reset learning progress"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#e8eaed]">
          <div
            className="h-full rounded-full bg-[#1a73e8] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Grouped by Learning Phase */}
      {PHASES.map((phase) => {
        const phaseLessons = lessons.filter((l) => l.phase === phase);
        if (phaseLessons.length === 0) return null;
        const style = PHASE_STYLES[phase];

        return (
          <section key={phase} className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#e8eaed] pb-2.5">
              <div className="flex items-center gap-2.5">
                <span className={`h-2.5 w-2.5 rounded-full ${style.dot}`} />
                <h3 className="text-base sm:text-lg font-semibold text-[#202124]">{phase}</h3>
              </div>
              <span className="text-xs font-medium text-[#5f6368]">
                {phaseLessons.length} {phaseLessons.length === 1 ? 'Module' : 'Modules'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {phaseLessons.map((lesson) => {
                const isDone = hydrated && completedLessons.includes(lesson.slug);
                const padded = String(lesson.moduleNumber).padStart(2, '0');

                return (
                  <a
                    key={lesson.slug}
                    href={`/lessons/${lesson.slug}`}
                    className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#dadce0] bg-white p-5 sm:p-6 hover:border-[#1a73e8]/50 hover:shadow-google-md transition-all"
                  >
                    <div className="space-y-2 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${style.badge}`}>
                          Module {padded}
                        </span>
                        <span className="text-xs text-[#5f6368]">
                          {lesson.durationMinutes} min
                        </span>
                        {lesson.hasPythonLab && (
                          <span className="rounded-full bg-[#f1f3f4] px-2.5 py-0.5 text-[11px] font-medium text-[#3c4043]">
                            Python Lab
                          </span>
                        )}
                      </div>

                      <h4 className="text-lg font-semibold text-[#202124] group-hover:text-[#1a73e8] transition-colors">
                        {lesson.title}
                      </h4>

                      <p className="text-sm text-[#5f6368] leading-relaxed">
                        {lesson.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {isDone ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ceead6] bg-[#e6f4ea] px-3.5 py-1.5 text-xs font-medium text-[#137333]">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#1e8e3e]" />
                          Completed
                        </span>
                      ) : (
                        <span className="rounded-full border border-[#dadce0] bg-[#f8f9fa] px-4 py-1.5 text-xs font-medium text-[#1a73e8] group-hover:bg-[#e8f0fe] group-hover:border-[#d2e3fc] transition-colors">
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
      })}
    </div>
  );
}
