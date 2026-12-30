import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Pin,
  Plus,
  Search,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { makeId } from '../shared/shortcuts.ts';
import type { QuickNote } from '../shared/types.ts';

interface NotesViewProps {
  notes: QuickNote[];
  onAddNote: (note: QuickNote) => void;
  onUpdateNote: (note: QuickNote) => void;
  onDeleteNote: (id: string) => void;
  onAskAboutNote: (prompt: string) => void;
}

export function NotesView({
  notes,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onAskAboutNote,
}: NotesViewProps) {
  const [query, setQuery] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...notes]
      .filter((n) => !q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q))
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      });
  }, [notes, query]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const content = newContent.trim();
    if (!content) return;
    const title =
      newTitle.trim() || (content.length > 48 ? `${content.slice(0, 48).trim()}...` : content);
    onAddNote({
      id: makeId('note'),
      title,
      content,
      pinned: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    setNewTitle('');
    setNewContent('');
  };

  const startEdit = (note: QuickNote) => {
    setEditingId(note.id);
    setEditTitle(note.title);
    setEditContent(note.content);
  };

  const saveEdit = (note: QuickNote) => {
    const content = editContent.trim();
    if (!content) return;
    onUpdateNote({
      ...note,
      title: editTitle.trim() || note.title,
      content,
      updatedAt: Date.now(),
    });
    setEditingId(null);
  };

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-8 py-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Quick Notes
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Notes captured from chat commands like <span className="font-mono text-xs">note buy coffee</span> or created right here.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Create note composer */}
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-4 space-y-3"
        >
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Title (optional)"
            className="w-full bg-transparent text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <textarea
            rows={2}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="Write a note, reminder, or idea..."
            className="w-full resize-none bg-transparent text-sm text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none"
          />
          <div className="flex justify-end border-t border-slate-100 dark:border-slate-800/80 pt-3">
            <button
              type="submit"
              disabled={!newContent.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50 cursor-pointer transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Save Note
            </button>
          </div>
        </form>

        {/* Notes grid */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-10 text-center">
            <StickyNote className="mx-auto h-6 w-6 text-slate-400" />
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
              {notes.length === 0
                ? 'No notes saved yet. Try typing "note call Alex at 4pm" in the Command Hub.'
                : 'No notes match your search.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((note) => {
              const isEditing = editingId === note.id;
              return (
                <article
                  key={note.id}
                  className="flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11161F] p-4"
                >
                  {isEditing ? (
                    <div className="space-y-2.5 flex-1">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1118] px-2.5 py-1.5 text-sm font-semibold text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                      />
                      <textarea
                        rows={4}
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="w-full resize-none rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1118] px-2.5 py-1.5 text-sm text-slate-700 dark:text-slate-200 focus:border-blue-500 focus:outline-none"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-md px-2.5 py-1 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(note)}
                          className="rounded-md bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-500 cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(note)}
                          className="text-left font-display text-sm font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer truncate"
                        >
                          {note.title}
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onUpdateNote({ ...note, pinned: !note.pinned })}
                            className={`rounded p-1 cursor-pointer transition-colors ${
                              note.pinned
                                ? 'text-blue-600 dark:text-blue-400 bg-blue-500/10'
                                : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                            title={note.pinned ? 'Unpin note' : 'Pin note'}
                            aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                          >
                            <Pin className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteNote(note.id)}
                            className="rounded p-1 text-slate-400 hover:bg-red-500/10 hover:text-red-500 cursor-pointer transition-colors"
                            title="Delete note"
                            aria-label="Delete note"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <p
                        onClick={() => startEdit(note)}
                        className="mt-2 flex-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap cursor-text"
                      >
                        {note.content}
                      </p>

                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {new Date(note.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                        <button
                          type="button"
                          onClick={() => onAskAboutNote(`Expand and organize this note into clear action items:\n\n${note.content}`)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
                        >
                          Ask Gem
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
