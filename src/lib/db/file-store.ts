import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { TableName } from "../types";
import type { ListQuery, NewRow, Row, Store, StoredFile } from "./store";
import { seedChallenges, seedMembers, seedRoutines } from "./seed";

type DB = { [K in TableName]: Row<K>[] };

const TABLES: TableName[] = [
  "members", "routines", "workouts", "food_logs", "water_logs",
  "body_metrics", "progress_photos", "challenges", "challenge_participants", "achievements",
];

/**
 * Local development backend: one JSON file on the server's disk.
 * Writes are serialised, atomic (tmp + rename) and the previous version is kept as a .bak.
 */
export function createFileStore(dir: string): Store {
  const dbFile = path.join(dir, "fitsync.json");
  const uploads = path.join(dir, "uploads");
  let cache: DB | null = null;
  let queue: Promise<unknown> = Promise.resolve();

  async function load(): Promise<DB> {
    if (cache) return cache;
    try {
      cache = JSON.parse(await fs.readFile(dbFile, "utf8")) as DB;
      for (const t of TABLES) cache[t] ??= [] as never;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
      cache = Object.fromEntries(TABLES.map((t) => [t, []])) as unknown as DB;
      cache.members = structuredClone(seedMembers);
      cache.routines = structuredClone(seedRoutines);
      cache.challenges = structuredClone(seedChallenges);
      await persist(cache);
    }
    return cache;
  }

  async function persist(db: DB) {
    await fs.mkdir(dir, { recursive: true });
    const tmp = `${dbFile}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(db, null, 1));
    await fs.copyFile(dbFile, `${dbFile}.bak`).catch(() => {});
    await fs.rename(tmp, dbFile);
  }

  function write<R>(fn: (db: DB) => R): Promise<R> {
    const run = queue.then(async () => {
      const db = await load();
      const result = fn(db);
      await persist(db);
      return result;
    });
    queue = run.catch(() => {});
    return run;
  }

  const safe = (p: string) => {
    const full = path.resolve(uploads, p);
    if (!full.startsWith(path.resolve(uploads) + path.sep)) throw new Error("Invalid path");
    return full;
  };

  return {
    kind: "file",
    async list<T extends TableName>(table: T, q: ListQuery = {}) {
      const rows = (await load())[table] as Row<T>[];
      return structuredClone(
        rows.filter((r) => {
          const rec = r as unknown as Record<string, unknown>;
          if (q.eq && !Object.entries(q.eq).every(([k, v]) => rec[k] === v)) return false;
          if (q.since && String(rec.date) < q.since) return false;
          return true;
        }),
      );
    },
    async get<T extends TableName>(table: T, id: string) {
      const row = ((await load())[table] as Row<T>[]).find((r) => r.id === id);
      return row ? structuredClone(row) : null;
    },
    insert<T extends TableName>(table: T, row: NewRow<T>) {
      return write((db) => {
        const full = { ...row, id: randomUUID(), created_at: new Date().toISOString() } as Row<T>;
        (db[table] as Row<T>[]).push(full);
        return structuredClone(full);
      });
    },
    update<T extends TableName>(table: T, id: string, patch: Partial<NewRow<T>>) {
      return write((db) => {
        const rows = db[table] as Row<T>[];
        const i = rows.findIndex((r) => r.id === id);
        if (i < 0) throw new Error("Not found");
        rows[i] = { ...rows[i], ...patch };
        return structuredClone(rows[i]);
      });
    },
    remove(table: TableName, id: string) {
      return write((db) => {
        (db as Record<string, { id: string }[]>)[table] = db[table].filter((r) => r.id !== id);
      });
    },
    async putFile(p: string, bytes: Uint8Array, contentType: string) {
      const full = safe(p);
      await fs.mkdir(path.dirname(full), { recursive: true });
      await fs.writeFile(full, bytes);
      await fs.writeFile(`${full}.type`, contentType);
    },
    async getFile(p: string): Promise<StoredFile | null> {
      try {
        const full = safe(p);
        const [bytes, contentType] = await Promise.all([fs.readFile(full), fs.readFile(`${full}.type`, "utf8")]);
        return { bytes: new Uint8Array(bytes), contentType };
      } catch {
        return null;
      }
    },
    async removeFile(p: string) {
      const full = safe(p);
      await Promise.all([fs.rm(full, { force: true }), fs.rm(`${full}.type`, { force: true })]);
    },
  };
}
