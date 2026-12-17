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
    <div className="my-7 rounded-2xl border border-line bg-surface p-5 sm:p-6 shadow-card-sm not-prose">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand">
          <HelpCircle className="h-4 w-4 text-brand" />
          <span>Knowledge Check</span>
        </div>
        {saved && (
          <span className="text-xs font-mono text-muted">
            Attempts: {saved.attempts}
          </span>
        )}
      </div>

      <p className="mb-4 text-sm sm:text-base font-bold text-ink leading-snug">
        {question}
      </p>

      <div className="space-y-2.5">
        {options.map((opt, idx) => {
          const isSelected = selected === idx;
          const showCorrect = submitted && idx === correctIndex;
          const showWrong = submitted && isSelected && idx !== correctIndex;

          let optionStyle =
            'border-line bg-surface2/60 text-body hover:border-brand/50 hover:bg-brand-soft/40';
          if (showCorrect) {
            optionStyle = 'border-ok bg-ok-soft text-ok-ink font-semibold';
          } else if (showWrong) {
            optionStyle = 'border-danger bg-danger-soft text-danger-ink font-semibold';
          } else if (isSelected) {
            optionStyle = 'border-brand bg-brand-soft text-brand-ink font-semibold';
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
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current/25 bg-surface/80 font-mono text-xs font-bold">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span>{opt}</span>
              </span>
              {showCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-ok" />}
              {showWrong && <XCircle className="h-4 w-4 shrink-0 text-danger" />}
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
            className="rounded-full bg-brand-solid px-5 py-2 text-xs font-semibold text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40 shadow-card-sm"
          >
            Check Answer
          </button>
        ) : (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-1.5 text-xs font-semibold text-body hover:bg-surface2 transition"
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
              ? 'border-ok/30 bg-ok-soft text-ok-ink'
              : 'border-warn/30 bg-warn-soft text-warn-ink'
          }`}
        >
          <span className="font-bold">
            {isCorrect ? 'Correct: ' : 'Not quite: '}
          </span>
          {explanation}
        </div>
      )}
    </div>
  );
}
