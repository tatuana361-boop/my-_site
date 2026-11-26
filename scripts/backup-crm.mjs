import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync, backup } from "node:sqlite";

const sourcePath = process.env.CRM_DB_PATH?.trim() || join(process.cwd(), "data", "crm.sqlite");
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const directory = join(process.cwd(), "data", "backups");
mkdirSync(directory, { recursive: true });
const destination = join(directory, `crm-${stamp}.sqlite`);
const source = new DatabaseSync(sourcePath, { readOnly: true });
await backup(source, destination);
source.close();
console.log(destination);
