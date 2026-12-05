"use client";

import { catchError } from "next/error";

// A "circuit breaker" for one section: if it throws (e.g. weak connection),
// only this section shows the error, the rest of the page keeps working.
// Usage: <SectionError what="past matches"> ... </SectionError>
function Fallback({ what }, { retry, reset }) {
  const tryAgain = retry ?? reset;
  return (
    <div className="flex flex-col items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm dark:border-red-900 dark:bg-red-950/40">
      <p className="text-red-800 dark:text-red-200">Couldn&apos;t load {what}. Check your connection.</p>
      <button
        onClick={() => tryAgain?.()}
        className="min-h-11 rounded-xl bg-white px-4 font-semibold text-red-700 shadow-sm dark:bg-neutral-900 dark:text-red-300"
      >
        Try again
      </button>
    </div>
  );
}

export const SectionError = catchError(Fallback);
