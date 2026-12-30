import { useRef, useState } from 'react';
import {
  Download,
  LayoutGrid,
  MessageSquare,
  MessageSquarePlus,
  Newspaper,
  Sparkles,
  StickyNote,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ChatSession, NavView } from '../shared/types.ts';

interface SidebarProps {
  open: boolean;
  onCloseMobile: () => void;
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  chats: ChatSession[];
  activeChatId: string | null;
  onSelectChat: (chatId: string) => void;
  onNewChat: () => void;
  onDeleteChat: (chatId: string) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  noteCount: number;
}

const NAV_ITEMS: Array<{ id: NavView; label: string; icon: typeof MessageSquare }> = [
  { id: 'chat', label: 'Command Hub', icon: MessageSquare },
  { id: 'pulse', label: 'Tech Pulse', icon: Newspaper },
  { id: 'actions', label: 'Actions', icon: LayoutGrid },
  { id: 'studio', label: 'Studio', icon: Sparkles },
  { id: 'notes', label: 'Notes', icon: StickyNote },
];

export function Sidebar({
  open,
  onCloseMobile,
  activeView,
  onSelectView,
  chats,
  activeChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onExportBackup,
  onImportBackup,
  noteCount,
}: SidebarProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatTime = (ts: number) => {
    const diff = Date.now() - ts;
    if (diff < 60_000) return 'Now';
    if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
    if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h`;
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-100/80 dark:bg-[#0D1118] border-r border-slate-200 dark:border-slate-800/90 text-slate-800 dark:text-slate-200">
      {/* Brand header */}
      <div className="flex h-14 items-center justify-between px-4 border-b border-slate-200/80 dark:border-slate-800/70">
        <button
          type="button"
          onClick={() => {
            onSelectView('chat');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 dark:bg-blue-600 text-white font-display text-sm font-bold">
            G
          </span>
          <span className="font-display text-base font-semibold tracking-tight text-slate-900 dark:text-white">
            Gem
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden rounded-md p-1.5 text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* New Chat CTA */}
      <div className="p-3">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-500 transition-colors cursor-pointer whitespace-nowrap"
        >
          <MessageSquarePlus className="h-4 w-4" />
          New Chat
        </button>
      </div>

      {/* Primary Nav */}
      <nav aria-label="Workspace navigation" className="px-2.5 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-white dark:bg-[#161D29] text-slate-900 dark:text-white shadow-sm dark:shadow-none border border-slate-200/90 dark:border-slate-700/70'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className={`h-4 w-4 ${active ? 'text-blue-600 dark:text-blue-400' : ''}`} />
                {item.label}
              </span>
              {item.id === 'notes' && noteCount > 0 && (
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {noteCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Recent Chats */}
      <div className="mt-5 flex-1 min-h-0 flex flex-col px-2.5">
        <div className="px-3 pb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          Recent conversations
        </div>

        <div className="flex-1 overflow-y-auto space-y-0.5 pr-1">
          {chats.length === 0 ? (
            <div className="px-3 py-4 text-xs text-slate-500 dark:text-slate-500 leading-relaxed">
              Your conversations appear here and save automatically in this browser.
            </div>
          ) : (
            chats.map((chat) => {
              const active = activeView === 'chat' && chat.id === activeChatId;
              const isConfirming = confirmDeleteId === chat.id;
              return (
                <div
                  key={chat.id}
                  className={`group flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 transition-colors ${
                    active
                      ? 'bg-slate-200/80 dark:bg-slate-800/80 text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectChat(chat.id);
                      onCloseMobile();
                    }}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="truncate text-[13px] font-medium">{chat.title}</div>
                  </button>

                  {isConfirming ? (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteChat(chat.id);
                        setConfirmDeleteId(null);
                      }}
                      className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline px-1 cursor-pointer whitespace-nowrap"
                    >
                      Delete
                    </button>
                  ) : (
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums group-hover:hidden">
                        {formatTime(chat.updatedAt)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(chat.id)}
                        className="hidden group-hover:inline-flex rounded p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                        aria-label={`Delete ${chat.title}`}
                        title="Delete conversation"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Local storage backup controls */}
      <div className="mt-auto border-t border-slate-200/80 dark:border-slate-800/70 p-3">
        <div className="mb-2 px-1 text-xs text-slate-500 dark:text-slate-400">
          Saved locally in browser
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#11161F] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#11161F] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            Import
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportBackup(file);
              e.target.value = '';
            }}
          />
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 overflow-hidden ${
          open ? 'w-64' : 'w-0'
        }`}
      >
        <div className="w-64 h-full">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
