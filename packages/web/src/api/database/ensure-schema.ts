import { pushSQLiteSchema } from "drizzle-kit/api";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

/**
 * Create or additively sync Drizzle / Better Auth tables.
 * Refuses statements that would drop or rewrite existing data.
 */
export async function ensureDatabaseSchema(db: LibSQLDatabase<typeof schema>) {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required to initialize the database schema.");
  }

  const { hasDataLoss, warnings, statementsToExecute, apply } = await pushSQLiteSchema(schema, db);

  if (hasDataLoss) {
    throw new Error(
      [
        "Refusing to apply database schema changes that could lose existing data.",
        ...warnings,
        ...statementsToExecute,
      ].join("\n"),
    );
  }

  if (statementsToExecute.length > 0) {
    console.log(`[db] applying ${statementsToExecute.length} schema statement(s)`);
    await apply();
  } else {
    console.log("[db] schema already up to date");
  }
}
