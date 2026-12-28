"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setPickupDayOff } from "@/app/actions/cook";
import { dateLabel } from "@/lib/pickup";

type Props = {
  /** The next days buyers could book, ignoring days off. */
  days: { date: string; label: string }[];
  daysOff: string[];
  /** First and last dates the picker allows, "YYYY-MM-DD". */
  min: string;
  max: string;
};

/** Close single pickup days without touching the weekly hours. Each tap saves straight away. */
export function PickupDaysOff({ days, daysOff, min, max }: Props) {
  const [off, setOff] = useOptimistic(daysOff, (current, change: { date: string; off: boolean }) =>
    change.off ? [...new Set([...current, change.date])].sort() : current.filter((d) => d !== change.date),
  );
  const [, start] = useTransition();
  const [picked, setPicked] = useState("");
  const [error, setError] = useState("");
  const later = off.filter((date) => !days.some((d) => d.date === date));

  const change = (date: string, isOff: boolean) =>
    start(async () => {
      setError("");
      setOff({ date, off: isOff });
      const result = await setPickupDayOff(date, isOff).catch(() => ({ error: "Couldn’t save. Please try again." }));
      if (result.error) setError(result.error);
      else if (date === picked) setPicked("");
    });

  return (
    <section id="days-off" className="card scroll-mt-20 space-y-3 p-4">
      <div>
        <h2 className="font-semibold">Need a day off?</h2>
        <p className="text-sm text-muted">Tap a pickup day to close it. Your weekly hours carry on after.</p>
      </div>
      {days.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {days.map((d) => {
            const closed = off.includes(d.date);
            return (
              <button
                key={d.date}
                type="button"
                aria-pressed={closed}
                aria-label={`${d.label}: ${closed ? "closed, tap to reopen" : "open, tap to close"}`}
                onClick={() => change(d.date, !closed)}
                className={`raised rounded-xl border px-3 py-2 text-left text-sm ${
                  closed ? "border-line bg-press text-muted" : "border-brand/40 bg-brand-soft text-brand-darker"
                }`}
              >
                <span className={`block font-semibold ${closed ? "line-through" : ""}`}>{d.label}</span>
                <span className="block text-xs">{closed ? "Closed" : "Open"}</span>
              </button>
            );
          })}
        </div>
      )}
      {later.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {later.map((date) => (
            <li key={date} className="flex items-center gap-1 rounded-full border border-line bg-press py-1 pl-3 pr-1 text-sm text-muted">
              Closed {dateLabel(date)}
              <button
                type="button"
                aria-label={`Reopen ${dateLabel(date)}`}
                className="h-7 w-7 rounded-full text-base hover:bg-surface"
                onClick={() => change(date, false)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-end gap-2">
        <label className="min-w-0 flex-1 text-sm">
          <span className="mb-1 block text-muted">Or pick another date</span>
          <input type="date" className="input py-2" min={min} max={max} value={picked} onChange={(e) => setPicked(e.target.value)} />
        </label>
        <button type="button" className="btn-secondary shrink-0 py-2.5 text-sm" disabled={!picked} onClick={() => change(picked, true)}>
          Close this day
        </button>
      </div>
      {error && (
        <p role="alert" className="rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand-darker">
          {error}
        </p>
      )}
      <p className="text-xs text-muted">Orders already placed for that day aren’t cancelled, so message those buyers.</p>
    </section>
  );
}
