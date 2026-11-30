"use client";

import { useOptimistic, useState, useTransition } from "react";
import { sendTestEmail, setEmailAlerts } from "@/app/actions/cook";

/** "Email me new orders" switch in kitchen settings. */
export function EmailAlertsToggle({
  on,
  email,
}: {
  on: boolean;
  email: string;
}) {
  const [checked, setChecked] = useOptimistic(on);
  const [, start] = useTransition();
  const [testing, startTest] = useTransition();
  const [result, setResult] = useState<{
    ok?: boolean;
    error?: string;
    to?: string;
  } | null>(null);

  return (
    <section className="card space-y-3 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold">✉️ Email me new orders</h2>
          <p className="mt-1 text-sm text-muted">
            Each new order is emailed to{" "}
            <strong className="break-all text-ink">{email}</strong>.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-label="Email me new orders"
          onClick={() =>
            start(async () => {
              setChecked(!checked);
              await setEmailAlerts(!checked);
            })
          }
          className={`mt-1 flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors ${checked ? "bg-brand" : "bg-line"}`}
        >
          <span
            className={`h-6 w-6 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : ""}`}
          />
        </button>
      </div>
      <button
        type="button"
        className="btn-secondary w-full py-2.5 text-sm"
        disabled={testing}
        onClick={() => startTest(async () => setResult(await sendTestEmail()))}
      >
        {testing ? "Sending…" : "Send me a test email"}
      </button>
      {result?.ok && (
        <p className="rounded-xl bg-success-soft px-4 py-3 text-sm text-success-dark">
          Sent to {result.to}. Check your inbox (and spam).
        </p>
      )}
      {result?.error && (
        <p className="break-words rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand-dark">
          Couldn’t send{result.to ? ` to ${result.to}` : ""}: {result.error}
        </p>
      )}
    </section>
  );
}
