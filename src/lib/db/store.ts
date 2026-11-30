import type { TableName, Tables } from "../types";

export type Row<T extends TableName> = Tables[T];
export type NewRow<T extends TableName> = Omit<Row<T>, "id" | "created_at">;

export interface ListQuery {
  /** Equality filters, e.g. { member_id: "…" }. */
  eq?: Record<string, string>;
  /** Lower bound on the `date` column (inclusive). */
  since?: string;
}

export interface StoredFile {
  bytes: Uint8Array;
  contentType: string;
}

/** Minimal persistence contract shared by the Supabase and local-file backends. */
export interface Store {
  readonly kind: "supabase" | "file";
  list<T extends TableName>(table: T, q?: ListQuery): Promise<Row<T>[]>;
  get<T extends TableName>(table: T, id: string): Promise<Row<T> | null>;
  insert<T extends TableName>(table: T, row: NewRow<T>): Promise<Row<T>>;
  update<T extends TableName>(table: T, id: string, patch: Partial<NewRow<T>>): Promise<Row<T>>;
  remove(table: TableName, id: string): Promise<void>;
  putFile(path: string, bytes: Uint8Array, contentType: string): Promise<void>;
  getFile(path: string): Promise<StoredFile | null>;
  removeFile(path: string): Promise<void>;
}
