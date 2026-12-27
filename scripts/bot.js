// Telegram bot for the shop owner. Uses long polling, so it needs no public address of its own.
import { telegram, orderText, orderButtons } from '../lib/notify.js';
import { confirmOrder, getOrders, setDeliveryDate } from '../lib/orders.js';

const owner = process.env.TELEGRAM_CHAT_ID;
const say = (chat_id, text, reply_markup) => telegram('sendMessage', { chat_id, text: text.slice(0, 4000), reply_markup });
const orderId = (s) => (/^\d{1,9}$/.test(s) ? Number(s) : 0); // 0 matches no order
const inDays = (n) => new Date(Date.now() + n * 86400_000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

export async function handle(update) {
  const tap = update.callback_query;
  const msg = tap?.message || update.message;
  if (!msg) return;
  const chat = String(msg.chat.id);
  // only the owner's chat may see or change orders; anyone else just learns their own chat id
  if (!owner || chat !== owner || (tap && String(tap.from.id) !== owner)) {
    if (!tap) await say(chat, `This bot is private. Your chat id is ${chat}.`);
    return;
  }
  if (tap) {
    const [what, id, days] = tap.data.split(':');
    const result = what === 'c' ? await confirmOrder(orderId(id)) : await setDeliveryDate(orderId(id), inDays(Number(days)));
    await telegram('answerCallbackQuery', { callback_query_id: tap.id });
    return say(chat, result);
  }
  const [command, id, date] = (msg.text || '').trim().split(/\s+/);
  if (command === '/date' && id && date) return say(chat, await setDeliveryDate(orderId(id.replace('#', '')), date));
  if (command === '/orders') {
    const orders = await getOrders(`where o.status in ('new','confirmed') and o.payment <> 'pending'`);
    if (!orders.length) return say(chat, 'No open orders.');
    for (const o of orders.slice(0, 10)) await say(chat, `${o.status.toUpperCase()}\n${orderText(o)}`, orderButtons(o));
    if (orders.length > 10) await say(chat, `${orders.length - 10} more open orders are on the admin page.`);
    return;
  }
  return say(chat, '/orders shows open orders\n/date 12 2027-01-05 sets the delivery date for order 12');
}

if (process.argv[1]?.endsWith('bot.js')) {
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    console.log('TELEGRAM_BOT_TOKEN is not set; bot is idle.');
    setInterval(() => {}, 3_600_000);
  } else {
    let offset = 0;
    for (;;) {
      try {
        const res = await telegram('getUpdates', { offset, timeout: 30 });
        if (!res.ok) throw new Error(res.description);
        for (const update of res.result) {
          offset = update.update_id + 1;
          await handle(update).catch((e) => console.error('update failed', e.message));
        }
      } catch (e) {
        console.error('polling failed', e.message);
        await new Promise((r) => setTimeout(r, 5000));
      }
    }
  }
}
