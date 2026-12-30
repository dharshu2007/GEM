import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Check,
  Copy,
  ExternalLink,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Search,
  StickyNote,
  Sun,
  Timer,
} from 'lucide-react';
import type { ActionPayload, NavView } from '../shared/types.ts';
import { isSafeHttpUrl } from '../shared/shortcuts.ts';
import { ShortcutIcon } from './ShortcutIcon.tsx';

interface ActionCardProps {
  action: ActionPayload;
  onNavigate?: (view: NavView) => void;
  onToast?: (msg: string) => void;
}

function TimerWidget({ action }: { action: ActionPayload }) {
  const total = Math.max(1, action.durationSeconds ?? 60);
  const [remaining, setRemaining] = useState(total);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running || remaining <= 0) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, remaining]);

  const hrs = Math.floor(remaining / 3600);
  const mins = Math.floor((remaining % 3600) / 60);
  const secs = remaining % 60;
  const formatted =
    hrs > 0
      ? `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const progress = Math.min(100, Math.max(0, ((total - remaining) / total) * 100));
  const done = remaining === 0;

  return (
    <div className="my-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-4 max-w-lg animate-gem-in">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
              done
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
            }`}
          >
            <Timer className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
              {action.title}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {done ? 'Timer finished' : running ? 'Counting down' : 'Paused'}
              <span className="mx-1.5" aria-hidden="true">·</span>
              Built-in timer
            </div>
          </div>
        </div>
        <div className="font-mono text-2xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
          {formatted}
        </div>
      </div>

      <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className={`h-full transition-all duration-300 ${done ? 'bg-emerald-500' : 'bg-blue-500'}`}
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-3 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            setRemaining(total);
            setRunning(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
        <button
          type="button"
          onClick={() => {
            if (done) {
              setRemaining(total);
              setRunning(true);
            } else {
              setRunning((r) => !r);
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-500 transition-colors cursor-pointer whitespace-nowrap"
        >
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {done ? 'Restart' : running ? 'Pause' : 'Resume'}
        </button>
      </div>
    </div>
  );
}

export function ActionCard({ action, onNavigate, onToast }: ActionCardProps) {
  const [copied, setCopied] = useState(false);
  const [refineQuery, setRefineQuery] = useState(action.query ?? '');

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onToast?.(`${label} copied`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  if (action.kind === 'timer') {
    return <TimerWidget action={action} />;
  }

  if (action.kind === 'calculator') {
    return (
      <div className="my-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-4 max-w-lg animate-gem-in">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Calculator className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="font-mono text-xs text-slate-500 dark:text-slate-400 truncate">
                {action.expression}
              </div>
              <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                {action.result}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(action.result ?? '', 'Result')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
    );
  }

  if (action.kind === 'note') {
    return (
      <div className="my-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-4 max-w-lg animate-gem-in">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <StickyNote className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Saved to Quick Notes
              </div>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                {action.noteContent || action.subtitle}
              </p>
            </div>
          </div>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('notes')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Open Notes
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  }

  if (action.kind === 'theme') {
    const isLight = action.targetTheme === 'light';
    return (
      <div className="my-2 flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] px-4 py-3 max-w-md animate-gem-in">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
          {isLight ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </div>
        <div className="min-w-0">
          <div className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            {action.title}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">{action.subtitle}</div>
        </div>
      </div>
    );
  }

  if (action.kind === 'navigate' && action.targetView) {
    return (
      <div className="my-2 flex items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] px-4 py-3 max-w-md animate-gem-in">
        <div className="min-w-0">
          <div className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            {action.title}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">{action.subtitle}</div>
        </div>
        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate(action.targetView!)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Go
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    );
  }

  // Launch / Search Action Card
  const baseUrl = action.url ?? '';
  const hasSearchTemplate = Boolean(action.searchTemplate);
  const effectiveUrl =
    hasSearchTemplate && refineQuery.trim()
      ? action.searchTemplate!.replace('{query}', encodeURIComponent(refineQuery.trim()))
      : baseUrl;

  if (!isSafeHttpUrl(effectiveUrl)) {
    return null;
  }

  return (
    <div className="my-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-4 max-w-xl animate-gem-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <ShortcutIcon iconKey={action.iconKey} className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
              {action.title}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span>{action.domain || 'Web link'}</span>
              <span aria-hidden="true">·</span>
              <span>{action.source === 'instant' ? 'Instant command' : 'Action runner'}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleCopy(effectiveUrl, 'Link')}
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Copy destination URL"
            aria-label="Copy destination URL"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
          </button>
          <a
            href={effectiveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap"
          >
            Launch
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {hasSearchTemplate && (
        <div className="mt-3 flex items-center gap-2 border-t border-slate-100 dark:border-slate-800/80 pt-3">
          <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <input
            type="text"
            value={refineQuery}
            onChange={(e) => setRefineQuery(e.target.value)}
            placeholder={`Search inside ${action.domain || 'site'}...`}
            className="w-full bg-transparent text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none"
          />
          {refineQuery.trim() && (
            <a
              href={effectiveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              Search
            </a>
          )}
        </div>
      )}
    </div>
  );
}
