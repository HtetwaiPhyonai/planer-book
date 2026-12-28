import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import {
  GOAL_CATEGORY_LABELS,
  GoalCategory,
  GoalScope,
  PlannerGoal,
  SCHEMA_LIMITS,
} from '../types/planner';
import { formatMonthYear, toMonthKey } from '../lib/dates';

interface GoalsViewProps {
  goals: PlannerGoal[];
  accentColor: string;
  softColor: string;
  onAddGoal: (
    scope: GoalScope,
    periodKey: string,
    title: string,
    category: GoalCategory,
    notes: string
  ) => void;
  onUpdateGoalProgress: (goal: PlannerGoal, progress: number, completed?: boolean) => void;
  onDeleteGoal: (goalId: string) => void;
}

export function GoalsView({
  goals,
  accentColor,
  softColor,
  onAddGoal,
  onUpdateGoalProgress,
  onDeleteGoal,
}: GoalsViewProps) {
  const now = new Date();
  const [scope, setScope] = useState<GoalScope>('year');
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GoalCategory>('personal');
  const [notes, setNotes] = useState('');

  const periodKey = scope === 'year' ? String(year) : toMonthKey(year, month);

  const visibleGoals = useMemo(
    () => goals.filter((g) => g.scope === scope && g.periodKey === periodKey),
    [goals, scope, periodKey]
  );

  const completedCount = visibleGoals.filter((g) => g.completed).length;

  const stepPeriod = (delta: number) => {
    if (scope === 'year') {
      setYear((y) => y + delta);
    } else {
      const next = new Date(year, month + delta, 1, 12, 0, 0);
      setYear(next.getFullYear());
      setMonth(next.getMonth());
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddGoal(scope, periodKey, title, category, notes);
    setTitle('');
    setNotes('');
  };

  return (
    <section aria-label="Yearly and monthly goals" className="w-full animate-page-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#5E564E] mb-1">
            <span>{scope === 'year' ? 'Yearly intentions' : 'Monthly focus'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num">
              {completedCount}/{visibleGoals.length} completed
            </span>
          </div>
          <h1 className="font-display text-3xl font-medium text-[#2D2430] tracking-tight">
            {scope === 'year' ? `${year} goals` : formatMonthYear(year, month)}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-0.5 p-1 rounded-xl bg-white border border-[#E5DAE2]">
            <button
              type="button"
              onClick={() => setScope('year')}
              className="px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap"
              style={
                scope === 'year'
                  ? { backgroundColor: softColor, color: '#2D2430' }
                  : { color: '#5E564E' }
              }
            >
              Yearly
            </button>
            <button
              type="button"
              onClick={() => setScope('month')}
              className="px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap"
              style={
                scope === 'month'
                  ? { backgroundColor: softColor, color: '#2D2430' }
                  : { color: '#5E564E' }
              }
            >
              Monthly
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => stepPeriod(-1)}
              aria-label={scope === 'year' ? 'Previous year' : 'Previous month'}
              className="w-10 h-10 rounded-xl bg-white border border-[#E5DAE2] flex items-center justify-center text-[#5A4B60] hover:bg-[#F7F1F5]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => stepPeriod(1)}
              aria-label={scope === 'year' ? 'Next year' : 'Next month'}
              className="w-10 h-10 rounded-xl bg-white border border-[#E5DAE2] flex items-center justify-center text-[#5A4B60] hover:bg-[#F7F1F5]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Add goal form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-[28px] p-6 sm:p-7 book-shadow paper-dotgrid mb-6 flex flex-col gap-3"
      >
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={SCHEMA_LIMITS.GOAL_TITLE_MAX}
            placeholder={
              scope === 'year'
                ? `Add a ${year} goal...`
                : `Add a goal for ${formatMonthYear(year, month)}...`
            }
            className="flex-1 h-11 px-4 rounded-xl bg-white border border-[#DFD2DC] text-sm text-[#2D2430] placeholder:text-[#96889B] focus:outline-none focus:border-[#C94C74]"
          />
          <select
            aria-label="Goal category"
            value={category}
            onChange={(e) => setCategory(e.target.value as GoalCategory)}
            className="h-11 px-3 rounded-xl bg-white border border-[#DFD2DC] text-sm text-[#2D2430] focus:outline-none"
          >
            {(Object.keys(GOAL_CATEGORY_LABELS) as GoalCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {GOAL_CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="h-11 px-5 rounded-xl text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            style={{ backgroundColor: accentColor }}
          >
            <Plus className="w-4 h-4" />
            Add goal
          </button>
        </div>

        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={SCHEMA_LIMITS.GOAL_NOTES_MAX}
          placeholder="Optional note or small milestone..."
          className="w-full h-10 px-4 rounded-xl bg-white border border-[#E5DAE2] text-sm text-[#2D2430] placeholder:text-[#96889B] focus:outline-none focus:border-[#C94C74]"
        />
      </form>

      {/* Goals grid */}
      {visibleGoals.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center book-shadow">
          <p className="font-display text-xl font-medium text-[#2D2430]">
            No {scope === 'year' ? 'yearly' : 'monthly'} goals yet
          </p>
          <p className="text-sm text-[#5E564E] mt-2">
            Write down one meaningful intention above for {periodKey}.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleGoals.map((goal) => (
            <article
              key={goal.id}
              className="bg-white rounded-3xl p-6 border border-[#E5DAE2] flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateGoalProgress(
                          goal,
                          goal.completed ? Math.min(goal.progress, 90) : 100,
                          !goal.completed
                        )
                      }
                      aria-label={
                        goal.completed
                          ? `Mark "${goal.title}" incomplete`
                          : `Mark "${goal.title}" complete`
                      }
                      className="mt-0.5 w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors"
                      style={
                        goal.completed
                          ? {
                              backgroundColor: accentColor,
                              borderColor: accentColor,
                              color: '#FFFFFF',
                            }
                          : { borderColor: '#CBB8C7', backgroundColor: '#FFFFFF' }
                      }
                    >
                      {goal.completed && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                    </button>
                    <div className="min-w-0">
                      <p className="text-xs text-[#5E564E] mb-0.5">
                        {GOAL_CATEGORY_LABELS[goal.category]} · {goal.periodKey}
                      </p>
                      <h2
                        className={`font-display text-lg font-medium leading-snug ${
                          goal.completed ? 'line-through text-[#8E7F94]' : 'text-[#2D2430]'
                        }`}
                      >
                        {goal.title}
                      </h2>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteGoal(goal.id)}
                    aria-label={`Delete goal "${goal.title}"`}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9A8BA0] hover:text-[#A9395E] hover:bg-[#FAEBF0] shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {goal.notes && (
                  <p className="mt-3 text-sm text-[#584B5D] leading-relaxed pl-9">
                    {goal.notes}
                  </p>
                )}
              </div>

              <div className="pl-9 pt-2">
                <div className="flex items-center justify-between text-xs text-[#5E564E] mb-1.5">
                  <span>Progress</span>
                  <span className="font-mono-num text-[#2D2430] font-medium">
                    {goal.progress}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={10}
                  value={goal.progress}
                  aria-label={`Progress for "${goal.title}"`}
                  onChange={(e) => onUpdateGoalProgress(goal, Number(e.target.value))}
                  className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-[#F0E6EE]"
                  style={{ accentColor }}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
