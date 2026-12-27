// Creates the tables, loads the starting catalogue into an empty shop, and makes the admin account. Safe to run again.
import { readFile } from 'node:fs/promises';
import { q, end } from '../lib/db.js';
import { hashPassword } from '../lib/password.js';
import { products } from '../db/seed.js';

await q(await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8'));

if (!(await q('select 1 from products limit 1')).length) {
  for (const [i, p] of products.entries()) {
    await q('insert into products (id,section,title,blurb,base,material,dim,note,sort) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
      [p.id, p.section, p.title, p.blurb, p.base, p.material, p.dim, p.note || '', (i + 1) * 10]);
    for (const v of p.variants) await q('insert into variants (product_id,name,img) values ($1,$2,$3)', [p.id, v.name, v.img]);
  }
  console.log(`Loaded ${products.length} products.`);
}

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (ADMIN_EMAIL && ADMIN_PASSWORD) {
  if (ADMIN_PASSWORD.length < 12) throw new Error('ADMIN_PASSWORD needs at least 12 characters');
  const email = ADMIN_EMAIL.trim().toLowerCase();
  // never takes over or resets an account that already exists
  const [made] = await q(`insert into users (name,email,pass_hash,role) values ('Admin',$1,$2,'admin') on conflict (email) do nothing returning id`, [email, await hashPassword(ADMIN_PASSWORD)]);
  if (made) console.log('Admin account created.');
  else if (!(await q(`select 1 from users where email = $1 and role = 'admin'`, [email])).length) console.warn(`${email} already exists and is not an admin. Use a different ADMIN_EMAIL.`);
}
await end();
