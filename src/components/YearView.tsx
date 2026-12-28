import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Layers,
  Pause,
  PencilLine,
  Play,
} from 'lucide-react';
import { COVER_THEMES, CoverTheme, PlannerEntry, PlannerTask, WeatherParticleType } from '../types/planner';
import {
  daysInYear,
  getMonthCalendarCells,
  isLeapYear,
  todayKey,
  toMonthKey,
} from '../lib/dates';
import { getMonthMasthead, MonthMasthead } from '../lib/seasonalTheme';
import { isBirthdayOnDate } from '../lib/profileHelpers';
import { useLiquidSurface } from './LiquidSurfaceController';
import { MoveActionMode, MoveDataPopover } from './MoveDataPopover';
import { PaperCutPoster, WeatherParticleLayer } from './PaperCutPoster';
import { Interactive3DBook } from './Interactive3DBook';

const WEATHER_FILTER_OPTIONS: { id: WeatherParticleType | 'auto'; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'snow', label: 'Snow' },
  { id: 'drizzle', label: 'Drizzle' },
  { id: 'petals', label: 'Petals' },
  { id: 'dew', label: 'Dew' },
  { id: 'sunbeams', label: 'Sun' },
  { id: 'leaves', label: 'Leaves' },
  { id: 'frost', label: 'Frost' },
];

interface YearViewProps {
  entries: PlannerEntry[];
  tasks: PlannerTask[];
  coverTheme: CoverTheme;
  accentColor: string;
  softColor: string;
  ribbonColor: string;
  plannerTitle?: string;
  ownerName?: string;
  motto?: string;
  selectedDateKey: string;
  dob?: string;
  onOpenDate: (dateKey: string) => void;
  onMoveOrCopyTask: (task: PlannerTask, targetDateKey: string, mode: MoveActionMode) => void;
  onMoveOrCopyEntry: (entry: PlannerEntry, targetDateKey: string, mode: MoveActionMode) => void;
}

const MON_WEEKDAYS_SHORT = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const MON_WEEKDAYS_FULL = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function MonthBunnyArt({
  masthead,
  className = 'w-[92px] h-[92px] sm:w-[104px] sm:h-[104px]',
}: {
  masthead: MonthMasthead;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (failedSrc === masthead.bunnyAsset) {
    return (
      <div
        className={`${className} mx-auto rounded-2xl border border-[#EFE7EE] flex flex-col items-center justify-center text-center px-2`}
        style={{ background: masthead.washGradient }}
      >
        <span className="font-display italic text-xs text-[#2D2430]">
          {masthead.weatherLabel}
        </span>
        <span className="text-[10px] text-[#6C5E70] mt-0.5">{masthead.caption}</span>
      </div>
    );
  }

  return (
    <div className={`${className} mx-auto flex items-center justify-center`}>
      <img
        src={masthead.bunnyAsset}
        alt={masthead.bunnyAlt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailedSrc(masthead.bunnyAsset)}
        className="w-full h-full object-contain mix-blend-multiply select-none pointer-events-none"
      />
    </div>
  );
}

interface MonthWeatherCardProps {
  year: number;
  monthIdx: number;
  coverTheme: CoverTheme;
  accentColor: string;
  softColor: string;
  today: string;
  dob?: string;
  isReaderMode: boolean;
  entryMap: Map<string, PlannerEntry>;
  taskCountMap: Map<string, number>;
  writtenInMonth: number;
  onOpenMonth: (monthIdx: number) => void;
  onOpenDate: (dateKey: string) => void;
}

function MonthWeatherCard({
  year,
  monthIdx,
  coverTheme,
  today,
  dob,
  isReaderMode,
  entryMap,
  taskCountMap,
  writtenInMonth,
  onOpenMonth,
  onOpenDate,
}: MonthWeatherCardProps) {
  const masthead = useMemo(() => getMonthMasthead(monthIdx, coverTheme), [monthIdx, coverTheme]);
  const cells = useMemo(() => getMonthCalendarCells(year, monthIdx, true), [year, monthIdx]);

  return (
    <article
      className="group relative rounded-2xl border border-[#ECE2EA] p-3.5 sm:p-4 flex flex-col justify-between transition-colors duration-200 hover:border-[#D7C6D2]"
      style={{ background: `${masthead.cardWash}, #FFFFFF` }}
    >
      <div>
        {/* Exact MonthWeatherTheme code ('01 · JAN') and weather title */}
        <div className="flex items-center justify-between gap-2 text-[10px]">
          <span
            className="font-mono-num tabular-nums tracking-wider font-semibold"
            style={{ color: masthead.accentHex }}
          >
            {masthead.code}
          </span>
          <span className="text-[#5E5063] truncate">{masthead.weatherLabel}</span>
        </div>

        {/* Fraunces Month Title + written page count */}
        <div className="mt-0.5 flex items-baseline justify-between gap-2">
          <h2
            className={`font-display text-lg sm:text-[20px] leading-tight text-[#2D2430] ${masthead.titleClass}`}
          >
            {masthead.name}
          </h2>
          {writtenInMonth > 0 && (
            <span className="text-[10px] font-mono-num tabular-nums text-[#7C6E81] shrink-0">
              {writtenInMonth}p
            </span>
          )}
        </div>

        {/* Quiet seasonal tagline */}
        <p className="text-[11px] font-display italic text-[#736477] leading-snug mt-0.5">
          {masthead.caption}
        </p>

        {/* Distinct hand-painted watercolor bunny weather illustration */}
        <button
          type="button"
          onClick={() => onOpenMonth(monthIdx)}
          aria-label={`Open ${masthead.name} ${year} — ${masthead.weatherLabel}`}
          className="w-full my-2 py-0.5 flex items-center justify-center rounded-xl transition-transform duration-200 group-hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <MonthBunnyArt masthead={masthead} />
        </button>

        {/* Crisp JetBrains Mono tabular Monday-start mini-calendar */}
        <div className="pt-2 border-t border-[#EFE7EE]">
          <div className="grid grid-cols-7 gap-0.5 text-center text-[9.5px] font-mono-num font-medium text-[#84748A] mb-1">
            {MON_WEEKDAYS_SHORT.map((lbl, i) => (
              <span key={`${masthead.code}-wd-${i}`}>{lbl}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-0.5">
            {cells.map((cell) => {
              if (!cell.inCurrentMonth) {
                return <span key={cell.dateKey} className="h-[22px]" aria-hidden="true" />;
              }
              const entry = entryMap.get(cell.dateKey);
              const hasTasks = (taskCountMap.get(cell.dateKey) || 0) > 0;
              const isToday = cell.dateKey === today;
              const isLeapDay = cell.dateKey.endsWith('-02-29');
              const isBirthday = isBirthdayOnDate(dob, cell.dateKey);

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => onOpenDate(cell.dateKey)}
                  title={
                    isBirthday
                      ? `${cell.dateKey} (Birthday!)`
                      : entry
                      ? `${cell.dateKey}: ${entry.title}`
                      : isLeapDay
                      ? `${cell.dateKey} (Leap day)`
                      : `Open ${cell.dateKey}`
                  }
                  className="relative h-[22px] rounded-md text-[10px] font-mono-num tabular-nums flex items-center justify-center transition-colors hover:bg-[#F3EAF0]"
                  style={
                    isToday
                      ? {
                          backgroundColor: masthead.accentHex,
                          color: '#FFFFFF',
                          fontWeight: 600,
                        }
                      : isBirthday
                      ? {
                          boxShadow: `inset 0 0 0 1.5px ${masthead.accentHex}`,
                          color: masthead.accentHex,
                          fontWeight: 700,
                        }
                      : entry
                      ? {
                          backgroundColor: masthead.washRgba,
                          color: '#2D2430',
                          fontWeight: 600,
                        }
                      : {
                          color: '#3F3343',
                        }
                  }
                >
                  <span>{cell.dayNumber}</span>
                  {(hasTasks || isLeapDay) && !isToday && (
                    <span
                      className="w-1 h-1 rounded-full absolute bottom-[1px]"
                      style={{ backgroundColor: masthead.accentHex }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer action: Jump to Month pill in Edit mode, quiet seasonal folio in Read mode */}
      <div className="mt-2.5 pt-2 border-t border-[#F4EDF2] flex items-center justify-center">
        {isReaderMode ? (
          <p className="font-mono-num text-[10px] tracking-wider text-[#7C6E81]">
            {masthead.numeral} · {masthead.weatherLabel}
          </p>
        ) : (
          <button
            type="button"
            onClick={() => onOpenMonth(monthIdx)}
            className="w-full h-7 rounded-full border border-[#E5DAE2] bg-white/92 text-[11px] font-medium text-[#3E3243] hover:text-[#2D2430] transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap"
            style={{
              borderColor: `${masthead.accentHex}45`,
            }}
          >
            <span>Jump to Month</span>
            <ArrowRight className="w-3 h-3" style={{ color: masthead.accentHex }} />
          </button>
        )}
      </div>
    </article>
  );
}

export function YearView({
  entries,
  tasks,
  coverTheme,
  accentColor,
  softColor,
  ribbonColor,
  plannerTitle,
  ownerName,
  motto,
  selectedDateKey,
  dob,
  onOpenDate,
  onMoveOrCopyTask,
  onMoveOrCopyEntry,
}: YearViewProps) {
  const initialYear = Number(selectedDateKey.slice(0, 4)) || new Date().getFullYear();
  const initialMonth = (Number(selectedDateKey.slice(5, 7)) || new Date().getMonth() + 1) - 1;

  const [year, setYear] = useState(initialYear);
  const [mode, setMode] = useState<'year' | 'month' | 'poster'>('year');
  const [mobilePage, setMobilePage] = useState<'left' | 'right'>('left');
  const [focusMonth, setFocusMonth] = useState(initialMonth);
  const [bookMode, setBookMode] = useState<'edit' | 'read'>('edit');
  const [weatherOverride, setWeatherOverride] = useState<WeatherParticleType | 'auto'>('auto');
  const [motionEnabled, setMotionEnabled] = useState(true);

  const { monthFlipDir, monthFlipId, triggerMonthFlip } = useLiquidSurface();
  const isReaderMode = bookMode === 'read';

  const entryMap = useMemo(() => {
    const map = new Map<string, PlannerEntry>();
    entries.forEach((e) => map.set(e.dateKey, e));
    return map;
  }, [entries]);

  const taskCountMap = useMemo(() => {
    const map = new Map<string, number>();
    tasks.forEach((t) => map.set(t.dateKey, (map.get(t.dateKey) || 0) + 1));
    return map;
  }, [tasks]);

  const yearStats = useMemo(() => {
    const prefix = `${year}-`;
    const yearEntries = entries.filter((e) => e.dateKey.startsWith(prefix));
    const memories = yearEntries.filter((e) => e.isMemory).length;
    return {
      totalDays: daysInYear(year),
      leap: isLeapYear(year),
      pagesWritten: yearEntries.length,
      memories,
    };
  }, [year, entries]);

  const monthlyWrittenCount = useMemo(() => {
    const counts = new Array<number>(12).fill(0);
    const prefix = `${year}-`;
    entries.forEach((e) => {
      if (e.dateKey.startsWith(prefix)) {
        const idx = Number(e.dateKey.slice(5, 7)) - 1;
        if (idx >= 0 && idx < 12) counts[idx] += 1;
      }
    });
    return counts;
  }, [year, entries]);

  const activeMasthead = useMemo(
    () => getMonthMasthead(focusMonth, coverTheme),
    [focusMonth, coverTheme]
  );
  const activeCoverMeta = useMemo(
    () => COVER_THEMES.find((t) => t.id === coverTheme) || COVER_THEMES[0],
    [coverTheme]
  );
  const prevMonthMeta = useMemo(() => getMonthMasthead(focusMonth - 1, coverTheme), [focusMonth, coverTheme]);
  const nextMonthMeta = useMemo(() => getMonthMasthead(focusMonth + 1, coverTheme), [focusMonth, coverTheme]);

  // Target item for the compact Move Data popover in the Year toolbar
  const quickMoveTarget = useMemo(() => {
    const selectedEntry = entryMap.get(selectedDateKey);
    if (selectedEntry) {
      return { kind: 'entry' as const, item: selectedEntry };
    }
    const latestEntry = entries[0];
    if (latestEntry) {
      return { kind: 'entry' as const, item: latestEntry };
    }
    const firstTask = tasks[0];
    if (firstTask) {
      return { kind: 'task' as const, item: firstTask };
    }
    return null;
  }, [entryMap, selectedDateKey, entries, tasks]);

  const today = todayKey();

  const stepMonth = (delta: number) => {
    triggerMonthFlip(delta >= 0 ? 'forward' : 'backward');
    const next = new Date(year, focusMonth + delta, 1, 12, 0, 0);
    setYear(next.getFullYear());
    setFocusMonth(next.getMonth());
  };

  const stepYear = (delta: number) => {
    triggerMonthFlip(delta >= 0 ? 'forward' : 'backward');
    setYear((y) => y + delta);
  };

  const openMonthDetail = (monthIdx: number) => {
    triggerMonthFlip(monthIdx >= focusMonth ? 'forward' : 'backward');
    setFocusMonth(monthIdx);
    setMode((prev) => (prev === 'poster' ? 'poster' : 'month'));
  };

  const flipClass =
    monthFlipDir === 'forward'
      ? 'animate-flip-forward'
      : monthFlipDir === 'backward'
      ? 'animate-flip-backward'
      : 'animate-page-in';

  const firstHalfIndices = [0, 1, 2, 3, 4, 5];
  const secondHalfIndices = [6, 7, 8, 9, 10, 11];

  return (
    <section aria-label="Yearly 365-day planner book spread" className="w-full">
      {/* Compact Editorial Year Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 mb-2.5 sm:mb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6C5E70] mb-1">
            <span className="font-mono-num tabular-nums">{yearStats.totalDays} days</span>
            {yearStats.leap && (
              <>
                <span aria-hidden="true">·</span>
                <span style={{ color: accentColor }}>Leap year</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono-num tabular-nums">{yearStats.pagesWritten} written</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num tabular-nums">{yearStats.memories} memories</span>
            <span aria-hidden="true">·</span>
            <span>Monday start</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#2D2430] tracking-tight text-balance">
            {mode === 'year'
              ? `${year} Year Spread`
              : mode === 'poster'
              ? `${activeMasthead.name} Paper-Cut World`
              : `${activeMasthead.name} ${year}`}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Reader Mode / Edit segmented pill */}
          <div
            role="group"
            aria-label="Spread view mode"
            className="flex items-center gap-0.5 p-1 rounded-full bg-white border border-[#E5DAE2]"
          >
            <button
              type="button"
              onClick={() => setBookMode('edit')}
              aria-pressed={!isReaderMode}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full transition-colors whitespace-nowrap"
              style={
                !isReaderMode
                  ? { backgroundColor: softColor, color: '#2D2430' }
                  : { color: '#6C5E70' }
              }
            >
              <PencilLine className="w-3.5 h-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => setBookMode('read')}
              aria-pressed={isReaderMode}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full transition-colors whitespace-nowrap"
              style={
                isReaderMode
                  ? { backgroundColor: softColor, color: '#2D2430' }
                  : { color: '#6C5E70' }
              }
            >
              <BookOpen className="w-3.5 h-3.5" />
              Reader Mode
            </button>
          </div>

          {/* 3D Paper-Cut World Poster Mode toggle */}
          <button
            type="button"
            onClick={() => {
              triggerMonthFlip(mode === 'poster' ? 'backward' : 'forward');
              setMode((prev) => (prev === 'poster' ? 'year' : 'poster'));
            }}
            aria-pressed={mode === 'poster'}
            className="inline-flex items-center gap-1.5 px-3 h-9 rounded-full border text-xs font-medium transition-colors whitespace-nowrap"
            style={
              mode === 'poster'
                ? { backgroundColor: accentColor, borderColor: accentColor, color: '#FFFFFF' }
                : { backgroundColor: '#FFFFFF', borderColor: '#E5DAE2', color: '#2D2430' }
            }
          >
            <Layers className="w-3.5 h-3.5" />
            Paper-Cut Poster
          </button>

          {/* Compact Move Data popover (visible in Edit mode when user has a page or task) */}
          {!isReaderMode && quickMoveTarget && (
            <MoveDataPopover
              sourceDateKey={quickMoveTarget.item.dateKey}
              itemLabel={
                quickMoveTarget.kind === 'entry'
                  ? `page (${quickMoveTarget.item.dateKey})`
                  : `task (${quickMoveTarget.item.dateKey})`
              }
              copyLabel={quickMoveTarget.kind === 'entry' ? 'As memory' : 'Copy item'}
              accentColor={accentColor}
              softColor={softColor}
              onConfirm={(targetDate, actionMode) => {
                if (quickMoveTarget.kind === 'entry') {
                  onMoveOrCopyEntry(quickMoveTarget.item, targetDate, actionMode);
                } else {
                  onMoveOrCopyTask(quickMoveTarget.item, targetDate, actionMode);
                }
              }}
            />
          )}

          {/* Back to Year switcher */}
          {mode !== 'year' && (
            <button
              type="button"
              onClick={() => {
                triggerMonthFlip('backward');
                setMode('year');
              }}
              className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-white border border-[#E5DAE2] text-xs font-medium text-[#2D2430] hover:bg-[#F7F1F5] transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All 12 months
            </button>
          )}

          {/* Prev / This year / Next steppers */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => (mode === 'year' ? stepYear(-1) : stepMonth(-1))}
              aria-label={mode === 'year' ? 'Previous year' : 'Previous month'}
              className="w-9 h-9 rounded-xl bg-white border border-[#E5DAE2] flex items-center justify-center text-[#5A4B60] hover:bg-[#F7F1F5] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                triggerMonthFlip(
                  now.getFullYear() > year ||
                    (now.getFullYear() === year && now.getMonth() > focusMonth)
                    ? 'forward'
                    : 'backward'
                );
                setYear(now.getFullYear());
                setFocusMonth(now.getMonth());
              }}
              className="px-3 h-9 rounded-xl bg-white border border-[#E5DAE2] text-xs font-medium text-[#2D2430] hover:bg-[#F7F1F5] transition-colors whitespace-nowrap"
            >
              This year
            </button>
            <button
              type="button"
              onClick={() => (mode === 'year' ? stepYear(1) : stepMonth(1))}
              aria-label={mode === 'year' ? 'Next year' : 'Next month'}
              className="w-9 h-9 rounded-xl bg-white border border-[#E5DAE2] flex items-center justify-center text-[#5A4B60] hover:bg-[#F7F1F5] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Compact horizontal JAN–DEC bookmark strip for smaller viewports (<xl) */}
      <nav
        aria-label="Jump to month"
        className="xl:hidden mb-3 flex items-center gap-1 overflow-x-auto pb-1"
      >
        {Array.from({ length: 12 }, (_, idx) => {
          const m = getMonthMasthead(idx, coverTheme);
          const isCurrentTab = mode !== 'year' && focusMonth === idx;
          return (
            <button
              key={m.shortLabel}
              type="button"
              onClick={() => openMonthDetail(idx)}
              className="px-2.5 py-1.5 rounded-t-lg rounded-b-sm border text-[10px] font-mono-num font-medium tracking-wider whitespace-nowrap shrink-0 transition-transform"
              style={{
                backgroundColor: isCurrentTab ? '#FFFFFF' : m.tabColor,
                borderColor: isCurrentTab ? m.accentHex : '#E5DAE2',
                color: isCurrentTab ? m.accentHex : '#2D2430',
              }}
            >
              {m.shortLabel}
            </button>
          );
        })}
      </nav>

      {/* Mobile / Tablet single-page switcher for two-page Year & Poster spreads */}
      {mode !== 'month' && (
        <div className="lg:hidden mb-2 flex items-center gap-1 p-1 rounded-2xl bg-white/95 border border-[#E5DAE2]">
          <button
            type="button"
            onClick={() => setMobilePage('left')}
            aria-pressed={mobilePage === 'left'}
            className="flex-1 h-8 rounded-xl text-xs font-medium transition-colors whitespace-nowrap"
            style={
              mobilePage === 'left'
                ? { backgroundColor: softColor, color: '#2D2430' }
                : { color: '#6C5E70' }
            }
          >
            {mode === 'poster' ? 'Left · Poster World' : 'Left · Jan – Jun'}
          </button>
          <button
            type="button"
            onClick={() => setMobilePage('right')}
            aria-pressed={mobilePage === 'right'}
            className="flex-1 h-8 rounded-xl text-xs font-medium transition-colors whitespace-nowrap"
            style={
              mobilePage === 'right'
                ? { backgroundColor: softColor, color: '#2D2430' }
                : { color: '#6C5E70' }
            }
          >
            {mode === 'poster' ? 'Right · Weather & Months' : 'Right · Jul – Dec'}
          </button>
        </div>
      )}

      {/* 3D Open-book cotton spread + right-edge die-cut JAN–DEC bookmark tabs */}
      <div className="relative flex items-start gap-0">
        <div className="flex-1 min-w-0">
          <Interactive3DBook
            contentKey={`${mode}-${year}-${mode !== 'year' ? focusMonth : 'all'}-${bookMode}-${monthFlipId}`}
            coverColor={activeCoverMeta.accent}
            spineColor={activeCoverMeta.spine}
            ribbonColor={ribbonColor}
            accentColor={accentColor}
            prevLabel={mode === 'year' ? String(year - 1) : `${prevMonthMeta.shortLabel} ${focusMonth === 0 ? year - 1 : year}`}
            nextLabel={mode === 'year' ? String(year + 1) : `${nextMonthMeta.shortLabel} ${focusMonth === 11 ? year + 1 : year}`}
            folioLabel={mode === 'year' ? `${year} Almanac` : `${activeMasthead.code} · ${year}`}
            plannerTitle={plannerTitle}
            ownerName={ownerName}
            coverYear={year}
            motto={motto}
            isReaderMode={isReaderMode}
            showCenterBinding={mode !== 'month'}
            onTurnPrev={() => (mode === 'year' ? stepYear(-1) : stepMonth(-1))}
            onTurnNext={() => (mode === 'year' ? stepYear(1) : stepMonth(1))}
          >
            <div className={`relative rounded-[22px] sm:rounded-[28px] bg-white overflow-hidden ${flipClass}`}>

          {mode === 'year' ? (
            /* ================= 12-MONTH BOUND COTTON BOOK SPREAD (01 · JAN – 12 · DEC) ================= */
            <div className="relative z-0 grid grid-cols-1 lg:grid-cols-2 rounded-[22px] sm:rounded-[28px]">
              {/* LEFT BOUND COTTON PAGE: 01 · JAN – 06 · JUN */}
              <div
                className={`p-4 sm:p-5 lg:p-6 lg:pr-10 rounded-[22px] lg:rounded-r-none lg:rounded-l-[28px] flex-col justify-between bg-white ${
                  mobilePage === 'left' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#EFE7EE]">
                    <span className="font-mono-num text-[10px] tracking-[0.14em] text-[#7D6E82]">
                      01–06 · FIRST HALF
                    </span>
                    <span className="font-display italic text-xs text-[#7D6E82]">
                      Frost, Breeze &amp; Rain
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {firstHalfIndices.map((monthIdx) => (
                      <MonthWeatherCard
                        key={`${year}-${monthIdx}`}
                        year={year}
                        monthIdx={monthIdx}
                        coverTheme={coverTheme}
                        accentColor={accentColor}
                        softColor={softColor}
                        today={today}
                        dob={dob}
                        isReaderMode={isReaderMode}
                        entryMap={entryMap}
                        taskCountMap={taskCountMap}
                        writtenInMonth={monthlyWrittenCount[monthIdx]}
                        onOpenMonth={openMonthDetail}
                        onOpenDate={onOpenDate}
                      />
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-[#F0E8EE] flex items-center justify-between text-[10px] font-mono-num text-[#8C7C92]">
                  <span>p. 01 · January – June</span>
                  <span>{year}</span>
                </div>
              </div>

              {/* RIGHT BOUND COTTON PAGE: 07 · JUL – 12 · DEC */}
              <div
                className={`p-4 sm:p-5 lg:p-6 lg:pl-10 rounded-[22px] lg:rounded-l-none lg:rounded-r-[28px] flex-col justify-between bg-white ${
                  mobilePage === 'right' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#EFE7EE]">
                    <span className="font-mono-num text-[10px] tracking-[0.14em] text-[#7D6E82]">
                      07–12 · SECOND HALF
                    </span>
                    <span className="font-display italic text-xs text-[#7D6E82]">
                      Sun, Harvest &amp; Snow
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {secondHalfIndices.map((monthIdx) => (
                      <MonthWeatherCard
                        key={`${year}-${monthIdx}`}
                        year={year}
                        monthIdx={monthIdx}
                        coverTheme={coverTheme}
                        accentColor={accentColor}
                        softColor={softColor}
                        today={today}
                        dob={dob}
                        isReaderMode={isReaderMode}
                        entryMap={entryMap}
                        taskCountMap={taskCountMap}
                        writtenInMonth={monthlyWrittenCount[monthIdx]}
                        onOpenMonth={openMonthDetail}
                        onOpenDate={onOpenDate}
                      />
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-[#F0E8EE] flex items-center justify-between text-[10px] font-mono-num text-[#8C7C92]">
                  <span>Mochi Bunny Almanac</span>
                  <span>p. 02 · July – December</span>
                </div>
              </div>
            </div>
          ) : mode === 'poster' ? (
            /* ================= DYNAMIC 4:5 PAPER-CUT MINIATURE POSTER SPREAD ================= */
            <div className="relative z-0 grid grid-cols-1 lg:grid-cols-2 items-stretch rounded-[22px] sm:rounded-[28px]">
              {/* LEFT BOUND PAGE: Handcrafted 3D Paper-Cut World (4:5 with live motion & parallax) */}
              <div
                className={`p-4 sm:p-5 lg:p-6 lg:pr-10 rounded-[22px] lg:rounded-r-none lg:rounded-l-[28px] items-center justify-center ${
                  mobilePage === 'left' ? 'flex' : 'hidden lg:flex'
                }`}
                style={{ background: activeMasthead.washGradient }}
              >
                <div className="w-full max-w-[310px] sm:max-w-[340px] lg:max-w-[360px]">
                  <PaperCutPoster
                    masthead={activeMasthead}
                    year={year}
                    coverTheme={coverTheme}
                    particleOverride={weatherOverride}
                    motionEnabled={motionEnabled}
                    variant="poster"
                  />
                </div>
              </div>

              {/* RIGHT BOUND PAGE: Dynamic Weather Controls, Month Selector & Miniature Notes */}
              <div
                className={`p-5 sm:p-6 lg:p-7 lg:pl-10 rounded-[22px] lg:rounded-l-none lg:rounded-r-[28px] bg-white flex-col justify-between gap-5 ${
                  mobilePage === 'right' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                <div className="space-y-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p
                        className="font-mono-num text-[11px] tracking-[0.16em] uppercase font-medium"
                        style={{ color: activeMasthead.accentHex }}
                      >
                        {activeMasthead.code} · {activeMasthead.theme.seasonName} Edition
                      </p>
                      <h2
                        className={`font-display text-3xl sm:text-4xl text-[#2D2430] mt-1 leading-tight ${activeMasthead.titleClass}`}
                      >
                        {activeMasthead.name}
                      </h2>
                      <p className="font-display italic text-sm text-[#6C5E70] mt-1">
                        {activeMasthead.theme.posterCountry} — {activeMasthead.weatherLabel}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setMotionEnabled((prev) => !prev)}
                      aria-pressed={motionEnabled}
                      className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full border border-[#E5DAE2] bg-[#FAF5F7] text-xs font-medium text-[#2D2430] hover:bg-[#F2E9EF] transition-colors whitespace-nowrap shrink-0"
                    >
                      {motionEnabled ? (
                        <Pause className="w-3.5 h-3.5" style={{ color: activeMasthead.accentHex }} />
                      ) : (
                        <Play className="w-3.5 h-3.5" style={{ color: activeMasthead.accentHex }} />
                      )}
                      {motionEnabled ? 'Motion on' : 'Still'}
                    </button>
                  </div>

                  {/* Miniature landmarks description */}
                  <div className="py-4 border-y border-[#EFE7EE]">
                    <p className="text-[11px] font-mono-num uppercase tracking-wider text-[#7A6B7F] mb-1">
                      Handcrafted paper-cut details
                    </p>
                    <p className="text-sm text-[#4A3E4E] leading-relaxed">
                      {activeMasthead.theme.landmarks}
                    </p>
                    <p className="text-xs text-[#7A6B7F] mt-2">
                      Hover or move your pointer across the poster for layered 3D cardstock parallax.
                    </p>
                  </div>

                  {/* 12-Month Switcher */}
                  <div>
                    <p className="text-[11px] font-mono-num uppercase tracking-wider text-[#7A6B7F] mb-2">
                      Switch month
                    </p>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                      {Array.from({ length: 12 }, (_, idx) => {
                        const m = getMonthMasthead(idx, coverTheme);
                        const active = focusMonth === idx;
                        return (
                          <button
                            key={m.code}
                            type="button"
                            onClick={() => {
                              triggerMonthFlip(idx >= focusMonth ? 'forward' : 'backward');
                              setFocusMonth(idx);
                            }}
                            className="h-9 rounded-xl border text-[11px] font-mono-num font-medium transition-colors"
                            style={
                              active
                                ? {
                                    backgroundColor: m.accentHex,
                                    borderColor: m.accentHex,
                                    color: '#FFFFFF',
                                  }
                                : {
                                    backgroundColor: '#FAF5F7',
                                    borderColor: '#E5DAE2',
                                    color: '#3B2F40',
                                  }
                            }
                          >
                            {m.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Live Weather Animation Switcher */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[11px] font-mono-num uppercase tracking-wider text-[#7A6B7F]">
                        Live weather motion
                      </p>
                      <span className="text-[11px] font-mono-num text-[#7A6B7F]">
                        Active:{' '}
                        {weatherOverride === 'auto'
                          ? activeMasthead.theme.particleType
                          : weatherOverride}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {WEATHER_FILTER_OPTIONS.map((opt) => {
                        const active = weatherOverride === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setWeatherOverride(opt.id)}
                            className="px-3 h-8 rounded-full border text-xs font-medium transition-colors whitespace-nowrap"
                            style={
                              active
                                ? {
                                    backgroundColor: activeMasthead.washRgba,
                                    borderColor: activeMasthead.accentHex,
                                    color: '#2D2430',
                                  }
                                : {
                                    backgroundColor: '#FFFFFF',
                                    borderColor: '#E5DAE2',
                                    color: '#6C5E70',
                                  }
                            }
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#EFE7EE] flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-mono-num text-[#7A6B7F]">
                    {monthlyWrittenCount[focusMonth]} written pages in {activeMasthead.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setMode('month')}
                      className="inline-flex items-center gap-1.5 px-4 h-9 rounded-xl text-xs font-medium text-white whitespace-nowrap"
                      style={{ backgroundColor: activeMasthead.accentHex }}
                    >
                      Open {activeMasthead.shortLabel} calendar
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* ================= SINGLE MONTH DETAIL SPREAD ================= */
            <div className="relative z-0 rounded-[22px] sm:rounded-[28px]">
              <div
                className="relative overflow-hidden px-6 sm:px-9 pt-8 pb-6 rounded-t-[28px] border-b border-[#EFE7EE] flex flex-col sm:flex-row sm:items-center justify-between gap-6"
                style={{ background: activeMasthead.mastheadGradient }}
              >
                <WeatherParticleLayer
                  particleType={activeMasthead.theme.particleType}
                  accentHex={activeMasthead.accentHex}
                  dense={false}
                  animated={motionEnabled}
                />

                <div className="relative z-10">
                  <p
                    className="font-mono-num text-xs tracking-wider font-medium mb-1.5"
                    style={{ color: activeMasthead.accentHex }}
                  >
                    {activeMasthead.code} · {activeMasthead.numeral} / {year} ·{' '}
                    {activeMasthead.weatherLabel}
                  </p>
                  <h2
                    className={`font-display text-4xl sm:text-5xl leading-none text-[#2D2430] ${activeMasthead.titleClass}`}
                  >
                    {activeMasthead.name}
                  </h2>
                  <p className="text-sm text-[#5A4B60] mt-2 font-display italic">
                    {activeMasthead.theme.posterCountry} — {activeMasthead.caption}
                  </p>
                  <p className="mt-3 text-xs font-mono-num tabular-nums text-[#6C5E70]">
                    {entries.filter((e) => e.dateKey.startsWith(toMonthKey(year, focusMonth))).length}{' '}
                    written pages · Monday start
                  </p>
                  <button
                    type="button"
                    onClick={() => setMode('poster')}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium underline underline-offset-4 text-[#2D2430] hover:opacity-75 transition-opacity"
                  >
                    <Layers className="w-3.5 h-3.5" style={{ color: activeMasthead.accentHex }} />
                    View 4:5 paper-cut poster
                  </button>
                </div>

                <div className="relative z-10 w-[132px] sm:w-[152px] shrink-0">
                  <PaperCutPoster
                    masthead={activeMasthead}
                    year={year}
                    coverTheme={coverTheme}
                    motionEnabled={motionEnabled}
                    variant="compact"
                  />
                </div>
              </div>

              <div className="p-5 sm:p-8 rounded-b-[28px]">
                <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-mono-num font-medium text-[#6C5E70] mb-2">
                  {MON_WEEKDAYS_FULL.map((day) => (
                    <span key={day}>{day}</span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {getMonthCalendarCells(year, focusMonth, false).map((cell) => {
                    const entry = entryMap.get(cell.dateKey);
                    const taskCount = taskCountMap.get(cell.dateKey) || 0;
                    const isToday = cell.dateKey === today;
                    const isLeapDay = cell.dateKey.endsWith('-02-29');
                    const isBirthday = isBirthdayOnDate(dob, cell.dateKey);

                    return (
                      <button
                        key={cell.dateKey}
                        type="button"
                        onClick={() => onOpenDate(cell.dateKey)}
                        className={`min-h-[76px] sm:min-h-[96px] p-2.5 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                          cell.inCurrentMonth ? 'bg-white hover:border-[#D4BECB]' : 'bg-[#FAF7F9] opacity-45'
                        }`}
                        style={{
                          borderColor:
                            isToday || isBirthday
                              ? activeMasthead.accentHex
                              : entry
                              ? `${activeMasthead.accentHex}55`
                              : '#EFE7EE',
                          backgroundColor: isToday ? activeMasthead.washRgba : undefined,
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className="font-mono-num tabular-nums text-xs font-medium"
                            style={{
                              color: isToday || isBirthday ? activeMasthead.accentHex : '#2D2430',
                            }}
                          >
                            {cell.dayNumber}
                          </span>
                          {isBirthday ? (
                            <span
                              className="text-[10px] font-medium"
                              style={{ color: activeMasthead.accentHex }}
                            >
                              Bday
                            </span>
                          ) : isLeapDay ? (
                            <span
                              className="text-[10px] font-medium"
                              style={{ color: activeMasthead.accentHex }}
                            >
                              Leap
                            </span>
                          ) : null}
                        </div>

                        <div className="space-y-0.5">
                          {entry && (
                            <p className="text-[11px] leading-tight text-[#2D2430] truncate hidden sm:block">
                              {entry.title}
                            </p>
                          )}
                          {taskCount > 0 && (
                            <p className="text-[10px] font-mono-num tabular-nums text-[#6C5E70]">
                              {taskCount} {taskCount === 1 ? 'item' : 'items'}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
            </div>
          </Interactive3DBook>
        </div>

        {/* Right-edge die-cut JAN–DEC bookmark tabs (xl desktop open-book stationery detail) */}
        <nav
          aria-label="JAN to DEC bookmark tabs"
          className="hidden xl:flex flex-col justify-center gap-1 ml-2.5 py-5 z-20 shrink-0"
        >
          {Array.from({ length: 12 }, (_, idx) => {
            const m = getMonthMasthead(idx, coverTheme);
            const isSelected = mode !== 'year' && focusMonth === idx;
            return (
              <button
                key={m.shortLabel}
                type="button"
                onClick={() => openMonthDetail(idx)}
                title={`${m.code} — ${m.weatherLabel} (${m.caption})`}
                className={`h-[38px] w-11 rounded-r-lg border border-l-0 flex flex-col items-center justify-center transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  isSelected ? 'translate-x-1.5 shadow-xs' : 'hover:translate-x-1'
                }`}
                style={{
                  backgroundColor: isSelected ? '#FFFFFF' : m.tabColor,
                  borderColor: isSelected ? m.accentHex : '#DDD0DA',
                }}
              >
                <span className="text-[8.5px] font-mono-num tabular-nums text-[#7A6B7F] leading-none">
                  {String(m.month).padStart(2, '0')}
                </span>
                <span
                  className="text-[10px] font-mono-num font-semibold tracking-wider leading-tight mt-0.5"
                  style={{ color: isSelected ? m.accentHex : '#3B2F40' }}
                >
                  {m.shortLabel}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </section>
  );
}
