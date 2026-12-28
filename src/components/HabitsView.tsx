import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import {
  HABIT_CATEGORY_LABELS,
  HabitCategory,
  PlannerHabit,
  SCHEMA_LIMITS,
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

interface HabitsViewProps {
  habits: PlannerHabit[];
  accentColor: string;
  softColor: string;
  onAddHabit: (name: string, category: HabitCategory, targetPerWeek: number) => void;
  onToggleHabitDate: (habit: PlannerHabit, dateKey: string) => void;
  onDeleteHabit: (habitId: string) => void;
}

export function HabitsView({
  habits,
  accentColor,
  softColor,
  onAddHabit,
  onToggleHabitDate,
  onDeleteHabit,
}: HabitsViewProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<HabitCategory>('care');
  const [target, setTarget] = useState(5);
  const [weekKey, setWeekKey] = useState(() => getISOWeekKey(todayKey()));

  const weekKeys = useMemo(() => getISOWeekDates(getMondayOfISOWeek(weekKey)), [weekKey]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddHabit(name, category, target);
    setName('');
  };

  return (
    <section aria-label="Habit tracker" className="w-full animate-page-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs text-[#5E564E] mb-1">
            Week {weekKey.slice(-2)} · {formatWeekRange(weekKeys)} · Monday start
          </p>
          <h1 className="font-display text-3xl font-medium text-[#2D2430] tracking-tight">
            Gentle habits
          </h1>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setWeekKey((wk) => shiftWeekKey(wk, -1))}
            aria-label="Previous week"
            className="w-10 h-10 rounded-xl bg-white border border-[#E5DAE2] flex items-center justify-center text-[#5A4B60] hover:bg-[#F7F1F5]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setWeekKey(getISOWeekKey(todayKey()))}
            className="px-3.5 h-10 rounded-xl bg-white border border-[#E5DAE2] text-xs font-medium text-[#2D2430] hover:bg-[#F7F1F5] whitespace-nowrap"
          >
            This week
          </button>
          <button
            type="button"
            onClick={() => setWeekKey((wk) => shiftWeekKey(wk, 1))}
            aria-label="Next week"
            className="w-10 h-10 rounded-xl bg-white border border-[#E5DAE2] flex items-center justify-center text-[#5A4B60] hover:bg-[#F7F1F5]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[28px] book-shadow overflow-hidden">
        {/* Inline add habit bar */}
        <form
          onSubmit={handleSubmit}
          className="p-6 sm:p-8 border-b border-[#ECE2EA] paper-dotgrid flex flex-col lg:flex-row lg:items-center gap-3"
        >
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={SCHEMA_LIMITS.HABIT_NAME_MAX}
            placeholder="New gentle habit (e.g. Evening tea, Stretch 5m)..."
            className="flex-1 h-11 px-4 rounded-xl bg-white border border-[#DFD2DC] text-sm text-[#2D2430] placeholder:text-[#96889B] focus:outline-none focus:border-[#C94C74]"
          />

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Habit category"
              value={category}
              onChange={(e) => setCategory(e.target.value as HabitCategory)}
              className="h-11 px-3 rounded-xl bg-white border border-[#DFD2DC] text-sm text-[#2D2430] focus:outline-none"
            >
              {(Object.keys(HABIT_CATEGORY_LABELS) as HabitCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {HABIT_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>

            <select
              aria-label="Weekly target days"
              value={target}
              onChange={(e) => setTarget(Number(e.target.value))}
              className="h-11 px-3 rounded-xl bg-white border border-[#DFD2DC] text-sm text-[#2D2430] font-mono-num focus:outline-none"
            >
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  {n} / week
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="h-11 px-5 rounded-xl text-white text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-opacity hover:opacity-92"
              style={{ backgroundColor: accentColor }}
            >
              <Plus className="w-4 h-4" />
              Add habit
            </button>
          </div>
        </form>

        {/* Weekly tracker table (Monday -> Sunday) */}
        <div className="overflow-x-auto">
          <div className="min-w-[680px]">
            <div className="grid grid-cols-[minmax(200px,1.5fr)_repeat(7,52px)_80px_48px] items-center px-6 sm:px-8 py-4 border-b border-[#EFE7EE] text-xs text-[#5E564E]">
              <span>Habit</span>
              {weekKeys.map((key) => {
                const isToday = key === todayKey();
                return (
                  <div
                    key={key}
                    className="flex flex-col items-center justify-center"
                    style={{ color: isToday ? accentColor : undefined }}
                  >
                    <span className="font-medium">{formatWeekdayShort(key)}</span>
                    <span className="font-mono-num mt-0.5">{formatDayNumber(key)}</span>
                  </div>
                );
              })}
              <span className="text-right">This week</span>
              <span className="sr-only">Actions</span>
            </div>

            {habits.length === 0 ? (
              <div className="px-6 py-12 text-center">
                <p className="text-sm text-[#5E564E]">No habits added yet.</p>
              </div>
            ) : (
              <div className="divide-y divide-[#F1E9EF]">
                {habits.map((habit) => {
                  const weekDone = weekKeys.filter((k) => habit.completedDates.includes(k)).length;
                  return (
                    <div
                      key={habit.id}
                      className="grid grid-cols-[minmax(200px,1.5fr)_repeat(7,52px)_80px_48px] items-center px-6 sm:px-8 py-4 hover:bg-[#FCF9FB] transition-colors"
                    >
                      <div className="min-w-0 pr-4">
                        <p className="text-sm font-medium text-[#2D2430] truncate">
                          {habit.name}
                        </p>
                        <p className="text-xs text-[#5E564E] mt-0.5">
                          {HABIT_CATEGORY_LABELS[habit.category]}
                        </p>
                      </div>

                      {weekKeys.map((key) => {
                        const checked = habit.completedDates.includes(key);
                        return (
                          <div key={key} className="flex justify-center">
                            <button
                              type="button"
                              onClick={() => onToggleHabitDate(habit, key)}
                              aria-label={`${habit.name} on ${key}: ${
                                checked ? 'completed' : 'not completed'
                              }`}
                              className="w-10 h-10 rounded-xl border flex items-center justify-center transition-all active:scale-90"
                              style={
                                checked
                                  ? {
                                      backgroundColor: accentColor,
                                      borderColor: accentColor,
                                      color: '#FFFFFF',
                                    }
                                  : {
                                      backgroundColor: softColor,
                                      borderColor: 'transparent',
                                      color: '#BFAEC0',
                                    }
                              }
                            >
                              {checked && <Check className="w-4 h-4" strokeWidth={2.5} />}
                            </button>
                          </div>
                        );
                      })}

                      <div className="text-right font-mono-num text-sm text-[#2D2430]">
                        {weekDone}/{habit.targetPerWeek}
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => onDeleteHabit(habit.id)}
                          aria-label={`Delete habit "${habit.name}"`}
                          className="w-9 h-9 rounded-lg flex items-center justify-center text-[#9A8BA0] hover:text-[#A9395E] hover:bg-[#FAEBF0] transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
