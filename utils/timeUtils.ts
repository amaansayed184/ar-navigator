export interface DayHours {
  hours_string?: string;
  open?: string;
  close?: string;
  closed?: boolean;
}

export type OpeningHoursData = Record<string, DayHours>;

export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export function parseOpeningHours(hoursString: string | null): OpeningHoursData | null {
  if (!hoursString) return null;
  try {
    const parsed = JSON.parse(hoursString) as OpeningHoursData;
    return parsed;
  } catch {
    return null;
  }
}

export function getTodayOpeningHours(parsed: OpeningHoursData | null): string | null {
  if (!parsed) return null;

  // JS Date getDay: 0 is Sunday, 1 is Monday...
  const todayIndex = new Date().getDay();
  const dayStringIndex = todayIndex === 0 ? 6 : todayIndex - 1;
  const dayName = DAYS_OF_WEEK[dayStringIndex];

  const todayHours = parsed[dayName];
  if (!todayHours) return null;

  if (todayHours.closed) return 'Closed today';
  if (todayHours.hours_string) return todayHours.hours_string;
  if (todayHours.open && todayHours.close) return `${todayHours.open} - ${todayHours.close}`;

  return '24 Hours'; // Fallback if present but empty strings
}

export function formatDayHours(dayHours?: DayHours): string {
  if (!dayHours) return 'Not available';
  if (dayHours.closed) return 'Closed';
  if (dayHours.hours_string) return dayHours.hours_string;
  if (dayHours.open && dayHours.close) return `${dayHours.open} - ${dayHours.close}`;
  return '24 Hours';
}
