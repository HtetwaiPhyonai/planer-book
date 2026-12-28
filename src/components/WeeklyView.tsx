import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  PlannerEntry,
  PlannerTask,
  SCHEMA_LIMITS,
  TaskKind,
  TaskPriority,
  WeeklyPlan,
} from '../types/planner';
import {
  formatDayNumber,
  formatWeekRange,
  formatWeekdayShort,
  getISOWeekDates,
  getISOWeekKey,
  getMondayOfISOWeek,
  shiftWeekKey,
  todayKey,
} from '../lib/dates';
import { MoveActionMode, MoveDataPopover } from './MoveDataPopover';

interface WeeklyViewProps {
  selectedDateKey: string;
  entries: PlannerEntry[];
  tasks: PlannerTask[];
  weeklyPlans: WeeklyPlan[];
  accentColor: string;
  softColor: string;
  savingLabel: string | null;
  onOpenDate: (dateKey: string) => void;
  onUpsertWeeklyPlan: (
    weekKey: string,
    patch: Partial<Pick<WeeklyPlan, 'focus' | 'topPriorities' | 'reflection'>>,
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
}

export function WeeklyView({
  selectedDateKey,
  entries,
  tasks,
  weeklyPlans,
  accentColor,
  softColor,
  savingLabel,
  onOpenDate,
  onUpsertWeeklyPlan,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onMoveOrCopyTask,
}: WeeklyViewProps) {
  const [weekKey, setWeekKey] = useState(() => getISOWeekKey(selectedDateKey));
  const [newPriority, setNewPriority] = useState('');
  const [quickTaskDraft, setQuickTaskDraft] = useState<Record<string, string>>({});

  const weekDates = useMemo(() => getISOWeekDates(getMondayOfISOWeek(weekKey)), [weekKey]);
  const plan = weeklyPlans.find((w) => w.weekKey === weekKey);
  const currentFocus = plan?.focus ?? '';
  const currentPriorities = plan?.topPriorities ?? [];
  const currentReflection = plan?.reflection ?? '';
  const today = todayKey();

  const handleAddPriority = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPriority.trim();
    if (!trimmed || currentPriorities.length >= SCHEMA_LIMITS.WEEK_PRIORITIES_MAX) return;
    onUpsertWeeklyPlan(weekKey, {
      topPriorities: [...currentPriorities, trimmed.slice(0, SCHEMA_LIMITS.WEEK_PRIORITY_TEXT_MAX)],
    });
    setNewPriority('');
  };

  const handleRemovePriority = (idx: number) => {
    onUpsertWeeklyPlan(weekKey, {
      topPriorities: currentPriorities.filter((_, i) => i !== idx),
    });
  };

  const handleQuickAddTask = (e: React.FormEvent, dateKey: string) => {
    e.preventDefault();
    const text = (quickTaskDraft[dateKey] || '').trim();
    if (!text) return;
    onAddTask(dateKey, text, '', 'normal', 'task', '');
    setQuickTaskDraft((prev) => ({ ...prev, [dateKey]: '' }));
  };

  return (
    <section aria-label="ISO Monday-start weekly planner" className="w-full animate-page-in">
      {/* Header & Week Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#5E564E] mb-1">
            <span className="font-mono-num">Week {weekKey.slice(-2)}</span>
            <span aria-hidden="true">·</span>
            <span>Monday start</span>
            {savingLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span style={{ color: accentColor }}>{savingLabel}</span>
              </>
            )}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#2D2430] tracking-tight">
            {formatWeekRange(weekDates)}
          </h1>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setWeekKey((wk) => shiftWeekKey(wk, -1))}
            aria-label="Previous week"
            className="w-10 h-10 rounded-xl bg-white border border-[#E5DAE2] flex items-center justify-center text-[#5A4B60] hover:bg-[#F7F1F5] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setWeekKey(getISOWeekKey(todayKey()))}
            className="px-3.5 h-10 rounded-xl bg-white border border-[#E5DAE2] text-xs font-medium text-[#2D2430] hover:bg-[#F7F1F5] transition-colors whitespace-nowrap"
          >
            This week
          </button>
          <button
            type="button"
            onClick={() => setWeekKey((wk) => shiftWeekKey(wk, 1))}
            aria-label="Next week"
            className="w-10 h-10 rounded-xl bg-white border border-[#E5DAE2] flex items-center justify-center text-[#5A4B60] hover:bg-[#F7F1F5] transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Weekly Focus & Priorities Spread */}
      <div className="bg-white rounded-[28px] p-6 sm:p-8 book-shadow mb-6 grid grid-cols-1 lg:grid-cols-2 gap-8 paper-dotgrid">
        <div>
          <label
            htmlFor="weekly-focus-input"
            className="block text-xs font-medium text-[#2D2430] mb-1.5"
          >
            Weekly intention
          </label>
          <input
            id="weekly-focus-input"
            type="text"
            value={currentFocus}
            maxLength={SCHEMA_LIMITS.WEEK_FOCUS_MAX}
            onChange={(e) => onUpsertWeeklyPlan(weekKey, { focus: e.target.value }, true)}
            placeholder="One gentle theme for Monday through Sunday..."
            className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#DFD2DC] text-sm text-[#2D2430] placeholder:text-[#96889B] focus:outline-none focus:border-[#C94C74]"
          />

          <div className="mt-5">
            <label
              htmlFor="weekly-reflection-area"
              className="block text-xs font-medium text-[#2D2430] mb-1.5"
            >
              Weekly reflection
            </label>
            <textarea
              id="weekly-reflection-area"
              rows={3}
              value={currentReflection}
              maxLength={SCHEMA_LIMITS.WEEK_REFLECTION_MAX}
              onChange={(e) => onUpsertWeeklyPlan(weekKey, { reflection: e.target.value }, true)}
              placeholder="What felt steady this week? What can wait until next week?"
              className="w-full p-3 rounded-xl bg-white border border-[#DFD2DC] text-sm text-[#2D2430] placeholder:text-[#96889B] resize-none focus:outline-none focus:border-[#C94C74]"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-medium text-[#2D2430]">Top priorities</p>
            <span className="text-xs font-mono-num text-[#5E564E]">
              {currentPriorities.length}/{SCHEMA_LIMITS.WEEK_PRIORITIES_MAX}
            </span>
          </div>

          <ul className="divide-y divide-[#EFE7EE] mb-3">
            {currentPriorities.length === 0 ? (
              <li className="py-3 text-xs text-[#8A7B90]">No priorities added for this week yet.</li>
            ) : (
              currentPriorities.map((item, idx) => (
                <li key={`${idx}-${item}`} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-sm text-[#2D2430] flex items-center gap-2.5 min-w-0">
                    <span className="font-mono-num text-xs text-[#8A7B90] shrink-0">
                      0{idx + 1}.
                    </span>
                    <span className="truncate">{item}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemovePriority(idx)}
                    aria-label={`Remove priority "${item}"`}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9A8BA0] hover:text-[#A9395E] hover:bg-[#FAEBF0] shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))
            )}
          </ul>

          {currentPriorities.length < SCHEMA_LIMITS.WEEK_PRIORITIES_MAX && (
            <form onSubmit={handleAddPriority} className="flex gap-2">
              <input
                type="text"
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value)}
                maxLength={SCHEMA_LIMITS.WEEK_PRIORITY_TEXT_MAX}
                placeholder="Add a weekly priority..."
                className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-white border border-[#DFD2DC] text-sm text-[#2D2430] placeholder:text-[#96889B] focus:outline-none focus:border-[#C94C74]"
              />
              <button
                type="submit"
                className="h-10 px-3.5 rounded-xl text-white text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                style={{ backgroundColor: accentColor }}
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </form>
          )}
        </div>
      </div>

      {/* 7-Day Monday -> Sunday Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {weekDates.map((dateKey) => {
          const dayEntry = entries.find((e) => e.dateKey === dateKey);
          const dayTasks = tasks.filter((t) => t.dateKey === dateKey);
          const isToday = dateKey === today;

          return (
            <div
              key={dateKey}
              className="bg-white rounded-3xl p-5 border flex flex-col justify-between gap-4"
              style={{
                borderColor: isToday ? accentColor : '#E5DAE2',
                backgroundColor: isToday ? '#FFFFFF' : undefined,
              }}
            >
              <div>
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#EFE7EE]">
                  <div>
                    <p
                      className="text-xs font-medium"
                      style={{ color: isToday ? accentColor : '#5E564E' }}
                    >
                      {formatWeekdayShort(dateKey)}
                      {isToday ? ' · Today' : ''}
                    </p>
                    <p className="font-display text-xl font-medium text-[#2D2430] font-mono-num">
                      {formatDayNumber(dateKey)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDate(dateKey)}
                    className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg text-xs font-medium transition-colors"
                    style={{ backgroundColor: softColor, color: '#2D2430' }}
                  >
                    Open
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>

                {dayEntry?.title && (
                  <p className="mt-2.5 text-xs font-medium text-[#5A4B60] truncate">
                    {dayEntry.title}
                  </p>
                )}

                <ul className="mt-3 space-y-2">
                  {dayTasks.length === 0 ? (
                    <li className="text-xs text-[#9A8BA0] py-1">Open day</li>
                  ) : (
                    dayTasks.slice(0, 6).map((task) => (
                      <li key={task.id} className="group flex items-start gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleTask(task)}
                          aria-label={
                            task.completed
                              ? `Mark "${task.text}" incomplete`
                              : `Mark "${task.text}" complete`
                          }
                          className="mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0"
                          style={
                            task.completed
                              ? {
                                  backgroundColor: accentColor,
                                  borderColor: accentColor,
                                  color: '#FFFFFF',
                                }
                              : { borderColor: '#CBB8C7', backgroundColor: '#FFFFFF' }
                          }
                        >
                          {task.completed && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <span
                            className={`text-xs leading-snug block break-words ${
                              task.completed ? 'line-through text-[#9A8BA0]' : 'text-[#2D2430]'
                            }`}
                          >
                            {task.timeSlot ? `${task.timeSlot} ` : ''}
                            {task.text}
                          </span>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <MoveDataPopover
                            sourceDateKey={task.dateKey}
                            itemLabel="task"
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
                            className="w-7 h-7 rounded-md flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 text-[#A898AC] hover:text-[#A9395E] shrink-0"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </li>
                    ))
                  )}
                  {dayTasks.length > 6 && (
                    <li className="text-[11px] text-[#5E564E]">
                      +{dayTasks.length - 6} more on daily page
                    </li>
                  )}
                </ul>
              </div>

              <form onSubmit={(e) => handleQuickAddTask(e, dateKey)} className="pt-2 flex gap-1.5">
                <input
                  type="text"
                  value={quickTaskDraft[dateKey] || ''}
                  onChange={(e) =>
                    setQuickTaskDraft((prev) => ({ ...prev, [dateKey]: e.target.value }))
                  }
                  maxLength={SCHEMA_LIMITS.TASK_TEXT_MAX}
                  placeholder="Quick task..."
                  className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[#FAF5F7] border border-[#EAE0E7] text-xs text-[#2D2430] placeholder:text-[#9A8BA0] focus:outline-none focus:border-[#C94C74]"
                />
                <button
                  type="submit"
                  aria-label={`Add task to ${dateKey}`}
                  className="w-8 h-8 rounded-lg flex items-center justify-center border border-[#E5DAE2] text-[#5A4B60] hover:bg-[#F5EEF3] shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          );
        })}
      </div>
    </section>
  );
}
