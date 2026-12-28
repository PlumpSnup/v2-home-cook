import { dayKey, TIMEZONE } from "./sales";

/*
 * Pickup times. A cook lists when food can be picked up (e.g. Fri 17:00–20:00) and how much notice
 * they need; buyers then choose a 30-minute slot from the next week at checkout. All times are in
 * the app's time zone (America/Toronto unless NEXT_PUBLIC_TIMEZONE says otherwise). The hours repeat
 * every week; days off ("YYYY-MM-DD") close single dates.
 */

/** One weekly pickup window. day: 0 = Sunday … 6 = Saturday. start/end: "HH:MM", 24-hour. */
export type PickupWindow = { day: number; start: string; end: string };

export const SLOT_MINUTES = 30;
/** How far ahead buyers can choose a pickup time. */
export const DAYS_AHEAD = 7;
export const MAX_WINDOWS = 21;

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Notice choices offered to cooks, in hours. */
export const NOTICE_OPTIONS = [
  { hours: 1, label: "1 hour" },
  { hours: 3, label: "3 hours" },
  { hours: 6, label: "6 hours" },
  { hours: 24, label: "1 day" },
  { hours: 48, label: "2 days" },
];

/** Every half hour from 6:00 to 23:30, as "HH:MM". */
export const TIME_OPTIONS = Array.from({ length: 36 }, (_, i) => {
  const minutes = 6 * 60 + i * SLOT_MINUTES;
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}).concat("24:00");

const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** "17:30" → "5:30 pm". */
export function timeLabel(hhmm: string) {
  const m = toMinutes(hhmm) % (24 * 60);
  const h = Math.floor(m / 60);
  const suffix = h < 12 ? "am" : "pm";
  return `${h % 12 || 12}${m % 60 ? `:${String(m % 60).padStart(2, "0")}` : ""} ${hhmm === "24:00" ? "midnight" : suffix}`.replace(
    "12 midnight",
    "midnight",
  );
}

/** Cleans what a cook submitted; returns null if anything is malformed. */
export function parseWindows(raw: unknown): PickupWindow[] | null {
  if (!Array.isArray(raw) || raw.length > MAX_WINDOWS) return null;
  const out: PickupWindow[] = [];
  for (const w of raw) {
    const day = Number(w?.day);
    const start = String(w?.start ?? "");
    const end = String(w?.end ?? "");
    if (!Number.isInteger(day) || day < 0 || day > 6) return null;
    if (!TIME_OPTIONS.includes(start) || !TIME_OPTIONS.includes(end)) return null;
    if (toMinutes(end) <= toMinutes(start)) return null;
    out.push({ day, start, end });
  }
  return out.sort((a, b) => a.day - b.day || toMinutes(a.start) - toMinutes(b.start));
}

/** The calendar date and weekday it is right now in the app's time zone. */
function zonedToday(now: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: TIMEZONE, year: "numeric", month: "numeric", day: "numeric" })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return { y: Number(parts.year), m: Number(parts.month), d: Number(parts.day) };
}

/** How far the time zone is ahead of UTC at `instant`, in milliseconds. */
function zoneOffset(instant: number) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: TIMEZONE,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    })
      .formatToParts(new Date(instant))
      .map((p) => [p.type, p.value]),
  );
  const asUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute));
  return asUtc - Math.floor(instant / 60000) * 60000;
}

/** The instant that is y-m-d at `minutes` past midnight in the app's time zone. */
function zonedInstant(y: number, m: number, d: number, minutes: number) {
  const guess = Date.UTC(y, m - 1, d, 0, minutes);
  const first = guess - zoneOffset(guess);
  return new Date(guess - zoneOffset(first));
}

export type PickupDay = { date: string; label: string; slots: { at: string; label: string }[] };

/** "Fri, Jan 2" for a calendar date like "2026-01-02". */
export function dateLabel(date: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

/** The dates a cook can take off: today up to a year ahead. */
export function dayOffLimits(now = new Date()) {
  return { min: dayKey(now), max: dayKey(new Date(now.getTime() + 365 * 24 * 3600_000)) };
}

/** Whether `date` is a real "YYYY-MM-DD" date a cook can take off. */
export function isDayOffDate(date: unknown, now = new Date()): date is string {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return false;
  const { min, max } = dayOffLimits(now);
  return date >= min && date <= max;
}

/** Days off in the next two weeks that fall on a pickup day, for buyers to see. */
export function upcomingDaysOff(windows: PickupWindow[], daysOff: string[], now = new Date()) {
  const from = dayKey(now);
  const to = dayKey(new Date(now.getTime() + 14 * 24 * 3600_000));
  return daysOff
    .filter((d) => d >= from && d <= to && windows.some((w) => w.day === new Date(`${d}T00:00:00Z`).getUTCDay()))
    .sort();
}

/** Bookable pickup slots for the next DAYS_AHEAD days, grouped by day. Only days with slots, and never a day off. */
export function pickupSlots(windows: PickupWindow[], noticeHours: number, daysOff: string[], now = new Date()): PickupDay[] {
  if (windows.length === 0) return [];
  const earliest = now.getTime() + noticeHours * 3600_000;
  const today = zonedToday(now);
  const days: PickupDay[] = [];
  for (let i = 0; i < DAYS_AHEAD + Math.ceil(noticeHours / 24); i++) {
    const date = new Date(Date.UTC(today.y, today.m - 1, today.d + i));
    const [y, m, d, weekday] = [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(), date.getUTCDay()];
    const key = date.toISOString().slice(0, 10);
    if (daysOff.includes(key)) continue;
    const slots: PickupDay["slots"] = [];
    for (const w of windows.filter((w) => w.day === weekday)) {
      for (let t = toMinutes(w.start); t < toMinutes(w.end); t += SLOT_MINUTES) {
        const at = zonedInstant(y, m, d, t);
        if (at.getTime() < earliest || slots.some((s) => s.at === at.toISOString())) continue;
        const hhmm = `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
        slots.push({ at: at.toISOString(), label: timeLabel(hhmm) });
      }
    }
    if (slots.length === 0) continue;
    const label =
      i === 0
        ? "Today"
        : i === 1
          ? "Tomorrow"
          : dateLabel(key);
    days.push({ date: key, label, slots });
    if (days.length >= DAYS_AHEAD) break;
  }
  return days;
}

/** "Fri, Dec 19 at 5:30 pm", in the app's time zone. */
export function pickupLabel(at: string | Date) {
  const date = new Date(at);
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE, weekday: "short", month: "short", day: "numeric" }).format(date);
  const time = new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE, hour: "numeric", minute: "2-digit" })
    .format(date)
    .replace(/\s?a\.m\./, " am")
    .replace(/\s?p\.m\./, " pm")
    .replace(":00", "");
  return `${day} at ${time}`;
}

/** "5–8 pm", or "11 am–2 pm" when the two halves differ. */
function rangeLabel(start: string, end: string) {
  const [a, b] = [timeLabel(start), timeLabel(end)];
  const suffix = / (am|pm)$/;
  const [sa, sb] = [a.match(suffix)?.[1], b.match(suffix)?.[1]];
  return sa && sa === sb ? `${a.replace(suffix, "")}–${b}` : `${a}–${b}`;
}

/** "Fri 5–8 pm · Sat, Sun 12–4 pm": a kitchen's pickup hours, Monday first, days with the same hours together. */
export function windowsSummary(windows: PickupWindow[]) {
  const order = (d: number) => (d + 6) % 7;
  const groups = new Map<string, number[]>();
  for (const w of [...windows].sort((a, b) => order(a.day) - order(b.day) || toMinutes(a.start) - toMinutes(b.start))) {
    const range = rangeLabel(w.start, w.end);
    groups.set(range, [...(groups.get(range) ?? []), w.day]);
  }
  return [...groups]
    .map(([range, days]) => {
      const unique = [...new Set(days)];
      return `${unique.length === 7 ? "Every day" : unique.map((d) => DAY_NAMES[d].slice(0, 3)).join(", ")} ${range}`;
    })
    .join(" · ");
}

/** "Order at least 1 day ahead." */
export function noticeLabel(hours: number) {
  const option = NOTICE_OPTIONS.find((o) => o.hours === hours);
  return `Order at least ${option?.label ?? `${hours} hours`} ahead.`;
}
