"use client";

import Link from "next/link";
import { useState } from "react";
import { DAY_NAMES, NOTICE_OPTIONS, TIME_OPTIONS, timeLabel, type PickupWindow } from "@/lib/pickup";

type Range = Omit<PickupWindow, "day">;

// Monday first, the way cooks think about the week.
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const PRESETS = [
  { label: "Every day", days: WEEK },
  { label: "Weekdays", days: [1, 2, 3, 4, 5] },
  { label: "Weekends", days: [6, 0] },
];
const DEFAULT_RANGE: Range = { start: "17:00", end: "20:00" };
const LUNCH: Range = { start: "11:00", end: "14:00" };
const MAX_RANGES = 3;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * The weekly pickup hours: tap the open days, then set the hours once for all of them (or per day),
 * plus the notice a cook needs. Sent as JSON in pickup_hours.
 */
export function PickupTimesField({ defaultWindows, defaultNotice }: { defaultWindows: PickupWindow[]; defaultNotice: number }) {
  const savedDays = WEEK.filter((d) => defaultWindows.some((w) => w.day === d));
  const savedRanges = (day: number) => defaultWindows.filter((w) => w.day === day).map(({ start, end }) => ({ start, end }));
  const firstRanges = savedDays.length ? savedRanges(savedDays[0]) : [DEFAULT_RANGE];

  const [open, setOpen] = useState(savedDays);
  const [shared, setShared] = useState<Range[]>(firstRanges);
  const [perDay, setPerDay] = useState<Record<number, Range[]>>(Object.fromEntries(savedDays.map((d) => [d, savedRanges(d)])));
  const [different, setDifferent] = useState(savedDays.some((d) => !same(savedRanges(d), firstRanges)));

  const rangesFor = (day: number) => (different ? (perDay[day] ?? shared) : shared);
  const windows = open.flatMap((day) => rangesFor(day).map((r) => ({ day, ...r })));
  const select = (days: number[]) => setOpen(WEEK.filter((d) => days.includes(d)));

  function toggleDifferent() {
    // Either way, start from the hours on screen.
    if (different) setShared(rangesFor(open[0]));
    else setPerDay({});
    setDifferent(!different);
  }

  return (
    <fieldset className="space-y-3">
      <legend className="label">Which days can people pick up?</legend>
      <input type="hidden" name="pickup_hours" value={JSON.stringify(windows)} />
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {WEEK.map((d) => {
          const on = open.includes(d);
          return (
            <button
              key={d}
              type="button"
              aria-pressed={on}
              aria-label={DAY_NAMES[d]}
              onClick={() => select(on ? open.filter((x) => x !== d) : [...open, d])}
              className={`raised rounded-xl border py-3 text-sm font-semibold ${
                on ? "border-brand bg-brand-soft text-brand-darker" : "border-line bg-surface text-muted hover:border-muted hover:bg-press"
              }`}
            >
              {DAY_NAMES[d].slice(0, 3)}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => {
          const on = same(WEEK.filter((d) => p.days.includes(d)), open);
          return (
            <button
              key={p.label}
              type="button"
              aria-pressed={on}
              onClick={() => select(p.days)}
              className={`raised rounded-full border px-3 py-1.5 text-sm font-medium ${
                on ? "border-brand bg-brand-soft text-brand-darker" : "border-line bg-surface hover:border-muted hover:bg-press"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {open.length === 0 ? (
        <>
          <p className="text-xs text-muted">No days chosen, so you’ll arrange pickup times with buyers on WhatsApp.</p>
          <input type="hidden" name="pickup_notice_hours" value={defaultNotice} />
        </>
      ) : (
        <>
          {different ? (
            open.map((d) => (
              <Ranges
                key={d}
                label={DAY_NAMES[d]}
                ranges={rangesFor(d)}
                onChange={(ranges) => setPerDay((all) => ({ ...all, [d]: ranges }))}
              />
            ))
          ) : (
            <Ranges label="What time?" ranges={shared} onChange={setShared} />
          )}
          {(open.length > 1 || different) && (
            <button type="button" className="btn-ghost px-0 text-sm" onClick={toggleDifferent}>
              {different ? "Use the same hours every day" : "+ Different hours on some days"}
            </button>
          )}
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>How much notice do you need?</span>
            <select name="pickup_notice_hours" className="input w-auto py-2" defaultValue={defaultNotice}>
              {NOTICE_OPTIONS.map((o) => (
                <option key={o.hours} value={o.hours}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <p className="rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand-darker">
            🔁 Repeats every week until you change it. Need a day off? Close it from{" "}
            <Link href="/cook#days-off" className="font-semibold underline underline-offset-2">
              your kitchen page
            </Link>
            .
          </p>
        </>
      )}
    </fieldset>
  );
}

/** One or more from–to rows. "To" only offers times after "From", so hours can't be back to front. */
function Ranges({ label, ranges, onChange }: { label: string; ranges: Range[]; onChange: (ranges: Range[]) => void }) {
  const replace = (i: number, range: Range) => onChange(ranges.map((r, j) => (j === i ? range : r)));

  function setStart(i: number, start: string) {
    const { end } = ranges[i];
    // Times are "HH:MM", so they compare in order as text. Starting after the end moves the end 3 hours on.
    const later = TIME_OPTIONS[Math.min(TIME_OPTIONS.indexOf(start) + 6, TIME_OPTIONS.length - 1)];
    replace(i, { start, end: end > start ? end : later });
  }

  return (
    <div role="group" aria-label={label} className="raised space-y-2 rounded-xl border border-line bg-surface px-3 py-2.5">
      <p className="text-sm font-medium">{label}</p>
      {ranges.map((r, i) => (
        <div key={i} className="flex items-center gap-2">
          <select aria-label="From" className="input min-w-0 flex-1 px-3 py-2" value={r.start} onChange={(e) => setStart(i, e.target.value)}>
            {TIME_OPTIONS.slice(0, -1).map((t) => (
              <option key={t} value={t}>
                {timeLabel(t)}
              </option>
            ))}
          </select>
          <span className="text-sm text-muted">to</span>
          <select
            aria-label="To"
            className="input min-w-0 flex-1 px-3 py-2"
            value={r.end}
            onChange={(e) => replace(i, { ...r, end: e.target.value })}
          >
            {TIME_OPTIONS.filter((t) => t > r.start).map((t) => (
              <option key={t} value={t}>
                {timeLabel(t)}
              </option>
            ))}
          </select>
          {ranges.length > 1 && (
            <button
              type="button"
              aria-label="Remove these hours"
              className="btn-ghost h-9 w-9 shrink-0 p-0 text-lg"
              onClick={() => onChange(ranges.filter((_, j) => j !== i))}
            >
              ×
            </button>
          )}
        </div>
      ))}
      {ranges.length < MAX_RANGES && (
        <button
          type="button"
          className="text-sm font-medium text-muted hover:text-ink"
          onClick={() => onChange([...ranges, ranges.some((r) => r.start < LUNCH.end) ? DEFAULT_RANGE : LUNCH])}
        >
          + Add more hours
        </button>
      )}
    </div>
  );
}
