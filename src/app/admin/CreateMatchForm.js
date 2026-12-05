"use client";

import { useActionState } from "react";
import { createMatch } from "./actions";

const input =
  "w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-base outline-none focus:border-sky-500 dark:border-neutral-700 dark:bg-neutral-900";

/** @param {{ locations: string[] }} props */
export function CreateMatchForm({ locations }) {
  const [state, formAction, pending] = useActionState(createMatch, null);
  // React resets the form after every action. On error, the action sends the
  // values back and we use them as defaults so nothing typed is lost.
  const v = state?.values ?? {};

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <h2 className="text-lg font-bold">New match</h2>

      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="sr-only">Sport</legend>
        {[
          ["football", "⚽ Football"],
          ["basketball", "🏀 Basketball"],
        ].map(([value, label]) => (
          <label key={value} className="cursor-pointer">
            <input
              type="radio"
              name="sport"
              value={value}
              required
              defaultChecked={(v.sport ?? "football") === value}
              className="peer sr-only"
            />
            <span className="flex min-h-11 items-center justify-center rounded-xl border border-neutral-300 text-sm font-semibold peer-checked:border-sky-600 peer-checked:bg-sky-50 peer-checked:text-sky-700 peer-focus-visible:ring-2 peer-focus-visible:ring-sky-500 dark:border-neutral-700 dark:peer-checked:bg-sky-950 dark:peer-checked:text-sky-300">
              {label}
            </span>
          </label>
        ))}
      </fieldset>

      <label className="flex flex-col gap-1 text-sm font-medium">
        Date & time <span className="font-normal text-neutral-500">(Algeria time)</span>
        <input type="datetime-local" name="starts_at" required defaultValue={v.startsAt} className={input} />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium">
        Location
        <input
          name="location"
          list="known-locations"
          maxLength={60}
          placeholder="e.g. Stade 5 Juillet"
          defaultValue={v.location}
          className={input}
        />
        <datalist id="known-locations">
          {locations.map((l) => (
            <option key={l} value={l} />
          ))}
        </datalist>
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium">
        Max players
        <input
          type="number"
          name="max_players"
          required
          min={2}
          max={50}
          inputMode="numeric"
          defaultValue={v.maxPlayers ?? 10}
          className={input}
        />
      </label>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state?.ok && <p className="text-sm text-emerald-600">Match created ✓</p>}

      <button
        disabled={pending}
        className="min-h-11 rounded-xl bg-sky-600 py-3 font-semibold text-white disabled:opacity-50"
      >
        {pending ? "Creating…" : "Create match"}
      </button>
    </form>
  );
}
