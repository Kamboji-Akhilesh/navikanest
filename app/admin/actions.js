'use server';
import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { q, tx } from '@/lib/db';
import { confirmOrder, setDeliveryDate, setStatus } from '@/lib/orders';
import { slug } from '@/lib/shared';

const back = (page, message) => redirect(`${page}?msg=${encodeURIComponent(message)}`);
const text = (form, name, max = 200) => String(form.get(name) || '').trim().slice(0, max);

export async function orderAction(form) {
  await requireAdmin();
  const id = Number(form.get('id'));
  const what = form.get('what');
  if (!Number.isInteger(id)) return;
  back('/admin', what === 'confirm' ? await confirmOrder(id) : what === 'date' ? await setDeliveryDate(id, text(form, 'date', 10)) : await setStatus(id, what));
}

// the file's first bytes decide its type; the name and browser-supplied type are not trusted
function kind(buf) {
  if (buf.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

async function savePhoto(file) {
  if (!file?.size || file.size > 5 * 1024 * 1024) return null;
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = kind(buf);
  if (!ext) return null;
  const dir = process.env.UPLOAD_DIR || 'uploads';
  const name = `${randomBytes(16).toString('hex')}.${ext}`;
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), buf);
  return `/uploads/${name}`;
}

export async function addProduct(form) {
  await requireAdmin();
  const title = text(form, 'title', 80), typed = text(form, 'section', 60), base = Number(form.get('price'));
  // "mirror crafts" joins the existing "Mirror Crafts" instead of making a second section
  const section = (await q('select distinct section from products')).find((s) => slug(s.section) === slug(typed))?.section || typed;
  const page = '/admin/products';
  if (!title || !slug(section) || !Number.isInteger(base) || base < 1 || base > 100000) back(page, 'A product needs a name, a section and a price in whole rupees.');
  const colors = [];
  for (let i = 0; i < 4; i++) {
    const name = text(form, `color${i}`, 40), file = form.get(`photo${i}`);
    if (!name && !file?.size) continue;
    const img = name && (await savePhoto(file));
    if (!img) back(page, `Colour ${i + 1} needs both a name and a JPG, PNG or WebP photo under 5 MB.`);
    colors.push({ name, img });
  }
  if (!colors.length) back(page, 'Add at least one colour with a photo.');
  if (new Set(colors.map((c) => c.name)).size !== colors.length) back(page, 'Each colour needs a different name.');
  const id = `${slug(title) || 'product'}-${randomBytes(2).toString('hex')}`;
  await tx(async (run) => {
    await run(`insert into products (id,section,title,blurb,base,material,dim,sort) values ($1,$2,$3,$4,$5,$6,$7,
                 coalesce((select min(sort) from products where section = $2), (select coalesce(max(sort),0) + 10 from products)))`,
      [id, section, title, text(form, 'blurb'), base, text(form, 'material'), text(form, 'dim', 60)]);
    for (const c of colors) await run('insert into variants (product_id,name,img) values ($1,$2,$3)', [id, c.name, c.img]);
  });
  back(page, `${title} is now in the shop.`);
}

export async function updateProduct(form) {
  await requireAdmin();
  const id = text(form, 'id', 100), base = Number(form.get('price'));
  if (!Number.isInteger(base) || base < 1 || base > 100000) back('/admin/products', 'The price must be a whole number of rupees.');
  await q('update products set base = $2, active = $3 where id = $1', [id, base, form.get('active') === 'on']);
  const name = text(form, 'color', 40), file = form.get('photo');
  if (name || file?.size) {
    const img = name && (await savePhoto(file));
    if (!img) back('/admin/products', 'A new colour needs both a name and a JPG, PNG or WebP photo under 5 MB.');
    await q('insert into variants (product_id,name,img) values ($1,$2,$3) on conflict (product_id,name) do update set img = excluded.img', [id, name, img]);
  }
  back('/admin/products', 'Saved.');
}
