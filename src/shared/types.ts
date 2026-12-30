export type ThemeMode = 'dark' | 'light';

export type NavView = 'chat' | 'pulse' | 'actions' | 'studio' | 'notes';

export type ModelMode = 'auto' | 'fast' | 'search' | 'deep' | 'code';

export type ShortcutCategory = 'media' | 'google' | 'dev' | 'work' | 'custom';

export type PulseCategory = 'all' | 'ai' | 'dev' | 'hardware' | 'science';

export interface ShortcutItem {
  id: string;
  trigger: string;
  aliases: string[];
  label: string;
  description: string;
  category: ShortcutCategory;
  url: string;
  searchUrl?: string;
  iconKey: string;
  builtIn?: boolean;
  createdAt: number;
}

export interface SourceLink {
  title: string;
  url: string;
  domain?: string;
}

export type ActionKind =
  | 'launch'
  | 'search'
  | 'timer'
  | 'calculator'
  | 'note'
  | 'theme'
  | 'navigate';

export interface ActionPayload {
  id: string;
  kind: ActionKind;
  title: string;
  subtitle?: string;
  url?: string;
  searchTemplate?: string;
  query?: string;
  domain?: string;
  iconKey?: string;
  durationSeconds?: number;
  expression?: string;
  result?: string;
  noteId?: string;
  noteTitle?: string;
  noteContent?: string;
  targetTheme?: ThemeMode;
  targetView?: NavView;
  executedAt: number;
  source: 'instant' | 'model';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  mode?: ModelMode;
  modelLabel?: string;
  thoughtSummary?: string;
  sources?: SourceLink[];
  actions?: ActionPayload[];
  isError?: boolean;
  isStreaming?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  mode: ModelMode;
  lastInteractionId?: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export interface QuickNote {
  id: string;
  title: string;
  content: string;
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface PulseItem {
  id: string;
  title: string;
  summary: string;
  category: Exclude<PulseCategory, 'all'>;
  publishedLabel: string;
  sourceName: string;
  sourceUrl: string;
  takeaway: string;
  sources?: SourceLink[];
}

export interface StudioArtifact {
  id: string;
  title: string;
  prompt: string;
  kind: 'html' | 'svg';
  summary: string;
  code: string;
  createdAt: number;
}

export interface UserPreferences {
  theme: ThemeMode;
  defaultMode: ModelMode;
  sidebarOpen: boolean;
}

export interface GemBackupData {
  version: 1;
  exportedAt: number;
  preferences: UserPreferences;
  chats: ChatSession[];
  shortcuts: ShortcutItem[];
  notes: QuickNote[];
  studioArtifacts: StudioArtifact[];
}

export const MODEL_MODES: Array<{
  id: ModelMode;
  label: string;
  shortLabel: string;
  description: string;
  modelName: string;
}> = [
  {
    id: 'auto',
    label: 'Auto',
    shortLabel: 'Auto',
    description: 'Smart routing with search & action tools',
    modelName: 'Gemini Helium',
  },
  {
    id: 'fast',
    label: 'Fast',
    shortLabel: 'Fast',
    description: 'Lightweight instant replies and quick edits',
    modelName: 'Gemini 3.5 Flash Lite',
  },
  {
    id: 'search',
    label: 'Web Search',
    shortLabel: 'Search',
    description: 'Live Google Search grounding & citations',
    modelName: 'Gemini Helium · Live Web',
  },
  {
    id: 'deep',
    label: 'Deep Think',
    shortLabel: 'Deep',
    description: 'Extended reasoning for complex problems',
    modelName: 'Gemini Helium · High Thinking',
  },
  {
    id: 'code',
    label: 'Code',
    shortLabel: 'Code',
    description: 'Architecture, debugging & technical writing',
    modelName: 'Gemini Helium · Code',
  },
];
