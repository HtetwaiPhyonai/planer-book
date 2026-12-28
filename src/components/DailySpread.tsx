import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Clock,
  Cloud,
  CloudRain,
  Droplets,
  Plus,
  Sun,
  Trash2,
  Wind,
} from 'lucide-react';
import {
  COVER_THEMES,
  CoverTheme,
  MOOD_OPTIONS,
  MoodType,
  PlannerEntry,
  PlannerTask,
  SCHEMA_LIMITS,
  STICKER_OPTIONS,
  StickerType,
  TaskKind,
  TaskPriority,
  WEATHER_OPTIONS,
  WeatherType,
} from '../types/planner';
import {
  daysInYear,
  formatLongDate,
  formatShortDate,
  getDayOfYear,
  getISOWeekKey,
  relativeDayLabel,
  shiftDateKey,
  yearFromDateKey,
} from '../lib/dates';
import { getMastheadForDateKey } from '../lib/seasonalTheme';
import { useLiquidSurface } from './LiquidSurfaceController';
import { MoveActionMode, MoveDataPopover } from './MoveDataPopover';
import { WeatherParticleLayer } from './PaperCutPoster';
import { Interactive3DBook } from './Interactive3DBook';
import {
  DEEP_NOTE_MAX,
  DEEP_NOTE_PROMPTS,
  SHORT_NOTE_MAX,
  composeDailyNote,
  parseDailyNote,
} from '../lib/noteFormat';

interface DailySpreadProps {
  selectedDateKey: string;
  onSelectDateKey: (dateKey: string) => void;
  bookMode: 'edit' | 'read';
  onBookModeChange: (mode: 'edit' | 'read') => void;
  entry: PlannerEntry | undefined;
  allEntryDateKeys: Set<string>;
  tasks: PlannerTask[];
  coverTheme: CoverTheme;
  accentColor: string;
  softColor: string;
  ribbonColor: string;
  plannerTitle?: string;
  ownerName?: string;
  motto?: string;
  savingLabel: string | null;
  onUpsertEntry: (
    dateKey: string,
    patch: Partial<
      Pick<
        PlannerEntry,
        'title' | 'mood' | 'weather' | 'note' | 'gratitude' | 'sticker' | 'waterCups' | 'isMemory'
      >
    >,
    debounce?: boolean
  ) => void;
  onAddTask: (
    dateKey: string,
    text: string,
    timeSlot: string,
    priority: TaskPriority,
    kind?: TaskKind,
    endTime?: string
  ) => void;
  onToggleTask: (task: PlannerTask) => void;
  onDeleteTask: (taskId: string) => void;
  onMoveOrCopyTask: (task: PlannerTask, targetDateKey: string, mode: MoveActionMode) => void;
  onMoveOrCopyEntry: (entry: PlannerEntry, targetDateKey: string, mode: MoveActionMode) => void;
}

const WEATHER_ICONS: Record<WeatherType, typeof Sun> = {
  sunny: Sun,
  cloudy: Cloud,
  rainy: CloudRain,
  breezy: Wind,
};

const PRIORITY_LABEL: Record<TaskPriority, { text: string; className: string }> = {
  gentle: { text: 'Gentle', className: 'text-[#3E7B61]' },
  normal: { text: 'Routine', className: 'text-[#5E564E]' },
  important: { text: 'Priority', className: 'text-[#A9395E] font-semibold' },
};

function DisclosureSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const contentId = useId();

  return (
    <section className="planner-disclosure rounded-xl border border-[#E8DDE5] bg-white/80">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-11 w-full items-center justify-between gap-3 px-3 text-left text-xs font-medium text-[#2D2430]"
      >
        <span>{title}</span>
        <ChevronDown
          aria-hidden="true"
          className={`w-4 h-4 shrink-0 text-[#5E564E] transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      <div
        id={contentId}
        className="planner-disclosure-content"
        data-open={open}
        aria-hidden={!open}
        inert={!open}
      >
        <div>
          <div className="px-3 pb-3">{children}</div>
        </div>
      </div>
    </section>
  );
}

export function DailySpread({
  selectedDateKey,
  onSelectDateKey,
  bookMode,
  onBookModeChange,
  entry,
  allEntryDateKeys,
  tasks,
  coverTheme,
  accentColor,
  softColor,
  ribbonColor,
  plannerTitle,
  ownerName,
  motto,
  savingLabel,
  onUpsertEntry,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onMoveOrCopyTask,
  onMoveOrCopyEntry,
}: DailySpreadProps) {
  const [mobilePage, setMobilePage] = useState<'left' | 'right'>('left');
  const [leftTab, setLeftTab] = useState<TaskKind>('task');
  const [taskText, setTaskText] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [endTime, setEndTime] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('normal');
  const shortNoteRef = useRef<HTMLTextAreaElement | null>(null);
  const deepNoteRef = useRef<HTMLTextAreaElement | null>(null);

  const { pageFlipDir, pageFlipId, triggerPageFlip } = useLiquidSurface();

  const selectedYear = yearFromDateKey(selectedDateKey);
  const dayOfYear = getDayOfYear(selectedDateKey);
  const totalYearDays = daysInYear(selectedYear);
  const isoWeekKey = getISOWeekKey(selectedDateKey);
  const masthead = useMemo(
    () => getMastheadForDateKey(selectedDateKey, coverTheme),
    [selectedDateKey, coverTheme]
  );
  const activeCoverMeta = useMemo(
    () => COVER_THEMES.find((t) => t.id === coverTheme) || COVER_THEMES[0],
    [coverTheme]
  );
  const prevDateKey = shiftDateKey(selectedDateKey, -1);
  const nextDateKey = shiftDateKey(selectedDateKey, 1);

  const flipToDate = (nextDateKey: string) => {
    if (nextDateKey === selectedDateKey) return;
    triggerPageFlip(nextDateKey > selectedDateKey ? 'forward' : 'backward');
    onSelectDateKey(nextDateKey);
  };

  const currentTitle = entry?.title ?? '';
  const currentNote = entry?.note ?? '';
  const { shortNote, deepNote } = useMemo(() => parseDailyNote(currentNote), [currentNote]);
  const currentGratitude = entry?.gratitude ?? '';
  const currentMood: MoodType = entry?.mood ?? 'cozy';
  const currentWeather: WeatherType = entry?.weather ?? 'sunny';
  const currentSticker: StickerType = entry?.sticker ?? 'tea';
  const currentWater = entry?.waterCups ?? 0;
  const isMemory = Boolean(entry?.isMemory);

  // Auto-grow Short & Deep note textareas so the diary page scrolls cleanly in one single flow
  useEffect(() => {
    const el = shortNoteRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(160, Math.max(68, el.scrollHeight))}px`;
  }, [shortNote, bookMode, mobilePage, selectedDateKey]);

  useEffect(() => {
    const el = deepNoteRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(320, Math.max(156, el.scrollHeight))}px`;
  }, [deepNote, bookMode, mobilePage, selectedDateKey]);

  const moodMeta = MOOD_OPTIONS.find((m) => m.id === currentMood) || MOOD_OPTIONS[2];
  const weatherMeta = WEATHER_OPTIONS.find((w) => w.id === currentWeather) || WEATHER_OPTIONS[0];
  const stickerMeta = STICKER_OPTIONS.find((s) => s.id === currentSticker) || STICKER_OPTIONS[0];

  const dailyParticleType =
    currentWeather === 'rainy'
      ? 'drizzle'
      : currentWeather === 'breezy'
      ? masthead.theme.seasonName === 'Autumn'
        ? 'leaves'
        : masthead.theme.seasonName === 'Winter'
        ? 'snow'
        : 'petals'
      : currentWeather === 'cloudy'
      ? masthead.theme.seasonName === 'Winter'
        ? 'frost'
        : 'dew'
      : masthead.theme.particleType;

  const dayAllItems = useMemo(
    () => tasks.filter((t) => t.dateKey === selectedDateKey),
    [tasks, selectedDateKey]
  );

  const dayTasks = useMemo(
    () => dayAllItems.filter((t) => t.kind !== 'schedule'),
    [dayAllItems]
  );

  const daySchedule = useMemo(
    () =>
      dayAllItems
        .filter((t) => t.kind === 'schedule')
        .slice()
        .sort((a, b) => (a.timeSlot || '99:99').localeCompare(b.timeSlot || '99:99')),
    [dayAllItems]
  );

  const activeItems = leftTab === 'schedule' ? daySchedule : dayTasks;
  const completedCount = dayTasks.filter((t) => t.completed).length;

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskText.trim()) return;
    onAddTask(
      selectedDateKey,
      taskText,
      timeSlot,
      priority,
      leftTab,
      leftTab === 'schedule' ? endTime : ''
    );
    setTaskText('');
    setTimeSlot('');
    setEndTime('');
    setPriority('normal');
  };

  const flipClass =
    pageFlipDir === 'forward'
      ? 'animate-flip-forward'
      : pageFlipDir === 'backward'
      ? 'animate-flip-backward'
      : 'animate-page-in';

  return (
    <section aria-label="Daily planner book spread" className="mx-auto w-full max-w-[1180px]">
      {/* Mobile / Tablet pocket-diary page switcher (desktop shows both pages side-by-side) */}
      <div className="lg:hidden mb-2 flex items-center gap-1 p-1 rounded-2xl bg-white/95 border border-[#E5DAE2]">
        <button
          type="button"
          onClick={() => setMobilePage('left')}
          aria-pressed={mobilePage === 'left'}
          className="flex-1 h-8 rounded-xl text-xs font-medium transition-colors whitespace-nowrap"
          style={
            mobilePage === 'left'
              ? { backgroundColor: softColor, color: '#2D2430' }
              : { color: '#5E564E' }
          }
        >
          Left · Plan ({dayTasks.length})
        </button>
        <button
          type="button"
          onClick={() => setMobilePage('right')}
          aria-pressed={mobilePage === 'right'}
          className="flex-1 h-8 rounded-xl text-xs font-medium transition-colors whitespace-nowrap"
          style={
            mobilePage === 'right'
              ? { backgroundColor: softColor, color: '#2D2430' }
              : { color: '#5E564E' }
          }
        >
          Right · Notes {shortNote || deepNote ? '· •' : ''}
        </button>
      </div>

      {/* Physical 3D open planner book with press/click hand page-rolling */}
      <Interactive3DBook
        contentKey={`${selectedDateKey}-${bookMode}-${pageFlipId}`}
        coverColor={activeCoverMeta.accent}
        spineColor={activeCoverMeta.spine}
        ribbonColor={ribbonColor}
        accentColor={accentColor}
        prevLabel={formatShortDate(prevDateKey)}
        nextLabel={formatShortDate(nextDateKey)}
        folioLabel={`Day ${dayOfYear} of ${totalYearDays}`}
        plannerTitle={plannerTitle}
        ownerName={ownerName}
        coverYear={selectedYear}
        motto={motto}
        isReaderMode={bookMode === 'read'}
        onTurnPrev={() => flipToDate(prevDateKey)}
        onTurnNext={() => flipToDate(nextDateKey)}
      >
        <div className={`relative h-full rounded-[14px] overflow-hidden ${flipClass}`}>
          {/* Seasonal watercolor wash & dynamic weather particles along the top of the open spread */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-20 rounded-t-[14px] overflow-hidden z-0"
            style={{ background: masthead.washGradient }}
          >
            <WeatherParticleLayer
              particleType={dailyParticleType}
              accentHex={masthead.accentHex}
              dense={false}
            />
          </div>

          {/* Edge-click page turn hotspots in Reader Mode */}
          {bookMode === 'read' && (
            <>
              <button
                type="button"
                onClick={() => flipToDate(shiftDateKey(selectedDateKey, -1))}
                aria-label="Turn to previous day"
                className="hidden lg:flex items-center justify-start pl-3 group absolute inset-y-0 left-0 w-16 z-20 bg-gradient-to-r from-[#2D2430]/[0.03] to-transparent opacity-0 hover:opacity-100 transition-opacity"
              >
                <span className="w-8 h-8 rounded-full bg-white/90 border border-[#E5DAE2] flex items-center justify-center text-[#5A4B60] shadow-sm">
                  <ChevronLeft className="w-4 h-4" />
                </span>
              </button>
              <button
                type="button"
                onClick={() => flipToDate(shiftDateKey(selectedDateKey, 1))}
                aria-label="Turn to next day"
                className="hidden lg:flex items-center justify-end pr-3 group absolute inset-y-0 right-0 w-16 z-20 bg-gradient-to-l from-[#2D2430]/[0.03] to-transparent opacity-0 hover:opacity-100 transition-opacity"
              >
                <span className="w-8 h-8 rounded-full bg-white/90 border border-[#E5DAE2] flex items-center justify-center text-[#5A4B60] shadow-sm">
                  <ChevronRight className="w-4 h-4" />
                </span>
              </button>
            </>
          )}

          {bookMode === 'read' ? (
            /* ================= READER SPREAD MODE ================= */
            <div className="relative z-10 grid h-full grid-cols-1 lg:grid-cols-2">
              {/* LEFT READER PAGE: Date Masthead, Marginalia, Clean Agenda & Tasks */}
              <div
                data-book-scroll="true"
                className={`min-h-0 p-3.5 sm:p-4 ps-6 pe-6 book-page-face lg:pr-10 rounded-[14px] lg:rounded-r-none lg:rounded-l-[14px] flex-col justify-between gap-3 paper-dotgrid ${
                  mobilePage === 'left' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num text-[#5E564E] tracking-wide mb-2">
                    <span>{masthead.code} · {masthead.numeral}</span>
                    <span aria-hidden="true">/</span>
                    <span>{masthead.seasonLabel}</span>
                    <span aria-hidden="true">/</span>
                    <span>D{dayOfYear} of {totalYearDays}</span>
                  </div>

                  <h1
                    className={`font-display text-2xl leading-tight text-[#2D2430] text-balance ${masthead.titleClass}`}
                  >
                    {formatLongDate(selectedDateKey)}
                  </h1>

                  {/* Subtle Reader marginalia strip */}
                  <div className="mt-3 pt-3 border-t border-[#ECE2EA] grid grid-cols-2 gap-3 text-xs text-[#5E564E]">
                    <div>
                      <span className="block text-[10px] font-mono-num text-[#8C7C92]">
                        ATMOSPHERE
                      </span>
                      <span className="mt-0.5 block text-[#2D2430]">
                        {moodMeta.label} · {weatherMeta.label}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-mono-num text-[#8C7C92]">
                        HYDRATION &amp; WEEK
                      </span>
                      <span className="mt-0.5 block text-[#2D2430] font-mono-num">
                        {currentWater}/8 cups · {isoWeekKey.slice(-3)}
                      </span>
                    </div>
                  </div>

                  {/* Schedule timeline read-only */}
                  {daySchedule.length > 0 && (
                    <div className="mt-4">
                      <p className="text-[11px] font-mono-num text-[#8C7C92] mb-2.5">
                        Daily schedule
                      </p>
                      <ul className="space-y-1.5">
                        {daySchedule.map((item) => (
                          <li key={item.id} className="flex items-baseline gap-3 text-sm">
                            <span className="font-mono-num text-xs text-[#5E564E] w-24 shrink-0">
                              {item.timeSlot
                                ? item.endTime
                                  ? `${item.timeSlot}–${item.endTime}`
                                  : item.timeSlot
                                : 'Anytime'}
                            </span>
                            <span
                              className={
                                item.completed
                                  ? 'line-through text-[#8E7F94]'
                                  : 'text-[#2D2430]'
                              }
                            >
                              {item.text}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Tasks read-only */}
                  <div className="mt-4">
                    <p className="text-[11px] font-mono-num text-[#8C7C92] mb-2.5">
                      Notes &amp; to-dos · {completedCount}/{dayTasks.length}
                    </p>
                    {dayTasks.length === 0 ? (
                      <p className="text-sm italic font-display text-[#8E7F94]">
                        An open, unhurried page.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {dayTasks.map((task) => (
                          <li key={task.id} className="flex items-start gap-2.5 text-xs">
                            <span
                              className="mt-1.5 w-2 h-2 rounded-full shrink-0"
                              style={{
                                backgroundColor: task.completed ? accentColor : 'transparent',
                                border: task.completed ? 'none' : '1.5px solid #BFAEC0',
                              }}
                            />
                            <div className="min-w-0">
                              <span
                                className={
                                  task.completed
                                    ? 'line-through text-[#8E7F94]'
                                    : 'text-[#2D2430]'
                                }
                              >
                                {task.text}
                              </span>
                              {task.timeSlot && (
                                <span className="ml-2 font-mono-num text-xs text-[#8A7B90]">
                                  {task.timeSlot}
                                </span>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Left folio footer + quiet marginalia */}
                <div className="pt-3 border-t border-[#EFE7EE] flex items-center justify-between text-[10px] font-mono-num text-[#8A7B90]">
                  <span>p. {dayOfYear}a · {formatShortDate(selectedDateKey)}</span>
                  <span>Use ← / → keys to turn</span>
                </div>
              </div>

              {/* RIGHT READER PAGE: Storybook Journal Spread & Bunny Illustration */}
              <div
                data-book-scroll="true"
                className={`min-h-0 p-3.5 sm:p-4 ps-6 pe-6 book-page-face lg:pl-10 rounded-[14px] lg:rounded-l-none lg:rounded-r-[14px] bg-white flex-col justify-between gap-3 ${
                  mobilePage === 'right' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <span className="text-[11px] font-mono-num text-[#8A7B90]">
                      {isMemory ? 'Bookmarked memory' : 'Journal reflection'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onBookModeChange('edit')}
                      className="text-xs font-medium text-[#5E564E] hover:text-[#2D2430] underline underline-offset-4"
                    >
                      Edit page
                    </button>
                  </div>

                  <h2 className="font-display text-xl sm:text-2xl italic font-normal text-[#2D2430] leading-snug text-balance">
                    {currentTitle || 'Untitled page'}
                  </h2>

                  {shortNote && (
                    <div
                      className="mt-3 px-3 py-2 rounded-xl border border-[#EFE6EC]"
                      style={{ backgroundColor: softColor }}
                    >
                      <p className="text-[10px] font-mono-num uppercase tracking-wider text-[#7D6C7C] mb-1">
                        Short note
                      </p>
                      <p className="font-display italic text-[15px] leading-relaxed text-[#2D2430]">
                        {shortNote}
                      </p>
                    </div>
                  )}

                  <div className="mt-3 paper-ruled min-h-[120px] py-1">
                    {deepNote ? (
                      <p className="text-[15px] leading-[32px] text-[#2D2430] whitespace-pre-wrap">
                        {deepNote}
                      </p>
                    ) : (
                      <p className="text-[15px] leading-[32px] italic text-[#9A8BA0]">
                        No deep reflection written for this day yet.
                      </p>
                    )}
                  </div>

                  {currentGratitude && (
                    <div className="mt-6 pt-4 border-t border-[#EFE7EE]">
                      <p className="text-[11px] font-mono-num text-[#8C7C92] mb-1">
                        One small good thing
                      </p>
                      <p className="font-display italic text-base text-[#2D2430]">
                        “{currentGratitude}”
                      </p>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[#EFE7EE] flex items-end justify-between gap-2">
                  <div className="text-[11px] font-mono-num text-[#8A7B90]">
                    <p>{stickerMeta.label}</p>
                    <p className="mt-0.5">p. {dayOfYear}b · {selectedYear}</p>
                  </div>

                  {stickerMeta.src && (
                    <div className="w-16 h-16 shrink-0 rounded-xl overflow-hidden bg-white">
                      <img
                        src={stickerMeta.src}
                        alt={`${stickerMeta.label} bunny watercolor illustration`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain mix-blend-multiply select-none pointer-events-none"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* ================= EDIT SPREAD MODE ================= */
            <div className="relative z-10 grid h-full grid-cols-1 lg:grid-cols-2">
              {/* LEFT PAGE: Day-of-Year + Tasks / Daily Schedule */}
              <div
                data-book-scroll="true"
                className={`min-h-0 p-3 sm:p-4 ps-6 pe-6 book-page-face lg:pr-9 rounded-[14px] lg:rounded-r-none lg:rounded-l-[14px] flex-col justify-between gap-3 paper-dotgrid ${
                  mobilePage === 'left' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5E564E] mb-1.5">
                    <span>{relativeDayLabel(selectedDateKey)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      Day {dayOfYear} of {totalYearDays}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{masthead.seasonLabel}</span>
                    {savingLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span style={{ color: accentColor }}>{savingLabel}</span>
                      </>
                    )}
                  </div>

                  <h1
                    className={`font-display text-2xl sm:text-3xl text-[#2D2430] text-balance ${masthead.titleClass}`}
                  >
                    {formatLongDate(selectedDateKey)}
                  </h1>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#5E564E]">
                    <span className="font-mono-num">
                      {completedCount}/{dayTasks.length} tasks done
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{daySchedule.length} time blocks</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{currentWater}/8 water</span>
                  </div>

                  {/* Tasks vs Daily Schedule segmented switch */}
                  <div className="mt-3 flex items-center gap-1 p-1 rounded-xl bg-[#F4EDF2] w-fit">
                    <button
                      type="button"
                      onClick={() => setLeftTab('task')}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                        leftTab === 'task'
                          ? 'bg-white text-[#2D2430] shadow-xs'
                          : 'text-[#5E564E] hover:text-[#2D2430]'
                      }`}
                    >
                      Tasks ({dayTasks.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setLeftTab('schedule')}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                        leftTab === 'schedule'
                          ? 'bg-white text-[#2D2430] shadow-xs'
                          : 'text-[#5E564E] hover:text-[#2D2430]'
                      }`}
                    >
                      Schedule ({daySchedule.length})
                    </button>
                  </div>

                  {/* Inline quick-add form — fixed unclipped Time (optional) width */}
                  <form
                    onSubmit={handleTaskSubmit}
                    className="mt-3 pt-3 border-t border-[#ECE2EA] flex flex-col gap-2"
                  >
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={taskText}
                        onChange={(e) => setTaskText(e.target.value)}
                        maxLength={SCHEMA_LIMITS.TASK_TEXT_MAX}
                        placeholder={
                          leftTab === 'schedule'
                            ? 'Add a time block (e.g. Tea & reading)...'
                            : 'Add a plan or little errand...'
                        }
                        className="flex-1 min-w-0 h-9 px-3 rounded-xl bg-white border border-[#DFD2DC] text-xs text-[#2D2430] placeholder:text-[#96889B] focus:border-[#C94C74] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="h-9 px-3 rounded-xl text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-opacity hover:opacity-92"
                        style={{ backgroundColor: accentColor }}
                      >
                        <Plus className="w-4 h-4" />
                        Add
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={timeSlot}
                        onChange={(e) => setTimeSlot(e.target.value)}
                        maxLength={SCHEMA_LIMITS.TASK_TIME_MAX}
                        placeholder={leftTab === 'schedule' ? 'Start (09:00)' : 'Time (optional)'}
                        className="w-40 sm:w-44 h-9 px-3 rounded-lg bg-white border border-[#E5DAE2] text-xs text-[#2D2430] font-mono-num placeholder:font-sans placeholder:text-[#96889B] focus:outline-none focus:border-[#C94C74]"
                      />
                      {leftTab === 'schedule' && (
                        <input
                          type="text"
                          value={endTime}
                          onChange={(e) => setEndTime(e.target.value)}
                          maxLength={SCHEMA_LIMITS.TASK_TIME_MAX}
                          placeholder="End (10:30)"
                          className="w-32 h-9 px-3 rounded-lg bg-white border border-[#E5DAE2] text-xs text-[#2D2430] font-mono-num placeholder:font-sans placeholder:text-[#96889B] focus:outline-none focus:border-[#C94C74]"
                        />
                      )}
                      <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#F4EDF2]">
                        {(['gentle', 'normal', 'important'] as TaskPriority[]).map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setPriority(p)}
                            className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 ${
                              priority === p
                                ? 'bg-white text-[#2D2430] font-medium shadow-xs'
                                : 'text-[#5E564E] hover:text-[#2D2430]'
                            }`}
                          >
                            {PRIORITY_LABEL[p].text}
                          </button>
                        ))}
                      </div>
                    </div>
                  </form>

                  {/* Active List with Move to... popover */}
                  <div className="mt-3 divide-y divide-[#EFE7EE]">
                    {activeItems.length === 0 ? (
                      <div className="py-10 text-center">
                        <p className="text-sm text-[#5E564E]">
                          {leftTab === 'schedule'
                            ? 'No time blocks planned yet for this day.'
                            : 'Nothing scheduled yet for this page.'}
                        </p>
                        <p className="text-xs text-[#918296] mt-1">
                          {leftTab === 'schedule'
                            ? 'Add a gentle morning, afternoon, or evening block above.'
                            : 'Tuck in one gentle task above to get started.'}
                        </p>
                      </div>
                    ) : (
                      activeItems.map((task) => {
                        const pMeta = PRIORITY_LABEL[task.priority];
                        const rangeText =
                          leftTab === 'schedule' && task.timeSlot
                            ? task.endTime
                              ? `${task.timeSlot} – ${task.endTime}`
                              : task.timeSlot
                            : task.timeSlot;

                        return (
                          <div
                            key={task.id}
                            className="group flex items-start gap-2.5 py-2 min-h-[42px]"
                          >
                            <button
                              type="button"
                              onClick={() => onToggleTask(task)}
                              aria-label={
                                task.completed
                                  ? `Mark "${task.text}" incomplete`
                                  : `Mark "${task.text}" complete`
                              }
                              className="mt-0.5 size-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors"
                              style={
                                task.completed
                                  ? {
                                      backgroundColor: accentColor,
                                      borderColor: accentColor,
                                      color: '#FFFFFF',
                                    }
                                  : {
                                      borderColor: '#CBB8C7',
                                      backgroundColor: '#FFFFFF',
                                    }
                              }
                            >
                              {task.completed && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                            </button>

                            <div className="flex-1 min-w-0">
                              <button
                                type="button"
                                onClick={() => onToggleTask(task)}
                                className={`text-left w-full text-sm leading-snug transition-colors ${
                                  task.completed
                                    ? 'line-through text-[#94859A]'
                                    : 'text-[#2D2430]'
                                }`}
                              >
                                {task.text}
                              </button>
                              <div className="mt-1 flex items-center gap-2 text-xs text-[#5E564E]">
                                {rangeText && (
                                  <>
                                    <span className="inline-flex items-center gap-1 font-mono-num">
                                      {leftTab === 'schedule' && <Clock className="w-3 h-3" />}
                                      {rangeText}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                  </>
                                )}
                                <span className={pMeta.className}>{pMeta.text}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <MoveDataPopover
                                sourceDateKey={task.dateKey}
                                itemLabel={leftTab === 'schedule' ? 'time block' : 'task'}
                                copyLabel="Copy item"
                                accentColor={accentColor}
                                softColor={softColor}
                                compact
                                onConfirm={(targetDate, mode) =>
                                  onMoveOrCopyTask(task, targetDate, mode)
                                }
                              />
                              <button
                                type="button"
                                onClick={() => onDeleteTask(task.id)}
                                aria-label={`Delete "${task.text}"`}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9A8BA0] hover:text-[#A9395E] hover:bg-[#FAEBF0] transition-colors shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Bottom hydration log */}
                <div className="pt-2 border-t border-[#ECE2EA] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-[#2D2430]">Water glasses</p>
                    <p className="text-xs text-[#5E564E] font-mono-num">
                      {currentWater} of {SCHEMA_LIMITS.WATER_MAX} logged
                    </p>
                  </div>
                  <div className="flex max-w-full flex-wrap items-center justify-end gap-1 sm:gap-2">
                    {Array.from({ length: SCHEMA_LIMITS.WATER_MAX }, (_, idx) => {
                      const cupNum = idx + 1;
                      const filled = cupNum <= currentWater;
                      return (
                        <button
                          key={cupNum}
                          type="button"
                          onClick={() =>
                            onUpsertEntry(selectedDateKey, {
                              waterCups: cupNum === currentWater ? cupNum - 1 : cupNum,
                            })
                          }
                          aria-label={`Set water count to ${cupNum}`}
                          className="size-10 sm:size-11 rounded-lg flex items-center justify-center transition-[transform,background-color,color] duration-200 active:scale-90"
                          style={{
                            backgroundColor: filled ? '#EDF2FA' : 'transparent',
                            color: filled ? '#466AA8' : '#C9BAC7',
                          }}
                        >
                          <Droplets
                            className="w-4 h-4 transition-[fill] duration-200"
                            fill={filled ? '#466AA8' : 'none'}
                            strokeWidth={1.8}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* RIGHT PAGE: Journal Title, Memory & Move controls, Short + Deep Notes, Gratitude & Bunny Sticker */}
              <div
                data-book-scroll="true"
                className={`min-h-0 p-3.5 sm:p-4 ps-6 pe-6 book-page-face lg:pl-9 rounded-[14px] lg:rounded-l-none lg:rounded-r-[14px] bg-white flex-col justify-between gap-3 ${
                  mobilePage === 'right' ? 'flex' : 'hidden lg:flex'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor="entry-title-input" className="sr-only">
                      Page title
                    </label>
                    <input
                      id="entry-title-input"
                      type="text"
                      value={currentTitle}
                      maxLength={SCHEMA_LIMITS.ENTRY_TITLE_MAX}
                      onChange={(e) =>
                        onUpsertEntry(selectedDateKey, { title: e.target.value }, true)
                      }
                      placeholder="Give today a sweet title..."
                      className="flex-1 min-w-[160px] font-display text-xl sm:text-2xl font-medium text-[#2D2430] placeholder:text-[#A898AC] bg-transparent border-b border-transparent focus:border-[#E5DAE2] focus:outline-none pb-1.5"
                    />
                    <div className="flex items-center gap-1.5 shrink-0">
                      {entry && (
                        <MoveDataPopover
                          sourceDateKey={entry.dateKey}
                          itemLabel="journal page"
                          copyLabel="As memory"
                          accentColor={accentColor}
                          softColor={softColor}
                          onConfirm={(targetDate, mode) =>
                            onMoveOrCopyEntry(entry, targetDate, mode)
                          }
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => onUpsertEntry(selectedDateKey, { isMemory: !isMemory })}
                        aria-label={isMemory ? 'Remove from Memories' : 'Save as Memory'}
                        className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
                        style={
                          isMemory
                            ? {
                                backgroundColor: softColor,
                                borderColor: accentColor,
                                color: '#2D2430',
                              }
                            : {
                                backgroundColor: '#FFFFFF',
                                borderColor: '#E5DAE2',
                                color: '#5E564E',
                              }
                        }
                      >
                        <Bookmark
                          className="w-3.5 h-3.5"
                          fill={isMemory ? accentColor : 'none'}
                          style={{ color: isMemory ? accentColor : undefined }}
                        />
                        {isMemory ? 'Memory' : 'Bookmark'}
                      </button>
                    </div>
                  </div>

                  {/* Mood & weather selectors */}
                  <div className="mt-3 flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs text-[#5E564E] mr-1">Mood</span>
                      {MOOD_OPTIONS.map((m) => {
                        const active = currentMood === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => onUpsertEntry(selectedDateKey, { mood: m.id })}
                            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                              active
                                ? m.activeBg
                                : 'bg-white border-[#E5DAE2] text-[#5E564E] hover:text-[#2D2430]'
                            }`}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs text-[#5E564E] mr-1">Sky</span>
                      {WEATHER_OPTIONS.map((w) => {
                        const Icon = WEATHER_ICONS[w.id];
                        const active = currentWeather === w.id;
                        return (
                          <button
                            key={w.id}
                            type="button"
                            onClick={() => onUpsertEntry(selectedDateKey, { weather: w.id })}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0"
                            style={
                              active
                                ? {
                                    backgroundColor: softColor,
                                    borderColor: `${accentColor}55`,
                                    color: '#2D2430',
                                  }
                                : {
                                    backgroundColor: '#FFFFFF',
                                    borderColor: '#E5DAE2',
                                    color: '#5E564E',
                                  }
                            }
                          >
                            <Icon className="w-3.5 h-3.5" />
                            {w.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Keep quick capture visible; longer reflections stay tucked away until needed. */}
                  <div className="mt-4 space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label
                          htmlFor="daily-short-note-area"
                          className="text-xs font-medium text-[#2D2430]"
                        >
                          Quick Note
                        </label>
                        <span className="text-[11px] text-[#5E564E] font-mono-num">
                          {shortNote.length}/{SHORT_NOTE_MAX}
                        </span>
                      </div>
                      <textarea
                        ref={shortNoteRef}
                        id="daily-short-note-area"
                        data-book-scroll
                        value={shortNote}
                        maxLength={SHORT_NOTE_MAX}
                        onChange={(e) =>
                          onUpsertEntry(
                            selectedDateKey,
                            { note: composeDailyNote(e.target.value, deepNote) },
                            true
                          )
                        }
                        rows={2}
                        placeholder="Two quick lines summarizing your day or top takeaway..."
                        className="w-full min-h-[52px] max-h-40 overflow-y-auto overscroll-contain rounded-xl bg-[#FAF5F7] border border-[#E8DDE5] px-3 py-1.5 text-xs leading-relaxed text-[#2D2430] placeholder:text-[#A090A4] resize-none focus:outline-none focus:border-[#C94C74]"
                      />
                    </div>

                    <DisclosureSection title={`Deep Reflection${deepNote ? ' · saved' : ''}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <label
                          htmlFor="daily-note-area"
                          className="text-[11px] font-medium text-[#5A4B60]"
                        >
                          Ruled reflection
                        </label>
                        <span className="text-[11px] text-[#5E564E] font-mono-num">
                          {deepNote.length}/{DEEP_NOTE_MAX}
                        </span>
                      </div>
                      <textarea
                        ref={deepNoteRef}
                        id="daily-note-area"
                        data-book-scroll
                        value={deepNote}
                        maxLength={DEEP_NOTE_MAX}
                        onChange={(e) =>
                          onUpsertEntry(
                            selectedDateKey,
                            { note: composeDailyNote(shortNote, e.target.value) },
                            true
                          )
                        }
                        rows={5}
                        placeholder="Write freely — thoughts, feelings, lessons, tiny wins, or a cherished memory..."
                        className="w-full min-h-[156px] max-h-80 overflow-y-auto overscroll-contain paper-ruled px-1 py-1 text-[15px] leading-[32px] text-[#2D2430] placeholder:text-[#A090A4] resize-none border-t border-b border-[#EFE7EE] focus:outline-none focus:border-[#D9C7D5]"
                      />
                    </DisclosureSection>

                    <DisclosureSection title="Prompts">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {DEEP_NOTE_PROMPTS.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => {
                              const nextDeep = deepNote.trim()
                                ? `${deepNote.trimEnd()}\n\n${prompt}\n`
                                : `${prompt}\n`;
                              onUpsertEntry(
                                selectedDateKey,
                                { note: composeDailyNote(shortNote, nextDeep) },
                                true
                              );
                            }}
                            className="text-[10.5px] px-2 py-1 rounded-full bg-[#FAF5F7] border border-[#E8DDE5] text-[#5A4B60] hover:text-[#2D2430] hover:bg-[#F3EAF0] transition-colors"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    </DisclosureSection>

                    <DisclosureSection title={`One small good thing${currentGratitude ? ' · saved' : ''}`}>
                      <label
                        htmlFor="gratitude-input"
                        className="sr-only"
                      >
                        One small good thing
                      </label>
                      <input
                        id="gratitude-input"
                        type="text"
                        value={currentGratitude}
                        maxLength={SCHEMA_LIMITS.ENTRY_GRATITUDE_MAX}
                        onChange={(e) =>
                          onUpsertEntry(selectedDateKey, { gratitude: e.target.value }, true)
                        }
                        placeholder="Warm tea, a kind text, fresh breeze..."
                        className="w-full h-9 px-3 rounded-xl bg-[#FAF5F7] border border-[#E8DDE5] text-xs text-[#2D2430] placeholder:text-[#98899C] focus:outline-none focus:border-[#C94C74]"
                      />
                    </DisclosureSection>
                  </div>
                </div>

                {/* Bunny Watercolor Sticker Spot */}
                <div className="pt-2 border-t border-[#ECE2EA] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-medium text-[#2D2430] mb-1">Page illustration</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {STICKER_OPTIONS.map((sticker) => {
                        const active = currentSticker === sticker.id;
                        return (
                          <button
                            key={sticker.id}
                            type="button"
                            onClick={() =>
                              onUpsertEntry(selectedDateKey, { sticker: sticker.id })
                            }
                            className="px-2 py-1 text-[10px] rounded-lg border transition-colors whitespace-nowrap shrink-0"
                            style={
                              active
                                ? {
                                    backgroundColor: softColor,
                                    borderColor: accentColor,
                                    color: '#2D2430',
                                    fontWeight: 500,
                                  }
                                : {
                                    backgroundColor: '#FFFFFF',
                                    borderColor: '#E5DAE2',
                                    color: '#5E564E',
                                  }
                            }
                          >
                            {sticker.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {stickerMeta.src ? (
                    <div
                      data-liquid="true"
                      className="w-16 h-16 shrink-0 self-end rounded-xl overflow-hidden flex items-center justify-center bg-[#FFFFFF]"
                    >
                      <img
                        src={stickerMeta.src}
                        alt={`${stickerMeta.label} bunny watercolor illustration`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain mix-blend-multiply select-none pointer-events-none"
                      />
                    </div>
                  ) : (
                    <div className="w-32 h-24 shrink-0 self-end rounded-2xl border border-dashed border-[#DFD2DC] flex items-center justify-center px-3 text-center">
                      <span className="text-xs text-[#8A7B90]">Minimal margin</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </Interactive3DBook>
    </section>
  );
}
