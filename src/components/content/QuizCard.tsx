import { useState, useEffect } from 'react';
import { CheckCircle2, XCircle, RotateCcw, HelpCircle } from 'lucide-react';
import { useLearningProgress } from '../../lib/learningStore';

interface QuizCardProps {
  quizId: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export default function QuizCard({
  quizId,
  question,
  options,
  correctIndex,
  explanation,
}: QuizCardProps) {
  const { quizAttempts, recordQuiz, hydrated } = useLearningProgress();
  const saved = hydrated ? quizAttempts[quizId] : undefined;

  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (saved) {
      setSelected(saved.selectedIndex);
      setSubmitted(true);
    } else {
      setSelected(null);
      setSubmitted(false);
    }
  }, [quizId, saved?.selectedIndex, saved?.updatedAt]);

  const isCorrect = selected === correctIndex;

  const handleSubmit = () => {
    if (selected === null) return;
    setSubmitted(true);
    recordQuiz(quizId, selected, selected === correctIndex);
  };

  const handleReset = () => {
    setSelected(null);
    setSubmitted(false);
  };

  return (
    <div className="my-8 rounded-2xl border border-[#dadce0] bg-white p-5 sm:p-6 shadow-google-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1a73e8]">
          <HelpCircle className="h-4 w-4 text-[#1a73e8]" />
          <span>Knowledge Check</span>
        </div>
        {saved && (
          <span className="text-xs font-mono text-[#5f6368]">
            Attempts: {saved.attempts}
          </span>
        )}
      </div>

      <p className="mb-4 text-sm sm:text-base font-semibold text-[#202124] leading-snug">
        {question}
      </p>

      <div className="space-y-2.5">
        {options.map((opt, idx) => {
          const isSelected = selected === idx;
          const showCorrect = submitted && idx === correctIndex;
          const showWrong = submitted && isSelected && idx !== correctIndex;

          let optionStyle =
            'border-[#dadce0] bg-[#f8f9fa] text-[#3c4043] hover:border-[#1a73e8]/60 hover:bg-[#e8f0fe]/40';
          if (showCorrect) {
            optionStyle = 'border-[#34a853] bg-[#e6f4ea] text-[#137333] font-medium';
          } else if (showWrong) {
            optionStyle = 'border-[#ea4335] bg-[#fce8e6] text-[#c5221f] font-medium';
          } else if (isSelected) {
            optionStyle = 'border-[#1a73e8] bg-[#e8f0fe] text-[#1967d2] font-medium';
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={submitted}
              onClick={() => setSelected(idx)}
              className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${optionStyle}`}
            >
              <span className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current/30 bg-white/70 font-mono text-xs font-semibold">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span>{opt}</span>
              </span>
              {showCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#1e8e3e]" />}
              {showWrong && <XCircle className="h-4 w-4 shrink-0 text-[#d93025]" />}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        {!submitted ? (
          <button
            type="button"
            disabled={selected === null}
            onClick={handleSubmit}
            className="rounded-full bg-[#1a73e8] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#1557b0] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Check Answer
          </button>
        ) : (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#dadce0] bg-white px-4 py-1.5 text-xs font-medium text-[#3c4043] hover:bg-[#f8f9fa]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Try Again
          </button>
        )}
      </div>

      {submitted && (
        <div
          className={`mt-4 rounded-xl border p-4 text-xs sm:text-sm leading-relaxed ${
            isCorrect
              ? 'border-[#ceead6] bg-[#e6f4ea] text-[#137333]'
              : 'border-[#feefc3] bg-[#fef7e0] text-[#7a4b00]'
          }`}
        >
          <span className="font-semibold">
            {isCorrect ? 'Correct: ' : 'Not quite: '}
          </span>
          {explanation}
        </div>
      )}
    </div>
  );
}
