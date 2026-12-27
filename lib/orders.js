// Order rules, shared by the website, the admin page and the Telegram bot.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { q, tx } from './db.js';
import { alertNewOrder, sendMail } from './notify.js';
import { GIFT, SIZES, priceOf, rs, shippingFor } from './shared.js';

export class OrderError extends Error {}

export const razorpayReady = () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

export function validSignature(payload, signature, secret) {
  if (!secret || typeof signature !== 'string') return false;
  const expected = Buffer.from(createHmac('sha256', secret).update(payload).digest('hex'));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(expected, given);
}

const clean = (value, max, pattern, label) => {
  const s = String(value ?? '').trim();
  if (!s || s.length > max || (pattern && !pattern.test(s))) throw new OrderError(`Please check your ${label}.`);
  return s;
};

async function razorpayOrder(orderId, total) {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64');
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST', signal: AbortSignal.timeout(15_000),
    headers: { authorization: `Basic ${auth}`, 'content-type': 'application/json' },
    body: JSON.stringify({ amount: total * 100, currency: 'INR', receipt: `nn-${orderId}` }),
  });
  if (!res.ok) {
    console.error('razorpay order failed', res.status, await res.text());
    throw new OrderError('Online payment is unavailable right now. Please try again, or choose cash on delivery.');
  }
  return (await res.json()).id;
}

// orders still needing work come first, oldest first, so they never fall off the end of the list
const OPEN = `o.status in ('new','confirmed','shipped') and o.payment <> 'pending'`;
export async function getOrders(where = '', params = []) {
  return q(`select o.*, (select json_agg(i order by i.id) from order_items i where i.order_id = o.id) as items
            from orders o ${where} order by (${OPEN}) desc, case when ${OPEN} then o.id end, o.id desc limit 500`, params);
}
export const getOrder = async (id) => (await getOrders('where o.id = $1', [id]))[0];

// Prices always come from the database: whatever the browser sends is only ids and quantities.
export async function createOrder({ lines, address = {}, method, total: shown }, userId = null) {
  if (!Array.isArray(lines) || !lines.length || lines.length > 30) throw new OrderError('Your bag is empty or too large.');
  if (!['online', 'cod'].includes(method)) throw new OrderError('Choose a payment method.');
  if (method === 'online' && !razorpayReady()) throw new OrderError('Online payment is not set up yet. Choose cash on delivery.');
  const a = {
    name: clean(address.name, 80, null, 'name'),
    email: clean(address.email, 120, /^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'email'),
    phone: clean(address.phone, 10, /^\d{10}$/, 'mobile number'),
    street: clean(address.street, 200, null, 'street address'),
    city: clean(address.city, 60, null, 'city'),
    state: clean(address.state, 60, null, 'state'),
    pin: clean(address.pin, 6, /^\d{6}$/, 'PIN code'),
  };

  const order = await tx(async (run) => {
    const items = [];
    for (const l of lines) {
      const [p] = await run('select p.id, p.title, p.base, v.name as color from products p join variants v on v.product_id = p.id where p.active and p.id = $1 and v.name = $2', [String(l.id), String(l.color)]);
      if (!p) throw new OrderError('Something in your bag is no longer available. Remove it and try again.');
      if (![0, 1, 2].includes(l.size) || !Number.isInteger(l.qty) || l.qty < 1 || l.qty > 99) throw new OrderError('Please check the quantities in your bag.');
      items.push({ ...p, size: SIZES[l.size][0], qty: l.qty, price: priceOf(p, l.size), note: String(l.note ?? '').slice(0, 200) });
    }
    const subtotal = items.reduce((t, i) => t + i.price * i.qty, 0);
    const shipping = shippingFor(subtotal);
    if (shown !== undefined && shown !== subtotal + shipping) throw new OrderError('A price has just changed. Please reload the page and check your total.');
    const [{ id }] = await run(
      `insert into orders (user_id,name,email,phone,street,city,state,pin,subtotal,shipping,total,method,payment)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning id`,
      [userId, a.name, a.email, a.phone, a.street, a.city, a.state, a.pin, subtotal, shipping, subtotal + shipping, method, method === 'cod' ? 'cod' : 'pending']);
    for (const i of items) {
      await run('insert into order_items (order_id,product_id,title,color,size,qty,price,note) values ($1,$2,$3,$4,$5,$6,$7,$8)', [id, i.id, i.title, i.color, i.size, i.qty, i.price, i.note]);
    }
    let rzp = null;
    if (method === 'online') {
      rzp = await razorpayOrder(id, subtotal + shipping); // throwing here rolls the order back
      await run('update orders set rzp_order_id = $1 where id = $2', [rzp, id]);
    }
    return { id, total: subtotal + shipping, rzp };
  });
  if (method === 'cod') await alertNewOrder(await getOrder(order.id));
  return order;
}

// Called by both the browser return and the Razorpay webhook; only the first one has any effect.
export async function markPaid(rzpOrderId, paymentId) {
  const [row] = await q(`update orders set payment = 'paid', rzp_payment_id = $2 where rzp_order_id = $1 and payment = 'pending' returning id`, [rzpOrderId, paymentId]);
  if (row) await alertNewOrder(await getOrder(row.id));
  const [order] = await q('select id from orders where rzp_order_id = $1', [rzpOrderId]);
  return order?.id;
}

const nice = (date) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const mail = (o, subject, line) => sendMail(o.email, `${subject} · Navika Nest order #${o.id}`,
  `Hi ${o.name},\n\n${line}\n\n${o.items.map((i) => `${i.title}, ${i.color}, ${i.size} × ${i.qty}`).join('\n')}\nTotal: ${rs(o.total)}\n\n${['cancelled', 'delivered'].includes(o.status) ? '' : `${GIFT}\n\n`}Thank you,\nNavika Nest`);

export async function confirmOrder(id) {
  const [row] = await q(`update orders set status = 'confirmed' where id = $1 and status = 'new' and payment <> 'pending' returning id`, [id]);
  if (!row) return `Order #${id} cannot be confirmed (already handled, or not paid).`;
  const o = await getOrder(id);
  return `Order #${id} confirmed. ${await mail(o, 'Order confirmed', 'We have confirmed your order and started making it.')}`;
}

export async function setDeliveryDate(id, date) {
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || date < today) return 'Pick a delivery date from today onwards.';
  const [row] = await q(`update orders set expected_date = $2, status = case when status = 'new' then 'confirmed' else status end
                         where id = $1 and status in ('new','confirmed','shipped') and payment <> 'pending' returning id`, [id, date]);
  if (!row) return `Order #${id} cannot take a delivery date (closed, or not paid).`;
  const o = await getOrder(id);
  return `Order #${id}: delivery ${nice(date)}. ${await mail(o, 'Expected delivery date', `Your order should reach you by ${nice(date)}.`)}`;
}

const NEXT = { shipped: ['confirmed'], delivered: ['shipped'], cancelled: ['new', 'confirmed'] };
export async function setStatus(id, status) {
  const from = NEXT[status];
  if (!from) return 'Unknown status.';
  const [row] = await q('update orders set status = $2 where id = $1 and status = any($3) returning id', [id, status, from]);
  if (!row) return `Order #${id} cannot be marked ${status} now.`;
  const o = await getOrder(id);
  const lines = { shipped: 'Your order is on its way.', delivered: 'Your order has been delivered. We hope you love it.', cancelled: 'Your order has been cancelled. If you paid online, we will contact you about the refund.' };
  return `Order #${id} marked ${status}. ${await mail(o, `Order ${status}`, lines[status])}`;
}
