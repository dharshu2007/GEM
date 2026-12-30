import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Command,
  LayoutGrid,
  MessageSquarePlus,
  Moon,
  Newspaper,
  Search,
  Sparkles,
  StickyNote,
  Sun,
  X,
} from 'lucide-react';
import { extractDomain, isSafeHttpUrl, resolveShortcutUrl } from '../shared/shortcuts.ts';
import type { ChatSession, NavView, ShortcutItem, ThemeMode } from '../shared/types.ts';
import { ShortcutIcon } from './ShortcutIcon.tsx';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  shortcuts: ShortcutItem[];
  chats: ChatSession[];
  theme: ThemeMode;
  onNavigate: (view: NavView) => void;
  onNewChat: () => void;
  onSelectChat: (chatId: string) => void;
  onToggleTheme: () => void;
  onRunCommand: (commandText: string) => void;
}

interface PaletteEntry {
  id: string;
  group: string;
  label: string;
  hint: string;
  icon: React.ReactNode;
  href?: string;
  onSelect?: () => void;
}

export function CommandPalette({
  open,
  onClose,
  shortcuts,
  chats,
  theme,
  onNavigate,
  onNewChat,
  onSelectChat,
  onToggleTheme,
  onRunCommand,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const q = query.trim().toLowerCase();
    const list: PaletteEntry[] = [];

    // Direct command option when user types something custom
    if (query.trim()) {
      list.push({
        id: 'run-direct',
        group: 'Run in Gem',
        label: `Execute "${query.trim()}"`,
        hint: 'Command Hub',
        icon: <Command className="h-4 w-4 text-blue-500" />,
        onSelect: () => {
          onRunCommand(query.trim());
          onClose();
        },
      });
    }

    // Core workspace actions
    const navItems: PaletteEntry[] = [
      {
        id: 'act-new-chat',
        group: 'Workspace',
        label: 'New Conversation',
        hint: 'Chat',
        icon: <MessageSquarePlus className="h-4 w-4" />,
        onSelect: () => {
          onNewChat();
          onClose();
        },
      },
      {
        id: 'nav-pulse',
        group: 'Workspace',
        label: 'Tech Pulse',
        hint: 'Live Updates',
        icon: <Newspaper className="h-4 w-4" />,
        onSelect: () => {
          onNavigate('pulse');
          onClose();
        },
      },
      {
        id: 'nav-actions',
        group: 'Workspace',
        label: 'Action Library & Shortcuts',
        hint: 'Manage',
        icon: <LayoutGrid className="h-4 w-4" />,
        onSelect: () => {
          onNavigate('actions');
          onClose();
        },
      },
      {
        id: 'nav-studio',
        group: 'Workspace',
        label: 'Creation Studio',
        hint: 'HTML & SVG',
        icon: <Sparkles className="h-4 w-4" />,
        onSelect: () => {
          onNavigate('studio');
          onClose();
        },
      },
      {
        id: 'nav-notes',
        group: 'Workspace',
        label: 'Quick Notes',
        hint: 'Saved',
        icon: <StickyNote className="h-4 w-4" />,
        onSelect: () => {
          onNavigate('notes');
          onClose();
        },
      },
      {
        id: 'toggle-theme',
        group: 'Workspace',
        label: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        hint: 'Appearance',
        icon: theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />,
        onSelect: () => {
          onToggleTheme();
          onClose();
        },
      },
    ];

    for (const item of navItems) {
      if (!q || item.label.toLowerCase().includes(q) || item.hint.toLowerCase().includes(q)) {
        list.push(item);
      }
    }

    // Shortcuts
    for (const sc of shortcuts) {
      const matches =
        !q ||
        sc.label.toLowerCase().includes(q) ||
        sc.trigger.toLowerCase().includes(q) ||
        sc.aliases.some((a) => a.toLowerCase().includes(q));
      if (matches && isSafeHttpUrl(sc.url)) {
        const href = resolveShortcutUrl(sc);
        list.push({
          id: `sc-${sc.id}`,
          group: 'Quick Launch',
          label: `Open ${sc.label}`,
          hint: extractDomain(href),
          icon: <ShortcutIcon iconKey={sc.iconKey} className="h-4 w-4" />,
          href,
          onSelect: () => onClose(),
        });
      }
    }

    // Recent chats
    for (const chat of chats.slice(0, 8)) {
      if (!q || chat.title.toLowerCase().includes(q)) {
        list.push({
          id: `chat-${chat.id}`,
          group: 'Recent Chats',
          label: chat.title,
          hint: 'Open',
          icon: <MessageSquarePlus className="h-4 w-4 opacity-70" />,
          onSelect: () => {
            onSelectChat(chat.id);
            onClose();
          },
        });
      }
    }

    return list.slice(0, 20);
  }, [query, shortcuts, chats, theme, onNavigate, onNewChat, onSelectChat, onToggleTheme, onRunCommand, onClose]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (entries.length ? (prev + 1) % entries.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (entries.length ? (prev - 1 + entries.length) % entries.length : 0));
      } else if (e.key === 'Enter' && entries[activeIndex]) {
        const entry = entries[activeIndex];
        if (!entry.href && entry.onSelect) {
          e.preventDefault();
          entry.onSelect();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, entries, activeIndex, onClose]);

  if (!open) return null;

  // Group items preserving order
  const grouped: Array<{ group: string; items: Array<PaletteEntry & { flatIdx: number }> }> = [];
  entries.forEach((entry, flatIdx) => {
    const existing = grouped.find((g) => g.group === entry.group);
    if (existing) existing.items.push({ ...entry, flatIdx });
    else grouped.push({ group: entry.group, items: [{ ...entry, flatIdx }] });
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 backdrop-blur-[2px] pt-[12vh] px-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="w-full max-w-xl overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#11161F] shadow-2xl animate-gem-modal"
      >
        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a view, launch YouTube, or run a command..."
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Close palette"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2">
          {grouped.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No matching commands found.
            </div>
          ) : (
            grouped.map((section) => (
              <div key={section.group} className="mb-2 last:mb-0">
                <div className="px-3 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {section.group}
                </div>
                {section.items.map((item) => {
                  const isActive = item.flatIdx === activeIndex;
                  const rowCls = `flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-blue-600/10 text-blue-700 dark:bg-blue-500/15 dark:text-blue-200'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`;

                  if (item.href) {
                    return (
                      <a
                        key={item.id}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={item.onSelect}
                        onMouseEnter={() => setActiveIndex(item.flatIdx)}
                        className={rowCls}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="shrink-0 opacity-80">{item.icon}</span>
                          <span className="truncate font-medium">{item.label}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-400 shrink-0">
                          <span>{item.hint}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </div>
                      </a>
                    );
                  }

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.onSelect}
                      onMouseEnter={() => setActiveIndex(item.flatIdx)}
                      className={rowCls}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="shrink-0 opacity-80">{item.icon}</span>
                        <span className="truncate font-medium">{item.label}</span>
                      </div>
                      <span className="text-xs text-slate-400 shrink-0">{item.hint}</span>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 px-4 py-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>Enter Run</span>
            <span>Esc Close</span>
          </div>
          <span className="font-mono">⌘K</span>
        </div>
      </div>
    </div>
  );
}
