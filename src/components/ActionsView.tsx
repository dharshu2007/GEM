import { useMemo, useState } from 'react';
import {
  ExternalLink,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { STUDIO_SURFACE_IMG } from '../lib/assets.ts';
import { extractDomain, isSafeHttpUrl, makeId, normalizeUrlInput } from '../shared/shortcuts.ts';
import type { ShortcutCategory, ShortcutItem } from '../shared/types.ts';
import { ShortcutIcon } from './ShortcutIcon.tsx';

interface ActionsViewProps {
  shortcuts: ShortcutItem[];
  onAddShortcut: (item: ShortcutItem) => void;
  onUpdateShortcut: (item: ShortcutItem) => void;
  onDeleteShortcut: (id: string) => void;
  onRunCommand: (command: string) => void;
}

const CATEGORIES: Array<{ id: 'all' | ShortcutCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'media', label: 'Media' },
  { id: 'google', label: 'Google' },
  { id: 'dev', label: 'Developer' },
  { id: 'work', label: 'Workspace' },
  { id: 'custom', label: 'Custom' },
];

const ICON_OPTIONS = [
  { id: 'globe', label: 'Web' },
  { id: 'play', label: 'Video' },
  { id: 'music', label: 'Music' },
  { id: 'code', label: 'Code' },
  { id: 'book', label: 'Docs' },
  { id: 'mail', label: 'Mail' },
  { id: 'layers', label: 'App' },
  { id: 'pen', label: 'Design' },
];

export function ActionsView({
  shortcuts,
  onAddShortcut,
  onUpdateShortcut,
  onDeleteShortcut,
  onRunCommand,
}: ActionsViewProps) {
  const [filter, setFilter] = useState<'all' | ShortcutCategory>('all');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ShortcutItem | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  // Modal fields
  const [label, setLabel] = useState('');
  const [trigger, setTrigger] = useState('');
  const [url, setUrl] = useState('');
  const [searchUrl, setSearchUrl] = useState('');
  const [description, setDescription] = useState('');
  const [iconKey, setIconKey] = useState('globe');
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shortcuts.filter((sc) => {
      if (filter !== 'all' && sc.category !== filter) return false;
      if (!q) return true;
      return (
        sc.label.toLowerCase().includes(q) ||
        sc.trigger.toLowerCase().includes(q) ||
        sc.description.toLowerCase().includes(q) ||
        sc.aliases.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [shortcuts, filter, query]);

  const openCreateModal = () => {
    setEditing(null);
    setLabel('');
    setTrigger('');
    setUrl('');
    setSearchUrl('');
    setDescription('');
    setIconKey('globe');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (sc: ShortcutItem) => {
    setEditing(sc);
    setLabel(sc.label);
    setTrigger(sc.trigger);
    setUrl(sc.url);
    setSearchUrl(sc.searchUrl ?? '');
    setDescription(sc.description);
    setIconKey(sc.iconKey);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = label.trim();
    const cleanTrigger = trigger.trim().toLowerCase().replace(/[^a-z0-9\s-]/g, '');
    const normalizedUrl = normalizeUrlInput(url);

    if (!cleanLabel) {
      setFormError('Enter a name for this shortcut.');
      return;
    }
    if (!cleanTrigger) {
      setFormError('Enter a command keyword (for example, "figma" or "portfolio").');
      return;
    }
    if (!normalizedUrl || !isSafeHttpUrl(normalizedUrl)) {
      setFormError('Enter a valid http:// or https:// URL.');
      return;
    }

    let cleanSearchUrl: string | undefined;
    if (searchUrl.trim()) {
      const normalizedSearch = normalizeUrlInput(searchUrl);
      if (!normalizedSearch || !isSafeHttpUrl(normalizedSearch.replace('{query}', 'test'))) {
        setFormError('Search URL template must be a valid http:// or https:// URL.');
        return;
      }
      cleanSearchUrl = normalizedSearch;
    }

    const item: ShortcutItem = {
      id: editing ? editing.id : makeId('sc'),
      label: cleanLabel.slice(0, 48),
      trigger: cleanTrigger.slice(0, 32),
      aliases: [],
      description: description.trim().slice(0, 120) || `Custom launch shortcut for ${extractDomain(normalizedUrl)}.`,
      category: 'custom',
      url: normalizedUrl,
      searchUrl: cleanSearchUrl,
      iconKey,
      builtIn: false,
      createdAt: editing ? editing.createdAt : Date.now(),
    };

    if (editing) onUpdateShortcut(item);
    else onAddShortcut(item);
    setModalOpen(false);
  };

  const exampleCommands = [
    'open youtube',
    'search youtube for ambient music',
    'timer 10m',
    'calc 15% of 240',
    'note send project recap',
    'switch to light mode',
  ];

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header banner */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 min-h-[152px] flex items-end">
          {!imgFailed ? (
            <img
              src={STUDIO_SURFACE_IMG}
              alt="Matte slate and brushed aluminum surface"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900 to-slate-800" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/20" />

          <div className="relative z-10 flex w-full flex-col sm:flex-row sm:items-end justify-between gap-4 p-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                Action Runner & Shortcuts
              </h1>
              <p className="mt-1 max-w-xl text-sm text-slate-200/90 leading-relaxed">
                Launch apps, run searches, and add custom commands you can execute straight from Gem’s command bar or palette.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              New Shortcut
            </button>
          </div>
        </div>

        {/* Quick try-it strip */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-4">
          <div className="mb-2.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            Try running a direct command
          </div>
          <div className="flex flex-wrap gap-2">
            {exampleCommands.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => onRunCommand(cmd)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#0D1118] px-3 py-1.5 font-mono text-xs text-slate-700 dark:text-slate-300 hover:border-blue-500/60 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="h-3 w-3" />
                {cmd}
              </button>
            ))}
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-[#11161F] p-1 border border-slate-200 dark:border-slate-800">
            {CATEGORIES.map((cat) => {
              const active = filter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFilter(cat.id)}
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

          <div className="relative w-full md:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter shortcuts..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Shortcuts grid */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-10 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {filter === 'custom'
                ? 'You have not created any custom shortcuts yet.'
                : 'No shortcuts match your filter.'}
            </p>
            {filter === 'custom' && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Create your first shortcut
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((sc) => (
              <div
                key={sc.id}
                className="flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
                      <ShortcutIcon iconKey={sc.iconKey} className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {sc.label}
                      </div>
                      <div className="font-mono text-xs text-slate-500 dark:text-slate-400 truncate">
                        open {sc.trigger}
                      </div>
                    </div>
                  </div>

                  {!sc.builtIn && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(sc)}
                        className="rounded p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        aria-label={`Edit ${sc.label}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteShortcut(sc.id)}
                        className="rounded p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                        aria-label={`Delete ${sc.label}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="mt-3 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {sc.description}
                </p>

                <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800/80">
                  <span className="text-xs text-slate-400 truncate">{extractDomain(sc.url)}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onRunCommand(`open ${sc.trigger}`)}
                      className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer whitespace-nowrap"
                    >
                      Run card
                    </button>
                    <a
                      href={sc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                    >
                      Open
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11161F] p-6 shadow-2xl animate-gem-modal">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {editing ? 'Edit Shortcut' : 'Create Custom Shortcut'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Display name
                </label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="My Portfolio"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1118] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Command keyword
                </label>
                <input
                  type="text"
                  value={trigger}
                  onChange={(e) => setTrigger(e.target.value)}
                  placeholder="portfolio"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1118] px-3 py-2 font-mono text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
                <div className="mt-1 text-[11px] text-slate-500">
                  Run anytime with: <span className="font-mono">open {trigger || 'keyword'}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Destination URL
                </label>
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1118] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Optional search URL template
                </label>
                <input
                  type="text"
                  value={searchUrl}
                  onChange={(e) => setSearchUrl(e.target.value)}
                  placeholder="https://example.com/search?q={query}"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1118] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Icon
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {ICON_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setIconKey(opt.id)}
                      className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium transition-colors cursor-pointer ${
                        iconKey === opt.id
                          ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <ShortcutIcon iconKey={opt.id} className="h-3.5 w-3.5" />
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Description (optional)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short note about this link"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1118] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              {formError && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-400">
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
                >
                  {editing ? 'Save Changes' : 'Add Shortcut'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
