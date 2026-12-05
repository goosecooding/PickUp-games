"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";

import { SPLASH_SEEN_KEY } from "@/lib/splash";

// The splash shows on the first load of a browser session only.

/** Tells others (e.g. the rankings intro) the splash is gone. */
function markDone() {
  try {
    sessionStorage.setItem(SPLASH_SEEN_KEY, "1");
  } catch {}
  if (document.documentElement.dataset.splash !== "seen") document.documentElement.dataset.splash = "done";
  window.dispatchEvent(new Event("splashdone"));
}

const pageLoaded = () =>
  new Promise((resolve) => {
    if (document.readyState === "complete") resolve();
    else window.addEventListener("load", resolve, { once: true });
  });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function Splash() {
  const root = useRef(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (document.documentElement.dataset.splash === "seen") {
      markDone();
      return;
    }

    let cancelled = false;
    const ctx = gsap.context(() => {
      const bar = el.querySelector("[data-bar]");
      const percent = el.querySelector("[data-percent]");
      const progress = { value: 0 };
      const render = () => {
        bar.style.transform = `scaleX(${progress.value})`;
        percent.textContent = `${Math.round(progress.value * 100)}%`;
      };
      // Each milestone eases the bar forward; `overwrite` lets a later one take over smoothly.
      const advance = (value, duration) =>
        gsap.to(progress, { value, duration, ease: "power2.out", onUpdate: render, overwrite: true });

      // Logo + ball entrance.
      gsap.from("[data-logo] > *", { y: 24, opacity: 0, duration: 0.6, ease: "power3.out", stagger: 0.08 });
      gsap.to("[data-ball]", { rotation: 360, duration: 1.2, ease: "none", repeat: -1 });

      advance(0.6, 0.7);
      Promise.resolve(document.fonts?.ready).then(() => !cancelled && advance(0.85, 0.5));

      // Done when the page is loaded AND a minimum time has passed (no flash),
      // or after 3s whatever happens (slow 3G shouldn't block the site).
      Promise.race([Promise.all([pageLoaded(), wait(800)]), wait(3000)]).then(() => {
        if (cancelled) return;
        gsap
          .timeline({ onComplete: () => !cancelled && ((el.style.display = "none"), markDone()) })
          .to(progress, { value: 1, duration: 0.35, ease: "power2.out", onUpdate: render, overwrite: true })
          .to("[data-logo]", { y: -20, opacity: 0, duration: 0.35, ease: "power2.in" }, "+=0.1")
          .to(el, { yPercent: -100, duration: 0.7, ease: "power4.inOut" }, "-=0.15");
      });
    }, el);

    return () => {
      cancelled = true;
      ctx.revert();
    };
  }, []);

  return (
    <div
      id="splash"
      ref={root}
      aria-hidden
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-neutral-950 text-white"
    >
      <div data-logo className="flex flex-col items-center gap-3">
        <div className="flex gap-2 text-5xl">
          <span data-ball className="inline-block">⚽</span>
          <span>🏀</span>
        </div>
        <p className="text-2xl font-black tracking-tight">Pickup Games</p>
      </div>
      <div className="absolute inset-x-10 bottom-16 flex flex-col gap-2">
        <div className="h-1 overflow-hidden rounded-full bg-white/15">
          {/* Inline transform (not Tailwind's scale-x-0, which uses the CSS `scale` property) so GSAP can drive it. */}
          <div data-bar className="h-full origin-left rounded-full bg-sky-500" style={{ transform: "scaleX(0)" }} />
        </div>
        <p data-percent className="text-center text-xs tabular-nums text-white/50">0%</p>
      </div>
    </div>
  );
}
