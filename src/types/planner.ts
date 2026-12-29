export type CoverTheme = 'blush' | 'sage' | 'oat' | 'lavender';
export type CursorStyle = 'dew' | 'rose' | 'pearl' | 'off';
export type MoodType = 'happy' | 'calm' | 'sleepy' | 'busy' | 'cozy';
export type WeatherType = 'sunny' | 'cloudy' | 'rainy' | 'breezy';
export type StickerType = 'none' | 'tea' | 'moon' | 'garden';
export type TaskPriority = 'gentle' | 'normal' | 'important';
export type TaskKind = 'task' | 'schedule';
export type HabitCategory = 'rest' | 'care' | 'focus' | 'joy';
export type GoalScope = 'year' | 'month';
export type GoalCategory = 'personal' | 'health' | 'creative' | 'home' | 'study';
export type WeekStartDay = 'monday' | 'sunday';
export type BloodType = 'unknown' | 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
export type WeatherParticleType = 'snow' | 'drizzle' | 'petals' | 'dew' | 'sunbeams' | 'leaves' | 'frost';

export type PlannerView =
  | 'today'
  | 'week'
  | 'year'
  | 'goals'
  | 'habits'
  | 'memories'
  | 'settings';

export const SCHEMA_LIMITS = {
  DISPLAY_NAME_MAX: 80,
  PLANNER_TITLE_MAX: 60,
  RECENT_DATES_MAX: 12,
  ENTRY_TITLE_MAX: 100,
  ENTRY_NOTE_MAX: 2500,
  ENTRY_GRATITUDE_MAX: 300,
  TASK_TEXT_MAX: 160,
  TASK_TIME_MAX: 24,
  TASK_ORDER_MAX: 10000,
  HABIT_NAME_MAX: 60,
  HABIT_DATES_MAX: 366,
  WATER_MAX: 8,
  WEEK_FOCUS_MAX: 180,
  WEEK_PRIORITY_TEXT_MAX: 120,
  WEEK_PRIORITIES_MAX: 5,
  WEEK_REFLECTION_MAX: 1500,
  GOAL_TITLE_MAX: 100,
  GOAL_NOTES_MAX: 500,
  PRONOUNS_MAX: 32,
  LOCATION_MAX: 80,
  PHONE_MAX: 32,
  EMERGENCY_NAME_MAX: 80,
  EMERGENCY_PHONE_MAX: 32,
  ALLERGIES_MAX: 200,
  FAVORITE_DRINK_MAX: 60,
  MOTTO_MAX: 140,
  BIO_MAX: 300,
} as const;

export const BLOOD_TYPE_OPTIONS: { id: BloodType; label: string }[] = [
  { id: 'unknown', label: 'Prefer not to say' },
  { id: 'A+', label: 'A+' },
  { id: 'A-', label: 'A-' },
  { id: 'B+', label: 'B+' },
  { id: 'B-', label: 'B-' },
  { id: 'AB+', label: 'AB+' },
  { id: 'AB-', label: 'AB-' },
  { id: 'O+', label: 'O+' },
  { id: 'O-', label: 'O-' },
];

export const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const WEEK_KEY_PATTERN = /^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/;
export const YEAR_PERIOD_PATTERN = /^\d{4}$/;
export const MONTH_PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export interface UserProfile {
  uid: string;
  displayName: string;
  plannerTitle: string;
  coverTheme: CoverTheme;
  cursorStyle: CursorStyle;
  weekStart: WeekStartDay;
  recentDateKeys: string[];
  dob?: string;
  bloodType?: BloodType;
  pronouns?: string;
  location?: string;
  phone?: string;
  emergencyName?: string;
  emergencyPhone?: string;
  allergies?: string;
  favoriteDrink?: string;
  motto?: string;
  bio?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlannerEntry {
  id: string;
  ownerId: string;
  dateKey: string;
  title: string;
  mood: MoodType;
  weather: WeatherType;
  note: string;
  gratitude: string;
  sticker: StickerType;
  waterCups: number;
  isMemory: boolean;
  placedStickers?: Array<{ id: string; src: string; title: string }>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlannerTask {
  id: string;
  ownerId: string;
  dateKey: string;
  text: string;
  timeSlot: string;
  endTime: string;
  kind: TaskKind;
  priority: TaskPriority;
  completed: boolean;
  order: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlannerHabit {
  id: string;
  ownerId: string;
  name: string;
  category: HabitCategory;
  targetPerWeek: number;
  completedDates: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WeeklyPlan {
  id: string;
  ownerId: string;
  weekKey: string;
  focus: string;
  topPriorities: string[];
  reflection: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlannerGoal {
  id: string;
  ownerId: string;
  scope: GoalScope;
  periodKey: string;
  title: string;
  category: GoalCategory;
  notes: string;
  progress: number;
  completed: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const ART_ASSETS = {
  coverHero: '/src/assets/images/bunny_cover_hero_1798477796938.jpg',
  stickerTea: '/src/assets/images/bunny_daily_tea_1798477798307.jpg',
  stickerMoon: '/src/assets/images/bunny_sleepy_moon_1798477797608.jpg',
  stickerGarden: '/src/assets/images/bunny_garden_carrots_1798477797965.jpg',
  deskBackdrop: '/src/assets/images/desk_flatlay_backdrop_1798477798810.jpg',
  monthJanSnow: '/src/assets/images/bunny_jan_snow_1798481520197.jpg',
  monthJanFrostTea: '/src/assets/images/bunny_jan_frost_tea_1798482144853.jpg',
  monthMarBreeze: '/src/assets/images/bunny_mar_breeze_1798481521439.jpg',
  monthAprRain: '/src/assets/images/bunny_apr_rain_1798481519410.jpg',
  monthAprShowers: '/src/assets/images/bunny_apr_showers_1798482144934.jpg',
  monthJunHydrangea: '/src/assets/images/bunny_jun_hydrangea_1798482146167.jpg',
  monthJulSun: '/src/assets/images/bunny_jul_sun_1798481521968.jpg',
  monthAugMeadow: '/src/assets/images/bunny_aug_meadow_1798482146989.jpg',
  monthOctAutumn: '/src/assets/images/bunny_oct_autumn_1798481520264.jpg',
  monthOctHarvest: '/src/assets/images/bunny_oct_harvest_1798482147466.jpg',
  monthDecFrost: '/src/assets/images/bunny_dec_frost_1798481519927.jpg',
  monthDecBlanket: '/src/assets/images/bunny_dec_blanket_1798482146823.jpg',
  papercutWinterSnow: '/src/assets/images/papercut_winter_snow_1798484859369.jpg',
  papercutWinterDrizzle: '/src/assets/images/papercut_winter_drizzle_1798484858859.jpg',
  papercutSpringBlossom: '/src/assets/images/papercut_spring_blossom_1798484860216.jpg',
  papercutMeadowDew: '/src/assets/images/papercut_meadow_dew_1798484862430.jpg',
  papercutSummerSun: '/src/assets/images/papercut_summer_sun_1798484862380.jpg',
  papercutAutumnHarvest: '/src/assets/images/papercut_autumn_harvest_1798484863547.jpg',
} as const;

export const STICKER_OPTIONS: {
  id: StickerType;
  label: string;
  caption: string;
  src: string | null;
}[] = [
  { id: 'tea', label: 'Tea Time', caption: 'Quiet morning sip', src: ART_ASSETS.stickerTea },
  { id: 'garden', label: 'Garden Day', caption: 'Fresh little errands', src: ART_ASSETS.stickerGarden },
  { id: 'moon', label: 'Sleepy Moon', caption: 'Rest and unwind', src: ART_ASSETS.stickerMoon },
  { id: 'none', label: 'Clean Page', caption: 'Minimal dot margin', src: null },
];

export const MOOD_OPTIONS: { id: MoodType; label: string; colorClass: string; activeBg: string }[] = [
  { id: 'happy', label: 'Bright', colorClass: 'text-[#B36A22]', activeBg: 'bg-[#FBF1E6] border-[#E7C6A1] text-[#8F5216]' },
  { id: 'calm', label: 'Calm', colorClass: 'text-[#3E7B61]', activeBg: 'bg-[#EBF3EF] border-[#B8D7C8] text-[#2B5B47]' },
  { id: 'cozy', label: 'Cozy', colorClass: 'text-[#A9395E]', activeBg: 'bg-[#FAEBF0] border-[#E9BDCC] text-[#8E2E4E]' },
  { id: 'sleepy', label: 'Sleepy', colorClass: 'text-[#466AA8]', activeBg: 'bg-[#EDF2FA] border-[#BECEEA] text-[#325184]' },
  { id: 'busy', label: 'Focused', colorClass: 'text-[#5C4B66]', activeBg: 'bg-[#F2ECF5] border-[#D4C6DC] text-[#43354C]' },
];

export const WEATHER_OPTIONS: { id: WeatherType; label: string }[] = [
  { id: 'sunny', label: 'Sunny' },
  { id: 'cloudy', label: 'Cloudy' },
  { id: 'rainy', label: 'Rainy' },
  { id: 'breezy', label: 'Breezy' },
];

export const COVER_THEMES: {
  id: CoverTheme;
  label: string;
  ribbon: string;
  spine: string;
  accent: string;
  accentHover: string;
  soft: string;
}[] = [
  {
    id: 'blush',
    label: 'Sakura Linen',
    ribbon: '#C94C74',
    spine: '#DFB6C4',
    accent: '#C94C74',
    accentHover: '#A9395E',
    soft: '#FAEBF0',
  },
  {
    id: 'sage',
    label: 'Matcha Cloth',
    ribbon: '#3E7B61',
    spine: '#B9D1C5',
    accent: '#3E7B61',
    accentHover: '#2E624C',
    soft: '#EBF3EF',
  },
  {
    id: 'oat',
    label: 'Honey Oat',
    ribbon: '#B36A22',
    spine: '#DECAB2',
    accent: '#B36A22',
    accentHover: '#925418',
    soft: '#FBF1E6',
  },
  {
    id: 'lavender',
    label: 'Periwinkle Mist',
    ribbon: '#466AA8',
    spine: '#C2CEE6',
    accent: '#466AA8',
    accentHover: '#355489',
    soft: '#EDF2FA',
  },
];

export const CURSOR_STYLE_OPTIONS: { id: CursorStyle; label: string }[] = [
  { id: 'rose', label: 'Rose Jelly' },
  { id: 'dew', label: 'Dew Drop' },
  { id: 'pearl', label: 'Pearl Ring' },
  { id: 'off', label: 'Standard' },
];

export const HABIT_CATEGORY_LABELS: Record<HabitCategory, string> = {
  rest: 'Rest',
  care: 'Self-Care',
  focus: 'Focus',
  joy: 'Little Joy',
};

export const GOAL_CATEGORY_LABELS: Record<GoalCategory, string> = {
  personal: 'Personal',
  health: 'Wellbeing',
  creative: 'Creative',
  home: 'Home',
  study: 'Learning',
};

export interface MonthWeatherTheme {
  month: number; // 1..12
  code: string; // '01 · JAN'
  label: string;
  weatherTitle: string;
  tagline: string;
  washRgba: string;
  accentHex: string;
  bunnyAsset: string;
  paperAsset: string;
  posterCountry: string;
  seasonName: string;
  particleType: WeatherParticleType;
  paperFilter: string;
  landmarks: string;
}

export const MONTH_WEATHER_THEMES: Record<number, MonthWeatherTheme> = {
  1: {
    month: 1,
    code: '01 · JAN',
    label: 'January',
    weatherTitle: 'Frost & Tea',
    tagline: 'Soft snowfall',
    washRgba: 'rgba(196, 214, 232, 0.28)',
    accentHex: '#6E88A6',
    bunnyAsset: ART_ASSETS.monthJanFrostTea,
    paperAsset: ART_ASSETS.papercutWinterSnow,
    posterCountry: 'Winter Haven',
    seasonName: 'Winter',
    particleType: 'snow',
    paperFilter: 'brightness(1.01) saturate(0.96)',
    landmarks: 'Snowy tea cottage, bell-tower, bakery window, birch woods, arched bridge',
  },
  2: {
    month: 2,
    code: '02 · FEB',
    label: 'February',
    weatherTitle: 'Winter Drizzle',
    tagline: 'Gentle mist',
    washRgba: 'rgba(194, 224, 214, 0.28)',
    accentHex: '#5D8F7F',
    bunnyAsset: ART_ASSETS.monthAprRain,
    paperAsset: ART_ASSETS.papercutWinterDrizzle,
    posterCountry: 'Misty Quarter',
    seasonName: 'Winter',
    particleType: 'drizzle',
    paperFilter: 'brightness(1.0) saturate(0.95)',
    landmarks: 'Bunny bookshop, gabled conservatory, hillside tram, umbrella cafe, clock alcove',
  },
  3: {
    month: 3,
    code: '03 · MAR',
    label: 'March',
    weatherTitle: 'Spring Breeze',
    tagline: 'Blossom gust',
    washRgba: 'rgba(242, 204, 218, 0.30)',
    accentHex: '#C46D8E',
    bunnyAsset: ART_ASSETS.monthMarBreeze,
    paperAsset: ART_ASSETS.papercutSpringBlossom,
    posterCountry: 'Sakura Canal',
    seasonName: 'Spring',
    particleType: 'petals',
    paperFilter: 'brightness(1.02) saturate(1.0)',
    landmarks: 'Arched canal footbridge, patisserie cafe, glass greenhouse, pagoda pavilion, tulip beds',
  },
  4: {
    month: 4,
    code: '04 · APR',
    label: 'April',
    weatherTitle: 'Spring Showers',
    tagline: 'Blooming sprouts',
    washRgba: 'rgba(232, 212, 236, 0.28)',
    accentHex: '#9D75A8',
    bunnyAsset: ART_ASSETS.monthAprShowers,
    paperAsset: ART_ASSETS.papercutSpringBlossom,
    posterCountry: 'Petal Terrace',
    seasonName: 'Spring',
    particleType: 'drizzle',
    paperFilter: 'brightness(0.99) hue-rotate(-8deg) saturate(0.96)',
    landmarks: 'Flower kiosk, blossom canal, botanical greenhouse, drifting rowboat, garden promenade',
  },
  5: {
    month: 5,
    code: '05 · MAY',
    label: 'May',
    weatherTitle: 'Morning Dew',
    tagline: 'Clover & sunbeam',
    washRgba: 'rgba(214, 232, 196, 0.30)',
    accentHex: '#6F9656',
    bunnyAsset: ART_ASSETS.stickerGarden,
    paperAsset: ART_ASSETS.papercutMeadowDew,
    posterCountry: 'Clover Garden',
    seasonName: 'Spring',
    particleType: 'dew',
    paperFilter: 'brightness(1.02) hue-rotate(6deg) saturate(1.03)',
    landmarks: 'Domed glasshouse, flower arch, wooden carrot shed, stone fountain, stepping stones',
  },
  6: {
    month: 6,
    code: '06 · JUN',
    label: 'June',
    weatherTitle: 'Hydrangea Rain',
    tagline: 'Soft petal rain',
    washRgba: 'rgba(198, 208, 238, 0.28)',
    accentHex: '#6D7EB5',
    bunnyAsset: ART_ASSETS.monthJunHydrangea,
    paperAsset: ART_ASSETS.papercutMeadowDew,
    posterCountry: 'Hydrangea Lane',
    seasonName: 'Summer',
    particleType: 'petals',
    paperFilter: 'brightness(0.99) hue-rotate(-6deg) saturate(0.98)',
    landmarks: 'Terraced clover brook, hydrangea garden path, tea pavilion, domed conservatory',
  },
  7: {
    month: 7,
    code: '07 · JUL',
    label: 'July',
    weatherTitle: 'Sunlit Summer',
    tagline: 'Warm rays',
    washRgba: 'rgba(246, 225, 182, 0.32)',
    accentHex: '#C49342',
    bunnyAsset: ART_ASSETS.monthJulSun,
    paperAsset: ART_ASSETS.papercutSummerSun,
    posterCountry: 'Sunlit Cove',
    seasonName: 'Summer',
    particleType: 'sunbeams',
    paperFilter: 'brightness(1.03) saturate(1.04)',
    landmarks: 'Coastal lighthouse, ice-cream kiosk, wooden pier, hillside windmill, paper sailboats',
  },
  8: {
    month: 8,
    code: '08 · AUG',
    label: 'August',
    weatherTitle: 'Meadow Wind',
    tagline: 'Drifting grass',
    washRgba: 'rgba(206, 226, 202, 0.28)',
    accentHex: '#5E8C68',
    bunnyAsset: ART_ASSETS.monthAugMeadow,
    paperAsset: ART_ASSETS.papercutSummerSun,
    posterCountry: 'Breezy Pier',
    seasonName: 'Summer',
    particleType: 'sunbeams',
    paperFilter: 'brightness(1.01) hue-rotate(8deg) saturate(0.96)',
    landmarks: 'Terracotta seaside cottage, beach umbrellas, coastal pines, layered paper waves',
  },
  9: {
    month: 9,
    code: '09 · SEP',
    label: 'September',
    weatherTitle: 'Autumn Breeze',
    tagline: 'Golden hush',
    washRgba: 'rgba(238, 214, 186, 0.30)',
    accentHex: '#B57B4C',
    bunnyAsset: ART_ASSETS.monthOctAutumn,
    paperAsset: ART_ASSETS.papercutAutumnHarvest,
    posterCountry: 'Amber Hollow',
    seasonName: 'Autumn',
    particleType: 'leaves',
    paperFilter: 'brightness(1.02) saturate(1.02)',
    landmarks: 'Clocktower library, maple & ginkgo grove, terracotta bridge, coffee cart, orchard wall',
  },
  10: {
    month: 10,
    code: '10 · OCT',
    label: 'October',
    weatherTitle: 'Harvest Fog',
    tagline: 'Lantern glow',
    washRgba: 'rgba(224, 196, 186, 0.30)',
    accentHex: '#9E5E52',
    bunnyAsset: ART_ASSETS.monthOctHarvest,
    paperAsset: ART_ASSETS.papercutAutumnHarvest,
    posterCountry: 'Lantern Grove',
    seasonName: 'Autumn',
    particleType: 'leaves',
    paperFilter: 'brightness(0.97) sepia(0.08) saturate(1.05)',
    landmarks: 'Lantern harvest market, curved park gazebo, hillside cottage, miniature pumpkins',
  },
  11: {
    month: 11,
    code: '11 · NOV',
    label: 'November',
    weatherTitle: 'Chilly Frost',
    tagline: 'Crisp pine air',
    washRgba: 'rgba(204, 208, 226, 0.30)',
    accentHex: '#6B6F94',
    bunnyAsset: ART_ASSETS.monthDecFrost,
    paperAsset: ART_ASSETS.papercutWinterDrizzle,
    posterCountry: 'Pine Alcove',
    seasonName: 'Autumn',
    particleType: 'frost',
    paperFilter: 'brightness(0.98) hue-rotate(-10deg) saturate(0.90)',
    landmarks: 'Stone arch bridge, mossy pine ridge, stone lantern garden, quiet clock alcove',
  },
  12: {
    month: 12,
    code: '12 · DEC',
    label: 'December',
    weatherTitle: 'First Snow',
    tagline: 'Cozy blanket',
    washRgba: 'rgba(218, 228, 238, 0.32)',
    accentHex: '#5B7691',
    bunnyAsset: ART_ASSETS.monthDecBlanket,
    paperAsset: ART_ASSETS.papercutWinterSnow,
    posterCountry: 'Snowfall Village',
    seasonName: 'Winter',
    particleType: 'snow',
    paperFilter: 'brightness(1.02) hue-rotate(-4deg) saturate(1.02)',
    landmarks: 'Lantern pavilion, steaming tea terrace, tiny sled & snowmen, frozen pastel river',
  },
};
