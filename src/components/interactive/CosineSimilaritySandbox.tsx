import { useMemo, useState } from 'react';
import { Radar, Calculator } from 'lucide-react';
import { useLearningProgress } from '../../lib/learningStore';

interface ConceptVector {
  id: string;
  label: string;
  domain: string;
  vec: [number, number];
  color: string;
}

const DOCUMENTS: ConceptVector[] = [
  {
    id: 'doc-finance',
    label: 'Q4 Revenue Forecast',
    domain: 'Finance & Business',
    vec: [0.92, 0.25],
    color: '#6366f1',
  },
  {
    id: 'doc-rag',
    label: 'Vector Database Indexing',
    domain: 'Systems & Retrieval',
    vec: [0.22, 0.94],
    color: '#06b6d4',
  },
  {
    id: 'doc-policy',
    label: 'AI Safety & Governance',
    domain: 'Policy & Compliance',
    vec: [0.76, 0.62],
    color: '#10b981',
  },
];

function dot(a: [number, number], b: [number, number]): number {
  return a[0] * b[0] + a[1] * b[1];
}

function norm(a: [number, number]): number {
  return Math.sqrt(a[0] * a[0] + a[1] * a[1]);
}

function cosineSimilarity(a: [number, number], b: [number, number]): number {
  const denom = norm(a) * norm(b);
  if (denom === 0) return 0;
  return dot(a, b) / denom;
}

export default function CosineSimilaritySandbox() {
  const { recordExercise } = useLearningProgress();
  const [queryX, setQueryX] = useState(0.85);
  const [queryY, setQueryY] = useState(0.35);

  const queryVec: [number, number] = [queryX, queryY];

  const rankedDocs = useMemo(() => {
    return DOCUMENTS.map((doc) => {
      const sim = cosineSimilarity(queryVec, doc.vec);
      const dp = dot(queryVec, doc.vec);
      const dist = Math.hypot(queryVec[0] - doc.vec[0], queryVec[1] - doc.vec[1]);
      return { ...doc, sim, dp, dist };
    }).sort((a, b) => b.sim - a.sim);
  }, [queryX, queryY]);

  const applyPreset = (x: number, y: number) => {
    setQueryX(x);
    setQueryY(y);
    recordExercise('cosine-sandbox');
  };

  const ox = 30;
  const oy = 210;
  const scale = 165;

  return (
    <div className="my-8 rounded-2xl border border-line bg-surface p-5 sm:p-6 shadow-card-sm not-prose">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand">
            <Radar className="h-3.5 w-3.5 text-brand" />
            <span>Interactive Lab: 2D Vector Space &amp; Cosine Similarity</span>
          </div>
          <p className="mt-1 text-xs text-muted">
            Adjust the query vector sliders or pick a sample query to see how vector angle determines top-K search results.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => applyPreset(0.9, 0.25)}
            className="rounded-full border border-line bg-surface2 px-3 py-1 text-xs font-medium text-body hover:border-brand/50 hover:bg-brand-soft hover:text-brand-ink transition"
          >
            &ldquo;Earnings report&rdquo;
          </button>
          <button
            type="button"
            onClick={() => applyPreset(0.25, 0.92)}
            className="rounded-full border border-line bg-surface2 px-3 py-1 text-xs font-medium text-body hover:border-brand/50 hover:bg-brand-soft hover:text-brand-ink transition"
          >
            &ldquo;HNSW index&rdquo;
          </button>
          <button
            type="button"
            onClick={() => applyPreset(0.75, 0.65)}
            className="rounded-full border border-line bg-surface2 px-3 py-1 text-xs font-medium text-body hover:border-brand/50 hover:bg-brand-soft hover:text-brand-ink transition"
          >
            &ldquo;AI compliance&rdquo;
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12 items-center">
        <div className="md:col-span-6 rounded-xl border border-line bg-page p-4 flex flex-col items-center">
          <svg
            viewBox="0 0 240 240"
            className="w-full max-w-[260px]"
            role="img"
            aria-label="2D vector space visualization"
          >
            <line x1={ox} y1={20} x2={ox} y2={oy} stroke="rgb(var(--border-strong-rgb))" strokeWidth="1.5" />
            <line x1={ox} y1={oy} x2={220} y2={oy} stroke="rgb(var(--border-strong-rgb))" strokeWidth="1.5" />
            <circle
              cx={ox}
              cy={oy}
              r={scale}
              fill="none"
              stroke="rgb(var(--border-line-rgb))"
              strokeDasharray="4 4"
              strokeWidth="1.2"
            />
            <text x="118" y="232" fill="rgb(var(--text-muted-rgb))" fontSize="9" fontFamily="monospace">
              Dim 1: Business &rarr;
            </text>
            <text
              x="14"
              y="125"
              fill="rgb(var(--text-muted-rgb))"
              fontSize="9"
              fontFamily="monospace"
              transform="rotate(-90 14 125)"
            >
              Dim 2: Engineering &rarr;
            </text>

            {DOCUMENTS.map((doc) => {
              const x2 = ox + doc.vec[0] * scale;
              const y2 = oy - doc.vec[1] * scale;
              return (
                <g key={doc.id}>
                  <line
                    x1={ox}
                    y1={oy}
                    x2={x2}
                    y2={y2}
                    stroke={doc.color}
                    strokeWidth="2.2"
                    strokeOpacity="0.85"
                  />
                  <circle cx={x2} cy={y2} r="4.5" fill={doc.color} />
                  <text
                    x={Math.min(x2 + 6, 138)}
                    y={y2 - 6}
                    fill="rgb(var(--text-ink-rgb))"
                    fontSize="8.5"
                    fontWeight="600"
                    fontFamily="sans-serif"
                  >
                    {doc.label}
                  </text>
                </g>
              );
            })}

            <line
              x1={ox}
              y1={oy}
              x2={ox + queryX * scale}
              y2={oy - queryY * scale}
              stroke="#f59e0b"
              strokeWidth="3"
            />
            <circle cx={ox + queryX * scale} cy={oy - queryY * scale} r="5.5" fill="#f59e0b" />
            <text
              x={ox + queryX * scale + 7}
              y={oy - queryY * scale + 4}
              fill="rgb(var(--warn-ink-rgb))"
              fontSize="9.5"
              fontWeight="bold"
              fontFamily="monospace"
            >
              Query
            </text>
          </svg>

          <div className="mt-2 w-full space-y-2 border-t border-line pt-3 text-xs">
            <label className="flex items-center justify-between gap-3 text-body">
              <span className="font-mono text-[11px] w-28">Dim 1 (Biz): {queryX.toFixed(2)}</span>
              <input
                type="range"
                min={0.05}
                max={1.0}
                step={0.01}
                value={queryX}
                onChange={(e) => setQueryX(Number(e.target.value))}
                className="flex-1 accent-[#4f46e5]"
              />
            </label>
            <label className="flex items-center justify-between gap-3 text-body">
              <span className="font-mono text-[11px] w-28">Dim 2 (Tech): {queryY.toFixed(2)}</span>
              <input
                type="range"
                min={0.05}
                max={1.0}
                step={0.01}
                value={queryY}
                onChange={(e) => setQueryY(Number(e.target.value))}
                className="flex-1 accent-[#4f46e5]"
              />
            </label>
          </div>
        </div>

        <div className="md:col-span-6 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-muted">
            Top-K Retrieval Ranking
          </div>

          {rankedDocs.map((doc, idx) => (
            <div
              key={doc.id}
              className={`rounded-xl border p-3.5 transition-all ${
                idx === 0
                  ? 'border-warn/50 bg-warn-soft/60 shadow-card-sm'
                  : 'border-line bg-page'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: doc.color }}
                  />
                  <span className="text-sm font-bold text-ink">
                    #{idx + 1} {doc.label}
                  </span>
                </div>
                <span className="font-mono text-xs font-semibold text-warn-ink">
                  cos(&theta;) = {doc.sim.toFixed(4)}
                </span>
              </div>

              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface2">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${Math.max(0, Math.min(100, doc.sim * 100))}%`,
                    backgroundColor: doc.color,
                  }}
                />
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                <span>
                  {doc.domain} &bull;{' '}
                  {doc.sim > 0.92 ? 'Strong match' : doc.sim > 0.78 ? 'Moderate match' : 'Weak match'}
                </span>
                <span className="font-mono text-muted flex items-center gap-1">
                  <Calculator className="h-3 w-3 text-brand" />
                  dot={doc.dp.toFixed(3)} | L2={doc.dist.toFixed(3)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
