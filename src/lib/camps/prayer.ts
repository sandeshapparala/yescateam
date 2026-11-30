import { CURRENT_CAMP } from './current';

/**
 * Weekly prayer for the coming camp: every Monday 9:00–9:30 PM India time,
 * on Google Meet, until the camp starts. Edit the link or times here.
 */
export const PRAYER = {
  meetUrl: 'https://meet.google.com/jut-bdys-hqt',
  /** 0 = Sunday … 1 = Monday. */
  weekday: 1,
  startHour: 21,
  startMinute: 0,
  durationMinutes: 30,
  /** No more weekly prayers on or after this date (the camp's first day). */
  endsOn: CURRENT_CAMP.startDate,
  dayLabel: 'Every Monday',
  timeLabel: '9:00 – 9:30 PM',
};

const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000; // India has no daylight saving
const DAY_MS = 24 * 60 * 60 * 1000;

export type PrayerState =
  | { status: 'upcoming'; start: number; end: number }
  | { status: 'live'; start: number; end: number }
  | { status: 'finished' };

/** Where we are in the weekly cycle at `now` (milliseconds since epoch). */
export function prayerState(now: number, schedule = PRAYER): PrayerState {
  // Shift to India time and read it with UTC getters.
  const ist = new Date(now + IST_OFFSET_MS);
  const daysBack = (ist.getUTCDay() - schedule.weekday + 7) % 7;
  const thisWeek =
    Date.UTC(
      ist.getUTCFullYear(),
      ist.getUTCMonth(),
      ist.getUTCDate() - daysBack,
      schedule.startHour,
      schedule.startMinute,
    ) - IST_OFFSET_MS;
  const length = schedule.durationMinutes * 60 * 1000;

  let start = thisWeek;
  if (now >= thisWeek + length) start = thisWeek + 7 * DAY_MS;
  const end = start + length;

  // The last session is the one before the camp's first day (India time).
  const cutoff = Date.parse(`${schedule.endsOn}T00:00:00+05:30`);
  if (start >= cutoff) return { status: 'finished' };
  return { status: now >= start ? 'live' : 'upcoming', start, end };
}

const pad = (n: number) => String(n).padStart(2, '0');
const utcStamp = (ms: number) => {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(
    d.getUTCHours(),
  )}${pad(d.getUTCMinutes())}00Z`;
};

/** Google Calendar link for the whole weekly series, starting at `start`. */
export function prayerCalendarUrl(start: number, end: number, schedule = PRAYER) {
  const until = Date.parse(`${schedule.endsOn}T00:00:00+05:30`);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: 'TEMPLATE',
    text: `Prayer for YESCA ${CURRENT_CAMP.title}`,
    dates: `${utcStamp(start)}/${utcStamp(end)}`,
    recur: `RRULE:FREQ=WEEKLY;UNTIL=${utcStamp(until)}`,
    location: schedule.meetUrl,
    details: `Weekly prayer for ${CURRENT_CAMP.title} on Google Meet: ${schedule.meetUrl}\nCountdown: https://www.yescateam.com/prayer`,
  })}`;
}

/** e.g. "Monday, 7 Dec" in India time. */
export function prayerDateLabel(start: number) {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(start);
}
