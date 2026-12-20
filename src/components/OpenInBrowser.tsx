"use client";

import { useState } from "react";
import { track, TrackView } from "@/components/Analytics";
import type { InAppBrowser } from "@/lib/inAppBrowser";

/**
 * Shown on the login page inside Instagram, Facebook and other apps' built-in browsers, where
 * Google blocks sign-in. Moves the visitor to their phone's own browser, on the same page.
 */
export function OpenInBrowser({
  browser,
  url,
  openHref,
}: {
  browser: InAppBrowser;
  url: string;
  openHref: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const props = { app: browser.app, os: browser.os };
  const browserName = browser.os === "ios" ? "Safari" : "Chrome";
  const menuSteps =
    browser.os === "ios"
      ? "Tap ⋯ (or the share icon) at the top or bottom of the screen, then “Open in external browser” or “Open in Safari”."
      : "Tap ⋮ at the top right of the screen, then “Open in Chrome” or “Open in browser”.";

  async function copy() {
    track("login_link_copied", props);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt("Copy this link and paste it in your browser:", url);
    }
  }

  return (
    <div className="card space-y-4 p-5 text-left">
      <TrackView event="login_inapp_browser_shown" properties={props} />
      <p className="font-semibold">Open this page in {browserName} to sign in</p>
      <p className="text-sm text-muted">
        You opened this link inside {browser.app}. Google doesn’t allow signing in from {browser.app}’s
        built-in browser, so it only takes one more tap.
      </p>
      {openHref && (
        <a
          href={openHref}
          onClick={() => track("login_open_in_browser_clicked", props)}
          className="btn-primary block w-full py-4 text-center text-base"
        >
          Open in {browserName}
        </a>
      )}
      <p className="text-sm text-muted">{openHref ? "If nothing happens: " : ""}{menuSteps}</p>
      <button type="button" onClick={copy} className="btn-secondary w-full py-3 text-sm">
        {copied ? "Link copied. Paste it in your browser" : "Copy link instead"}
      </button>
    </div>
  );
}
