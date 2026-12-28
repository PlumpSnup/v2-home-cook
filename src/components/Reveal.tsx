"use client";

import { type ComponentProps, useEffect, useRef, useState } from "react";

/**
 * Fades its `.reveal` children in one after another when it scrolls into view. Give each child
 * its place in the order with `--i`. Sections already on screen animate right after the page
 * loads. Without JavaScript the <noscript> rule in the root layout keeps everything visible.
 * States: "hidden" (waiting), "shown" (fading in), "done" (finished; no animation left attached).
 */
export function Reveal(props: ComponentProps<"div">) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"hidden" | "shown" | "done">("hidden");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setState("shown");
        observer.disconnect();
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Once every child has faded in, drop the animation. Otherwise anything that rebuilds the page
  // later (session replays redraw it from a snapshot) plays the fade-in again from invisible, and
  // the section shows up blank there.
  useEffect(() => {
    const el = ref.current;
    if (state !== "shown" || !el) return;
    const lastIndex = Math.max(
      0,
      ...Array.from(el.querySelectorAll<HTMLElement>(".reveal"), (child) =>
        Number(getComputedStyle(child).getPropertyValue("--i")) || 0,
      ),
    );
    // Matches the CSS: 1000ms per fade, each child starting 250ms after the one before it.
    const timer = window.setTimeout(() => setState("done"), 1000 + lastIndex * 250 + 100);
    return () => window.clearTimeout(timer);
  }, [state]);

  return <div ref={ref} data-reveal={state} {...props} />;
}
