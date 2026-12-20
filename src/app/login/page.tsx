import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { TrackView } from "@/components/Analytics";
import { GoogleButton } from "@/components/GoogleButton";
import { OpenInBrowser } from "@/components/OpenInBrowser";
import { getCurrentProfile } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { googleLoginEnabled } from "@/lib/env";
import { detectInAppBrowser, openInBrowserHref } from "@/lib/inAppBrowser";

export const metadata: Metadata = { title: "Log in" };

type Props = { searchParams: Promise<{ next?: string; error?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const { next = "/", error } = await searchParams;
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  if (await getCurrentProfile()) redirect(safeNext);
  const forCooks = safeNext.startsWith("/cook");

  // Inside Instagram's or Facebook's built-in browser, Google blocks sign-in: send people to their real browser.
  const requestHeaders = await headers();
  const inApp = detectInAppBrowser(requestHeaders.get("user-agent"));
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol = requestHeaders.get("x-forwarded-proto") ?? "https";
  const pageUrl = `${protocol}://${host}/login?next=${encodeURIComponent(safeNext)}`;

  return (
    <div className="mx-auto max-w-sm space-y-6 pt-16 text-center">
      <div>
        <h1 className="font-display text-2xl font-semibold">
          {forCooks ? "Open your kitchen" : `Welcome to ${APP_NAME}`}
        </h1>
        <p className="mt-2 text-muted">
          {forCooks
            ? "Sign in with your Gmail to start listing your dishes. It’s free."
            : "Sign in to keep track of your orders."}
        </p>
      </div>
      {!googleLoginEnabled ? null : inApp && host ? (
        <OpenInBrowser browser={inApp} url={pageUrl} openHref={openInBrowserHref(pageUrl, inApp.os)} />
      ) : (
        <GoogleButton next={safeNext} />
      )}
      {!googleLoginEnabled && (
        <p className="card p-4 text-sm text-muted">
          Google login isn’t set up yet. Add AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET to the environment variables.
        </p>
      )}
      {error && (
        <>
          {/* NextAuth sends failed sign-ins back here with ?error=<code>; record them so they show in PostHog. */}
          <TrackView event="login_failed" properties={{ error, in_app_browser: inApp?.app ?? null }} />
          <p className="text-sm text-brand-dark">That didn’t work. Please try again.</p>
        </>
      )}
      {/* Visitors were reaching this page and leaving: say what signing in leads to, and what it doesn't touch. */}
      <div className="space-y-2 text-sm text-muted">
        {forCooks ? (
          <p>Takes about a minute: name your kitchen, add a dish, and you’ll get a link to share with customers.</p>
        ) : (
          <p>Ordering food doesn’t need an account. Just open the link your cook shared.</p>
        )}
        <p>We only use your name and email address. We never see your Gmail or post anything for you.</p>
      </div>
    </div>
  );
}
