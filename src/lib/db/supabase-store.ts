import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { TableName } from "../types";
import type { ListQuery, NewRow, Row, Store } from "./store";

export const PHOTO_BUCKET = "progress-photos";

/**
 * Supabase PostgreSQL + Storage backend. Uses the service-role key on the server only;
 * the browser never talks to Supabase directly. No Supabase Auth is used.
 */
export function createSupabaseStore(url: string, serviceKey: string): Store {
  const sb = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const fail = (table: string, op: string, error: { message: string }) => {
    throw new Error(`${op} ${table} failed: ${error.message}`);
  };

  return {
    kind: "supabase",
    async list<T extends TableName>(table: T, q: ListQuery = {}) {
      let query = sb.from(table).select("*");
      for (const [k, v] of Object.entries(q.eq ?? {})) query = query.eq(k, v);
      if (q.since) query = query.gte("date", q.since);
      const { data, error } = await query.order("created_at", { ascending: true }).limit(5000);
      if (error) fail(table, "list", error);
      return (data ?? []) as Row<T>[];
    },
    async get<T extends TableName>(table: T, id: string) {
      const { data, error } = await sb.from(table).select("*").eq("id", id).maybeSingle();
      if (error) fail(table, "get", error);
      return (data as Row<T>) ?? null;
    },
    async insert<T extends TableName>(table: T, row: NewRow<T>) {
      const { data, error } = await sb.from(table).insert(row as never).select().single();
      if (error) fail(table, "insert", error);
      return data as Row<T>;
    },
    async update<T extends TableName>(table: T, id: string, patch: Partial<NewRow<T>>) {
      const { data, error } = await sb.from(table).update(patch as never).eq("id", id).select().single();
      if (error) fail(table, "update", error);
      return data as Row<T>;
    },
    async remove(table: TableName, id: string) {
      const { error } = await sb.from(table).delete().eq("id", id);
      if (error) fail(table, "delete", error);
    },
    async putFile(path, bytes, contentType) {
      const { error } = await sb.storage.from(PHOTO_BUCKET).upload(path, bytes, { contentType, upsert: false });
      if (error) fail(PHOTO_BUCKET, "upload", error);
    },
    async getFile(path) {
      const { data, error } = await sb.storage.from(PHOTO_BUCKET).download(path);
      if (error || !data) return null;
      return { bytes: new Uint8Array(await data.arrayBuffer()), contentType: data.type || "image/jpeg" };
    },
    async removeFile(path) {
      await sb.storage.from(PHOTO_BUCKET).remove([path]);
    },
  };
}
