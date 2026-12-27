// Login and password-reset tokens. Each is signed with the server secret plus the user's password hash,
// so changing the password ends every old session and makes a reset link work only once.
import { SignJWT, decodeJwt, errors, jwtVerify } from 'jose';
import { q } from './db.js';

const key = (passHash) => {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error('AUTH_SECRET must be at least 32 characters');
  return new TextEncoder().encode(s + passHash);
};

export const makeToken = (user, use, life) =>
  new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject(String(user.id)).setAudience(use).setIssuedAt().setExpirationTime(life).sign(key(user.pass_hash));

export async function readToken(token, use) {
  try {
    const { sub } = decodeJwt(token);
    if (!/^\d{1,9}$/.test(sub)) return null;
    const [user] = await q('select id, name, email, phone, role, pass_hash from users where id = $1', [sub]);
    if (!user) return null;
    await jwtVerify(token, key(user.pass_hash), { algorithms: ['HS256'], audience: use });
    delete user.pass_hash;
    return user;
  } catch (e) {
    if (e instanceof errors.JOSEError) return null; // bad or expired token
    throw e;
  }
}
