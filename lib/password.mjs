// Plain JavaScript so the command-line scripts can share it with the app.
import { randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';

const COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

/** @param {string} password @param {Buffer} salt @returns {Promise<Buffer>} */
const derive = (password, salt) =>
  new Promise((resolve, reject) =>
    scrypt(password, salt, 32, COST, (error, key) => (error ? reject(error) : resolve(key))),
  );

/** @param {string} password */
export async function hashPassword(password) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await derive(password, salt)).toString('hex')}`;
}

/** @param {string} password @param {string | null} stored */
export async function verifyPassword(password, stored) {
  // Unknown accounts do the same work, so response time does not reveal which emails exist.
  const [salt = '', key = ''] = (stored ?? `${'0'.repeat(32)}:${'0'.repeat(64)}`).split(':');
  const match = timingSafeEqual(await derive(password, Buffer.from(salt, 'hex')), Buffer.from(key, 'hex'));
  return match && stored !== null;
}

// No look-alike characters, since this gets read out or typed from a message.
const ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const temporaryPassword = () =>
  Array.from({ length: 14 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
