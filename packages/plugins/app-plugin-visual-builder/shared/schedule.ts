/**
 * The times a scheduled rule runs, worked out in its time zone: the last time it was due at or before a moment, and
 * the next time after it. A wall time a change of clocks skips runs at the moment the clocks reach.
 */
import type { RuleSchedule } from './rules.js';
import type { FieldView } from './tables.js';

/** A day of a calendar, its month counted from 1. */
interface Day {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

interface WallTime extends Day {
  readonly hour: number;
  readonly minute: number;
  /** 0 for Sunday. */
  readonly weekday: number;
}

const HOUR = 3_600_000;
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const formats = new Map<string, Intl.DateTimeFormat>();

/** The fields a scheduled rule may compare with the moment it runs: dates, instants and when records were saved. */
export function isDateField(field: FieldView): boolean {
  return (
    field.kind === 'date' ||
    field.kind === 'datetime' ||
    field.name === 'createdAt' ||
    field.name === 'updatedAt'
  );
}

/** Whether `timezone` is a time zone this runtime knows. */
export function isTimeZone(timezone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

/** Whether `at` is a time of day, `HH:MM`. */
export function isTimeOfDay(at: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(at);
}

function format(timezone: string): Intl.DateTimeFormat {
  let found = formats.get(timezone);
  if (!found) {
    found = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      weekday: 'short',
    });
    formats.set(timezone, found);
  }
  return found;
}

/** What a clock in `timezone` shows at `instant`. */
export function wallTime(instant: Date, timezone: string): WallTime {
  const parts = Object.fromEntries(
    format(timezone)
      .formatToParts(instant)
      .map(({ type, value }) => [type, value]),
  );
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour) % 24,
    minute: Number(parts.minute),
    weekday: WEEKDAYS.indexOf(parts.weekday ?? 'Sun'),
  };
}

/** The day `days` days after `day`. */
export function addDays(day: Day, days: number): Day {
  const date = new Date(Date.UTC(day.year, day.month - 1, day.day + days));
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

/** The day as a date field holds it, `YYYY-MM-DD`. */
export function dayText(day: Day): string {
  return `${String(day.year).padStart(4, '0')}-${String(day.month).padStart(2, '0')}-${String(day.day).padStart(2, '0')}`;
}

/** The instant a clock in `timezone` shows `hour:minute` on `day`. */
function instantOf(
  day: Day,
  hour: number,
  minute: number,
  timezone: string,
): Date {
  const wanted = Date.UTC(day.year, day.month - 1, day.day, hour, minute);
  let guess = wanted;
  // Twice, so that an instant across a change of clocks settles on the offset in force then.
  for (let pass = 0; pass < 2; pass++) {
    const shown = wallTime(new Date(guess), timezone);
    const at = Date.UTC(
      shown.year,
      shown.month - 1,
      shown.day,
      shown.hour,
      shown.minute,
    );
    guess += wanted - at;
  }
  return new Date(guess);
}

function timeOf(schedule: RuleSchedule): { hour: number; minute: number } {
  const [hour, minute] = schedule.at.split(':').map(Number);
  return { hour: hour ?? 0, minute: minute ?? 0 };
}

/** The day of the period `now` falls in that the schedule names: today, this week's weekday, this month's day. */
function dayIn(schedule: RuleSchedule, now: WallTime): Day {
  if (schedule.every === 'week')
    return addDays(now, -((now.weekday - (schedule.weekday ?? 0) + 7) % 7));
  if (schedule.every === 'month')
    return { year: now.year, month: now.month, day: schedule.day ?? 1 };
  return now;
}

/** The same day `count` periods later. */
function shift(schedule: RuleSchedule, day: Day, count: number): Day {
  if (schedule.every === 'week') return addDays(day, 7 * count);
  if (schedule.every === 'month') {
    const months = day.year * 12 + day.month - 1 + count;
    return {
      year: Math.floor(months / 12),
      month: (months % 12) + 1,
      day: day.day,
    };
  }
  return addDays(day, count);
}

/** The last time the schedule was due at or before `now`. */
export function lastDue(schedule: RuleSchedule, now: Date): Date {
  const { hour, minute } = timeOf(schedule);
  const wall = wallTime(now, schedule.timezone);
  if (schedule.every === 'hour') {
    const due = instantOf(wall, wall.hour, minute, schedule.timezone);
    return due.getTime() > now.getTime() ? new Date(due.getTime() - HOUR) : due;
  }
  let day = dayIn(schedule, wall);
  let due = instantOf(day, hour, minute, schedule.timezone);
  while (due.getTime() > now.getTime()) {
    day = shift(schedule, day, -1);
    due = instantOf(day, hour, minute, schedule.timezone);
  }
  return due;
}

/** The first time the schedule is due after `now`. */
export function nextDue(schedule: RuleSchedule, now: Date): Date {
  const { hour, minute } = timeOf(schedule);
  const last = lastDue(schedule, now);
  if (schedule.every === 'hour') return new Date(last.getTime() + HOUR);
  const day = shift(schedule, wallTime(last, schedule.timezone), 1);
  return instantOf(
    schedule.every === 'month' ? { ...day, day: schedule.day ?? 1 } : day,
    hour,
    minute,
    schedule.timezone,
  );
}
