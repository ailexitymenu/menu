// Plain JavaScript so the command-line scripts can share it with the app.
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

/** Holds everything that must survive a redeploy: the database and uploaded photos. */
export const dataDir = () => path.resolve(process.env.DATA_DIR || 'data');

/** Opens the database, creating it on first use and applying any new migrations. */
export function openDatabase() {
  fs.mkdirSync(dataDir(), { recursive: true });
  const db = new Database(path.join(dataDir(), 'menu.db'), { timeout: 5000 });
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('foreign_keys = ON');

  const folder = path.join(process.cwd(), 'db', 'migrations');
  const files = fs.readdirSync(folder).filter((f) => f.endsWith('.sql')).sort();
  // The lock makes a second process wait, then see the new version and skip.
  db.transaction(() => {
    const done = Number(db.pragma('user_version', { simple: true }));
    files.slice(done).forEach((file) => db.exec(fs.readFileSync(path.join(folder, file), 'utf8')));
    if (files.length > done) db.pragma(`user_version = ${files.length}`);
  }).immediate();
  return db;
}
