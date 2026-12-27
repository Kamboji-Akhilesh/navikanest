// Checks the order, payment, login, email and Telegram rules against a real database: npm test
// Razorpay, Telegram and email are faked, so no keys are needed. It writes test rows: use a throwaway database.
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import net from 'node:net';
import { q, end } from '../lib/db.js';
import { alertNewOrder } from '../lib/notify.js';
import { OrderError, confirmOrder, createOrder, getOrder, getOrders, markPaid, setDeliveryDate, setStatus, validSignature } from '../lib/orders.js';
import { checkPassword, hashPassword } from '../lib/password.js';
import { GIFT, priceOf, shippingFor } from '../lib/shared.js';
import { makeToken, readToken } from '../lib/token.js';

// --- fakes ---
const mails = [];
const smtp = net.createServer((s) => {
  let data = null, buffer = '';
  s.write('220 fake\r\n');
  s.on('data', (chunk) => {
    buffer += chunk;
    let at;
    while ((at = buffer.indexOf('\r\n')) >= 0) {
      const line = buffer.slice(0, at); buffer = buffer.slice(at + 2);
      if (data !== null) {
        if (line === '.') { mails.push(data.replace(/=\r?\n/g, '').replace(/(=[0-9A-F]{2})+/g, (m) => Buffer.from(m.replaceAll('=', ''), 'hex').toString())); data = null; s.write('250 ok\r\n'); }
        else data += line + '\n';
      } else if (/^EHLO/i.test(line)) s.write('250-fake\r\n250 AUTH PLAIN\r\n');
      else if (/^AUTH/i.test(line)) s.write('235 ok\r\n');
      else if (/^DATA/i.test(line)) { data = ''; s.write('354 go\r\n'); }
      else s.write('250 ok\r\n');
    }
  });
});
await new Promise((r) => smtp.listen(0, '127.0.0.1', r));
const calls = [];
let razorpayDown = false;
globalThis.fetch = async (url, init) => {
  const body = JSON.parse(init.body);
  calls.push({ url: String(url), body });
  if (String(url).includes('razorpay')) return razorpayDown ? new Response('down', { status: 500 }) : Response.json({ id: `order_${Date.now()}_${calls.length}` });
  return Response.json({ ok: true, result: [] });
};
const said = () => calls.filter((c) => c.url.endsWith('/sendMessage')).at(-1)?.body.text || '';
Object.assign(process.env, {
  SMTP_HOST: '127.0.0.1', SMTP_PORT: String(smtp.address().port), SMTP_USER: 'shop@example.com', SMTP_PASS: 'x', MAIL_FROM: 'shop@example.com',
  TELEGRAM_BOT_TOKEN: 'test', TELEGRAM_CHAT_ID: '42', RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 'secret',
});

// --- passwords, signatures, tokens ---
const stored = await hashPassword('correct horse');
assert.ok(await checkPassword('correct horse', stored));
assert.ok(!(await checkPassword('wrong horse', stored)));
const sig = createHmac('sha256', 's').update('order_1|pay_1').digest('hex');
assert.ok(validSignature('order_1|pay_1', sig, 's'));
for (const [p, s, k] of [['order_1|pay_2', sig, 's'], ['order_1|pay_1', sig, undefined], ['order_1|pay_1', undefined, 's'], ['order_1|pay_1', 'ab', 's']]) assert.ok(!validSignature(p, s, k));

const [user] = await q('insert into users (name,email,pass_hash) values ($1,$2,$3) returning id, pass_hash', ['T', `t${Date.now()}@example.com`, stored]);
const session = await makeToken(user, 'session', '1h');
assert.equal((await readToken(session, 'session')).id, user.id);
assert.equal(await readToken(session, 'reset'), null, 'a session cannot reset a password');
assert.equal(await readToken(await makeToken(user, 'reset', '-1s'), 'reset'), null, 'expired');
assert.equal(await readToken('nonsense', 'session'), null);
assert.equal(await readToken(session.slice(0, -4) + 'AAAA', 'session'), null);
const reset = await makeToken(user, 'reset', '30m');
await q('update users set pass_hash = $2 where id = $1', [user.id, await hashPassword('new password')]);
assert.equal(await readToken(reset, 'reset'), null, 'a reset link works once');
assert.equal(await readToken(session, 'session'), null, 'a new password ends old sessions');

// --- prices ---
assert.equal(priceOf({ base: 750 }), 750, 'the small size costs what admin typed');
assert.equal(priceOf({ base: 999 }, 2), 1899);
assert.deepEqual([shippingFor(0), shippingFor(1998), shippingFor(1999)], [0, 99, 0]);

// --- cash order, from bag to delivered ---
const address = { name: 'Test', email: 'buyer@example.com', phone: '9999999999', street: '1 Test St', city: 'Hyderabad', state: 'TS', pin: '500001' };
const line = { id: 'lippan', color: 'Aqua Rim', size: 0, qty: 3, price: 1 };
const order = await createOrder({ lines: [line], address, method: 'cod' });
assert.equal(order.total, 3897, 'price comes from the database, not the browser');
assert.match(said(), /Order #\d+.*Cash on delivery[\s\S]*Bulk order[\s\S]*surprise gift/);
for (const bad of [{ qty: -1 }, { qty: 0 }, { qty: 1.5 }, { qty: 100 }, { qty: '3' }, { color: 'nope' }, { id: "x'; drop table orders;--" }, { size: 9 }, { size: 'length' }]) {
  await assert.rejects(createOrder({ lines: [{ ...line, ...bad }], address, method: 'cod' }), OrderError, JSON.stringify(bad));
}
for (const bad of [{ pin: '1' }, { phone: '12345' }, { email: 'nope' }, { name: '' }, { street: 'x'.repeat(201) }]) {
  await assert.rejects(createOrder({ lines: [line], address: { ...address, ...bad }, method: 'cod' }), OrderError, JSON.stringify(bad));
}
await assert.rejects(createOrder({ lines: [], address, method: 'cod' }), OrderError);
await assert.rejects(createOrder({ lines: Array(31).fill(line), address, method: 'cod' }), OrderError);
await assert.rejects(createOrder({ lines: [line], address, method: 'free' }), OrderError);
await q("update products set active = false where id = 'lippan'");
await assert.rejects(createOrder({ lines: [line], address, method: 'cod' }), OrderError, 'sold-out items cannot be ordered');
await q("update products set active = true where id = 'lippan'");

assert.match(await setStatus(order.id, 'delivered'), /cannot/);
assert.match(await setStatus(order.id, 'shipped'), /cannot/);
assert.match(await setStatus(order.id, 'nonsense'), /Unknown/);
assert.match(await confirmOrder(order.id), /confirmed\. Email sent/);
assert.ok(mails.at(-1).includes(GIFT), 'the confirmation email mentions the gift');
assert.match(await confirmOrder(order.id), /cannot/);
for (const date of ['2000-01-01', '2099-13-45', 'soon']) assert.match(await setDeliveryDate(order.id, date), /Pick a delivery date/);
assert.match(await setDeliveryDate(order.id, '2099-01-05'), /5 January 2099\. Email sent/);
assert.equal((await getOrder(order.id)).expected_date, '2099-01-05');
assert.match(await setStatus(order.id, 'shipped'), /shipped\. Email sent/);
assert.match(await setStatus(order.id, 'cancelled'), /cannot/);
assert.match(await setStatus(order.id, 'delivered'), /delivered/);
assert.ok(!mails.at(-1).includes(GIFT));
assert.match(await setDeliveryDate(order.id, '2099-01-06'), /cannot/);

// --- online payment ---
razorpayDown = true;
const before = (await q('select count(*) from orders'))[0].count;
await assert.rejects(createOrder({ lines: [line], address, method: 'online' }), OrderError);
assert.equal((await q('select count(*) from orders'))[0].count, before, 'no half-made order when Razorpay fails');
razorpayDown = false;
const alerts = () => calls.filter((c) => c.url.endsWith('/sendMessage')).length;
let count = alerts();
const online = await createOrder({ lines: [line], address, method: 'online' });
assert.equal(calls.filter((c) => c.url.includes('razorpay')).at(-1).body.amount, 389700, 'Razorpay gets paise');
assert.equal(alerts(), count, 'no alert before payment');
assert.match(await confirmOrder(online.id), /cannot/);
assert.equal(await markPaid(online.rzp, 'pay_1'), online.id);
await markPaid(online.rzp, 'pay_2');
assert.equal((await getOrder(online.id)).rzp_payment_id, 'pay_1');
assert.equal(alerts(), count + 1, 'paying twice alerts once');
assert.equal(await markPaid('order_unknown', 'pay_3'), undefined);

const late = await createOrder({ lines: [line], address, method: 'online' });
await setStatus(late.id, 'cancelled');
await markPaid(late.rzp, 'pay_4');
assert.match(said(), /REFUND NEEDED/);

// --- Telegram bot ---
const { handle } = await import('./bot.js');
const fresh = await createOrder({ lines: [line], address, method: 'cod' });
const tap = (data, who = 42) => handle({ callback_query: { id: 'x', data, from: { id: who }, message: { chat: { id: who } } } });
const type = (text, who = 42) => handle({ message: { chat: { id: who }, text } });
await tap(`c:${fresh.id}`, 7);
await type('/orders', 7);
assert.equal((await getOrder(fresh.id)).status, 'new', 'strangers change nothing');
assert.match(said(), /private.*7/);
await type('/orders');
assert.ok(calls.some((c) => c.body.text?.includes(`Order #${fresh.id}`) && c.body.reply_markup));
await tap(`c:${fresh.id}`);
assert.equal((await getOrder(fresh.id)).status, 'confirmed');
await tap(`d:${fresh.id}:7`);
assert.ok((await getOrder(fresh.id)).expected_date);
await type(`/date #${fresh.id} 2099-02-01`);
assert.equal((await getOrder(fresh.id)).expected_date, '2099-02-01');
await type('/date abc 2099-02-01');
assert.match(said(), /cannot/);
await tap('c:999999999999');
assert.match(said(), /cannot/);
await type('hello');
assert.match(said(), /\/orders/);

// a very large order still fits in one Telegram message
await alertNewOrder({ ...(await getOrder(fresh.id)), items: Array(30).fill({ title: 't', color: 'c', size: 'Small', qty: 1, note: 'n'.repeat(200) }) });
assert.ok(said().length <= 4000);

// prices and lists
assert.equal(priceOf({ base: 1 }, 2), 1, 'a tiny price never goes negative');
await assert.rejects(createOrder({ lines: [line], address, method: 'cod', total: 1 }), /price has just changed/);
assert.equal((await createOrder({ lines: [line], address, method: 'cod', total: 3897 })).total, 3897);
const listed = await getOrders();
const open = listed.filter((o) => ['new', 'confirmed', 'shipped'].includes(o.status) && o.payment !== 'pending');
assert.deepEqual(listed.slice(0, open.length), open, 'open orders come first');
assert.deepEqual(open.map((o) => o.id), open.map((o) => o.id).sort((a, b) => a - b), 'oldest open order first');

smtp.close();
await end();
console.log('All checks passed.');
