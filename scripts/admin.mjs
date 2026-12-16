// npm run admin -- you@example.com
// Creates an admin, or sets a new password if the email already has an account.
import nextEnv from '@next/env';
import { randomUUID } from 'node:crypto';
import { openDatabase } from '../lib/open-db.mjs';
import { hashPassword, temporaryPassword } from '../lib/password.mjs';

nextEnv.loadEnvConfig(process.cwd(), false, { info() {}, error: console.error });
const email = (process.argv[2] ?? '').trim().toLowerCase();
if (!/^\S+@\S+\.\S+$/.test(email)) {
  console.error('Usage: npm run admin -- you@example.com');
  process.exit(1);
}
const db = openDatabase();
const password = temporaryPassword();
const hash = await hashPassword(password);
const user = db.prepare('select id, role from users where email = ?').get(email);
if (user) {
  db.prepare('update users set password_hash = ? where id = ?').run(hash, user.id);
  db.prepare('delete from sessions where user_id = ?').run(user.id);
} else {
  db.prepare("insert into users (id, email, password_hash, role) values (?, ?, ?, 'admin')").run(randomUUID(), email, hash);
}
db.close();
console.log(user ? `New password for this ${user.role} account.` : 'Admin account created.');
console.log(`Email:    ${email}\nPassword: ${password}`);
