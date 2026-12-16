// OWNER_PASSWORD=... npm run demo-owner -- owner@example.com 9800000000 instagram_name
// Gives Demo Cafe an owner login and its contact details. Run it again to change them.
import nextEnv from '@next/env';
import { randomUUID } from 'node:crypto';
import { openDatabase } from '../lib/open-db.mjs';
import { hashPassword } from '../lib/password.mjs';

nextEnv.loadEnvConfig(process.cwd(), false, { info() {}, error: console.error });
const DEMO = '00000000-0000-4000-8000-000000000001';
const email = (process.argv[2] ?? '').trim().toLowerCase();
const phone = (process.argv[3] ?? '').replace(/\D/g, '').slice(-10);
const instagram = (process.argv[4] ?? '').replace(/^@/, '');
const password = process.env.OWNER_PASSWORD ?? '';
if (!/^\S+@\S+\.\S+$/.test(email) || phone.length !== 10 || !/^[\w.]{1,30}$/.test(instagram) || password.length < 8) {
  console.error('Usage: OWNER_PASSWORD=(8 characters or more) npm run demo-owner -- owner@example.com 9800000000 instagram_name');
  process.exit(1);
}

const db = openDatabase();
const hash = await hashPassword(password);
const save = db.transaction(() => {
  const changed = db
    .prepare('update restaurants set phone = ?, whatsapp = ?, instagram = ? where id = ?')
    .run(`+91${phone}`, `91${phone}`, instagram, DEMO).changes;
  if (!changed) throw new Error('Demo Cafe is not in this database.');
  const user = db.prepare('select id, role, restaurant_id from users where email = ?').get(email);
  if (user && (user.role !== 'owner' || user.restaurant_id !== DEMO)) throw new Error('This email already belongs to another account.');
  if (user) {
    db.prepare('update users set password_hash = ? where id = ?').run(hash, user.id);
    db.prepare('delete from sessions where user_id = ?').run(user.id);
  } else {
    db.prepare("insert into users (id, email, password_hash, role, restaurant_id) values (?, ?, ?, 'owner', ?)").run(randomUUID(), email, hash, DEMO);
  }
});
try {
  save.immediate();
  console.log(`Demo Cafe owner login is ready: ${email}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
db.close();
