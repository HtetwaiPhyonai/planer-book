import { UserProfile } from '../types/planner';
import { isLeapYear, parseDateKey, todayKey, toDateKey } from './dates';

export function getAgeFromDob(dob?: string): number | null {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const birth = parseDateKey(dob);
  const now = parseDateKey(todayKey());
  if (Number.isNaN(birth.getTime()) || birth > now) return null;

  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 130 ? age : null;
}

export function getZodiacSign(dob?: string): string | null {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const m = Number(dob.slice(5, 7));
  const d = Number(dob.slice(8, 10));
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;

  const cutoffs: [number, string, string][] = [
    [19, 'Capricorn', 'Aquarius'],
    [18, 'Aquarius', 'Pisces'],
    [20, 'Pisces', 'Aries'],
    [19, 'Aries', 'Taurus'],
    [20, 'Taurus', 'Gemini'],
    [20, 'Gemini', 'Cancer'],
    [22, 'Cancer', 'Leo'],
    [22, 'Leo', 'Virgo'],
    [22, 'Virgo', 'Libra'],
    [22, 'Libra', 'Scorpio'],
    [21, 'Scorpio', 'Sagittarius'],
    [21, 'Sagittarius', 'Capricorn'],
  ];

  const [dayCutoff, early, late] = cutoffs[m - 1];
  return d <= dayCutoff ? early : late;
}

export function getNextBirthdayInfo(dob?: string): {
  nextDateKey: string;
  daysUntil: number;
  isToday: boolean;
} | null {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const monthIdx = Number(dob.slice(5, 7)) - 1;
  const rawDay = Number(dob.slice(8, 10));
  if (monthIdx < 0 || monthIdx > 11 || rawDay < 1 || rawDay > 31) return null;

  const nowKey = todayKey();
  const now = parseDateKey(nowKey);
  const currentYear = now.getFullYear();

  const makeBirthdayForYear = (yr: number): Date => {
    const safeDay = monthIdx === 1 && rawDay === 29 && !isLeapYear(yr) ? 28 : rawDay;
    return new Date(yr, monthIdx, safeDay, 12, 0, 0);
  };

  let target = makeBirthdayForYear(currentYear);
  const msPerDay = 86_400_000;
  let diff = Math.round((target.getTime() - now.getTime()) / msPerDay);

  if (diff < 0) {
    target = makeBirthdayForYear(currentYear + 1);
    diff = Math.round((target.getTime() - now.getTime()) / msPerDay);
  }

  return {
    nextDateKey: toDateKey(target),
    daysUntil: diff,
    isToday: diff === 0,
  };
}

export function isBirthdayOnDate(dob: string | undefined, dateKey: string): boolean {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob) || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
    return false;
  }
  const dobMonthDay = dob.slice(5, 10);
  const keyMonthDay = dateKey.slice(5, 10);
  if (dobMonthDay === keyMonthDay) return true;
  if (dobMonthDay === '02-29' && !isLeapYear(Number(dateKey.slice(0, 4)))) {
    return keyMonthDay === '02-28';
  }
  return false;
}

export function formatPersonalSummaryCard(profile: UserProfile, email?: string | null): string {
  const lines: string[] = [];
  lines.push(`${profile.plannerTitle || 'Mochi Bunny'} — Personal Info Card`);
  lines.push(`Name: ${profile.displayName || 'Friend'}${profile.pronouns ? ` (${profile.pronouns})` : ''}`);
  if (email) lines.push(`Email: ${email}`);
  if (profile.dob) {
    const age = getAgeFromDob(profile.dob);
    const zodiac = getZodiacSign(profile.dob);
    lines.push(
      `Date of Birth: ${profile.dob}${age !== null ? ` (Age ${age})` : ''}${zodiac ? ` · ${zodiac}` : ''}`
    );
  }
  if (profile.bloodType && profile.bloodType !== 'unknown') {
    lines.push(`Blood Type: ${profile.bloodType}`);
  }
  if (profile.location) lines.push(`Location: ${profile.location}`);
  if (profile.phone) lines.push(`Phone: ${profile.phone}`);
  if (profile.allergies) lines.push(`Allergies / Medical Notes: ${profile.allergies}`);
  if (profile.emergencyName || profile.emergencyPhone) {
    lines.push(
      `Emergency Contact: ${[profile.emergencyName, profile.emergencyPhone].filter(Boolean).join(' — ')}`
    );
  }
  if (profile.favoriteDrink) lines.push(`Favorite Tea / Drink: ${profile.favoriteDrink}`);
  if (profile.motto) lines.push(`Motto: "${profile.motto}"`);
  if (profile.bio) lines.push(`About: ${profile.bio}`);
  return lines.join('\n');
}
