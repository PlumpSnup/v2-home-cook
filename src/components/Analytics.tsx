"use client";

import posthog from "posthog-js";
import { useEffect } from "react";

/*
 * SimpleCook's custom analytics events (PostHog). Page views, location and device are recorded
 * automatically; these add the steps that matter: kitchen link opened → added to cart → checkout →
 * order placed, plus logins.
 */

type Props = Record<string, string | number | boolean | null | undefined>;

export function track(event: string, properties?: Props) {
  if (posthog.__loaded) posthog.capture(event, properties);
}

/** Records `event` once when the page shows. With `onceKey`, never twice for that key on this device. */
export function TrackView({ event, properties, onceKey }: { event: string; properties?: Props; onceKey?: string }) {
  useEffect(() => {
    if (onceKey) {
      try {
        const key = `simplecook-tracked:${onceKey}`;
        if (localStorage.getItem(key)) return;
        localStorage.setItem(key, "1");
      } catch {
        // Private browsing without storage: record it anyway.
      }
    }
    track(event, properties);
    // Record once per page view, not on every re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event, onceKey]);
  return null;
}

/** Who the signed-in person is, as shown on their PostHog profile. */
export type PersonDetails = {
  name: string | null;
  email: string;
  isCook: boolean;
  kitchenName: string | null;
  signedUpAt: string;
};

/**
 * Ties this browser's activity to the signed-in account (by database id) and labels the PostHog
 * profile with the person's name, email and kitchen, so it's clear who's who. Records a "logged_in"
 * event the first time it sees the account here. The privacy page says PostHog receives these.
 */
export function IdentifyUser({ id, person }: { id: string | null; person: PersonDetails | null }) {
  const { name, email, isCook, kitchenName, signedUpAt } = person ?? {};
  useEffect(() => {
    if (!id || !posthog.__loaded) return;
    const properties = {
      name: name || email,
      email,
      is_cook: isCook,
      kitchen_name: kitchenName ?? undefined,
      signed_up_at: signedUpAt,
    };
    if (posthog.get_distinct_id() !== id) {
      posthog.identify(id, properties);
      posthog.capture("logged_in", { is_cook: isCook });
    } else {
      posthog.setPersonProperties(properties);
    }
  }, [id, name, email, isCook, kitchenName, signedUpAt]);
  return null;
}

/** Labels a guest buyer's PostHog profile with the name and email they gave at checkout. */
export function TagBuyer({ name, email }: { name: string; email: string | null }) {
  useEffect(() => {
    if (!posthog.__loaded) return;
    posthog.setPersonProperties({ name, email: email ?? undefined, customer: true });
  }, [name, email]);
  return null;
}
