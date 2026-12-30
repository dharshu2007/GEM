import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  ExternalLink,
  Globe,
  RotateCcw,
  Square,
  Timer,
  Code2,
  Play,
} from 'lucide-react';
import { GEM_PRISM_IMG } from '../lib/assets.ts';
import {
  MODEL_MODES,
  type ChatMessage,
  type ChatSession,
  type ModelMode,
  type NavView,
} from '../shared/types.ts';
import { ActionCard } from './ActionCard.tsx';
import { MarkdownContent } from './MarkdownContent.tsx';

interface ChatViewProps {
  session: ChatSession | null;
  mode: ModelMode;
  onChangeMode: (mode: ModelMode) => void;
  isStreaming: boolean;
  onSend: (text: string, overrideMode?: ModelMode) => void;
  onStop: () => void;
  onRegenerate: () => void;
  onNavigate: (view: NavView) => void;
  onToast: (msg: string) => void;
  draftPrompt: string;
  onClearDraft: () => void;
}

const STARTER_PROMPTS: Array<{
  title: string;
  subtitle: string;
  prompt: string;
  mode: ModelMode;
  icon: typeof Play;
}> = [
  {
    title: 'Open YouTube',
    subtitle: 'Run direct action commands',
    prompt: 'open youtube',
    mode: 'auto',
    icon: Play,
  },
  {
    title: 'Latest AI updates',
    subtitle: 'Search live web with sources',
    prompt: 'What are the most important AI and developer tool releases right now?',
    mode: 'search',
    icon: Globe,
  },
  {
    title: 'Start a focus timer',
    subtitle: 'Built-in workspace utilities',
    prompt: 'timer 25m',
    mode: 'auto',
    icon: Timer,
  },
  {
    title: 'Architect a feature',
    subtitle: 'Code & system explanations',
    prompt: 'Design a clean TypeScript rate-limiter utility with sliding window logic.',
    mode: 'code',
    icon: Code2,
  },
];

export function ChatView({
  session,
  mode,
  onChangeMode,
  isStreaming,
  onSend,
  onStop,
  onRegenerate,
  onNavigate,
  onToast,
  draftPrompt,
  onClearDraft,
}: ChatViewProps) {
  const [input, setInput] = useState('');
  const [expandedThoughts, setExpandedThoughts] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const modeMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (draftPrompt) {
      setInput(draftPrompt);
      onClearDraft();
      setTimeout(() => textareaRef.current?.focus(), 20);
    }
  }, [draftPrompt, onClearDraft]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [session?.messages.length, isStreaming]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  useEffect(() => {
    if (!modeMenuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (modeMenuRef.current && !modeMenuRef.current.contains(e.target as Node)) {
        setModeMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleClick);
    return () => window.removeEventListener('mousedown', handleClick);
  }, [modeMenuOpen]);

  const messages = session?.messages ?? [];
  const activeModeObj = MODEL_MODES.find((m) => m.id === mode) ?? MODEL_MODES[0];

  const handleSubmit = () => {
    const text = input.trim();
    if (!text || isStreaming) return;
    setInput('');
    onSend(text);
  };

  const handleCopyMessage = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      onToast('Response copied');
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  const composer = (
    <div className="w-full max-w-3xl mx-auto">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#11161F] focus-within:border-blue-500/70 dark:focus-within:border-blue-500/70 transition-colors shadow-sm dark:shadow-none">
        <textarea
          ref={textareaRef}
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit();
            }
          }}
          placeholder='Ask anything, search live tech news, or command "open youtube"...'
          className="w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none max-h-44"
        />

        <div className="flex items-center justify-between gap-2 px-3 pb-2.5 pt-1">
          {/* Model Mode Selector */}
          <div className="relative" ref={modeMenuRef}>
            <button
              type="button"
              onClick={() => setModeMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{activeModeObj.label}</span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {modeMenuOpen && (
              <div className="absolute bottom-full left-0 mb-2 w-72 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131924] p-1.5 shadow-xl z-30 animate-gem-modal">
                {MODEL_MODES.map((m) => {
                  const selected = m.id === mode;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onChangeMode(m.id);
                        setModeMenuOpen(false);
                      }}
                      className={`flex w-full flex-col items-start rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-blue-600/10 text-blue-700 dark:bg-blue-500/15 dark:text-blue-200'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2 text-xs font-semibold">
                        <span>{m.label}</span>
                        <span className="font-normal text-slate-500 dark:text-slate-400">
                          {m.shortLabel === m.label ? '' : ''}
                        </span>
                      </div>
                      <span className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {m.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline text-[11px] text-slate-400 dark:text-slate-500 whitespace-nowrap">
              {activeModeObj.modelName}
            </span>

            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity cursor-pointer"
                title="Stop generating"
                aria-label="Stop generating"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!input.trim()}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white hover:bg-blue-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 transition-colors cursor-pointer disabled:cursor-not-allowed"
                title="Send message"
                aria-label="Send message"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-center gap-3 text-[11px] text-slate-500 dark:text-slate-500">
        <span>Try: open youtube</span>
        <span aria-hidden="true">·</span>
        <span>calc 18% of 240</span>
        <span aria-hidden="true">·</span>
        <span>note finish slides</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono">⌘K</span>
      </div>
    </div>
  );

  // Zero-State Welcome
  if (messages.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-4 py-10 sm:px-8 overflow-y-auto">
        <div className="w-full max-w-3xl mx-auto flex flex-col items-center text-center animate-gem-in">
          <div className="mb-6 h-16 w-16 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900">
            {!imgFailed ? (
              <img
                src={GEM_PRISM_IMG}
                alt="Gem obsidian glass prism emblem"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 to-blue-900 font-display text-2xl font-bold text-white">
                G
              </div>
            )}
          </div>

          <h1
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-white"
            style={{ textWrap: 'balance' }}
          >
            What can Gem help you run today?
          </h1>
          <p className="mt-2.5 max-w-xl text-[15px] text-slate-600 dark:text-slate-400 leading-relaxed">
            One unified command hub for live web research, reasoning, coding, and direct actions like launching YouTube or starting a timer.
          </p>

          <div className="mt-8 w-full text-left">{composer}</div>

          <div className="mt-8 grid w-full grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-left">
            {STARTER_PROMPTS.map((starter) => {
              const Icon = starter.icon;
              return (
                <button
                  key={starter.title}
                  type="button"
                  onClick={() => onSend(starter.prompt, starter.mode)}
                  className="group flex flex-col items-start rounded-xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#11161F] p-4 text-left hover:border-blue-500/50 dark:hover:border-blue-500/40 transition-colors cursor-pointer"
                >
                  <Icon className="h-4 w-4 text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
                  <div className="mt-3 font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {starter.title}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 leading-snug">
                    {starter.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Active Conversation Thread
  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 pt-6 pb-8">
        <div className="max-w-3xl mx-auto space-y-6">
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const isLastAssistant = !isUser && idx === messages.length - 1;
            const thoughtOpen = Boolean(expandedThoughts[msg.id]);

            if (isUser) {
              return (
                <div key={msg.id} className="flex justify-end animate-gem-in">
                  <div className="max-w-[85%] rounded-2xl bg-slate-900 dark:bg-blue-600 px-4 py-2.5 text-[15px] text-white leading-relaxed whitespace-pre-wrap">
                    {msg.content}
                  </div>
                </div>
              );
            }

            return (
              <div key={msg.id} className="flex items-start gap-3.5 animate-gem-in">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-200 dark:bg-slate-800 font-display text-xs font-bold text-slate-900 dark:text-white">
                  G
                </div>

                <div className="min-w-0 flex-1">
                  {/* Quiet inline metadata (no pills) */}
                  <div className="mb-1 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Gem</span>
                    {msg.modelLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{msg.modelLabel}</span>
                      </>
                    )}
                    {msg.isStreaming && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-blue-600 dark:text-blue-400">Responding...</span>
                      </>
                    )}
                  </div>

                  {/* Optional collapsible reasoning summary */}
                  {msg.thoughtSummary && (
                    <div className="mb-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedThoughts((prev) => ({ ...prev, [msg.id]: !prev[msg.id] }))
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                      >
                        {thoughtOpen ? (
                          <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                        {thoughtOpen ? 'Hide reasoning summary' : 'View reasoning summary'}
                      </button>
                      {thoughtOpen && (
                        <div className="mt-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#0D1118] px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-wrap">
                          {msg.thoughtSummary}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Built-in Action Runner Cards */}
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="mb-2 space-y-2">
                      {msg.actions.map((action) => (
                        <ActionCard
                          key={action.id}
                          action={action}
                          onNavigate={onNavigate}
                          onToast={onToast}
                        />
                      ))}
                    </div>
                  )}

                  {/* Main Markdown content or Error */}
                  {msg.isError ? (
                    <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
                      {msg.content}
                    </div>
                  ) : msg.content ? (
                    <MarkdownContent content={msg.content} />
                  ) : msg.isStreaming ? (
                    <div className="py-2 text-sm text-slate-500 dark:text-slate-400">
                      Thinking...
                    </div>
                  ) : null}

                  {/* Live Web Grounding Sources (unboxed editorial links) */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-4 border-t border-slate-200/80 dark:border-slate-800/80 pt-3">
                      <div className="mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                        Sources
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-2">
                        {msg.sources.map((src) => (
                          <a
                            key={src.url}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline max-w-xs truncate"
                          >
                            <span className="truncate">{src.title}</span>
                            <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action row */}
                  {!msg.isStreaming && msg.content && (
                    <div className="mt-2.5 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg)}
                        className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedId === msg.id ? 'Copied' : 'Copy'}
                      </button>

                      {isLastAssistant && (
                        <button
                          type="button"
                          onClick={onRegenerate}
                          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Retry
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={endRef} />
        </div>
      </div>

      {/* Bottom pinned composer */}
      <div className="shrink-0 border-t border-slate-200/80 dark:border-slate-800/80 bg-slate-50/90 dark:bg-[#090C10]/90 backdrop-blur-sm px-4 sm:px-8 py-3.5">
        {composer}
      </div>
    </div>
  );
}
