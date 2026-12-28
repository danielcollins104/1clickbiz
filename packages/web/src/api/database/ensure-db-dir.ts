import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

/** Resolve a local SQLite path from a libSQL `file:` URL, if any. */
export function sqliteFilePathFromUrl(url: string | undefined): string | null {
  if (!url?.startsWith("file:")) return null;

  let path = url.slice("file:".length);
  if (path.startsWith("//")) {
    // file:///absolute/path or file://localhost/absolute/path
    path = path.replace(/^\/\/[^/]*/, "");
  }
  path = path.split("?")[0] ?? "";
  return path || null;
}

/** libSQL opens the DB file but does not create missing parent directories. */
export function ensureSqliteParentDir(url: string | undefined = process.env.DATABASE_URL) {
  const filePath = sqliteFilePathFromUrl(url);
  if (!filePath) return;
  mkdirSync(dirname(filePath), { recursive: true });
}

ensureSqliteParentDir();
