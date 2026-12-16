// npm run backup
// Writes a consistent copy of the live database to {DATA_DIR}/backups and keeps the newest 14.
import nextEnv from '@next/env';
import fs from 'node:fs';
import path from 'node:path';
import { dataDir, openDatabase } from '../lib/open-db.mjs';

nextEnv.loadEnvConfig(process.cwd(), false, { info() {}, error: console.error });
const folder = path.join(dataDir(), 'backups');
fs.mkdirSync(folder, { recursive: true });
const file = path.join(folder, `menu-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.db`);
const db = openDatabase();
await db.backup(file);
db.close();
fs.readdirSync(folder)
  .filter((f) => /^menu-[\dT-]+\.db$/.test(f))
  .sort()
  .slice(0, -14)
  .forEach((f) => fs.unlinkSync(path.join(folder, f)));
console.log(`Saved ${file}`);
