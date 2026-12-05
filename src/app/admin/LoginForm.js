"use client";

import { useActionState } from "react";
import { login } from "./actions";

export function LoginForm() {
  // useActionState gives us the action's return value ({ error }) and a pending flag.
  const [state, formAction, pending] = useActionState(login, null);

  return (
    <form action={formAction} className="mx-auto mt-10 flex w-full max-w-xs flex-col gap-3">
      <h1 className="text-xl font-bold">Admin</h1>
      <input
        type="password"
        name="password"
        required
        autoFocus
        autoComplete="current-password"
        placeholder="Password"
        className="w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-base outline-none focus:border-sky-500 dark:border-neutral-700 dark:bg-neutral-900"
      />
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <button
        disabled={pending}
        className="min-h-11 rounded-xl bg-sky-600 py-3 font-semibold text-white disabled:opacity-50"
      >
        {pending ? "Checking…" : "Log in"}
      </button>
    </form>
  );
}
