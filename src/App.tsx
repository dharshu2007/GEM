import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Moon,
  PanelLeft,
  Search,
  Sun,
} from 'lucide-react';
import { ActionsView } from './components/ActionsView.tsx';
import { ChatView } from './components/ChatView.tsx';
import { CommandPalette } from './components/CommandPalette.tsx';
import { NotesView } from './components/NotesView.tsx';
import { PulseView } from './components/PulseView.tsx';
import { Sidebar } from './components/Sidebar.tsx';
import { StudioView } from './components/StudioView.tsx';
import {
  buildBackupJson,
  loadChats,
  loadCustomShortcuts,
  loadNotes,
  loadPreferences,
  loadStudioArtifacts,
  parseBackupJson,
  saveChats,
  saveCustomShortcuts,
  saveNotes,
  savePreferences,
  saveStudioArtifacts,
} from './lib/storage.ts';
import {
  BUILT_IN_SHORTCUTS,
  makeId,
  parseInstantCommand,
} from './shared/shortcuts.ts';
import type {
  ActionPayload,
  ChatMessage,
  ChatSession,
  ModelMode,
  NavView,
  QuickNote,
  ShortcutItem,
  SourceLink,
  StudioArtifact,
  ThemeMode,
  UserPreferences,
} from './shared/types.ts';

const VIEW_TITLES: Record<NavView, string> = {
  chat: 'Command Hub',
  pulse: 'Tech Pulse',
  actions: 'Actions',
  studio: 'Studio',
  notes: 'Notes',
};

function makeChatTitle(text: string): string {
  const clean = text.trim().replace(/\s+/g, ' ');
  return clean.length > 42 ? `${clean.slice(0, 42).trim()}...` : clean;
}

export default function App() {
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());
  const [chats, setChats] = useState<ChatSession[]>(() => loadChats());
  const [customShortcuts, setCustomShortcuts] = useState<ShortcutItem[]>(() => loadCustomShortcuts());
  const [notes, setNotes] = useState<QuickNote[]>(() => loadNotes());
  const [studioArtifacts, setStudioArtifacts] = useState<StudioArtifact[]>(() => loadStudioArtifacts());

  const [activeView, setActiveView] = useState<NavView>('chat');
  const [activeChatId, setActiveChatId] = useState<string | null>(() => loadChats()[0]?.id ?? null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [draftPrompt, setDraftPrompt] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Sync theme class on <html>
  useEffect(() => {
    if (preferences.theme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
    savePreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    saveChats(chats);
  }, [chats]);

  useEffect(() => {
    saveCustomShortcuts(customShortcuts);
  }, [customShortcuts]);

  useEffect(() => {
    saveNotes(notes);
  }, [notes]);

  useEffect(() => {
    saveStudioArtifacts(studioArtifacts);
  }, [studioArtifacts]);

  // Global Cmd/Ctrl + K shortcut
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const allShortcuts = useMemo(
    () => [...BUILT_IN_SHORTCUTS, ...customShortcuts],
    [customShortcuts]
  );

  const activeSession = useMemo(
    () => chats.find((c) => c.id === activeChatId) ?? null,
    [chats, activeChatId]
  );

  const setTheme = useCallback((theme: ThemeMode) => {
    setPreferences((prev) => ({ ...prev, theme }));
  }, []);

  const toggleTheme = useCallback(() => {
    setPreferences((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const handleActionSideEffects = useCallback(
    (action: ActionPayload) => {
      if (action.kind === 'note' && action.noteContent) {
        const note: QuickNote = {
          id: action.noteId || makeId('note'),
          title: action.noteTitle || 'Quick note',
          content: action.noteContent,
          pinned: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        setNotes((prev) => [note, ...prev]);
        showToast('Note saved');
      } else if (action.kind === 'theme' && action.targetTheme) {
        setTheme(action.targetTheme);
        showToast(`Switched to ${action.targetTheme} mode`);
      } else if (action.kind === 'navigate' && action.targetView) {
        setActiveView(action.targetView);
      }
    },
    [setTheme, showToast]
  );

  const handleStopStreaming = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setChats((prev) =>
      prev.map((chat) => ({
        ...chat,
        messages: chat.messages.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m)),
      }))
    );
  }, []);

  const handleNewChat = useCallback(() => {
    handleStopStreaming();
    setActiveChatId(null);
    setActiveView('chat');
  }, [handleStopStreaming]);

  const sendMessage = useCallback(
    async (rawText: string, overrideMode?: ModelMode, targetChatId?: string | null) => {
      const text = rawText.trim();
      if (!text) return;

      const selectedMode = overrideMode ?? preferences.defaultMode;
      const now = Date.now();

      // Determine or create session
      let sessionId = targetChatId ?? activeChatId;
      let previousInteractionId: string | undefined;

      if (sessionId) {
        const existing = chats.find((c) => c.id === sessionId);
        previousInteractionId = existing?.lastInteractionId;
      }

      if (!sessionId) {
        sessionId = makeId('chat');
        const newSession: ChatSession = {
          id: sessionId,
          title: makeChatTitle(text),
          mode: selectedMode,
          messages: [],
          createdAt: now,
          updatedAt: now,
        };
        setChats((prev) => [newSession, ...prev]);
        setActiveChatId(sessionId);
      }

      setActiveView('chat');

      const userMsg: ChatMessage = {
        id: makeId('msg'),
        role: 'user',
        content: text,
        createdAt: now,
      };

      // Check instant fast-path Action Runner first
      const instant = parseInstantCommand(text, allShortcuts);
      if (instant) {
        const assistantMsg: ChatMessage = {
          id: makeId('msg'),
          role: 'assistant',
          content: instant.reply,
          createdAt: now + 1,
          mode: selectedMode,
          modelLabel: 'Action Runner',
          actions: [instant.action],
        };

        setChats((prev) =>
          prev.map((chat) =>
            chat.id === sessionId
              ? {
                  ...chat,
                  updatedAt: Date.now(),
                  messages: [...chat.messages, userMsg, assistantMsg],
                }
              : chat
          )
        );

        handleActionSideEffects(instant.action);
        return;
      }

      // Stream from Gemini server route
      const assistantId = makeId('msg');
      const placeholderAssistant: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        createdAt: now + 1,
        mode: selectedMode,
        modelLabel: selectedMode === 'fast' ? 'Gemini 3.5 Flash Lite' : 'Gemini Helium',
        isStreaming: true,
        actions: [],
        sources: [],
      };

      setChats((prev) =>
        prev.map((chat) =>
          chat.id === sessionId
            ? {
                ...chat,
                mode: selectedMode,
                updatedAt: Date.now(),
                messages: [...chat.messages, userMsg, placeholderAssistant],
              }
            : chat
        )
      );

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsStreaming(true);

      const updateAssistant = (updater: (msg: ChatMessage) => ChatMessage) => {
        setChats((prev) =>
          prev.map((chat) =>
            chat.id === sessionId
              ? {
                  ...chat,
                  updatedAt: Date.now(),
                  messages: chat.messages.map((m) => (m.id === assistantId ? updater(m) : m)),
                }
              : chat
          )
        );
      };

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            prompt: text,
            mode: selectedMode,
            previousInteractionId,
            customShortcuts,
          }),
        });

        if (!res.ok || !res.body) {
          const errJson = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errJson.error || `Request failed (${res.status})`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const frames = buffer.split('\n\n');
          buffer = frames.pop() ?? '';

          for (const frame of frames) {
            const lines = frame.split('\n');
            let eventName = 'message';
            let dataRaw = '';
            for (const line of lines) {
              if (line.startsWith('event:')) eventName = line.slice(6).trim();
              else if (line.startsWith('data:')) dataRaw += line.slice(5).trim();
            }
            if (!dataRaw) continue;

            let payload: Record<string, unknown>;
            try {
              payload = JSON.parse(dataRaw) as Record<string, unknown>;
            } catch {
              continue;
            }

            if (eventName === 'meta' && typeof payload.modelLabel === 'string') {
              const label = payload.modelLabel;
              updateAssistant((m) => ({ ...m, modelLabel: label }));
            } else if (eventName === 'delta' && typeof payload.text === 'string') {
              const chunk = payload.text;
              updateAssistant((m) => ({ ...m, content: m.content + chunk }));
            } else if (eventName === 'thought' && typeof payload.summary === 'string') {
              const summary = payload.summary;
              updateAssistant((m) => ({ ...m, thoughtSummary: summary }));
            } else if (eventName === 'sources' && Array.isArray(payload.sources)) {
              const srcs = payload.sources as SourceLink[];
              updateAssistant((m) => ({ ...m, sources: srcs }));
            } else if (eventName === 'action' && payload.action && typeof payload.action === 'object') {
              const action = payload.action as ActionPayload;
              updateAssistant((m) => ({
                ...m,
                actions: [...(m.actions ?? []), action],
              }));
              handleActionSideEffects(action);
            } else if (eventName === 'done') {
              const interactionId =
                typeof payload.interactionId === 'string' ? payload.interactionId : undefined;
              setChats((prev) =>
                prev.map((chat) =>
                  chat.id === sessionId
                    ? {
                        ...chat,
                        lastInteractionId: interactionId ?? chat.lastInteractionId,
                        messages: chat.messages.map((m) =>
                          m.id === assistantId ? { ...m, isStreaming: false } : m
                        ),
                      }
                    : chat
                )
              );
            } else if (eventName === 'error') {
              const errMsg =
                typeof payload.message === 'string' ? payload.message : 'Something went wrong.';
              updateAssistant((m) => ({
                ...m,
                content: errMsg,
                isError: true,
                isStreaming: false,
              }));
            }
          }
        }

        // Ensure streaming flag cleared
        updateAssistant((m) => ({ ...m, isStreaming: false }));
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          updateAssistant((m) => ({
            ...m,
            content: m.content || 'Generation stopped.',
            isStreaming: false,
          }));
        } else {
          updateAssistant((m) => ({
            ...m,
            content: err instanceof Error ? err.message : 'Unable to reach Gemini right now.',
            isError: true,
            isStreaming: false,
          }));
        }
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [activeChatId, allShortcuts, chats, customShortcuts, handleActionSideEffects, preferences.defaultMode]
  );

  const handleRegenerate = useCallback(() => {
    if (!activeSession || isStreaming) return;
    const lastUser = [...activeSession.messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;

    // Remove the trailing assistant message and resend the last user message
    setChats((prev) =>
      prev.map((chat) =>
        chat.id === activeSession.id
          ? {
              ...chat,
              messages: chat.messages.slice(0, -1),
            }
          : chat
      )
    );
    void sendMessage(lastUser.content, activeSession.mode, activeSession.id);
  }, [activeSession, isStreaming, sendMessage]);

  const handleDiscussInChat = useCallback(
    (prompt: string) => {
      setActiveChatId(null);
      setActiveView('chat');
      void sendMessage(prompt, 'search', null);
    },
    [sendMessage]
  );

  const handleRunCommand = useCallback(
    (cmd: string) => {
      void sendMessage(cmd, preferences.defaultMode, activeChatId);
    },
    [activeChatId, preferences.defaultMode, sendMessage]
  );

  const handleExportBackup = useCallback(() => {
    const json = buildBackupJson({
      version: 1,
      exportedAt: Date.now(),
      preferences,
      chats,
      shortcuts: customShortcuts,
      notes,
      studioArtifacts,
    });
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gem-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup exported');
  }, [chats, customShortcuts, notes, preferences, showToast, studioArtifacts]);

  const handleImportBackup = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const data = parseBackupJson(text);
        if (!data) {
          showToast('Invalid backup file');
          return;
        }
        setPreferences(data.preferences);
        setChats(data.chats);
        setCustomShortcuts(data.shortcuts);
        setNotes(data.notes);
        setStudioArtifacts(data.studioArtifacts);
        setActiveChatId(data.chats[0]?.id ?? null);
        showToast('Backup restored');
      } catch {
        showToast('Could not read backup file');
      }
    },
    [showToast]
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 text-slate-900 dark:bg-[#090C10] dark:text-slate-100">
      <Sidebar
        open={preferences.sidebarOpen}
        onCloseMobile={() => {
          if (window.innerWidth < 1024) {
            setPreferences((prev) => ({ ...prev, sidebarOpen: false }));
          }
        }}
        activeView={activeView}
        onSelectView={setActiveView}
        chats={chats}
        activeChatId={activeChatId}
        onSelectChat={(id) => {
          handleStopStreaming();
          setActiveChatId(id);
          setActiveView('chat');
        }}
        onNewChat={handleNewChat}
        onDeleteChat={(id) => {
          setChats((prev) => prev.filter((c) => c.id !== id));
          if (activeChatId === id) setActiveChatId(null);
          showToast('Conversation deleted');
        }}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        noteCount={notes.length}
      />

      {/* Main Column */}
      <div className="flex flex-1 min-w-0 flex-col h-full">
        {/* Clean 3-zone Top Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#0B0F17]/80 backdrop-blur-sm px-4 sm:px-6">
          {/* Zone 1: Sidebar toggle + view title */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setPreferences((prev) => ({ ...prev, sidebarOpen: !prev.sidebarOpen }))}
              className="rounded-lg p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
              aria-label="Toggle sidebar"
              title="Toggle sidebar"
            >
              <PanelLeft className="h-4 w-4" />
            </button>
            <span className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate whitespace-nowrap">
              {activeView === 'chat' && activeSession ? activeSession.title : VIEW_TITLES[activeView]}
            </span>
          </div>

          {/* Zone 2: Quick command launcher */}
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="hidden sm:flex items-center justify-between gap-6 w-72 lg:w-80 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#11161F] px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer shrink-0"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span>Run command or search...</span>
            </span>
            <span className="font-mono text-[11px] text-slate-400 shrink-0">⌘K</span>
          </button>

          {/* Zone 3: Theme toggle (single primary utility action) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="sm:hidden rounded-lg p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Open command palette"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center justify-center rounded-lg p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
              aria-label={preferences.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={preferences.theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {preferences.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 min-h-0 overflow-hidden">
          {activeView === 'chat' && (
            <ChatView
              session={activeSession}
              mode={preferences.defaultMode}
              onChangeMode={(mode) => setPreferences((prev) => ({ ...prev, defaultMode: mode }))}
              isStreaming={isStreaming}
              onSend={(text, overrideMode) => void sendMessage(text, overrideMode)}
              onStop={handleStopStreaming}
              onRegenerate={handleRegenerate}
              onNavigate={setActiveView}
              onToast={showToast}
              draftPrompt={draftPrompt}
              onClearDraft={() => setDraftPrompt('')}
            />
          )}

          {activeView === 'pulse' && <PulseView onDiscuss={handleDiscussInChat} />}

          {activeView === 'actions' && (
            <ActionsView
              shortcuts={allShortcuts}
              onAddShortcut={(item) => {
                setCustomShortcuts((prev) => [item, ...prev]);
                showToast(`Added "${item.label}"`);
              }}
              onUpdateShortcut={(item) => {
                setCustomShortcuts((prev) => prev.map((s) => (s.id === item.id ? item : s)));
                showToast(`Updated "${item.label}"`);
              }}
              onDeleteShortcut={(id) => {
                setCustomShortcuts((prev) => prev.filter((s) => s.id !== id));
                showToast('Shortcut deleted');
              }}
              onRunCommand={handleRunCommand}
            />
          )}

          {activeView === 'studio' && (
            <StudioView
              artifacts={studioArtifacts}
              onSaveArtifact={(artifact) =>
                setStudioArtifacts((prev) => [artifact, ...prev.slice(0, 23)])
              }
              onDeleteArtifact={(id) => {
                setStudioArtifacts((prev) => prev.filter((a) => a.id !== id));
                showToast('Creation deleted');
              }}
              onToast={showToast}
            />
          )}

          {activeView === 'notes' && (
            <NotesView
              notes={notes}
              onAddNote={(note) => {
                setNotes((prev) => [note, ...prev]);
                showToast('Note saved');
              }}
              onUpdateNote={(note) => {
                setNotes((prev) => prev.map((n) => (n.id === note.id ? note : n)));
              }}
              onDeleteNote={(id) => {
                setNotes((prev) => prev.filter((n) => n.id !== id));
                showToast('Note deleted');
              }}
              onAskAboutNote={(prompt) => {
                setActiveChatId(null);
                setActiveView('chat');
                setDraftPrompt(prompt);
              }}
            />
          )}
        </main>
      </div>

      {/* Global Command Palette */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        shortcuts={allShortcuts}
        chats={chats}
        theme={preferences.theme}
        onNavigate={setActiveView}
        onNewChat={handleNewChat}
        onSelectChat={(id) => {
          handleStopStreaming();
          setActiveChatId(id);
          setActiveView('chat');
        }}
        onToggleTheme={toggleTheme}
        onRunCommand={handleRunCommand}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-slate-100 px-4 py-2 text-xs font-medium text-white dark:text-slate-900 shadow-lg animate-gem-in"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
