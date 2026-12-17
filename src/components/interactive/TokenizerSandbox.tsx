import { useMemo, useState } from 'react';
import { Sparkles, Cpu, Hash, DollarSign } from 'lucide-react';
import { useLearningProgress } from '../../lib/learningStore';

interface TokenItem {
  text: string;
  id: number;
}

const PRESETS: Record<string, { label: string; text: string }> = {
  english: {
    label: 'Plain English',
    text: 'Artificial intelligence transforms raw data into predictions through neural networks.',
  },
  code: {
    label: 'Python Code',
    text: 'attn_weights = softmax((Q @ K.T) / math.sqrt(d_k))',
  },
  json: {
    label: 'JSON Payload',
    text: '{"tool": "vector_search", "top_k": 5, "min_score": 0.78, "namespace": "docs"}',
  },
};

const TOKEN_COLORS = [
  'bg-brand-soft text-brand-ink border-brand/25',
  'bg-accent-soft text-accent-ink border-accent/25',
  'bg-ok-soft text-ok-ink border-ok/25',
  'bg-warn-soft text-warn-ink border-warn/25',
  'bg-violetBrand-soft text-violetBrand-ink border-violetBrand/25',
];

function tokenizePreview(input: string): TokenItem[] {
  if (!input) return [];
  const pattern =
    /\s?[A-Za-z]{1,6}(?:'[stmdre]+)?|\s?[0-9]{1,3}|\s?[^\sA-Za-z0-9]+|\s+/g;
  const matches = input.match(pattern) ?? [];
  return matches.map((chunk) => {
    let hash = 2166136261;
    for (let i = 0; i < chunk.length; i++) {
      hash ^= chunk.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const tokenId = (Math.abs(hash) % 99000) + 1000;
    return { text: chunk, id: tokenId };
  });
}

export default function TokenizerSandbox() {
  const { recordExercise } = useLearningProgress();
  const [text, setText] = useState(PRESETS.english.text);
  const [showIds, setShowIds] = useState(false);

  const tokens = useMemo(() => tokenizePreview(text), [text]);
  const charCount = text.length;
  const tokenCount = tokens.length;
  const charsPerToken = tokenCount > 0 ? (charCount / tokenCount).toFixed(2) : '0.00';
  const attentionPairs = tokenCount * tokenCount;
  const costPer10kCalls = ((tokenCount * 10000) / 1_000_000) * 2.5;

  const handlePreset = (key: string) => {
    setText(PRESETS[key].text);
    recordExercise('tokenizer-sandbox');
  };

  return (
    <div className="my-8 rounded-2xl border border-line bg-surface p-5 sm:p-6 shadow-card-sm not-prose">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand">
            <Sparkles className="h-3.5 w-3.5 text-brand" />
            <span>Interactive Lab: Subword Tokenizer</span>
          </div>
          <p className="mt-1 text-xs text-muted">
            Type anything below to see how an LLM splits text into numeric subword tokens.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {Object.entries(PRESETS).map(([key, preset]) => (
            <button
              key={key}
              type="button"
              onClick={() => handlePreset(key)}
              className="rounded-full border border-line bg-surface2 px-3 py-1 text-xs font-medium text-body hover:border-brand/50 hover:bg-brand-soft hover:text-brand-ink transition"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        aria-label="Input text to tokenize"
        placeholder="Type any sentence, code snippet, or JSON payload..."
        className="w-full rounded-xl border border-line bg-page p-3.5 font-mono text-xs sm:text-sm text-ink placeholder-muted focus:border-brand focus:ring-2 focus:ring-brand/25 focus:outline-none"
      />

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">
            Token Stream ({tokenCount} tokens)
          </span>
          <button
            type="button"
            onClick={() => setShowIds((s) => !s)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
          >
            <Hash className="h-3 w-3" />
            {showIds ? 'Show Subword Text' : 'Show Numeric Token IDs'}
          </button>
        </div>

        <div className="min-h-[64px] rounded-xl border border-line bg-page p-3 flex flex-wrap gap-1.5 items-start">
          {tokens.length === 0 ? (
            <span className="text-xs text-muted italic">Enter text above to inspect tokens...</span>
          ) : (
            tokens.map((tok, i) => (
              <span
                key={`${i}-${tok.id}`}
                title={`Token #${i + 1} | ID: ${tok.id} | Text: ${JSON.stringify(tok.text)}`}
                className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-medium whitespace-pre ${
                  TOKEN_COLORS[i % TOKEN_COLORS.length]
                }`}
              >
                {showIds ? tok.id : tok.text.replace(/ /g, '·')}
              </span>
            ))
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-line bg-surface2/60 p-3">
          <div className="text-[11px] font-medium text-muted">Tokens</div>
          <div className="mt-0.5 text-lg font-bold text-ink">{tokenCount}</div>
        </div>
        <div className="rounded-xl border border-line bg-surface2/60 p-3">
          <div className="text-[11px] font-medium text-muted">Characters</div>
          <div className="mt-0.5 text-lg font-bold text-ink">{charCount}</div>
        </div>
        <div className="rounded-xl border border-line bg-surface2/60 p-3">
          <div className="text-[11px] font-medium text-muted">Chars / Token</div>
          <div className="mt-0.5 text-lg font-bold text-ink">{charsPerToken}</div>
        </div>
        <div className="rounded-xl border border-line bg-surface2/60 p-3">
          <div className="text-[11px] font-medium text-muted">Attention Pairs (N²)</div>
          <div className="mt-0.5 text-lg font-bold text-ink">
            {attentionPairs.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl border border-line bg-surface2/60 p-3.5 text-body">
          <div className="mb-1 flex items-center gap-1.5 font-semibold text-brand-ink">
            <Cpu className="h-3.5 w-3.5 text-brand" />
            <span>Model Tensor Shape</span>
          </div>
          Input IDs shape{' '}
          <code className="rounded bg-surface px-1.5 py-0.5 border border-line font-mono text-ink">
            (1, {tokenCount})
          </code>{' '}
          becomes hidden embeddings{' '}
          <code className="rounded bg-surface px-1.5 py-0.5 border border-line font-mono text-ink">
            (1, {tokenCount}, d_model)
          </code>
          .
        </div>
        <div className="rounded-xl border border-line bg-surface2/60 p-3.5 text-body">
          <div className="mb-1 flex items-center gap-1.5 font-semibold text-ok-ink">
            <DollarSign className="h-3.5 w-3.5 text-ok" />
            <span>API Compute &amp; Cost Impact</span>
          </div>
          At $2.50 / 1M input tokens, sending this prompt 10,000 times costs{' '}
          <strong className="text-ink">${costPer10kCalls.toFixed(3)}</strong>.
        </div>
      </div>
    </div>
  );
}
