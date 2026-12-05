import { Suspense } from "react";
import { getPastMatches, getUpcomingMatches } from "@/lib/matches";
import { LiveRegistrationsProvider } from "@/components/LiveRegistrations";
import { PastMatchCard, UpcomingMatchCard } from "@/components/MatchCard";
import { SectionError } from "@/components/SectionError";

// Not async: the header and skeletons are prerendered into the static shell,
// and the two data sections stream in behind their <Suspense> fallbacks.
export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pb-10 pt-4">
      <h1 className="sr-only">Pickup Games: matches</h1>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-500">
          Upcoming
        </h2>
        <SectionError what="upcoming matches">
          <Suspense fallback={<ListSkeleton rows={2} />}>
            <UpcomingMatches />
          </Suspense>
        </SectionError>
      </section>

      <section className="mt-8">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">
          Past matches
        </h2>
        <SectionError what="past matches">
          <Suspense fallback={<ListSkeleton rows={3} />}>
            <PastMatches />
          </Suspense>
        </SectionError>
      </section>
    </main>
  );
}

async function UpcomingMatches() {
  const matches = await getUpcomingMatches();

  if (matches.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-neutral-300 p-6 text-center dark:border-neutral-700">
        <p className="text-3xl">📅</p>
        <p className="mt-2 font-semibold">No match planned yet</p>
        <p className="text-sm text-neutral-500">Check back soon, the next one will show up here.</p>
      </div>
    );
  }

  return (
    <LiveRegistrationsProvider matchIds={matches.map((m) => m.id)}>
      <ul className="flex flex-col gap-3">
        {matches.map((match) => (
          <li key={match.id}>
            <UpcomingMatchCard match={match} />
          </li>
        ))}
      </ul>
    </LiveRegistrationsProvider>
  );
}

async function PastMatches() {
  const matches = await getPastMatches();

  if (matches.length === 0) {
    return <p className="px-3 text-sm text-neutral-500">No matches played yet. Results will show up here.</p>;
  }

  return (
    <ul className="flex flex-col">
      {matches.map((match) => (
        <li key={match.id}>
          <PastMatchCard match={match} />
        </li>
      ))}
    </ul>
  );
}

function ListSkeleton({ rows }) {
  return (
    <div className="flex flex-col gap-3" aria-hidden>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-16 animate-pulse rounded-2xl bg-neutral-200 dark:bg-neutral-800" />
      ))}
    </div>
  );
}
