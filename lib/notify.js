// Email to customers and Telegram alerts to the shop. Both are skipped quietly when not configured.
import nodemailer from 'nodemailer';
import { rs } from './shared.js';

export async function sendMail(to, subject, text) {
  const { SMTP_HOST, SMTP_PORT = '587', SMTP_USER, SMTP_PASS, MAIL_FROM } = process.env;
  if (!SMTP_HOST) return 'Email is not set up, so nothing was sent.';
  try {
    const transport = nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT), secure: SMTP_PORT === '465', auth: { user: SMTP_USER, pass: SMTP_PASS } });
    await transport.sendMail({ from: MAIL_FROM || SMTP_USER, to, subject, text });
    return `Email sent to ${to}.`;
  } catch (e) {
    console.error('mail failed', e.message);
    return 'The email could not be sent. Check the SMTP settings.';
  }
}

export async function telegram(method, body) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(40_000) });
  return res.json();
}

export const orderText = (o) => [
  `Order #${o.id} · ${rs(o.total)} · ${o.payment === 'paid' ? 'Paid online' : o.payment === 'cod' ? 'Cash on delivery' : 'Awaiting payment'}`,
  ...o.items.map((i) => `• ${i.title}, ${i.color}, ${i.size} × ${i.qty}${i.note ? ` (${i.note})` : ''}`),
  `${o.name}, ${o.phone}`, `${o.street}, ${o.city}, ${o.state} ${o.pin}`,
  ...(o.items.reduce((t, i) => t + i.qty, 0) > 2 ? ['Bulk order'] : []),
  ...(o.status !== 'cancelled' ? ['🎁 Add the surprise gift'] : o.payment === 'paid' ? ['REFUND NEEDED: paid but cancelled'] : []),
].join('\n');

export const orderButtons = (o) => ({
  inline_keyboard: [
    [{ text: 'Confirm order', callback_data: `c:${o.id}` }],
    [5, 7, 10].map((d) => ({ text: `Deliver in ${d} days`, callback_data: `d:${o.id}:${d}` })),
    [{ text: 'WhatsApp customer', url: `https://wa.me/91${o.phone}` }],
  ],
});

export async function alertNewOrder(o) {
  try {
    const chat_id = process.env.TELEGRAM_CHAT_ID;
    if (!chat_id) return;
    const res = await telegram('sendMessage', { chat_id, text: orderText(o).slice(0, 4000), reply_markup: orderButtons(o) });
    if (res && !res.ok) console.error(`telegram alert for order #${o.id} failed:`, res.description);
  } catch (e) {
    console.error('telegram alert failed', e.message); // never fail an order because of an alert
  }
}
