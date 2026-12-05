"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { waitForSplash } from "@/lib/splash";

// 8 sparkles around the star. Fixed angles (no Math.random) so the server and
// browser render the same HTML.
const SPARKLES = Array.from({ length: 8 }, (_, i) => {
  const angle = (i / 8) * Math.PI * 2;
  return { x: Math.round(Math.cos(angle) * 70), y: Math.round(Math.sin(angle) * 70) };
});

/**
 * Full-screen intro: ⭐ pops, the leader's name drops down, then everything
 * flies into the leader card (targetRef) at the top of the page.
 * @param {{
 *   leader: { name: string, goals: number, assists: number },
 *   statLabel: string,
 *   short: string,
 *   targetRef: React.RefObject<HTMLElement>,
 *   onDone: () => void,
 * }} props
 */
export function RankingsIntro({ leader, statLabel, short, targetRef, onDone }) {
  const root = useRef(null);
  const timeline = useRef(/** @type {gsap.core.Timeline | null} */ (null));

  useLayoutEffect(() => {
    const el = root.current;
    let cancelled = false;

    // Reduced motion: no intro at all.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.display = "none";
      onDone();
      return;
    }

    const ctx = gsap.context(() => {
      // Hidden start state (set before paint, so nothing flashes).
      gsap.set("[data-star]", { scale: 0, rotation: -180, opacity: 0 });
      gsap.set("[data-sparkle]", { scale: 0, opacity: 0 });
      gsap.set("[data-name], [data-label]", { y: -40, opacity: 0 });
      gsap.set("[data-stats], [data-skip]", { opacity: 0 });

      const tl = gsap.timeline({ paused: true, onComplete: () => !cancelled && onDone() });
      timeline.current = tl;

      tl.to("[data-star]", { scale: 1, rotation: 0, opacity: 1, duration: 0.8, ease: "back.out(2)" })
        .to(
          "[data-sparkle]",
          {
            keyframes: [
              { scale: 1, opacity: 1, duration: 0.25 },
              { opacity: 0, duration: 0.4 },
            ],
            x: (i) => SPARKLES[i].x,
            y: (i) => SPARKLES[i].y,
            ease: "power2.out",
            stagger: 0.02,
          },
          "-=0.35"
        )
        .to("[data-star]", { filter: "drop-shadow(0 0 24px rgba(251,191,36,.9))", duration: 0.4, yoyo: true, repeat: 1 }, "<")
        .to("[data-label]", { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" }, "-=0.3")
        .to("[data-name]", { y: 0, opacity: 1, duration: 0.6, ease: "bounce.out" }, "-=0.2")
        .to("[data-stats], [data-skip]", { opacity: 1, duration: 0.4 }, "-=0.2")
        .addLabel("fly", "+=1.1")
        // Fly the whole group into the leader card at the top of the page.
        .to(
          "[data-group]",
          {
            x: () => flyDelta(el, targetRef.current).x,
            y: () => flyDelta(el, targetRef.current).y,
            scale: 0.3,
            opacity: 0,
            duration: 0.7,
            ease: "power3.inOut",
          },
          "fly"
        )
        .to("[data-skip]", { opacity: 0, duration: 0.2 }, "fly")
        .to(el, { opacity: 0, duration: 0.5, ease: "power2.out" }, "fly+=0.25");
    }, el);

    waitForSplash().then(() => !cancelled && timeline.current?.play());

    return () => {
      cancelled = true;
      ctx.revert();
    };
  }, [onDone, targetRef]);

  // Tap anywhere to skip straight to the end.
  function skip() {
    const tl = timeline.current;
    if (!tl) return;
    if (tl.time() < tl.labels.fly) tl.seek("fly");
    tl.timeScale(2).play();
  }

  const total = leader.goals + leader.assists;

  return (
    <div
      ref={root}
      onClick={skip}
      className="fixed inset-0 z-[60] flex cursor-pointer flex-col items-center justify-center bg-neutral-50/95 px-6 backdrop-blur-sm dark:bg-neutral-950/95"
    >
      <div data-group className="flex flex-col items-center text-center">
        <div className="relative">
          <span data-star className="block text-8xl leading-none">⭐</span>
          {SPARKLES.map((_, i) => (
            <span
              key={i}
              data-sparkle
              className="pointer-events-none absolute left-1/2 top-1/2 -ml-2 -mt-2 text-base text-amber-400"
            >
              ✦
            </span>
          ))}
        </div>
        <p data-label className="mt-6 text-xs font-bold uppercase tracking-[0.25em] text-amber-600 dark:text-amber-400">
          Highest {short}+A
        </p>
        <p data-name className="mt-2 max-w-[80vw] truncate text-5xl font-black tracking-tight">
          {leader.name}
        </p>
        <p data-stats className="mt-3 text-neutral-500">
          {leader.goals} {statLabel.toLowerCase()} · {leader.assists} assists ·{" "}
          <span className="font-bold text-foreground">{total} {short}+A</span>
        </p>
      </div>
      <p data-skip className="absolute bottom-10 text-xs text-neutral-400">
        Tap to skip
      </p>
    </div>
  );
}

/** Distance from the screen center (where the group is) to the target's center. */
function flyDelta(overlay, target) {
  if (!target) return { x: 0, y: -window.innerHeight / 2 };
  const t = target.getBoundingClientRect();
  const group = overlay.querySelector("[data-group]").getBoundingClientRect();
  return {
    x: t.left + t.width / 2 - (group.left + group.width / 2),
    y: t.top + t.height / 2 - (group.top + group.height / 2),
  };
}
