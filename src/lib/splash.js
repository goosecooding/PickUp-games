// Shared by the server layout (head script) and client components.
// (A value exported from a 'use client' file can't be used by a server component.)

export const SPLASH_SEEN_KEY = "pickup:splash-seen";

// Runs in <head> BEFORE the first paint: if the splash was already seen this
// session (or the user prefers reduced motion), CSS hides it immediately.
export const splashHeadScript = `try{if(sessionStorage.getItem('${SPLASH_SEEN_KEY}')||matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.dataset.splash='seen'}catch(e){}`;

/** Resolves when the splash is gone (immediately if it isn't showing). Browser only. */
export function waitForSplash() {
  const state = document.documentElement.dataset.splash;
  if (state === "seen" || state === "done") return Promise.resolve();
  return new Promise((resolve) => window.addEventListener("splashdone", resolve, { once: true }));
}
