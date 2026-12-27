import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { q } from './db.js';
import { makeToken, readToken } from './token.js';

export async function startSession(userId) {
  const [user] = await q('select id, pass_hash from users where id = $1', [userId]);
  const token = await makeToken(user, 'session', '7d');
  (await cookies()).set('nn', token, { httpOnly: true, sameSite: 'lax', secure: process.env.SITE_URL?.startsWith('https'), path: '/', maxAge: 7 * 86400 });
}

export async function endSession() {
  (await cookies()).delete('nn');
}

// the user is read from the database each time, so removing admin rights takes effect at once
export async function getUser() {
  const token = (await cookies()).get('nn')?.value;
  return token ? readToken(token, 'session') : null;
}

export async function requireAdmin() {
  const user = await getUser();
  if (user?.role !== 'admin') redirect('/account');
  return user;
}

// ponytail: in-memory counter, fine for one server process; move to the database if you run several
const hits = new Map();
export async function tooMany(key, limit = 8) {
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0] || 'local';
  const k = `${key}|${ip}`;
  const now = Date.now();
  const recent = (hits.get(k) || []).filter((t) => now - t < 15 * 60_000);
  recent.push(now);
  hits.set(k, recent);
  return recent.length > limit;
}
