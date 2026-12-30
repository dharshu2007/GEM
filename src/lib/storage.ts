import type {
  ChatSession,
  GemBackupData,
  QuickNote,
  ShortcutItem,
  StudioArtifact,
  UserPreferences,
} from '../shared/types.ts';

const KEYS = {
  preferences: 'gem_preferences_v1',
  chats: 'gem_chats_v1',
  customShortcuts: 'gem_custom_shortcuts_v1',
  notes: 'gem_notes_v1',
  studio: 'gem_studio_v1',
} as const;

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  defaultMode: 'auto',
  sidebarOpen: true,
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadPreferences(): UserPreferences {
  const saved = readJson<Partial<UserPreferences>>(KEYS.preferences, {});
  return {
    theme: saved.theme === 'light' ? 'light' : 'dark',
    defaultMode:
      saved.defaultMode && ['auto', 'fast', 'search', 'deep', 'code'].includes(saved.defaultMode)
        ? saved.defaultMode
        : 'auto',
    sidebarOpen: typeof saved.sidebarOpen === 'boolean' ? saved.sidebarOpen : true,
  };
}

export function savePreferences(prefs: UserPreferences): void {
  writeJson(KEYS.preferences, prefs);
}

export function loadChats(): ChatSession[] {
  const items = readJson<ChatSession[]>(KEYS.chats, []);
  return Array.isArray(items) ? items.slice(0, 60) : [];
}

export function saveChats(chats: ChatSession[]): void {
  // Strip transient streaming flags before saving
  const cleaned = chats.slice(0, 60).map((chat) => ({
    ...chat,
    messages: chat.messages.slice(-80).map((m) => ({
      ...m,
      isStreaming: false,
    })),
  }));
  writeJson(KEYS.chats, cleaned);
}

export function loadCustomShortcuts(): ShortcutItem[] {
  const items = readJson<ShortcutItem[]>(KEYS.customShortcuts, []);
  return Array.isArray(items) ? items.slice(0, 100) : [];
}

export function saveCustomShortcuts(shortcuts: ShortcutItem[]): void {
  writeJson(KEYS.customShortcuts, shortcuts.filter((s) => !s.builtIn).slice(0, 100));
}

export function loadNotes(): QuickNote[] {
  const items = readJson<QuickNote[]>(KEYS.notes, []);
  return Array.isArray(items) ? items.slice(0, 200) : [];
}

export function saveNotes(notes: QuickNote[]): void {
  writeJson(KEYS.notes, notes.slice(0, 200));
}

export function loadStudioArtifacts(): StudioArtifact[] {
  const items = readJson<StudioArtifact[]>(KEYS.studio, []);
  return Array.isArray(items) ? items.slice(0, 24) : [];
}

export function saveStudioArtifacts(artifacts: StudioArtifact[]): void {
  writeJson(KEYS.studio, artifacts.slice(0, 24));
}

export function buildBackupJson(data: GemBackupData): string {
  return JSON.stringify(data, null, 2);
}

export function parseBackupJson(raw: string): GemBackupData | null {
  try {
    const parsed = JSON.parse(raw) as Partial<GemBackupData>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      version: 1,
      exportedAt: typeof parsed.exportedAt === 'number' ? parsed.exportedAt : Date.now(),
      preferences: {
        theme: parsed.preferences?.theme === 'light' ? 'light' : 'dark',
        defaultMode:
          parsed.preferences?.defaultMode &&
          ['auto', 'fast', 'search', 'deep', 'code'].includes(parsed.preferences.defaultMode)
            ? parsed.preferences.defaultMode
            : 'auto',
        sidebarOpen:
          typeof parsed.preferences?.sidebarOpen === 'boolean'
            ? parsed.preferences.sidebarOpen
            : true,
      },
      chats: Array.isArray(parsed.chats) ? parsed.chats : [],
      shortcuts: Array.isArray(parsed.shortcuts) ? parsed.shortcuts : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      studioArtifacts: Array.isArray(parsed.studioArtifacts) ? parsed.studioArtifacts : [],
    };
  } catch {
    return null;
  }
}
