import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <span className="text-5xl">🥅</span>
      <h1 className="text-xl font-bold">Nothing here</h1>
      <p className="text-sm text-neutral-500">This match doesn&apos;t exist or the link is wrong.</p>
      <Link href="/" className="flex min-h-11 items-center rounded-xl bg-sky-600 px-5 font-semibold text-white">
        See all matches
      </Link>
    </main>
  );
}
