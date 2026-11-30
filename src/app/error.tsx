"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center px-4 text-center">
      <div>
        <p className="font-display text-3xl text-primary">Something broke</p>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">{error.message || "Unexpected error."}</p>
        <button onClick={reset} className="mt-6 rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground">
          Try again
        </button>
      </div>
    </main>
  );
}
