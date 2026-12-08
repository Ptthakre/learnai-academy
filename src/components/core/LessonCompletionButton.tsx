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
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium transition-all ${
        isDone
          ? 'border-[#ceead6] bg-[#e6f4ea] text-[#137333] hover:bg-[#d7efe0]'
          : 'border-[#dadce0] bg-white text-[#3c4043] hover:border-[#bdc1c6] hover:bg-[#f8f9fa]'
      }`}
    >
      {isDone ? (
        <>
          <CheckCircle2 className="h-4 w-4 text-[#1e8e3e]" />
          <span>Completed</span>
        </>
      ) : (
        <>
          <Circle className="h-4 w-4 text-[#80868b]" />
          <span>Mark Complete</span>
        </>
      )}
    </button>
  );
}
