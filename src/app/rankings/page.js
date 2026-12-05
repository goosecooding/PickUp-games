import { getRankings } from "@/lib/rankings";
import { RankingsTable } from "./RankingsTable";

export const metadata = {
  title: "Rankings · Pickup Games",
  description: "Top scorers and assists, football and basketball.",
};

// getRankings() is cached ('use cache'), so this page is served from the
// static shell, and refreshed when the admin saves a result (updateTag).
export default async function RankingsPage() {
  const data = await getRankings();

  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pb-10 pt-4">
      <h1 className="mb-4 text-2xl font-bold">Rankings</h1>
      <RankingsTable data={data} />
    </main>
  );
}
