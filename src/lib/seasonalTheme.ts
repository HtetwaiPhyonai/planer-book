import { CoverTheme, MONTH_WEATHER_THEMES, MonthWeatherTheme } from '../types/planner';
import { parseDateKey } from './dates';

export interface MonthMasthead {
  monthIndex: number;
  month: number;
  name: string;
  shortLabel: string;
  numeral: string;
  code: string;
  seasonLabel: string;
  weatherLabel: string;
  caption: string;
  accentHex: string;
  washRgba: string;
  bunnyAsset: string;
  bunnyAlt: string;
  /** Subtle watercolor wash CSS background honoring both season and cover theme */
  washGradient: string;
  /** Soft full-card backdrop tint for open-book Year spread cards */
  cardWash: string;
  /** Slightly richer accent wash for Month Detail masthead */
  mastheadGradient: string;
  /** Subtle die-cut bookmark tab tint along the right book edge */
  tabColor: string;
  /** Subtle typographic flair class for Fraunces month display title */
  titleClass: string;
  /** Raw MonthWeatherTheme reference */
  theme: MonthWeatherTheme;
}

const ROMAN_NUMERALS = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
];

const SHORT_LABELS = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

const TITLE_STYLES = [
  'font-normal tracking-tight',
  'italic font-normal tracking-tight',
  'font-medium tracking-tight',
  'italic font-medium tracking-tight',
  'font-normal tracking-[-0.02em]',
  'italic font-normal tracking-tight',
  'font-medium tracking-[-0.02em]',
  'italic font-medium tracking-tight',
  'font-normal tracking-tight',
  'italic font-normal tracking-tight',
  'font-medium tracking-tight',
  'italic font-medium tracking-tight',
];

const TAB_COLORS = [
  '#DDE6F0',
  '#DCEBE5',
  '#F2DCE5',
  '#EBDFF0',
  '#E3EED8',
  '#DDE3F3',
  '#F7E8CD',
  '#DFEBE0',
  '#F1E2D1',
  '#EBD8D2',
  '#DFDFE9',
  '#E1E8F0',
];

const THEME_WASH_OVERLAY: Record<CoverTheme, string> = {
  blush: 'rgba(201, 76, 116, 0.06)',
  sage: 'rgba(62, 123, 97, 0.07)',
  oat: 'rgba(179, 106, 34, 0.07)',
  lavender: 'rgba(70, 106, 168, 0.07)',
};

export function getMonthMasthead(monthIndex: number, coverTheme: CoverTheme): MonthMasthead {
  const safeIdx = ((monthIndex % 12) + 12) % 12;
  const month = safeIdx + 1;
  const weather = MONTH_WEATHER_THEMES[month];
  const themeWash = THEME_WASH_OVERLAY[coverTheme];

  return {
    monthIndex: safeIdx,
    month,
    name: weather.label,
    shortLabel: SHORT_LABELS[safeIdx],
    numeral: ROMAN_NUMERALS[safeIdx],
    code: weather.code,
    seasonLabel: weather.weatherTitle,
    weatherLabel: weather.weatherTitle,
    caption: weather.tagline,
    accentHex: weather.accentHex,
    washRgba: weather.washRgba,
    bunnyAsset: weather.bunnyAsset,
    bunnyAlt: `Watercolor bunny illustration for ${weather.label}: ${weather.weatherTitle}, ${weather.tagline}`,
    tabColor: TAB_COLORS[safeIdx],
    titleClass: TITLE_STYLES[safeIdx],
    theme: weather,
    washGradient: `radial-gradient(ellipse at 18% 0%, ${weather.washRgba} 0%, transparent 65%), radial-gradient(ellipse at 92% 8%, ${themeWash} 0%, transparent 60%)`,
    cardWash: `radial-gradient(ellipse at 50% 34%, ${weather.washRgba} 0%, rgba(255,255,255,0) 72%), linear-gradient(180deg, ${weather.washRgba} 0%, rgba(255,255,255,0) 44%)`,
    mastheadGradient: `radial-gradient(ellipse at 12% 10%, ${weather.washRgba} 0%, transparent 62%), linear-gradient(125deg, ${weather.washRgba} 0%, ${themeWash} 55%, rgba(255,255,255,0) 92%)`,
  };
}

export function getMastheadForDateKey(dateKey: string, coverTheme: CoverTheme): MonthMasthead {
  const dt = parseDateKey(dateKey);
  return getMonthMasthead(dt.getMonth(), coverTheme);
}
