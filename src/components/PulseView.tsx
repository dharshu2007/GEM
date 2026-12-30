import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, RefreshCw } from 'lucide-react';
import { PULSE_BANNER_IMG } from '../lib/assets.ts';
import type { PulseCategory, PulseItem } from '../shared/types.ts';

interface PulseViewProps {
  onDiscuss: (prompt: string) => void;
}

const CATEGORIES: Array<{ id: PulseCategory; label: string }> = [
  { id: 'all', label: 'All Updates' },
  { id: 'ai', label: 'AI Models' },
  { id: 'dev', label: 'Dev & Web' },
  { id: 'hardware', label: 'Hardware' },
  { id: 'science', label: 'Science' },
];

const CATEGORY_LABEL: Record<Exclude<PulseCategory, 'all'>, string> = {
  ai: 'AI Models',
  dev: 'Dev & Web',
  hardware: 'Hardware',
  science: 'Science',
};

export function PulseView({ onDiscuss }: PulseViewProps) {
  const [category, setCategory] = useState<PulseCategory>('all');
  const [cache, setCache] = useState<Partial<Record<PulseCategory, { items: PulseItem[]; fetchedAt: number }>>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const fetchPulse = useCallback(async (target: PulseCategory, force = false) => {
    if (!force && cache[target] && Date.now() - cache[target]!.fetchedAt < 5 * 60_000) {
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/pulse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: target }),
      });
      const data = (await res.json()) as { items?: PulseItem[]; fetchedAt?: number; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not load live updates.');
      }
      setCache((prev) => ({
        ...prev,
        [target]: { items: data.items ?? [], fetchedAt: data.fetchedAt ?? Date.now() },
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch technology updates.');
    } finally {
      setLoading(false);
    }
  }, [cache]);

  useEffect(() => {
    void fetchPulse(category);
  }, [category, fetchPulse]);

  const current = cache[category];
  const items = current?.items ?? [];

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Editorial banner header */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 min-h-[168px] flex items-end">
          {!imgFailed ? (
            <img
              src={PULSE_BANNER_IMG}
              alt="Minimalist glass architectural corridor"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15" />

          <div className="relative z-10 flex w-full flex-col sm:flex-row sm:items-end justify-between gap-4 p-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                Tech Pulse
              </h1>
              <p className="mt-1 max-w-xl text-sm text-slate-200/90 leading-relaxed">
                Live briefings grounded by Google Search so Gem stays aligned with current AI, web, hardware, and science developments.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void fetchPulse(category, true)}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-white/15 backdrop-blur-sm border border-white/25 px-4 py-2 text-xs font-semibold text-white hover:bg-white/25 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Refreshing...' : 'Refresh feed'}
            </button>
          </div>
        </div>

        {/* Filter bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-[#11161F] p-1 border border-slate-200 dark:border-slate-800">
            {CATEGORIES.map((cat) => {
              const active = cat.id === category;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm dark:shadow-none'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {current?.fetchedAt && (
            <div className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Updated {new Date(current.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
          )}
        </div>

        {/* Error banner */}
        {error && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void fetchPulse(category, true)}
              className="rounded-lg border border-red-500/30 px-3 py-1.5 text-xs font-medium hover:bg-red-500/10 cursor-pointer whitespace-nowrap shrink-0"
            >
              Try again
            </button>
          </div>
        )}

        {/* Loading skeletons */}
        {loading && items.length === 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5 space-y-3"
              >
                <div className="h-3 w-32 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
                <div className="h-5 w-full rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
                <div className="h-4 w-5/6 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
                <div className="h-4 w-4/6 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
                <div className="pt-3 h-4 w-28 rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
              </div>
            ))}
          </div>
        )}

        {/* Populated Story Grid */}
        {items.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item) => (
              <article
                key={item.id}
                className="flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors animate-gem-in"
              >
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-blue-600 dark:text-blue-400">
                    {CATEGORY_LABEL[item.category]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{item.publishedLabel}</span>
                </div>

                <h2 className="mt-2 font-display text-base font-semibold leading-snug text-slate-900 dark:text-white">
                  {item.title}
                </h2>

                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.summary}
                </p>

                {item.takeaway && (
                  <p className="mt-3 border-t border-slate-100 dark:border-slate-800/80 pt-3 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">Why it matters: </span>
                    {item.takeaway}
                  </p>
                )}

                <div className="mt-auto pt-4 flex items-center justify-between gap-2">
                  {item.sourceUrl ? (
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white truncate max-w-[160px]"
                    >
                      <span className="truncate">{item.sourceName}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  ) : (
                    <span className="text-xs text-slate-500">{item.sourceName}</span>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      onDiscuss(
                        `Explain this recent tech update in depth and how it impacts developers and everyday users: "${item.title}" (${item.sourceUrl || item.sourceName})`
                      )
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Ask Gem
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
