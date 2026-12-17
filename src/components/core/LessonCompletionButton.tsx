import { CheckCircle2, Circle } from 'lucide-react';
import { useLearningProgress } from '../../lib/learningStore';

interface LessonCompletionButtonProps {
  slug: string;
}

export default function LessonCompletionButton({ slug }: LessonCompletionButtonProps) {
  const { completedLessons, toggleLesson, hydrated } = useLearningProgress();
  const isDone = hydrated && completedLessons.includes(slug);

  return (
    <button
      type="button"
      onClick={() => toggleLesson(slug)}
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
        isDone
          ? 'border-ok/35 bg-ok-soft text-ok-ink hover:opacity-90'
          : 'border-line bg-surface text-body hover:border-brand/50 hover:bg-surface2 hover:text-ink'
      }`}
    >
      {isDone ? (
        <>
          <CheckCircle2 className="h-4 w-4 text-ok" />
          <span>Completed</span>
        </>
      ) : (
        <>
          <Circle className="h-4 w-4 text-muted" />
          <span>Mark Complete</span>
        </>
      )}
    </button>
  );
}
