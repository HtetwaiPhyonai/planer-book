import {
  PlannerEntry,
  PlannerGoal,
  PlannerHabit,
  PlannerTask,
  UserProfile,
  WeeklyPlan,
} from '../types/planner';
import { getISOWeekKey, shiftDateKey, todayKey, toMonthKey } from './dates';

export function buildLocalProfile(): UserProfile {
  const today = todayKey();
  return {
    uid: 'local-preview',
    displayName: 'Friend',
    plannerTitle: 'Mochi Bunny',
    coverTheme: 'blush',
    cursorStyle: 'rose',
    weekStart: 'monday',
    recentDateKeys: [
      today,
      shiftDateKey(today, -1),
      shiftDateKey(today, -2),
      shiftDateKey(today, -3),
    ],
  };
}

export function buildSeedEntries(ownerId = 'local-preview'): PlannerEntry[] {
  const today = todayKey();
  const yesterday = shiftDateKey(today, -1);
  const twoDaysAgo = shiftDateKey(today, -2);
  const threeDaysAgo = shiftDateKey(today, -3);

  return [
    {
      id: today,
      ownerId,
      dateKey: today,
      title: 'Slow Morning & Fresh Pages',
      mood: 'cozy',
      weather: 'sunny',
      note:
        'Started the morning with warm chamomile tea and opened a fresh spread. Taking today gently—focusing on two small meaningful tasks before lunch and saving the afternoon for a walk.',
      gratitude: 'Sunlight across the desk and quiet morning air.',
      sticker: 'tea',
      waterCups: 4,
      isMemory: true,
    },
    {
      id: yesterday,
      ownerId,
      dateKey: yesterday,
      title: 'Strawberry Balcony Errands',
      mood: 'happy',
      weather: 'breezy',
      note:
        'Picked up fresh berries from the corner market and watered the window herbs. Organized my desk drawer and tucked away old receipts so the week starts light.',
      gratitude: 'Fresh herbs smelling sweet after watering.',
      sticker: 'garden',
      waterCups: 6,
      isMemory: true,
    },
    {
      id: twoDaysAgo,
      ownerId,
      dateKey: twoDaysAgo,
      title: 'Rainy Reading Evening',
      mood: 'sleepy',
      weather: 'rainy',
      note:
        'Soft rain all afternoon made it easy to finish two chapters of my novel. Wrapped up early with warm socks and left tomorrow open for errands.',
      gratitude: 'Cozy blanket weather and gentle rain sounds.',
      sticker: 'moon',
      waterCups: 5,
      isMemory: false,
    },
    {
      id: threeDaysAgo,
      ownerId,
      dateKey: threeDaysAgo,
      title: 'Planning the Coming Week',
      mood: 'calm',
      weather: 'cloudy',
      note:
        'Sketched out priorities for the week ahead and cleared three lingering messages. Feeling lighter with everything written down on paper.',
      gratitude: 'A calm start and a clear head.',
      sticker: 'none',
      waterCups: 7,
      isMemory: false,
    },
  ];
}

export function buildSeedTasks(ownerId = 'local-preview'): PlannerTask[] {
  const today = todayKey();
  const yesterday = shiftDateKey(today, -1);
  const tomorrow = shiftDateKey(today, 1);

  return [
    {
      id: 'seed-sched-1',
      ownerId,
      dateKey: today,
      text: 'Morning tea & gentle stretch',
      timeSlot: '08:00',
      endTime: '08:45',
      kind: 'schedule',
      priority: 'gentle',
      completed: true,
      order: 0,
    },
    {
      id: 'seed-sched-2',
      ownerId,
      dateKey: today,
      text: 'Deep focus desk session',
      timeSlot: '09:30',
      endTime: '11:30',
      kind: 'schedule',
      priority: 'important',
      completed: false,
      order: 1,
    },
    {
      id: 'seed-sched-3',
      ownerId,
      dateKey: today,
      text: 'Sunny afternoon walk & market stop',
      timeSlot: '15:30',
      endTime: '16:30',
      kind: 'schedule',
      priority: 'normal',
      completed: false,
      order: 2,
    },
    {
      id: 'seed-task-1',
      ownerId,
      dateKey: today,
      text: 'Brew morning chamomile tea & review week',
      timeSlot: '08:30',
      endTime: '',
      kind: 'task',
      priority: 'gentle',
      completed: true,
      order: 3,
    },
    {
      id: 'seed-task-2',
      ownerId,
      dateKey: today,
      text: 'Tidy up top 3 notes in planner book',
      timeSlot: '10:00',
      endTime: '',
      kind: 'task',
      priority: 'important',
      completed: false,
      order: 4,
    },
    {
      id: 'seed-task-3',
      ownerId,
      dateKey: today,
      text: 'Water balcony herbs and pick up groceries',
      timeSlot: '15:30',
      endTime: '',
      kind: 'task',
      priority: 'normal',
      completed: false,
      order: 5,
    },
    {
      id: 'seed-task-5',
      ownerId,
      dateKey: yesterday,
      text: 'Buy fresh strawberries and oat milk',
      timeSlot: '11:00',
      endTime: '',
      kind: 'task',
      priority: 'normal',
      completed: true,
      order: 0,
    },
    {
      id: 'seed-task-6',
      ownerId,
      dateKey: yesterday,
      text: 'Reply to Maya about weekend coffee',
      timeSlot: '14:00',
      endTime: '',
      kind: 'task',
      priority: 'important',
      completed: true,
      order: 1,
    },
    {
      id: 'seed-task-7',
      ownerId,
      dateKey: tomorrow,
      text: 'Morning stretch before opening laptop',
      timeSlot: '08:00',
      endTime: '',
      kind: 'task',
      priority: 'gentle',
      completed: false,
      order: 0,
    },
  ];
}

export function buildSeedHabits(ownerId = 'local-preview'): PlannerHabit[] {
  const t = todayKey();
  return [
    {
      id: 'seed-habit-1',
      ownerId,
      name: 'Morning Tea & Quiet 10m',
      category: 'rest',
      targetPerWeek: 7,
      completedDates: [shiftDateKey(t, -5), shiftDateKey(t, -4), shiftDateKey(t, -2), shiftDateKey(t, -1), t],
    },
    {
      id: 'seed-habit-2',
      ownerId,
      name: 'Water 6+ Glasses',
      category: 'care',
      targetPerWeek: 6,
      completedDates: [shiftDateKey(t, -4), shiftDateKey(t, -3), shiftDateKey(t, -1)],
    },
    {
      id: 'seed-habit-3',
      ownerId,
      name: 'One Focused Work Block',
      category: 'focus',
      targetPerWeek: 5,
      completedDates: [shiftDateKey(t, -5), shiftDateKey(t, -3), shiftDateKey(t, -2), shiftDateKey(t, -1)],
    },
    {
      id: 'seed-habit-4',
      ownerId,
      name: 'Step Outside for Fresh Air',
      category: 'joy',
      targetPerWeek: 6,
      completedDates: [shiftDateKey(t, -6), shiftDateKey(t, -4), shiftDateKey(t, -2), shiftDateKey(t, -1), t],
    },
  ];
}

export function buildSeedWeeklyPlans(ownerId = 'local-preview'): WeeklyPlan[] {
  const wk = getISOWeekKey(todayKey());
  return [
    {
      id: wk,
      ownerId,
      weekKey: wk,
      focus: 'Wrap up the year calmly, reset my desk corner, and savor slow evenings.',
      topPriorities: [
        'Finish reviewing yearly planner goals',
        'Reset kitchen pantry & balcony herbs',
        'Write one favorite memory from each month',
      ],
      reflection: 'Small consistent routines keep busy weeks feeling light and grounded.',
    },
  ];
}

export function buildSeedGoals(ownerId = 'local-preview'): PlannerGoal[] {
  const now = new Date();
  const y = String(now.getFullYear());
  const ym = toMonthKey(now.getFullYear(), now.getMonth());
  return [
    {
      id: 'seed-goal-1',
      ownerId,
      scope: 'year',
      periodKey: y,
      title: 'Read 24 cozy fiction and craft books',
      category: 'personal',
      notes: 'Two books a month, mostly before bed with herbal tea.',
      progress: 75,
      completed: false,
    },
    {
      id: 'seed-goal-2',
      ownerId,
      scope: 'year',
      periodKey: y,
      title: 'Keep a gentle weekly walk & stretch rhythm',
      category: 'health',
      notes: 'Aim for fresh air at least five days every week.',
      progress: 60,
      completed: false,
    },
    {
      id: 'seed-goal-3',
      ownerId,
      scope: 'year',
      periodKey: y,
      title: 'Save favorite seasonal photos and notes monthly',
      category: 'creative',
      notes: 'Highlight meaningful days as Memories inside the planner.',
      progress: 85,
      completed: false,
    },
    {
      id: 'seed-goal-4',
      ownerId,
      scope: 'month',
      periodKey: ym,
      title: 'Refresh stationery drawer and desk lighting',
      category: 'home',
      notes: 'Sort pens, recycle old scraps, keep the center surface clear.',
      progress: 100,
      completed: true,
    },
    {
      id: 'seed-goal-5',
      ownerId,
      scope: 'month',
      periodKey: ym,
      title: 'Map out top 3 intentions for next year',
      category: 'personal',
      notes: 'One wellbeing goal, one creative project, one calm home habit.',
      progress: 50,
      completed: false,
    },
  ];
}
