import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  BUILT_IN_SHORTCUTS,
  evaluateMathExpression,
  extractDomain,
  findShortcutByName,
  formatDurationLabel,
  isSafeHttpUrl,
  makeId,
  normalizeUrlInput,
  resolveShortcutUrl,
} from './src/shared/shortcuts.ts';
import type {
  ActionPayload,
  ModelMode,
  NavView,
  PulseCategory,
  PulseItem,
  ShortcutItem,
  SourceLink,
  ThemeMode,
} from './src/shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.use(express.json({ limit: '2mb' }));

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({ apiKey });
}

function getFriendlyApiError(error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error);
  if (/API_KEY_INVALID|PERMISSION_DENIED|403|400.*key/i.test(msg)) {
    return 'Gemini API key is missing or invalid. Check Settings > Secrets in AI Studio.';
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(msg)) {
    return 'Rate limit or quota reached for this request. Please wait a moment and try again.';
  }
  if (/not configured/i.test(msg)) {
    return 'Gemini API key is not configured on the server.';
  }
  return msg || 'An unexpected error occurred while contacting Gemini.';
}

const ACTION_TOOL_DECLARATIONS = [
  {
    type: 'function' as const,
    name: 'open_destination',
    description:
      'Opens a website, app, or shortcut as an instant Action Card when the user asks to open, launch, visit, or go to something like YouTube, Google, Gmail, Maps, GitHub, Spotify, Wikipedia, or a specific URL.',
    parameters: {
      type: 'object',
      properties: {
        target: {
          type: 'string',
          description: 'Site or shortcut name (e.g. "youtube", "gmail", "github") or domain/URL.',
        },
        query: {
          type: 'string',
          description: 'Optional search query to run inside that destination (e.g. "lo-fi beats").',
        },
      },
      required: ['target'],
    },
  },
  {
    type: 'function' as const,
    name: 'start_timer',
    description: 'Starts a live countdown timer widget inside Gem when the user asks for a timer or countdown.',
    parameters: {
      type: 'object',
      properties: {
        seconds: {
          type: 'number',
          description: 'Total timer duration in seconds (between 1 and 86400).',
        },
        label: {
          type: 'string',
          description: 'Optional short label describing what the timer is for.',
        },
      },
      required: ['seconds'],
    },
  },
  {
    type: 'function' as const,
    name: 'calculate_expression',
    description: 'Evaluates an arithmetic expression or percentage calculation and shows a Calculator widget.',
    parameters: {
      type: 'object',
      properties: {
        expression: {
          type: 'string',
          description: 'Clean arithmetic expression (e.g. "(1250 * 0.18) + 40" or "15% of 240").',
        },
      },
      required: ['expression'],
    },
  },
  {
    type: 'function' as const,
    name: 'save_note',
    description: 'Saves a quick note inside Gem when the user says to remember something or take a note.',
    parameters: {
      type: 'object',
      properties: {
        title: {
          type: 'string',
          description: 'Short title for the note.',
        },
        content: {
          type: 'string',
          description: 'Full content of the note.',
        },
      },
      required: ['content'],
    },
  },
  {
    type: 'function' as const,
    name: 'switch_theme',
    description: 'Switches Gem between light mode and dark mode.',
    parameters: {
      type: 'object',
      properties: {
        theme: {
          type: 'string',
          enum: ['dark', 'light'],
          description: 'Target theme mode.',
        },
      },
      required: ['theme'],
    },
  },
  {
    type: 'function' as const,
    name: 'open_view',
    description: 'Navigates to one of Gem’s internal workspace views.',
    parameters: {
      type: 'object',
      properties: {
        view: {
          type: 'string',
          enum: ['chat', 'pulse', 'actions', 'studio', 'notes'],
          description: 'Target internal workspace view.',
        },
      },
      required: ['view'],
    },
  },
];

function getModeConfig(mode: ModelMode): {
  model: string;
  modelLabel: string;
  thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high';
  useSearch: boolean;
  systemHint: string;
} {
  switch (mode) {
    case 'fast':
      return {
        model: 'gemini-3.5-flash-lite',
        modelLabel: 'Gemini 3.5 Flash Lite',
        useSearch: false,
        systemHint:
          'Be crisp, fast, and direct. Give concise answers without unnecessary preamble.',
      };
    case 'search':
      return {
        model: 'gemini-helium',
        modelLabel: 'Gemini Helium · Live Web',
        thinkingLevel: 'low',
        useSearch: true,
        systemHint:
          'Always ground answers with live Google Search when current facts, releases, prices, news, or dates matter. Cite findings naturally and clearly.',
      };
    case 'deep':
      return {
        model: 'gemini-helium',
        modelLabel: 'Gemini Helium · Deep Think',
        thinkingLevel: 'high',
        useSearch: true,
        systemHint:
          'Reason deeply and methodically. Structure complex analyses clearly with headings, concrete trade-offs, and verified web facts when relevant.',
      };
    case 'code':
      return {
        model: 'gemini-helium',
        modelLabel: 'Gemini Helium · Code',
        thinkingLevel: 'medium',
        useSearch: true,
        systemHint:
          'Act as a senior software engineer. Produce clean, modern, complete code with brief explanations of key decisions and edge cases.',
      };
    case 'auto':
    default:
      return {
        model: 'gemini-helium',
        modelLabel: 'Gemini Helium',
        thinkingLevel: 'low',
        useSearch: true,
        systemHint:
          'Adapt naturally to the request—concise for quick questions, thorough for complex topics, grounded via Google Search for modern technology and current events.',
      };
  }
}

function buildSystemInstruction(modeHint: string): string {
  const today = new Date().toISOString().slice(0, 10);
  return [
    `You are Gem, a unified AI command hub combining fast conversation, live Google Search awareness, coding help, and a built-in Action Runner.`,
    `Today's date is ${today}.`,
    `When the user asks to open/launch/visit an app or website (like YouTube, Google, Gmail, Maps, GitHub, Spotify, Wikipedia, etc.), or search inside one, call the open_destination tool directly.`,
    `When the user asks to start a timer, calculate math, save a note, change theme, or open a Gem view (pulse, actions, studio, notes), call the matching built-in tool.`,
    `Do not pretend to be OpenAI/ChatGPT or invent fake model telemetry. Keep formatting clean using standard Markdown with readable paragraphs and concise lists.`,
    modeHint,
  ].join(' ');
}

function extractSourcesFromSteps(steps: unknown[]): SourceLink[] {
  const seen = new Set<string>();
  const sources: SourceLink[] = [];

  const pushSource = (url: unknown, title: unknown) => {
    if (typeof url !== 'string' || !isSafeHttpUrl(url)) return;
    if (seen.has(url)) return;
    seen.add(url);
    const domain = extractDomain(url);
    const cleanTitle = typeof title === 'string' && title.trim() ? title.trim() : domain || url;
    sources.push({ title: cleanTitle, url, domain });
  };

  for (const rawStep of steps) {
    if (!rawStep || typeof rawStep !== 'object') continue;
    const step = rawStep as Record<string, unknown>;

    if (step.type === 'google_search_result' && Array.isArray(step.result)) {
      for (const item of step.result) {
        if (item && typeof item === 'object') {
          const rec = item as Record<string, unknown>;
          pushSource(rec.url ?? rec.uri ?? rec.link, rec.title ?? rec.source);
        }
      }
    }

    if (step.type === 'google_search_result' && step.result && typeof step.result === 'object' && !Array.isArray(step.result)) {
      const rec = step.result as Record<string, unknown>;
      if (Array.isArray(rec.results)) {
        for (const r of rec.results) {
          if (r && typeof r === 'object') {
            const rr = r as Record<string, unknown>;
            pushSource(rr.url ?? rr.uri, rr.title);
          }
        }
      }
      if (Array.isArray(rec.grounding_chunks)) {
        for (const chunk of rec.grounding_chunks) {
          if (chunk && typeof chunk === 'object') {
            const web = (chunk as Record<string, unknown>).web;
            if (web && typeof web === 'object') {
              const w = web as Record<string, unknown>;
              pushSource(w.uri ?? w.url, w.title);
            }
          }
        }
      }
    }

    if (step.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content) {
        if (block && typeof block === 'object') {
          const b = block as Record<string, unknown>;
          if (Array.isArray(b.annotations)) {
            for (const ann of b.annotations) {
              if (ann && typeof ann === 'object') {
                const a = ann as Record<string, unknown>;
                pushSource(a.url ?? a.uri ?? a.source, a.title ?? a.source_title);
              }
            }
          }
        }
      }
    }
  }

  return sources.slice(0, 8);
}

function extractThoughtSummary(steps: unknown[]): string {
  const parts: string[] = [];
  for (const rawStep of steps) {
    if (!rawStep || typeof rawStep !== 'object') continue;
    const step = rawStep as Record<string, unknown>;
    if (step.type === 'thought' && Array.isArray(step.summary)) {
      const text = step.summary
        .filter((c): c is { type: string; text?: string } => Boolean(c && typeof c === 'object'))
        .filter((c) => c.type === 'text' && typeof c.text === 'string')
        .map((c) => c.text ?? '')
        .join('')
        .trim();
      if (text) parts.push(text);
    }
  }
  return parts.join('\n\n');
}

function executeActionToolCall(
  name: string,
  args: Record<string, unknown>,
  allShortcuts: ShortcutItem[]
): { action: ActionPayload | null; toolResult: Record<string, unknown> } {
  if (name === 'open_destination') {
    const rawTarget = String(args.target ?? '').trim();
    const rawQuery = typeof args.query === 'string' ? args.query.trim() : '';
    const matched = findShortcutByName(rawTarget, allShortcuts);

    if (matched) {
      const url = resolveShortcutUrl(matched, rawQuery);
      if (isSafeHttpUrl(url)) {
        const action: ActionPayload = {
          id: makeId('act'),
          kind: rawQuery ? 'search' : 'launch',
          title: rawQuery ? `Search ${matched.label}` : `Open ${matched.label}`,
          subtitle: rawQuery ? `"${rawQuery}"` : matched.description,
          url,
          searchTemplate: matched.searchUrl,
          query: rawQuery || undefined,
          domain: extractDomain(url),
          iconKey: matched.iconKey,
          executedAt: Date.now(),
          source: 'model',
        };
        return {
          action,
          toolResult: { status: 'ready', label: matched.label, url, query: rawQuery || null },
        };
      }
    }

    const normalized = normalizeUrlInput(rawTarget);
    if (normalized && isSafeHttpUrl(normalized)) {
      const domain = extractDomain(normalized);
      const action: ActionPayload = {
        id: makeId('act'),
        kind: 'launch',
        title: `Open ${domain}`,
        subtitle: 'Validated external destination.',
        url: normalized,
        domain,
        iconKey: 'globe',
        executedAt: Date.now(),
        source: 'model',
      };
      return {
        action,
        toolResult: { status: 'ready', label: domain, url: normalized },
      };
    }

    return {
      action: null,
      toolResult: { status: 'unmatched', reason: `Could not resolve a safe URL for "${rawTarget}".` },
    };
  }

  if (name === 'start_timer') {
    const rawSecs = Number(args.seconds);
    if (!Number.isFinite(rawSecs) || rawSecs <= 0 || rawSecs > 86400) {
      return {
        action: null,
        toolResult: { status: 'error', reason: 'Timer duration must be between 1 and 86400 seconds.' },
      };
    }
    const seconds = Math.round(rawSecs);
    const label = typeof args.label === 'string' && args.label.trim() ? args.label.trim() : `${formatDurationLabel(seconds)} Timer`;
    const action: ActionPayload = {
      id: makeId('act'),
      kind: 'timer',
      title: label,
      subtitle: `${formatDurationLabel(seconds)} countdown started inside Gem.`,
      durationSeconds: seconds,
      executedAt: Date.now(),
      source: 'model',
    };
    return { action, toolResult: { status: 'started', seconds, label } };
  }

  if (name === 'calculate_expression') {
    const expr = String(args.expression ?? '').trim();
    const evaluated = evaluateMathExpression(expr);
    if (!evaluated.ok) {
      return { action: null, toolResult: { status: 'error', reason: `Could not evaluate "${expr}".` } };
    }
    const action: ActionPayload = {
      id: makeId('act'),
      kind: 'calculator',
      title: 'Calculation',
      expression: expr,
      result: evaluated.formatted,
      executedAt: Date.now(),
      source: 'model',
    };
    return { action, toolResult: { status: 'ok', expression: expr, result: evaluated.formatted } };
  }

  if (name === 'save_note') {
    const content = String(args.content ?? '').trim();
    if (!content) {
      return { action: null, toolResult: { status: 'error', reason: 'Note content cannot be empty.' } };
    }
    const title =
      typeof args.title === 'string' && args.title.trim()
        ? args.title.trim().slice(0, 80)
        : content.length > 48
          ? `${content.slice(0, 48).trim()}...`
          : content;
    const action: ActionPayload = {
      id: makeId('act'),
      kind: 'note',
      title: 'Saved to Notes',
      subtitle: title,
      noteId: makeId('note'),
      noteTitle: title,
      noteContent: content.slice(0, 4000),
      executedAt: Date.now(),
      source: 'model',
    };
    return { action, toolResult: { status: 'saved', title } };
  }

  if (name === 'switch_theme') {
    const theme: ThemeMode = args.theme === 'light' ? 'light' : 'dark';
    const action: ActionPayload = {
      id: makeId('act'),
      kind: 'theme',
      title: theme === 'light' ? 'Switched to Light Mode' : 'Switched to Dark Mode',
      subtitle: 'Workspace theme updated immediately.',
      targetTheme: theme,
      executedAt: Date.now(),
      source: 'model',
    };
    return { action, toolResult: { status: 'switched', theme } };
  }

  if (name === 'open_view') {
    const validViews: NavView[] = ['chat', 'pulse', 'actions', 'studio', 'notes'];
    const requested = String(args.view ?? 'chat') as NavView;
    const view: NavView = validViews.includes(requested) ? requested : 'chat';
    const labels: Record<NavView, string> = {
      chat: 'Command Hub',
      pulse: 'Tech Pulse',
      actions: 'Actions',
      studio: 'Studio',
      notes: 'Notes',
    };
    const action: ActionPayload = {
      id: makeId('act'),
      kind: 'navigate',
      title: `Opened ${labels[view]}`,
      subtitle: 'Navigated directly inside Gem.',
      targetView: view,
      executedAt: Date.now(),
      source: 'model',
    };
    return { action, toolResult: { status: 'navigated', view } };
  }

  return { action: null, toolResult: { status: 'unknown_tool' } };
}

function sendSse(res: Response, event: string, data: unknown): void {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    configured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: Date.now(),
  });
});

app.post('/api/chat', async (req: Request, res: Response) => {
  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
  const requestedMode = String(req.body?.mode ?? 'auto') as ModelMode;
  const mode: ModelMode = ['auto', 'fast', 'search', 'deep', 'code'].includes(requestedMode)
    ? requestedMode
    : 'auto';
  const previousInteractionId =
    typeof req.body?.previousInteractionId === 'string' && req.body.previousInteractionId.trim()
      ? req.body.previousInteractionId.trim()
      : undefined;
  const customShortcutsRaw = Array.isArray(req.body?.customShortcuts)
    ? (req.body.customShortcuts as ShortcutItem[]).filter(
        (s) => s && typeof s.trigger === 'string' && typeof s.url === 'string' && isSafeHttpUrl(s.url)
      )
    : [];
  const allShortcuts = [...BUILT_IN_SHORTCUTS, ...customShortcutsRaw];

  if (!prompt) {
    res.status(400).json({ error: 'Prompt cannot be empty.' });
    return;
  }

  if (prompt.length > 16000) {
    res.status(400).json({ error: 'Prompt is too long (maximum 16,000 characters).' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  let closed = false;
  req.on('close', () => {
    closed = true;
  });

  const config = getModeConfig(mode);
  const systemInstruction = buildSystemInstruction(config.systemHint);

  const tools = config.useSearch
    ? [{ type: 'google_search' as const }, { type: 'url_context' as const }, ...ACTION_TOOL_DECLARATIONS]
    : [...ACTION_TOOL_DECLARATIONS];

  sendSse(res, 'meta', { modelLabel: config.modelLabel, mode });

  try {
    const ai = getAiClient();

    const basePayload: Record<string, unknown> = {
      model: config.model,
      input: prompt,
      system_instruction: systemInstruction,
      tools,
      stream: true,
    };

    if (previousInteractionId) {
      basePayload.previous_interaction_id = previousInteractionId;
    }

    if (config.thinkingLevel) {
      basePayload.generation_config = { thinking_level: config.thinkingLevel };
    }

    const stream = await ai.interactions.create(basePayload as unknown as Parameters<typeof ai.interactions.create>[0]);

    let completedInteraction: { id?: string; steps?: unknown[] } | null = null;
    let emittedText = '';

    for await (const event of stream as AsyncIterable<Record<string, unknown>>) {
      if (closed) break;
      const eventType = String(event.event_type ?? '');

      if (eventType === 'step.delta') {
        const delta = event.delta as Record<string, unknown> | undefined;
        if (delta?.type === 'text' && typeof delta.text === 'string') {
          emittedText += delta.text;
          sendSse(res, 'delta', { text: delta.text });
        }
      } else if (eventType === 'interaction.completed') {
        completedInteraction = (event.interaction as { id?: string; steps?: unknown[] }) ?? null;
      }
    }

    if (closed) {
      res.end();
      return;
    }

    const steps = Array.isArray(completedInteraction?.steps) ? completedInteraction.steps : [];
    const sources = extractSourcesFromSteps(steps);
    const thoughtSummary = extractThoughtSummary(steps);

    if (thoughtSummary) {
      sendSse(res, 'thought', { summary: thoughtSummary });
    }
    if (sources.length > 0) {
      sendSse(res, 'sources', { sources });
    }

    const pendingCalls = steps.filter(
      (s): s is { type: string; id: string; name: string; arguments?: Record<string, unknown> } =>
        Boolean(s && typeof s === 'object' && (s as Record<string, unknown>).type === 'function_call')
    );

    let finalInteractionId = completedInteraction?.id;

    if (pendingCalls.length > 0 && completedInteraction?.id) {
      const toolResultsInput = pendingCalls.map((call) => {
        const executed = executeActionToolCall(
          call.name,
          (call.arguments && typeof call.arguments === 'object' ? call.arguments : {}) as Record<string, unknown>,
          allShortcuts
        );
        if (executed.action) {
          sendSse(res, 'action', { action: executed.action });
        }
        return {
          type: 'function_result' as const,
          call_id: call.id,
          name: call.name,
          result: JSON.stringify(executed.toolResult),
        };
      });

      const followUpPayload: Record<string, unknown> = {
        model: config.model,
        previous_interaction_id: completedInteraction.id,
        input: toolResultsInput,
        system_instruction: systemInstruction,
        tools,
        stream: true,
      };
      if (config.thinkingLevel) {
        followUpPayload.generation_config = { thinking_level: config.thinkingLevel };
      }

      const followUpStream = await ai.interactions.create(
        followUpPayload as unknown as Parameters<typeof ai.interactions.create>[0]
      );

      let followUpCompleted: { id?: string; steps?: unknown[] } | null = null;
      for await (const event of followUpStream as AsyncIterable<Record<string, unknown>>) {
        if (closed) break;
        const eventType = String(event.event_type ?? '');
        if (eventType === 'step.delta') {
          const delta = event.delta as Record<string, unknown> | undefined;
          if (delta?.type === 'text' && typeof delta.text === 'string') {
            emittedText += delta.text;
            sendSse(res, 'delta', { text: delta.text });
          }
        } else if (eventType === 'interaction.completed') {
          followUpCompleted = (event.interaction as { id?: string; steps?: unknown[] }) ?? null;
        }
      }

      if (followUpCompleted?.id) {
        finalInteractionId = followUpCompleted.id;
      }
      if (!emittedText.trim() && followUpCompleted?.steps) {
        const fallback = extractOutputText(followUpCompleted.steps);
        if (fallback) sendSse(res, 'delta', { text: fallback });
      }
    } else if (!emittedText.trim() && steps.length > 0) {
      const fallback = extractOutputText(steps);
      if (fallback) sendSse(res, 'delta', { text: fallback });
    }

    sendSse(res, 'done', { interactionId: finalInteractionId ?? null });
    res.end();
  } catch (error) {
    sendSse(res, 'error', { message: getFriendlyApiError(error) });
    res.end();
  }
});

function extractOutputText(steps: unknown[]): string {
  let out = '';
  for (const raw of steps) {
    if (!raw || typeof raw !== 'object') continue;
    const step = raw as Record<string, unknown>;
    if (step.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content) {
        if (block && typeof block === 'object') {
          const b = block as Record<string, unknown>;
          if (b.type === 'text' && typeof b.text === 'string') {
            out += b.text;
          }
        }
      }
    }
  }
  return out;
}

app.post('/api/pulse', async (req: Request, res: Response) => {
  const requested = String(req.body?.category ?? 'all') as PulseCategory;
  const category: PulseCategory = ['all', 'ai', 'dev', 'hardware', 'science'].includes(requested)
    ? requested
    : 'all';

  const topicMap: Record<PulseCategory, string> = {
    all: 'major modern technology updates across AI models, web & developer tools, hardware, and science',
    ai: 'recent AI model releases, agent platforms, and multimodal research breakthroughs',
    dev: 'recent web platform standards, TypeScript/JavaScript frameworks, cloud, and developer tooling updates',
    hardware: 'recent chips, GPUs, consumer computing hardware, robotics, and edge AI devices',
    science: 'recent computing science, quantum computing, energy tech, and space engineering milestones',
  };

  try {
    const ai = getAiClient();
    const today = new Date().toISOString().slice(0, 10);

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      tools: [{ type: 'google_search' }],
      input: [
        `Today is ${today}. Use live Google Search to gather 6 current, real, notable news updates about: ${topicMap[category]}.`,
        `Return ONLY a valid JSON array matching the schema. Every item must have a genuine verified sourceUrl from search results, a concise 2-sentence summary, and a practical 1-sentence takeaway explaining why it matters.`,
        `Assign each item's category to one of: "ai", "dev", "hardware", "science". Never invent fake URLs or placeholder stories.`,
      ].join(' '),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              summary: { type: 'string' },
              category: { type: 'string', enum: ['ai', 'dev', 'hardware', 'science'] },
              publishedLabel: { type: 'string' },
              sourceName: { type: 'string' },
              sourceUrl: { type: 'string' },
              takeaway: { type: 'string' },
            },
            required: ['title', 'summary', 'category', 'publishedLabel', 'sourceName', 'sourceUrl', 'takeaway'],
          },
        },
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim() || '[]';
    let parsed: unknown = [];
    try {
      const jsonMatch = rawText.match(/```json\s*([\s\S]*?)\s*```/) || rawText.match(/(\[[\s\S]*\])/);
      parsed = JSON.parse(jsonMatch ? jsonMatch[1] : rawText);
    } catch {
      parsed = [];
    }

    const groundedSources = extractSourcesFromSteps(Array.isArray(interaction.steps) ? interaction.steps : []);

    const items: PulseItem[] = Array.isArray(parsed)
      ? parsed
          .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
          .slice(0, 8)
          .map((item, idx) => {
            const rawUrl = String(item.sourceUrl ?? '').trim();
            const safeUrl = isSafeHttpUrl(rawUrl)
              ? rawUrl
              : groundedSources[idx]?.url ?? '';
            const rawCat = String(item.category ?? 'ai');
            const cleanCat: Exclude<PulseCategory, 'all'> =
              rawCat === 'dev' || rawCat === 'hardware' || rawCat === 'science' ? rawCat : 'ai';

            return {
              id: makeId('pulse'),
              title: String(item.title ?? 'Technology Update').trim(),
              summary: String(item.summary ?? '').trim(),
              category: cleanCat,
              publishedLabel: String(item.publishedLabel ?? 'Recent').trim(),
              sourceName: String(item.sourceName ?? (safeUrl ? extractDomain(safeUrl) : 'Web')).trim(),
              sourceUrl: safeUrl,
              takeaway: String(item.takeaway ?? '').trim(),
            };
          })
          .filter((item) => item.title && item.summary)
      : [];

    if (items.length === 0) {
      res.status(502).json({ error: 'No grounded updates could be parsed right now. Please refresh to try again.' });
      return;
    }

    res.json({
      items,
      sources: groundedSources,
      fetchedAt: Date.now(),
    });
  } catch (error) {
    res.status(500).json({ error: getFriendlyApiError(error) });
  }
});

app.post('/api/studio', async (req: Request, res: Response) => {
  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
  const requestedKind = req.body?.kind === 'svg' ? 'svg' : 'html';

  if (!prompt) {
    res.status(400).json({ error: 'Please describe what you want to create.' });
    return;
  }

  try {
    const ai = getAiClient();

    const instructions =
      requestedKind === 'svg'
        ? [
            `Create a crisp, modern, publication-grade standalone SVG graphic for: "${prompt}".`,
            `Use a clean viewBox="0 0 800 480", refined geometry, harmonious slate/cobalt/emerald accents, crisp readable typography (sans-serif), and zero external links or scripts.`,
            `Ensure strong contrast and zero overlapping text.`,
          ].join(' ')
        : [
            `Create a polished, self-contained HTML+CSS snippet (inline <style>, NO external CDNs, NO external image URLs, NO <script> tags that fetch remote data) for: "${prompt}".`,
            `Design with clean spacing, refined dark-friendly slate & cobalt aesthetics (or match the prompt's mood), responsive layout, and crisp typography using system-ui.`,
            `Include complete HTML document markup starting with <!doctype html>.`,
          ].join(' ');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: instructions,
      system_instruction:
        'You are Gem Studio, an interactive visual & interface generator. Return strictly valid JSON matching the requested schema.',
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            summary: { type: 'string' },
            code: { type: 'string' },
          },
          required: ['title', 'summary', 'code'],
        },
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim() || '{}';
    const jsonMatch = rawText.match(/```json\s*([\s\S]*?)\s*```/) || rawText.match(/(\{[\s\S]*\})/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[1] : rawText) as {
      title?: string;
      summary?: string;
      code?: string;
    };

    const code = String(parsed.code ?? '').trim();
    if (!code) {
      res.status(502).json({ error: 'The model did not return runnable markup. Try rephrasing your prompt.' });
      return;
    }

    res.json({
      id: makeId('studio'),
      title: String(parsed.title ?? prompt.slice(0, 48)).trim(),
      summary: String(parsed.summary ?? 'Generated inside Gem Studio.').trim(),
      kind: requestedKind,
      code,
      prompt,
      createdAt: Date.now(),
    });
  } catch (error) {
    res.status(500).json({ error: getFriendlyApiError(error) });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, '.');
    const clientDir = fs.existsSync(path.join(distDir, 'index.html'))
      ? distDir
      : path.resolve(__dirname, 'dist');
    app.use(express.static(clientDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(clientDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Gem server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Gem server:', err);
  process.exit(1);
});
