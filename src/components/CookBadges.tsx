import { acceptedPayments, fulfillmentOptions } from "@/lib/cook";
import { money, PAYMENT_LABELS } from "@/lib/format";
import { dateLabel, noticeLabel, upcomingDaysOff, windowsSummary } from "@/lib/pickup";
import type { Profile } from "@/lib/types";

export function CookBadges({ cook }: { cook: Profile }) {
  const pickupHours =
    cook.offers_pickup && cook.pickup_hours?.length
      ? windowsSummary(cook.pickup_hours)
      : null;
  const closed = pickupHours ? upcomingDaysOff(cook.pickup_hours, cook.pickup_days_off) : [];
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {fulfillmentOptions(cook).map((f) => (
          <span
            key={f}
            className="chip border-sage/30 bg-sage-soft text-brand-dark capitalize"
          >
            {f}
            {f === "delivery" && cook.delivery_fee_cents > 0
              ? ` ${money(cook.delivery_fee_cents)}`
              : ""}
          </span>
        ))}
        {acceptedPayments(cook).map((p) => (
          <span key={p} className="chip">
            {PAYMENT_LABELS[p]}
          </span>
        ))}
      </div>
      {pickupHours && (
        <div className="rounded-xl bg-sage-soft px-3 py-2 text-sm text-brand-dark">
          <p>
            🕒 <strong>Pickup:</strong> {pickupHours}
          </p>
          {closed.length > 0 && (
            <p>
              <strong>Closed:</strong> {closed.map(dateLabel).join(" · ")}
            </p>
          )}
          <p className="text-xs opacity-80">
            {noticeLabel(cook.pickup_notice_hours)} Choose your time at
            checkout.
          </p>
        </div>
      )}
    </div>
  );
}
