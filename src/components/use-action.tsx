"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/app/actions";

/** Runs a server action in a transition and tracks its error message. */
export function useAction() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  function exec<T>(fn: () => Promise<ActionResult<T>>, onOk?: (data: T | undefined) => void) {
    setError(null);
    start(async () => {
      const res = await fn();
      if (res.ok) onOk?.(res.data);
      else setError(res.error);
    });
  }
  return { pending, error, setError, exec };
}

export function ErrorText({ error }: { error: string | null }) {
  return error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null;
}
