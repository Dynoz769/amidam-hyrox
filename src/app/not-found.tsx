import Link from "next/link";

export default function NotFound() {
  return (
    <main className="bg-grid grid min-h-dvh place-items-center px-4 text-center">
      <div>
        <p className="font-display text-5xl text-primary">404</p>
        <p className="mt-2 text-muted-foreground">That profile or page doesn&apos;t exist (maybe it was removed).</p>
        <Link href="/" className="mt-6 inline-block rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground">
          Back to profiles
        </Link>
      </div>
    </main>
  );
}
