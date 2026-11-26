import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { adminSchema } from "@/modules/admin/schema";
import { crmSchema } from "@/modules/crm/schema";

const schemas = [crmSchema, adminSchema];

const globalForDb = globalThis as unknown as { crmDb?: DatabaseSync };

export function databasePath() {
  return process.env.CRM_DB_PATH?.trim() || join(process.cwd(), "data", "crm.sqlite");
}

function hasColumn(database: DatabaseSync, table: string, column: string) {
  const rows = database.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  return rows.some((row) => row.name === column);
}

function migrate(database: DatabaseSync) {
  if (!hasColumn(database, "sessions", "auth_stamp")) {
    database.exec(`ALTER TABLE sessions ADD COLUMN auth_stamp TEXT NOT NULL DEFAULT ''`);
  }
}

export function getDb() {
  if (globalForDb.crmDb) return globalForDb.crmDb;

  const file = databasePath();
  mkdirSync(dirname(file), { recursive: true });

  const database = new DatabaseSync(file);
  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
  `);
  for (const schema of schemas) database.exec(schema);
  migrate(database);

  globalForDb.crmDb = database;
  return database;
}

/** Закрывает соединение. Нужно тестам, чтобы открыть другую базу. */
export function closeDb() {
  globalForDb.crmDb?.close();
  globalForDb.crmDb = undefined;
}

export function transaction<T>(run: () => T) {
  const db = getDb();
  db.exec("BEGIN");
  try {
    const result = run();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
