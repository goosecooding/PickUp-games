"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import Link from "next/link";

// Route-level "main breaker": catches anything the section boundaries didn't.
export default function Error({ error, retry }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <span className="text-5xl">😵</span>
      <h1 className="text-xl font-bold">Something went wrong</h1>
      <p className="text-sm text-neutral-500">It&apos;s probably the connection. Try again in a moment.</p>
      <div className="flex gap-2">
        <button onClick={() => retry()} className="min-h-11 rounded-xl bg-sky-600 px-5 font-semibold text-white">
          Try again
        </button>
        <Link href="/" className="flex min-h-11 items-center rounded-xl px-5 font-semibold text-neutral-600 dark:text-neutral-300">
          Home
        </Link>
      </div>
    </main>
  );
}
