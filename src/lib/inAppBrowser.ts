/*
 * Google refuses sign-ins from apps' built-in browsers ("Error 403: disallowed_useragent"), and
 * most visitors arrive by tapping a link in Instagram or Facebook, which open it in exactly such a
 * browser. This spots them so the login page can send people to their real browser first.
 */

export type InAppBrowser = { app: string; os: "ios" | "android" | "other" };

const APPS: [RegExp, string][] = [
  [/Instagram/i, "Instagram"],
  [/FBAN|FBAV|FB_IAB|FBIOS|FB4A/, "Facebook"],
  [/musical_ly|TikTok|BytedanceWebview/i, "TikTok"],
  [/Snapchat/i, "Snapchat"],
  [/LinkedInApp/i, "LinkedIn"],
  [/Twitter/i, "X"],
  [/\bLine\//, "LINE"],
];

export function detectInAppBrowser(userAgent: string | null | undefined): InAppBrowser | null {
  if (!userAgent) return null;
  const os = /iPhone|iPad|iPod/i.test(userAgent) ? "ios" : /Android/i.test(userAgent) ? "android" : "other";
  for (const [pattern, app] of APPS) {
    if (pattern.test(userAgent)) return { app, os };
  }
  // Any other app on Android that shows pages in a WebView marks it with "; wv)".
  if (os === "android" && /; wv\)/.test(userAgent)) return { app: "this app", os };
  return null;
}

/** Links that ask the phone to open `url` in its own browser, where the OS allows it. */
export function openInBrowserHref(url: string, os: InAppBrowser["os"]): string | null {
  const parsed = new URL(url);
  if (os === "android") {
    // Chrome's intent link; if Chrome isn't installed, the fallback reloads the page as it is.
    return (
      `intent://${parsed.host}${parsed.pathname}${parsed.search}` +
      `#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url)};end`
    );
  }
  if (os === "ios") {
    // Opens Safari on iOS 17 and later; older versions ignore it, so the page also shows the manual steps.
    return `x-safari-${url}`;
  }
  return null;
}
