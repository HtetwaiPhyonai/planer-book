import { useMemo, useState } from 'react';
import { ArrowRight, Bookmark, Search, Trash2 } from 'lucide-react';
import {
  MOOD_OPTIONS,
  MoodType,
  PlannerEntry,
  PlannerTask,
  STICKER_OPTIONS,
} from '../types/planner';
import { formatMediumDate, formatShortDate, relativeDayLabel } from '../lib/dates';
import { formatNotePreview } from '../lib/noteFormat';
import { MoveActionMode, MoveDataPopover } from './MoveDataPopover';

interface RecentPagesViewProps {
  entries: PlannerEntry[];
  tasks: PlannerTask[];
  recentDateKeys: string[];
  accentColor: string;
  softColor: string;
  onOpenDate: (dateKey: string) => void;
  onDeleteEntry: (entryId: string) => void;
  onMoveOrCopyEntry: (entry: PlannerEntry, targetDateKey: string, mode: MoveActionMode) => void;
  onAddStarterPages: () => void;
}

export function RecentPagesView({
  entries,
  tasks,
  recentDateKeys,
  accentColor,
  softColor,
  onOpenDate,
  onDeleteEntry,
  onMoveOrCopyEntry,
  onAddStarterPages,
}: RecentPagesViewProps) {
  const [searchText, setSearchText] = useState('');
  const [moodFilter, setMoodFilter] = useState<'all' | MoodType>('all');
  const [memoriesOnly, setMemoriesOnly] = useState(false);

  const taskCountByDate = useMemo(() => {
    const map = new Map<string, { total: number; done: number }>();
    tasks.forEach((t) => {
      const curr = map.get(t.dateKey) || { total: 0, done: 0 };
      curr.total += 1;
      if (t.completed) curr.done += 1;
      map.set(t.dateKey, curr);
    });
    return map;
  }, [tasks]);

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return entries.filter((entry) => {
      if (memoriesOnly && !entry.isMemory) return false;
      if (moodFilter !== 'all' && entry.mood !== moodFilter) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.note.toLowerCase().includes(q) ||
        entry.gratitude.toLowerCase().includes(q) ||
        entry.dateKey.includes(q)
      );
    });
  }, [entries, searchText, moodFilter, memoriesOnly]);

  return (
    <section aria-label="Recent history and memories" className="w-full animate-page-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl font-medium text-[#2D2430] tracking-tight">
            Memories &amp; recent pages
          </h1>
          <p className="text-sm text-[#6C5E70] mt-1">
            Flip back through your recently opened dates and bookmarked journal memories.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#8A7B90] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search pages or memories..."
            className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-white border border-[#E5DAE2] text-sm text-[#2D2430] placeholder:text-[#96889B] focus:outline-none focus:border-[#C94C74]"
          />
        </div>
      </div>

      {/* Recently visited history strip */}
      {recentDateKeys.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#6C5E70] mr-1">Recently visited</span>
          {recentDateKeys.slice(0, 8).map((dk) => (
            <button
              key={dk}
              type="button"
              onClick={() => onOpenDate(dk)}
              className="px-3 py-1.5 rounded-lg bg-white border border-[#E5DAE2] text-xs font-mono-num text-[#2D2430] hover:bg-[#F5EEF3] transition-colors whitespace-nowrap"
            >
              {formatShortDate(dk)}
            </button>
          ))}
        </div>
      )}

      {/* Interactive filter controls */}
      <div className="flex flex-wrap items-center gap-1.5 mb-6">
        <button
          type="button"
          onClick={() => setMemoriesOnly((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0"
          style={
            memoriesOnly
              ? { backgroundColor: accentColor, borderColor: accentColor, color: '#FFFFFF' }
              : { backgroundColor: '#FFFFFF', borderColor: '#E5DAE2', color: '#2D2430' }
          }
        >
          <Bookmark className="w-3.5 h-3.5" fill={memoriesOnly ? '#FFFFFF' : 'none'} />
          Bookmarked memories
        </button>

        <button
          type="button"
          onClick={() => setMoodFilter('all')}
          className="px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0"
          style={
            moodFilter === 'all'
              ? { backgroundColor: softColor, borderColor: accentColor, color: '#2D2430' }
              : { backgroundColor: '#FFFFFF', borderColor: '#E5DAE2', color: '#6C5E70' }
          }
        >
          All moods
        </button>
        {MOOD_OPTIONS.map((m) => {
          const active = moodFilter === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setMoodFilter(m.id)}
              className="px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0"
              style={
                active
                  ? { backgroundColor: softColor, borderColor: accentColor, color: '#2D2430' }
                  : { backgroundColor: '#FFFFFF', borderColor: '#E5DAE2', color: '#6C5E70' }
              }
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center book-shadow">
          <h2 className="font-display text-xl font-medium text-[#2D2430]">
            {entries.length === 0 ? 'Your planner book is fresh' : 'No matching pages'}
          </h2>
          <p className="text-sm text-[#6C5E70] mt-2 max-w-md mx-auto">
            {entries.length === 0
              ? 'Start writing today’s spread or load starter bunny pages to explore.'
              : 'Try clearing your search or turning off the Memories filter.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {entries.length === 0 && (
              <button
                type="button"
                onClick={onAddStarterPages}
                className="px-5 py-2.5 rounded-xl text-sm font-medium text-white transition-opacity hover:opacity-92"
                style={{ backgroundColor: accentColor }}
              >
                Add starter pages
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSearchText('');
                setMoodFilter('all');
                setMemoriesOnly(false);
              }}
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-[#2D2430] bg-[#F5EEF3] hover:bg-[#ECE1E9] transition-colors"
            >
              Reset filters
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((entry) => {
            const sticker = STICKER_OPTIONS.find((s) => s.id === entry.sticker);
            const moodLabel = MOOD_OPTIONS.find((m) => m.id === entry.mood)?.label ?? 'Cozy';
            const counts = taskCountByDate.get(entry.dateKey) || { total: 0, done: 0 };

            return (
              <article
                key={entry.id}
                data-liquid="true"
                className="group bg-white rounded-3xl p-6 border border-[#E5DAE2] flex flex-col justify-between gap-4 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#6C5E70] mb-1">
                        <span>{relativeDayLabel(entry.dateKey)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{moodLabel}</span>
                        {entry.isMemory && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span style={{ color: accentColor }}>Memory</span>
                          </>
                        )}
                      </div>
                      <h2 className="font-display text-lg font-medium text-[#2D2430] leading-snug line-clamp-2">
                        {entry.title || 'Untitled spread'}
                      </h2>
                    </div>

                    {sticker?.src && (
                      <div className="w-16 h-16 shrink-0 rounded-xl overflow-hidden bg-white">
                        <img
                          src={sticker.src}
                          alt={`${sticker.label} bunny illustration`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain mix-blend-multiply pointer-events-none"
                        />
                      </div>
                    )}
                  </div>

                  <p className="mt-3 text-sm text-[#584B5D] leading-relaxed line-clamp-3">
                    {formatNotePreview(entry.note) || 'No journal note written for this day yet.'}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#F0E8EE] flex items-center justify-between gap-2">
                  <div className="text-xs text-[#6C5E70] font-mono-num">
                    {formatMediumDate(entry.dateKey)} · {counts.done}/{counts.total} tasks
                  </div>

                  <div className="flex items-center gap-1">
                    <MoveDataPopover
                      sourceDateKey={entry.dateKey}
                      itemLabel="journal page"
                      copyLabel="As memory"
                      accentColor={accentColor}
                      softColor={softColor}
                      compact
                      onConfirm={(targetDate, mode) =>
                        onMoveOrCopyEntry(entry, targetDate, mode)
                      }
                    />
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label={`Delete page "${entry.title}"`}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9A8BA0] hover:text-[#A9395E] hover:bg-[#FAEBF0] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenDate(entry.dateKey)}
                      className="inline-flex items-center gap-1 px-3 h-8 rounded-lg text-xs font-medium transition-colors whitespace-nowrap"
                      style={{ backgroundColor: softColor, color: '#2D2430' }}
                    >
                      Open
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
