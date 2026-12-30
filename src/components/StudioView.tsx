import { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { StudioArtifact } from '../shared/types.ts';

interface StudioViewProps {
  artifacts: StudioArtifact[];
  onSaveArtifact: (artifact: StudioArtifact) => void;
  onDeleteArtifact: (id: string) => void;
  onToast: (msg: string) => void;
}

const TEMPLATES: Array<{ label: string; kind: 'html' | 'svg'; prompt: string }> = [
  {
    label: 'Pricing table',
    kind: 'html',
    prompt: 'A clean minimalist three-tier SaaS pricing comparison section in dark slate and cobalt.',
  },
  {
    label: 'Architecture diagram',
    kind: 'svg',
    prompt: 'Clean system architecture flowchart showing Client App -> API Gateway -> AI Router -> Search & Database.',
  },
  {
    label: 'Product hero card',
    kind: 'html',
    prompt: 'An editorial launch announcement card for a modern mechanical keyboard with key specs and crisp typography.',
  },
  {
    label: 'Learning roadmap SVG',
    kind: 'svg',
    prompt: 'A structured 4-stage visual roadmap diagram for learning modern TypeScript and full-stack AI apps.',
  },
];

function wrapSvgForPreview(svgCode: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:16px;background:#0b0f17;display:flex;align-items:center;justify-content:center;min-height:100vh;box-sizing:border-box;font-family:system-ui,sans-serif;}svg{max-width:100%;height:auto;}</style></head><body>${svgCode}</body></html>`;
}

export function StudioView({
  artifacts,
  onSaveArtifact,
  onDeleteArtifact,
  onToast,
}: StudioViewProps) {
  const [prompt, setPrompt] = useState('');
  const [kind, setKind] = useState<'html' | 'svg'>('html');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeId, setActiveId] = useState<string | null>(artifacts[0]?.id ?? null);
  const [tab, setTab] = useState<'preview' | 'code'>('preview');
  const [copied, setCopied] = useState(false);

  const active = artifacts.find((a) => a.id === activeId) ?? artifacts[0] ?? null;

  const handleGenerate = async (customPrompt?: string, customKind?: 'html' | 'svg') => {
    const text = (customPrompt ?? prompt).trim();
    const targetKind = customKind ?? kind;
    if (!text || loading) return;

    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: text, kind: targetKind }),
      });
      const data = (await res.json()) as StudioArtifact & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate preview.');
      }
      onSaveArtifact(data);
      setActiveId(data.id);
      setTab('preview');
      if (!customPrompt) setPrompt('');
      onToast('Creation saved to Studio');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!active) return;
    try {
      await navigator.clipboard.writeText(active.code);
      setCopied(true);
      onToast('Source code copied');
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDownload = () => {
    if (!active) return;
    const ext = active.kind === 'svg' ? 'svg' : 'html';
    const mime = active.kind === 'svg' ? 'image/svg+xml' : 'text/html';
    const blob = new Blob([active.code], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${active.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'gem-studio'}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Creation Studio
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Generate live UI layouts and clean SVG diagrams powered by Gemini Helium, preview them safely, and export the code.
          </p>
        </div>

        {/* Prompt bar */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleGenerate();
                }
              }}
              placeholder="Describe a UI component, landing card, or visual diagram..."
              className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1118] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
            <div className="flex items-center gap-2 shrink-0">
              <div className="inline-flex rounded-lg bg-slate-100 dark:bg-[#0D1118] p-1 border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setKind('html')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    kind === 'html'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm dark:shadow-none'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  HTML UI
                </button>
                <button
                  type="button"
                  onClick={() => setKind('svg')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    kind === 'svg'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm dark:shadow-none'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  SVG Diagram
                </button>
              </div>
              <button
                type="button"
                onClick={() => void handleGenerate()}
                disabled={loading || !prompt.trim()}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {loading ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => {
                  setPrompt(tpl.prompt);
                  setKind(tpl.kind);
                  void handleGenerate(tpl.prompt, tpl.kind);
                }}
                disabled={loading}
                className="rounded-lg border border-slate-200 dark:border-slate-700/80 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:border-blue-500/50 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                {tpl.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}
        </div>

        {/* Workspace split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* History column */}
          <div className="lg:col-span-3 space-y-2">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 px-1">
              Saved creations
            </div>
            {artifacts.length === 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5 text-xs text-slate-500 leading-relaxed">
                Pick a starter template or enter a prompt above to build your first interactive layout or diagram.
              </div>
            ) : (
              <div className="space-y-2">
                {artifacts.map((item) => {
                  const selected = active?.id === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`group flex items-start justify-between gap-2 rounded-xl border p-3 transition-colors ${
                        selected
                          ? 'border-blue-500/60 bg-blue-500/5 dark:bg-blue-500/10'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveId(item.id)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div className="font-display text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {item.kind.toUpperCase()}
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          {new Date(item.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteArtifact(item.id)}
                        className="opacity-0 group-hover:opacity-100 rounded p-1 text-slate-400 hover:text-red-500 transition-opacity cursor-pointer"
                        aria-label={`Delete ${item.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Preview / Code stage */}
          <div className="lg:col-span-9 flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] overflow-hidden min-h-[460px]">
            {active ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
                  <div className="min-w-0">
                    <div className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {active.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {active.summary}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="inline-flex rounded-lg bg-slate-100 dark:bg-[#0D1118] p-0.5 border border-slate-200 dark:border-slate-700">
                      <button
                        type="button"
                        onClick={() => setTab('preview')}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                          tab === 'preview'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm dark:shadow-none'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('code')}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                          tab === 'code'
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm dark:shadow-none'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        <Code2 className="h-3.5 w-3.5" />
                        Code
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-500 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </button>
                  </div>
                </div>

                {tab === 'preview' ? (
                  <iframe
                    title={active.title}
                    sandbox=""
                    srcDoc={active.kind === 'svg' ? wrapSvgForPreview(active.code) : active.code}
                    className="w-full flex-1 min-h-[420px] bg-[#0b0f17] border-0"
                  />
                ) : (
                  <pre className="flex-1 overflow-auto bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-200">
                    <code>{active.code}</code>
                  </pre>
                )}
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
                <Sparkles className="h-7 w-7 text-slate-400" />
                <p className="mt-3 font-display text-base font-medium text-slate-800 dark:text-slate-200">
                  Live preview canvas
                </p>
                <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                  Generated HTML interfaces and SVG diagrams render inside a secure sandboxed preview ready to copy or download.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
