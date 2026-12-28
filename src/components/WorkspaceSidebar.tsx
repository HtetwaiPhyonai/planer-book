import React, { ReactNode, useMemo } from 'react';
import {
  Bookmark,
  BookOpen,
  CalendarDays,
  CalendarRange,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Settings2,
  Target,
} from 'lucide-react';
import { PlannerEntry, PlannerView } from '../types/planner';
import { formatMediumDate, formatWeekdayShort, getISOWeekDates, relativeDayLabel, todayKey } from '../lib/dates';

type BookMode = 'edit' | 'read';

interface WorkspaceSidebarProps {
  expanded: boolean;
  onToggleExpanded: () => void;
  activeView: PlannerView;
  onSelectView: (view: PlannerView) => void;
  selectedDateKey: string;
  onOpenDate: (dateKey: string) => void;
  bookMode: BookMode;
  onBookModeChange: (mode: BookMode) => void;
  recentEntries: PlannerEntry[];
  plannerTitle: string;
  accentColor: string;
  softColor: string;
  children: ReactNode;
}

const NAV_ITEMS: { id: PlannerView; label: string; icon: typeof BookOpen }[] = [
  { id: 'today', label: 'Today', icon: BookOpen },
  { id: 'week', label: 'Week', icon: CalendarRange },
  { id: 'year', label: 'Year', icon: CalendarDays },
  { id: 'goals', label: 'Goals', icon: Target },
  { id: 'habits', label: 'Habits', icon: CheckSquare },
];

export function WorkspaceSidebar({
  expanded,
  onToggleExpanded,
  activeView,
  onSelectView,
  selectedDateKey,
  onOpenDate,
  bookMode,
  onBookModeChange,
  recentEntries,
  plannerTitle,
  accentColor,
  softColor,
  children,
}: WorkspaceSidebarProps) {
  const weekDates = useMemo(() => getISOWeekDates(selectedDateKey), [selectedDateKey]);
  const isBookView = activeView === 'today' || activeView === 'year';

  return (
    <aside
      aria-label="Planner navigation and settings"
      className={`workspace-sidebar fixed left-4 top-4 bottom-4 z-30 flex flex-col overflow-hidden rounded-[26px] border border-[#E5DAE2] bg-white/95 shadow-[0_18px_48px_-20px_rgba(45,36,48,0.32)] backdrop-blur-md ${
        expanded ? 'w-[260px] max-w-[calc(100vw-2rem)]' : 'w-14'
      }`}
      data-expanded={expanded}
    >
      <div className={`flex shrink-0 items-center border-b border-[#EFE7EE] ${expanded ? 'justify-between px-3' : 'justify-center'} h-14`}>
        {expanded ? (
          <>
            <button
              type="button"
              onClick={() => onSelectView('today')}
              className="min-w-0 truncate font-display text-base font-medium text-[#2D2430]"
            >
              {plannerTitle || 'Mochi Bunny'}
            </button>
            <button
              type="button"
              onClick={onToggleExpanded}
              aria-label="Collapse planner sidebar"
              className="flex size-9 shrink-0 items-center justify-center rounded-xl text-[#5E564E] transition-colors hover:bg-[#F5EEF3]"
            >
              <ChevronLeft className="size-4" />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={onToggleExpanded}
            aria-label={`Expand ${plannerTitle || 'Mochi Bunny'} sidebar`}
            title="Expand planner sidebar"
            className="flex size-10 items-center justify-center rounded-xl text-[#2D2430] transition-colors hover:bg-[#F5EEF3]"
          >
            <BookOpen className="size-5" style={{ color: accentColor }} />
          </button>
        )}
      </div>

      <div className={`min-h-0 flex-1 overflow-y-auto ${expanded ? 'px-3 py-3' : 'px-2 py-2'}`}>
        <nav aria-label="Planner sections" className={expanded ? 'space-y-1' : 'space-y-2'}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                aria-current={active ? 'page' : undefined}
                aria-label={item.label}
                title={expanded ? undefined : item.label}
                className={`flex h-10 w-full items-center rounded-xl transition-colors ${
                  expanded ? 'gap-2.5 px-2.5 text-xs font-medium' : 'justify-center'
                }`}
                style={{
                  backgroundColor: active ? softColor : 'transparent',
                  color: active ? accentColor : '#5E564E',
                }}
              >
                <Icon className="size-[18px] shrink-0" strokeWidth={active ? 2.2 : 1.8} />
                {expanded && <span>{item.label}</span>}
              </button>
            );
          })}
          {(['memories', 'settings'] as const).map((view) => {
            const Icon = view === 'memories' ? Bookmark : Settings2;
            const label = view === 'memories' ? 'Recent pages' : 'Book settings';
            const active = activeView === view;
            return (
              <button
                key={view}
                type="button"
                onClick={() => onSelectView(view)}
                aria-current={active ? 'page' : undefined}
                aria-label={label}
                title={expanded ? undefined : label}
                className={`flex h-10 w-full items-center rounded-xl transition-colors ${
                  expanded ? 'gap-2.5 px-2.5 text-xs font-medium' : 'justify-center'
                }`}
                style={{
                  backgroundColor: active ? softColor : 'transparent',
                  color: active ? accentColor : '#5E564E',
                }}
              >
                <Icon className="size-[18px] shrink-0" strokeWidth={active ? 2.2 : 1.8} />
                {expanded && <span>{label}</span>}
              </button>
            );
          })}
        </nav>

        {expanded && isBookView && (
          <section aria-label="Selected date and book mode" className="mt-4 border-t border-[#EFE7EE] pt-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="min-w-0 truncate text-[11px] font-medium text-[#2D2430]">
                {formatMediumDate(selectedDateKey)}
              </p>
              <button
                type="button"
                onClick={() => onOpenDate(todayKey())}
                className="shrink-0 rounded-lg px-2 py-1 text-[10px] font-medium text-[#5E564E] hover:bg-[#F5EEF3]"
              >
                Today
              </button>
            </div>

            <div className="grid grid-cols-7 gap-0.5">
              {weekDates.map((dateKey) => {
                const active = dateKey === selectedDateKey;
                return (
                  <button
                    key={dateKey}
                    type="button"
                    onClick={() => onOpenDate(dateKey)}
                    aria-label={`${formatWeekdayShort(dateKey)} ${formatMediumDate(dateKey)}`}
                    aria-current={active ? 'date' : undefined}
                    className="flex min-w-0 flex-col items-center justify-center rounded-lg py-1"
                    style={{
                      backgroundColor: active ? accentColor : 'transparent',
                      color: active ? '#FFFFFF' : '#2D2430',
                    }}
                  >
                    <span className="text-[8px] leading-tight">{formatWeekdayShort(dateKey)}</span>
                    <span className="font-mono-num text-[10px] leading-tight">
                      {dateKey.slice(-2)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div role="group" aria-label="Book spread mode" className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-[#FAF5F7] p-1">
              {(['edit', 'read'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onBookModeChange(mode)}
                  aria-pressed={bookMode === mode}
                  className="h-8 rounded-lg text-[11px] font-medium capitalize transition-colors"
                  style={{
                    backgroundColor: bookMode === mode ? '#FFFFFF' : 'transparent',
                    color: bookMode === mode ? '#2D2430' : '#5E564E',
                    boxShadow: bookMode === mode ? '0 1px 2px rgba(45,36,48,0.08)' : 'none',
                  }}
                >
                  {mode}
                </button>
              ))}
            </div>
          </section>
        )}

        {expanded && (
          <section aria-label="Recent bunny pages" className="mt-4 border-t border-[#EFE7EE] pt-3">
            <h2 className="mb-2 font-mono-num text-[9px] uppercase tracking-[0.14em] text-[#5E564E]">
              Recent bunny pages
            </h2>
            {recentEntries.length > 0 ? (
              <div className="space-y-1">
                {recentEntries.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onOpenDate(entry.dateKey)}
                    className="w-full rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-[#F7F1F5]"
                  >
                    <span className="block truncate text-[11px] font-medium text-[#2D2430]">
                      {entry.title || 'Untitled page'}
                    </span>
                    <span className="block truncate text-[9px] text-[#5E564E]">
                      {relativeDayLabel(entry.dateKey)} · {formatMediumDate(entry.dateKey)}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="px-2.5 text-[10px] text-[#5E564E]">Your recent pages will appear here.</p>
            )}
          </section>
        )}

        {expanded && <div className="mt-4 border-t border-[#EFE7EE] pt-3">{children}</div>}
      </div>
    </aside>
  );
}
