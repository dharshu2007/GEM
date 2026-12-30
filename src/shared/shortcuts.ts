import type { ActionPayload, NavView, ShortcutItem, ThemeMode } from './types.ts';

export const BUILT_IN_SHORTCUTS: ShortcutItem[] = [
  {
    id: 'builtin-youtube',
    trigger: 'youtube',
    aliases: ['yt', 'you tube', 'videos'],
    label: 'YouTube',
    description: 'Watch videos, tutorials, livestreams, and music.',
    category: 'media',
    url: 'https://www.youtube.com',
    searchUrl: 'https://www.youtube.com/results?search_query={query}',
    iconKey: 'play',
    builtIn: true,
    createdAt: 0,
  },
  {
    id: 'builtin-google',
    trigger: 'google',
    aliases: ['search', 'web'],
    label: 'Google Search',
    description: 'Search the live web for articles, answers, and links.',
    category: 'google',
    url: 'https://www.google.com',
    searchUrl: 'https://www.google.com/search?q={query}',
    iconKey: 'search',
    builtIn: true,
    createdAt: 0,
  },
  {
    id: 'builtin-gmail',
    trigger: 'gmail',
    aliases: ['mail', 'email', 'inbox'],
    label: 'Gmail',
    description: 'Open your inbox, drafts, and email search.',
    category: 'google',
    url: 'https://mail.google.com',
    searchUrl: 'https://mail.google.com/mail/u/0/#search/{query}',
    iconKey: 'mail',
    builtIn: true,
    createdAt: 0,
  },
  {
    id: 'builtin-maps',
    trigger: 'maps',
    aliases: ['google maps', 'directions', 'map'],
    label: 'Google Maps',
    description: 'Explore places, directions, and nearby spots.',
    category: 'google',
    url: 'https://maps.google.com',
    searchUrl: 'https://www.google.com/maps/search/{query}',
    iconKey: 'map',
    builtIn: true,
    createdAt: 0,
  },
  {
    id: 'builtin-drive',
    trigger: 'drive',
    aliases: ['google drive', 'files'],
    label: 'Google Drive',
    description: 'Access shared folders, PDFs, and cloud files.',
    category: 'google',
    url: 'https://drive.google.com',
    searchUrl: 'https://drive.google.com/drive/search?q={query}',
    iconKey: 'folder',
    builtIn: true,
    createdAt: 0,
  },
  {
    id: 'builtin-docs',
    trigger: 'docs',
    aliases: ['google docs', 'document', 'documents'],
    label: 'Google Docs',
    description: 'Write and collaborate on documents online.',
    category: 'google',
    url: 'https://docs.google.com',
    iconKey: 'file',
    builtIn: true,
    createdAt: 0,
  },
  {
    id: 'builtin-calendar',
    trigger: 'calendar',
    aliases: ['cal', 'google calendar', 'schedule'],
    label: 'Google Calendar',
    description: 'View upcoming events, meetings, and reminders.',
    category: 'google',
    url: 'https://calendar.google.com',
    iconKey: 'calendar',
    builtIn: true,
    createdAt: 0,
  },
  {
    id: 'builtin-translate',
    trigger: 'translate',
    aliases: ['google translate'],
    label: 'Google Translate',
    description: 'Translate phrases and documents across languages.',
    category: 'google',
    url: 'https://translate.google.com',
    searchUrl: 'https://translate.google.com/?sl=auto&tl=en&text={query}&op=translate',
    iconKey: 'globe',
    builtIn: true,
    createdAt: 0,
  },
  {
    id: 'builtin-github',
    trigger: 'github',
    aliases: ['gh', 'git', 'repos'],
    label: 'GitHub',
    description: 'Browse repositories, pull requests, and open-source code.',
    category: 'dev',
    url: 'https://github.com',
    searchUrl: 'https://github.com/search?q={query}',
    iconKey: 'code',
    builtIn: true,
    createdAt: 0,
  },
  {
    id: 'builtin-mdn',
    trigger: 'mdn',
    aliases: ['mdn docs', 'web docs'],
    label: 'MDN Web Docs',
    description: 'Reference HTML, CSS, JavaScript, and Web APIs.',
    category: 'dev',
    url: 'https://developer.mozilla.org',
    searchUrl: 'https://developer.mozilla.org/en-US/search?q={query}',
    iconKey: 'book',
    builtIn: true,
    createdAt: 0,
  },
  {
    id: 'builtin-stackoverflow',
    trigger: 'stackoverflow',
    aliases: ['so', 'stack overflow'],
    label: 'Stack Overflow',
    description: 'Find community engineering answers and solutions.',
    category: 'dev',
    url: 'https://stackoverflow.com',
    searchUrl: 'https://stackoverflow.com/search?q={query}',
    iconKey: 'terminal',
    builtIn: true,
    createdAt: 0,
  },
  {
    id: 'builtin-spotify',
    trigger: 'spotify',
    aliases: ['music', 'songs'],
    label: 'Spotify',
    description: 'Listen to playlists, albums, and podcasts.',
    category: 'media',
    url: 'https://open.spotify.com',
    searchUrl: 'https://open.spotify.com/search/{query}',
    iconKey: 'music',
    builtIn: true,
    createdAt: 0,
  },
  {
    id: 'builtin-wikipedia',
    trigger: 'wikipedia',
    aliases: ['wiki'],
    label: 'Wikipedia',
    description: 'Look up encyclopedic summaries and references.',
    category: 'media',
    url: 'https://en.wikipedia.org',
    searchUrl: 'https://en.wikipedia.org/wiki/Special:Search?search={query}',
    iconKey: 'book',
    builtIn: true,
    createdAt: 0,
  },
  {
    id: 'builtin-reddit',
    trigger: 'reddit',
    aliases: ['r'],
    label: 'Reddit',
    description: 'Explore community discussions and technology threads.',
    category: 'media',
    url: 'https://www.reddit.com',
    searchUrl: 'https://www.reddit.com/search/?q={query}',
    iconKey: 'message',
    builtIn: true,
    createdAt: 0,
  },
  {
    id: 'builtin-notion',
    trigger: 'notion',
    aliases: ['workspace'],
    label: 'Notion',
    description: 'Open workspaces, project wikis, and task trackers.',
    category: 'work',
    url: 'https://www.notion.so',
    iconKey: 'layers',
    builtIn: true,
    createdAt: 0,
  },
  {
    id: 'builtin-figma',
    trigger: 'figma',
    aliases: ['design'],
    label: 'Figma',
    description: 'Launch collaborative interface design canvases.',
    category: 'work',
    url: 'https://www.figma.com',
    iconKey: 'pen',
    builtIn: true,
    createdAt: 0,
  },
];

export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function extractDomain(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function normalizeUrlInput(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return '';
}

export function resolveShortcutUrl(shortcut: ShortcutItem, query?: string): string {
  const cleanQuery = (query ?? '').trim();
  if (cleanQuery && shortcut.searchUrl) {
    return shortcut.searchUrl.replace('{query}', encodeURIComponent(cleanQuery));
  }
  return shortcut.url;
}

export function findShortcutByName(
  name: string,
  allShortcuts: ShortcutItem[]
): ShortcutItem | undefined {
  const normalized = name.trim().toLowerCase().replace(/^["']|["']$/g, '');
  if (!normalized) return undefined;

  return allShortcuts.find((item) => {
    if (item.trigger.toLowerCase() === normalized) return true;
    if (item.label.toLowerCase() === normalized) return true;
    return item.aliases.some((alias) => alias.toLowerCase() === normalized);
  });
}

// Safe recursive-descent arithmetic evaluator (zero eval / Function)
export function evaluateMathExpression(raw: string): { ok: true; value: number; formatted: string } | { ok: false } {
  // Handle "X% of Y" shorthand
  const percentOfMatch = raw.trim().match(/^(-?\d+(?:\.\d+)?)\s*%\s*of\s*(-?\d+(?:\.\d+)?)$/i);
  if (percentOfMatch) {
    const pct = Number(percentOfMatch[1]);
    const base = Number(percentOfMatch[2]);
    if (Number.isFinite(pct) && Number.isFinite(base)) {
      const value = (pct / 100) * base;
      return { ok: true, value, formatted: formatNumber(value) };
    }
    return { ok: false };
  }

  const sanitized = raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/,/g, '')
    .replace(/\bpi\b/gi, String(Math.PI))
    .replace(/\bsqrt\s*\(/gi, 's(')
    .replace(/\s+/g, '');

  if (!sanitized || !/^[0-9+\-*/^().%s]+$/.test(sanitized)) {
    return { ok: false };
  }

  let pos = 0;

  const peek = () => sanitized[pos];
  const consume = () => sanitized[pos++];

  const parseNumber = (): number | null => {
    const start = pos;
    let seenDot = false;
    while (pos < sanitized.length) {
      const ch = sanitized[pos];
      if (ch >= '0' && ch <= '9') {
        pos++;
      } else if (ch === '.' && !seenDot) {
        seenDot = true;
        pos++;
      } else {
        break;
      }
    }
    if (pos === start) return null;
    const val = Number(sanitized.slice(start, pos));
    if (!Number.isFinite(val)) return null;
    if (peek() === '%') {
      consume();
      return val / 100;
    }
    return val;
  };

  const parsePrimary = (): number | null => {
    const ch = peek();
    if (ch === 's' && sanitized[pos + 1] === '(') {
      pos += 2;
      const inner = parseExpression();
      if (inner === null || peek() !== ')' || inner < 0) return null;
      consume();
      return Math.sqrt(inner);
    }
    if (ch === '(') {
      consume();
      const inner = parseExpression();
      if (inner === null || peek() !== ')') return null;
      consume();
      return inner;
    }
    return parseNumber();
  };

  const parseUnary = (): number | null => {
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    if (peek() === '-') {
      consume();
      const val = parseUnary();
      return val === null ? null : -val;
    }
    return parsePrimary();
  };

  const parsePower = (): number | null => {
    let base = parseUnary();
    if (base === null) return null;
    while (peek() === '^') {
      consume();
      const exp = parseUnary();
      if (exp === null) return null;
      base = Math.pow(base, exp);
      if (!Number.isFinite(base)) return null;
    }
    return base;
  };

  const parseTerm = (): number | null => {
    let left = parsePower();
    if (left === null) return null;
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = consume();
      const right = parsePower();
      if (right === null) return null;
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) return null;
        left /= right;
      } else {
        if (right === 0) return null;
        left %= right;
      }
      if (!Number.isFinite(left)) return null;
    }
    return left;
  };

  const parseExpression = (): number | null => {
    let left = parseTerm();
    if (left === null) return null;
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
      if (!Number.isFinite(left)) return null;
    }
    return left;
  };

  const value = parseExpression();
  if (value === null || pos !== sanitized.length || !Number.isFinite(value)) {
    return { ok: false };
  }

  return { ok: true, value, formatted: formatNumber(value) };
}

function formatNumber(n: number): string {
  const rounded = Math.round(n * 1_000_000) / 1_000_000;
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 6,
  }).format(rounded);
}

export function parseDurationToSeconds(raw: string): number | null {
  const text = raw.toLowerCase().trim();
  if (!text) return null;

  let total = 0;
  let matched = false;
  const regex = /(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes|s|sec|secs|second|seconds)\b/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    matched = true;
    const amount = Number(m[1]);
    const unit = m[2];
    if (unit.startsWith('h')) total += amount * 3600;
    else if (unit.startsWith('m')) total += amount * 60;
    else total += amount;
  }

  if (matched && total > 0 && total <= 86400) {
    return Math.round(total);
  }

  const colonMatch = text.match(/^(\d{1,2}):(\d{2})$/);
  if (colonMatch) {
    const secs = Number(colonMatch[1]) * 60 + Number(colonMatch[2]);
    return secs > 0 && secs <= 86400 ? secs : null;
  }

  return null;
}

export function formatDurationLabel(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const parts: string[] = [];
  if (hrs > 0) parts.push(`${hrs}h`);
  if (mins > 0) parts.push(`${mins}m`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);
  return parts.join(' ');
}

export function makeId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export interface InstantCommandResult {
  action: ActionPayload;
  reply: string;
}

export function parseInstantCommand(
  input: string,
  allShortcuts: ShortcutItem[]
): InstantCommandResult | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();

  // 1. Theme switch commands
  if (/^(switch to |turn on |enable |set |use )?(light mode|light theme)$/.test(lower)) {
    const targetTheme: ThemeMode = 'light';
    return {
      action: {
        id: makeId('act'),
        kind: 'theme',
        title: 'Switched to Light Mode',
        subtitle: 'Workspace appearance updated immediately.',
        targetTheme,
        executedAt: Date.now(),
        source: 'instant',
      },
      reply: 'Switched Gem to light mode.',
    };
  }
  if (/^(switch to |turn on |enable |set |use )?(dark mode|dark theme)$/.test(lower)) {
    const targetTheme: ThemeMode = 'dark';
    return {
      action: {
        id: makeId('act'),
        kind: 'theme',
        title: 'Switched to Dark Mode',
        subtitle: 'Workspace appearance updated immediately.',
        targetTheme,
        executedAt: Date.now(),
        source: 'instant',
      },
      reply: 'Switched Gem to dark mode.',
    };
  }

  // 2. Internal navigation commands
  const navMap: Array<{ pattern: RegExp; view: NavView; label: string }> = [
    { pattern: /^(open |go to |show )?(tech )?(pulse|tech news|updates|latest news)$/, view: 'pulse', label: 'Tech Pulse' },
    { pattern: /^(open |go to |show )?(actions|shortcuts|action runner|commands)$/, view: 'actions', label: 'Actions' },
    { pattern: /^(open |go to |show )?(studio|creation studio|lab)$/, view: 'studio', label: 'Studio' },
    { pattern: /^(open |go to |show )?(notes|my notes|quick notes)$/, view: 'notes', label: 'Notes' },
  ];
  for (const entry of navMap) {
    if (entry.pattern.test(lower)) {
      return {
        action: {
          id: makeId('act'),
          kind: 'navigate',
          title: `Opened ${entry.label}`,
          subtitle: `Navigated directly inside Gem.`,
          targetView: entry.view,
          executedAt: Date.now(),
          source: 'instant',
        },
        reply: `Opening ${entry.label}.`,
      };
    }
  }

  // 3. Timer commands: "timer 5m", "set a 10 minute timer", "countdown 45s"
  const timerPrefixMatch = trimmed.match(/^(?:start|set)?\s*(?:a\s+)?(?:timer|countdown)\s+(?:for\s+)?(.+)$/i);
  const timerReverseMatch = trimmed.match(/^set\s+(?:a\s+)?(\d+(?:\.\d+)?\s*(?:h|hr|hrs|hour|hours|m|min|mins|minute|minutes|s|sec|secs|second|seconds))\s+timer$/i);
  const timerRaw = timerPrefixMatch?.[1] ?? timerReverseMatch?.[1];
  if (timerRaw) {
    const secs = parseDurationToSeconds(timerRaw);
    if (secs) {
      const label = formatDurationLabel(secs);
      return {
        action: {
          id: makeId('act'),
          kind: 'timer',
          title: `${label} Timer`,
          subtitle: 'Live countdown started inside Gem.',
          durationSeconds: secs,
          executedAt: Date.now(),
          source: 'instant',
        },
        reply: `Started a ${label} timer below.`,
      };
    }
  }

  // 4. Quick note command: "note buy milk", "save note: review PR"
  const noteMatch = trimmed.match(/^(?:save\s+|add\s+|take\s+)?(?:a\s+)?note(?::|\s+)(.+)$/i);
  if (noteMatch && noteMatch[1].trim().length > 0) {
    const content = noteMatch[1].trim();
    const shortTitle = content.length > 48 ? `${content.slice(0, 48).trim()}...` : content;
    return {
      action: {
        id: makeId('act'),
        kind: 'note',
        title: 'Saved to Notes',
        subtitle: shortTitle,
        noteId: makeId('note'),
        noteTitle: shortTitle,
        noteContent: content,
        executedAt: Date.now(),
        source: 'instant',
      },
      reply: 'Saved that to your Quick Notes.',
    };
  }

  // 5. Calculator command: "calc 15% of 240", "calculate 12*8", or pure arithmetic expression
  const calcPrefixMatch = trimmed.match(/^(?:calc|calculate|math|eval)\s+(.+)$/i);
  const candidateExpr = calcPrefixMatch?.[1]?.trim() ?? (/^[0-9(\-+][0-9+\-*/^().%\s]*$/.test(trimmed) && /[+\-*/^%]/.test(trimmed) ? trimmed : '');
  if (candidateExpr) {
    const result = evaluateMathExpression(candidateExpr);
    if (result.ok) {
      return {
        action: {
          id: makeId('act'),
          kind: 'calculator',
          title: 'Calculation',
          expression: candidateExpr,
          result: result.formatted,
          executedAt: Date.now(),
          source: 'instant',
        },
        reply: `${candidateExpr} = **${result.formatted}**`,
      };
    }
  }

  // 6. Search platform command: "search youtube for lo-fi", "open youtube and search coding"
  const searchAndOpenMatch = trimmed.match(
    /^(?:open|launch|go to)\s+["']?([a-z0-9\s]+?)["']?\s+(?:and\s+)?(?:search|find|look up)(?:\s+for)?\s+(.+)$/i
  );
  const searchOnMatch = trimmed.match(
    /^(?:search|find|look up)\s+(?:on\s+)?["']?([a-z0-9\s]+?)["']?\s+(?:for|about)\s+(.+)$/i
  );
  const searchForOnMatch = trimmed.match(
    /^(?:search|find|look up)\s+(.+?)\s+(?:on|in)\s+["']?([a-z0-9\s]+?)["']?$/i
  );

  let targetName = '';
  let searchQuery = '';
  if (searchAndOpenMatch) {
    targetName = searchAndOpenMatch[1];
    searchQuery = searchAndOpenMatch[2];
  } else if (searchOnMatch) {
    targetName = searchOnMatch[1];
    searchQuery = searchOnMatch[2];
  } else if (searchForOnMatch) {
    searchQuery = searchForOnMatch[1];
    targetName = searchForOnMatch[2];
  }

  if (targetName && searchQuery) {
    const matched = findShortcutByName(targetName, allShortcuts);
    if (matched) {
      const cleanQuery = searchQuery.trim().replace(/^["']|["']$/g, '');
      const url = resolveShortcutUrl(matched, cleanQuery);
      return {
        action: {
          id: makeId('act'),
          kind: 'search',
          title: `Search ${matched.label}`,
          subtitle: `"${cleanQuery}"`,
          url,
          searchTemplate: matched.searchUrl,
          query: cleanQuery,
          domain: extractDomain(url),
          iconKey: matched.iconKey,
          executedAt: Date.now(),
          source: 'instant',
        },
        reply: `Ready to search **${matched.label}** for "${cleanQuery}". Use the button below to launch it directly.`,
      };
    }
  }

  // 7. Direct open/launch command: "open youtube", "open 'youtube'", "launch example.com"
  const openMatch = trimmed.match(/^(?:open|launch|go to|visit|navigate to)\s+["']?([^"']+?)["']?$/i);
  if (openMatch) {
    const rawTarget = openMatch[1].trim();
    const matched = findShortcutByName(rawTarget, allShortcuts);
    if (matched && isSafeHttpUrl(matched.url)) {
      return {
        action: {
          id: makeId('act'),
          kind: 'launch',
          title: `Open ${matched.label}`,
          subtitle: matched.description,
          url: matched.url,
          searchTemplate: matched.searchUrl,
          domain: extractDomain(matched.url),
          iconKey: matched.iconKey,
          executedAt: Date.now(),
          source: 'instant',
        },
        reply: `Action ready — launch **${matched.label}** directly below.`,
      };
    }

    const maybeUrl = normalizeUrlInput(rawTarget);
    if (maybeUrl && isSafeHttpUrl(maybeUrl)) {
      const domain = extractDomain(maybeUrl);
      return {
        action: {
          id: makeId('act'),
          kind: 'launch',
          title: `Open ${domain}`,
          subtitle: 'Validated external web destination.',
          url: maybeUrl,
          domain,
          iconKey: 'globe',
          executedAt: Date.now(),
          source: 'instant',
        },
        reply: `Action ready — launch **${domain}** directly below.`,
      };
    }
  }

  // 8. Bare shortcut name ("youtube", "yt", "gmail")
  const bareShortcut = findShortcutByName(trimmed, allShortcuts);
  if (bareShortcut && trimmed.split(/\s+/).length <= 2) {
    return {
      action: {
        id: makeId('act'),
        kind: 'launch',
        title: `Open ${bareShortcut.label}`,
        subtitle: bareShortcut.description,
        url: bareShortcut.url,
        searchTemplate: bareShortcut.searchUrl,
        domain: extractDomain(bareShortcut.url),
        iconKey: bareShortcut.iconKey,
        executedAt: Date.now(),
        source: 'instant',
      },
      reply: `Ready to launch **${bareShortcut.label}**. Click below to open it.`,
    };
  }

  return null;
}
