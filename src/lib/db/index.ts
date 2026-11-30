import "server-only";
import path from "node:path";
import type { Store } from "./store";
import { createFileStore } from "./file-store";
import { createSupabaseStore } from "./supabase-store";

let store: Store | null = null;

export function db(): Store {
  if (store) return store;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    store = createSupabaseStore(url, key);
  } else {
    if (process.env.NODE_ENV === "production" && process.env.FITSYNC_ALLOW_FILE_STORE !== "1") {
      throw new Error(
        "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or FITSYNC_ALLOW_FILE_STORE=1 for a single-server setup).",
      );
    }
    store = createFileStore(process.env.FITSYNC_DATA_DIR || path.join(process.cwd(), ".data"));
  }
  return store;
}
