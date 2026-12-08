import { useState, useRef } from 'react';
import { Play, RotateCcw, Terminal, Loader2, Check, Copy, Cpu } from 'lucide-react';
import { useLearningProgress } from '../../lib/learningStore';

interface PyodideInstance {
  runPythonAsync: (code: string) => Promise<unknown>;
  loadPackage: (packages: string | string[]) => Promise<void>;
  setStdout: (opts: { batched: (text: string) => void }) => void;
  setStderr: (opts: { batched: (text: string) => void }) => void;
}

declare global {
  interface Window {
    loadPyodide?: (config?: { indexURL?: string }) => Promise<PyodideInstance>;
    __learnAiPyodide?: Promise<PyodideInstance>;
  }
}

const CDN_BASE = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';

async function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (window.loadPyodide) return resolve();
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error(`Failed to load ${src}`)));
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(script);
  });
}

async function getPyodideRuntime(): Promise<PyodideInstance> {
  if (window.__learnAiPyodide) {
    return window.__learnAiPyodide;
  }

  window.__learnAiPyodide = (async () => {
    let indexURL = CDN_BASE;
    try {
      const res = await fetch('/pyodide/manifest.json');
      if (res.ok) {
        const cfg = (await res.json()) as { selfHosted?: boolean };
        if (cfg.selfHosted) {
          await loadScript('/pyodide/pyodide.js');
          indexURL = '/pyodide/';
        } else {
          await loadScript(`${CDN_BASE}pyodide.js`);
        }
      } else {
        await loadScript(`${CDN_BASE}pyodide.js`);
      }
    } catch {
      await loadScript(`${CDN_BASE}pyodide.js`);
    }

    if (!window.loadPyodide) {
      throw new Error('Python runtime failed to initialize.');
    }

    return await window.loadPyodide({ indexURL });
  })();

  return window.__learnAiPyodide;
}

interface WasmPythonReplProps {
  exerciseId: string;
  title?: string;
  description?: string;
  initialCode: string;
  packages?: string[];
}

export default function WasmPythonRepl({
  exerciseId,
  title = 'Interactive Python Lab',
  description = 'Edit the code below and click Run Python to experiment hands-on.',
  initialCode,
  packages = [],
}: WasmPythonReplProps) {
  const { recordExercise, exerciseRuns, hydrated } = useLearningProgress();
  const [code, setCode] = useState(initialCode);
  const [output, setOutput] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'running' | 'error'>('idle');
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const stdoutBuffer = useRef<string[]>([]);

  const runCount = hydrated ? exerciseRuns[exerciseId] ?? 0 : 0;

  const handleRun = async () => {
    setStatus('loading');
    setOutput('');
    setElapsedMs(null);
    stdoutBuffer.current = [];

    try {
      const pyodide = await getPyodideRuntime();

      const requestedPkgs = new Set(packages);
      if (/\bimport\s+numpy\b|\bfrom\s+numpy\b/.test(code)) {
        requestedPkgs.add('numpy');
      }
      if (requestedPkgs.size > 0) {
        await pyodide.loadPackage(Array.from(requestedPkgs));
      }

      setStatus('running');
      pyodide.setStdout({
        batched: (line: string) => {
          stdoutBuffer.current.push(line);
        },
      });
      pyodide.setStderr({
        batched: (line: string) => {
          stdoutBuffer.current.push(`[stderr] ${line}`);
        },
      });

      const t0 = performance.now();
      const result = await pyodide.runPythonAsync(code);
      const t1 = performance.now();

      const lines = [...stdoutBuffer.current];
      if (result !== undefined && result !== null && String(result).trim() !== '') {
        lines.push(String(result));
      }

      setOutput(lines.length > 0 ? lines.join('\n') : '(Executed cleanly with no output)');
      setElapsedMs(Math.round(t1 - t0));
      setStatus('idle');
      recordExercise(exerciseId);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const prevLogs = stdoutBuffer.current.length > 0 ? `${stdoutBuffer.current.join('\n')}\n\n` : '';
      setOutput(`${prevLogs}Error: ${message}`);
      setStatus('error');
    }
  };

  const handleReset = () => {
    setCode(initialCode);
    setOutput('');
    setStatus('idle');
    setElapsedMs(null);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const lineCount = Math.max(6, code.split('\n').length + 1);

  return (
    <div className="my-8 overflow-hidden rounded-2xl border border-[#dadce0] bg-white shadow-google-sm">
      {/* Colab-style Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dadce0] bg-[#f8f9fa] px-4 py-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#202124]">
            <Terminal className="h-4 w-4 text-[#1a73e8]" />
            <span>{title}</span>
          </div>
          <p className="mt-0.5 text-[11px] text-[#5f6368]">{description}</p>
        </div>

        <div className="flex items-center gap-2">
          {runCount > 0 && (
            <span className="hidden sm:inline text-[11px] font-mono text-[#5f6368]">
              Runs: {runCount}
            </span>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-full border border-[#dadce0] bg-white px-3 py-1.5 text-xs font-medium text-[#3c4043] hover:bg-[#f1f3f4] transition"
            title="Copy code"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#1e8e3e]" /> : <Copy className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 rounded-full border border-[#dadce0] bg-white px-3 py-1.5 text-xs font-medium text-[#3c4043] hover:bg-[#f1f3f4] transition"
            title="Reset code"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
          <button
            type="button"
            onClick={handleRun}
            disabled={status === 'loading' || status === 'running'}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1a73e8] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1557b0] disabled:opacity-60 shadow-sm transition"
          >
            {status === 'loading' || status === 'running' ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>{status === 'loading' ? 'Loading Python...' : 'Running...'}</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Run Python</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Dark Colab-style Code Cell */}
      <div className="bg-[#1e1f20] p-4">
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          rows={Math.min(24, lineCount)}
          spellCheck={false}
          aria-label="Python code editor"
          className="w-full resize-y bg-transparent font-mono text-xs sm:text-[13px] leading-relaxed text-[#e8eaed] focus:outline-none"
        />
      </div>

      {/* Output Console */}
      <div className="border-t border-[#3c4043] bg-[#131416] px-4 py-3">
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-mono text-[#9aa0a6]">
          <span className="flex items-center gap-1.5">
            <Cpu className="h-3 w-3" />
            OUTPUT CONSOLE
          </span>
          {elapsedMs !== null && <span className="text-[#81c995]">{elapsedMs} ms</span>}
        </div>
        <pre
          className={`min-h-[48px] max-h-64 overflow-auto whitespace-pre-wrap font-mono text-xs leading-relaxed ${
            status === 'error' ? 'text-[#f28b82]' : 'text-[#81c995]'
          }`}
        >
          {output || 'Click "Run Python" to execute this lab.'}
        </pre>
      </div>
    </div>
  );
}
