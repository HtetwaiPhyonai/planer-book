import React, { ReactNode, useEffect, useMemo } from 'react';
import {
  Bookmark,
  BookOpen,
  CalendarDays,
  CalendarRange,
  CheckSquare,
  ChevronLeft,
  Headphones,
  Settings2,
  Target,
  VolumeX,
} from 'lucide-react';
import { PlannerEntry, PlannerView } from '../types/planner';
import {
  formatMediumDate,
  formatWeekdayShort,
  getISOWeekDates,
  relativeDayLabel,
  todayKey,
} from '../lib/dates';
import { useAmbientAudio } from '../lib/ambientAudio';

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
  const { activeSounds, isPlaying, isMuted, volume, toggleResumeOrStop } = useAmbientAudio();

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onToggleExpanded();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded, onToggleExpanded]);

  const handleSelectNav = (view: PlannerView) => {
    onSelectView(view);
    if (expanded) onToggleExpanded();
  };

  return (
    <>
      {/* Soft focus-blur scrim over workspace whenever the floating sidebar is expanded */}
      <div
        aria-hidden="true"
        data-open={expanded}
        onClick={onToggleExpanded}
        className="workspace-focus-scrim fixed inset-0 z-20"
      />

      <aside
        aria-label="Planner navigation and settings"
        className={`workspace-sidebar fixed left-3 top-3 bottom-3 sm:left-4 sm:top-4 sm:bottom-4 z-30 flex flex-col overflow-hidden rounded-[26px] border border-[#E6DCE4]/95 backdrop-blur-md ${
          expanded ? 'w-[276px] max-w-[calc(100vw-1.5rem)]' : 'w-[58px]'
        }`}
        data-expanded={expanded}
      >
        <div
          className={`flex shrink-0 items-center border-b border-[#EFE7EE] ${
            expanded ? 'justify-between px-3.5' : 'justify-center'
          } h-14`}
        >
          {expanded ? (
            <>
              <button
                type="button"
                onClick={() => handleSelectNav('today')}
                className="min-w-0 truncate font-display text-base font-medium text-[#2D2430] hover:opacity-80 transition-opacity"
              >
                {plannerTitle || 'Mochi Bunny Planner'}
              </button>
              <button
                type="button"
                onClick={onToggleExpanded}
                aria-label="Collapse planner sidebar"
                className="flex size-9 shrink-0 items-center justify-center rounded-xl text-[#5E564E] border border-transparent hover:border-[#E5DAE2] hover:bg-white hover:text-[#2D2430] active:scale-95 transition-all"
              >
                <ChevronLeft className="size-4" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onToggleExpanded}
              aria-label={`Expand ${plannerTitle || 'Mochi Bunny Planner'} sidebar`}
              title="Open menu & settings"
              className="flex size-10 items-center justify-center rounded-xl text-[#2D2430] border border-transparent hover:border-[#E5DAE2] hover:bg-white hover:shadow-xs active:scale-95 transition-all"
            >
              <BookOpen className="size-5" style={{ color: accentColor }} />
            </button>
          )}
        </div>

        <div
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain book-page-scroll ${
            expanded ? 'px-3 py-3' : 'px-2 py-2.5'
          }`}
        >
          <nav aria-label="Planner sections" className={expanded ? 'space-y-1' : 'space-y-1.5'}>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  aria-current={active ? 'page' : undefined}
                  aria-label={item.label}
                  title={expanded ? undefined : item.label}
                  className={`flex h-10 w-full items-center rounded-xl border transition-all duration-150 whitespace-nowrap active:scale-[0.98] ${
                    expanded ? 'gap-2.5 px-3 text-xs font-medium' : 'justify-center'
                  } ${
                    active
                      ? 'shadow-[0_4px_12px_-6px_rgba(45,36,48,0.2)]'
                      : 'border-transparent hover:bg-white hover:border-[#EAE0E7] hover:text-[#2D2430]'
                  }`}
                  style={{
                    backgroundColor: active ? softColor : 'transparent',
                    borderColor: active ? `${accentColor}35` : undefined,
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
                  onClick={() => handleSelectNav(view)}
                  aria-current={active ? 'page' : undefined}
                  aria-label={label}
                  title={expanded ? undefined : label}
                  className={`flex h-10 w-full items-center rounded-xl border transition-all duration-150 whitespace-nowrap active:scale-[0.98] ${
                    expanded ? 'gap-2.5 px-3 text-xs font-medium' : 'justify-center'
                  } ${
                    active
                      ? 'shadow-[0_4px_12px_-6px_rgba(45,36,48,0.2)]'
                      : 'border-transparent hover:bg-white hover:border-[#EAE0E7] hover:text-[#2D2430]'
                  }`}
                  style={{
                    backgroundColor: active ? softColor : 'transparent',
                    borderColor: active ? `${accentColor}35` : undefined,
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
            <section
              aria-label="Selected date and book mode"
              className="mt-4 border-t border-[#EFE7EE] pt-3.5"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="min-w-0 truncate text-xs font-medium text-[#2D2430]">
                  {formatMediumDate(selectedDateKey)}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onOpenDate(todayKey());
                    onToggleExpanded();
                  }}
                  className="shrink-0 rounded-lg border border-transparent px-2.5 py-1 text-[11px] font-medium text-[#5E564E] hover:border-[#E5DAE2] hover:bg-white hover:text-[#2D2430] transition-all"
                >
                  Today
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1">
                {weekDates.map((dateKey) => {
                  const active = dateKey === selectedDateKey;
                  return (
                    <button
                      key={dateKey}
                      type="button"
                      onClick={() => {
                        onOpenDate(dateKey);
                        onToggleExpanded();
                      }}
                      aria-label={`${formatWeekdayShort(dateKey)} ${formatMediumDate(dateKey)}`}
                      aria-current={active ? 'date' : undefined}
                      className={`flex min-w-0 flex-col items-center justify-center rounded-lg py-1.5 transition-all ${
                        active ? 'shadow-xs' : 'hover:bg-white'
                      }`}
                      style={{
                        backgroundColor: active ? accentColor : 'transparent',
                        color: active ? '#FFFFFF' : '#2D2430',
                      }}
                    >
                      <span className="text-[9px] leading-tight">{formatWeekdayShort(dateKey)}</span>
                      <span className="font-mono-num text-[10.5px] leading-tight mt-0.5">
                        {dateKey.slice(-2)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div
                role="group"
                aria-label="Book spread mode"
                className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-[#F4EEF2] p-1 border border-[#EAE0E7]"
              >
                {(['edit', 'read'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onBookModeChange(mode)}
                    aria-pressed={bookMode === mode}
                    className="h-9 rounded-lg text-xs font-medium capitalize transition-all hover:text-[#2D2430]"
                    style={{
                      backgroundColor: bookMode === mode ? '#FFFFFF' : 'transparent',
                      color: bookMode === mode ? '#2D2430' : '#5E564E',
                      boxShadow: bookMode === mode ? '0 1px 3px rgba(45,36,48,0.1)' : 'none',
                    }}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </section>
          )}

          {expanded && (
            <section
              aria-label="Recent pages"
              className="mt-4 border-t border-[#EFE7EE] pt-3.5"
            >
              <h2 className="mb-2 text-[11px] font-medium text-[#6B5F6E]">Recent pages</h2>
              {recentEntries.length > 0 ? (
                <div className="space-y-1">
                  {recentEntries.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => {
                        onOpenDate(entry.dateKey);
                        onToggleExpanded();
                      }}
                      className="w-full rounded-xl px-2.5 py-2 text-left border border-transparent hover:border-[#EAE0E7] hover:bg-white transition-all"
                    >
                      <span className="block truncate text-xs font-medium text-[#2D2430]">
                        {entry.title || 'Untitled page'}
                      </span>
                      <span className="block truncate text-[10.5px] text-[#6B5F6E]">
                        {relativeDayLabel(entry.dateKey)} · {formatMediumDate(entry.dateKey)}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="px-2.5 text-xs text-[#6B5F6E]">Your recent pages will appear here.</p>
              )}
            </section>
          )}

          {expanded && <div className="mt-4 border-t border-[#EFE7EE] pt-3.5">{children}</div>}
        </div>

        {!expanded && (
          <div className="shrink-0 border-t border-[#EFE7EE] px-2 py-2.5">
            <button
              type="button"
              onClick={toggleResumeOrStop}
              aria-label={isPlaying ? 'Pause ambient sound' : 'Play ambient sound'}
              title={
                isPlaying
                  ? isMuted || volume === 0
                    ? 'Ambient sound muted (click to pause)'
                    : `Playing ${activeSounds.length} ambient ${
                        activeSounds.length === 1 ? 'layer' : 'layers'
                      } (click to pause)`
                  : 'Play ambient sound'
              }
              className="flex h-10 w-full items-center justify-center rounded-xl border border-transparent hover:border-[#E5DAE2] hover:bg-white active:scale-95 transition-all"
              style={{
                backgroundColor: isPlaying ? softColor : 'transparent',
                color: isPlaying ? accentColor : '#5E564E',
              }}
            >
              {isPlaying && (isMuted || volume === 0) ? (
                <VolumeX className="size-[18px] shrink-0" strokeWidth={2} />
              ) : (
                <Headphones className="size-[18px] shrink-0" strokeWidth={isPlaying ? 2.2 : 1.8} />
              )}
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
