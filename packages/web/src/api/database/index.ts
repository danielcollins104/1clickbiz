// Create the parent directory before the libSQL client opens a file: database.
import "./ensure-db-dir";
import { db } from "./__client";
import { ensureDatabaseSchema } from "./ensure-schema";

await ensureDatabaseSchema(db);

export { db };
