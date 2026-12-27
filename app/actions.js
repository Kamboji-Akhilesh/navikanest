'use server';
import { redirect } from 'next/navigation';
import { endSession, getUser, startSession, tooMany } from '@/lib/auth';
import { q } from '@/lib/db';
import { sendMail } from '@/lib/notify';
import { createOrder, markPaid, OrderError, validSignature } from '@/lib/orders';
import { checkPassword, hashPassword } from '@/lib/password';
import { makeToken, readToken } from '@/lib/token';

export async function authenticate(_, form) {
  const signup = form.get('mode') === 'signup';
  const email = String(form.get('email') || '').trim().toLowerCase();
  const password = String(form.get('password') || '');
  if (await tooMany(signup ? 'signup' : `login:${email}`)) return 'Too many attempts. Please wait a few minutes.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return 'Enter a valid email address.';
  if (password.length < 8 || password.length > 200) return 'Your password needs at least 8 characters.';
  let id;
  if (signup) {
    const name = String(form.get('name') || '').trim().slice(0, 80);
    const phone = String(form.get('phone') || '').trim();
    if (!name) return 'Enter your name.';
    if (phone && !/^\d{10}$/.test(phone)) return 'Enter a 10-digit mobile number.';
    const [row] = await q('insert into users (name,email,phone,pass_hash) values ($1,$2,$3,$4) on conflict (email) do nothing returning id', [name, email, phone, await hashPassword(password)]);
    if (!row) return 'That email already has an account. Log in instead.';
    id = row.id;
  } else {
    const [user] = await q('select id, pass_hash from users where email = $1', [email]);
    // hash anyway when the email is unknown, so timing does not reveal which emails exist
    const ok = user ? await checkPassword(password, user.pass_hash) : (await hashPassword(password), false);
    if (!ok) return 'Wrong email or password.';
    id = user.id;
  }
  await startSession(id);
  redirect('/account');
}

export async function requestReset(_, form) {
  const email = String(form.get('email') || '').trim().toLowerCase();
  if (await tooMany('reset', 5)) return 'Too many attempts. Please wait a few minutes.';
  if (!process.env.SMTP_HOST) return 'Password emails are not set up yet. Please message us on WhatsApp.';
  const [user] = await q('select id, email, pass_hash from users where email = $1', [email]);
  if (user) {
    // the link is built from SITE_URL, never from the request, and sending is not awaited so timing reveals nothing
    const link = `${process.env.SITE_URL}/reset?token=${await makeToken(user, 'reset', '30m')}`;
    sendMail(user.email, 'Reset your Navika Nest password', `Open this link within 30 minutes to choose a new password:\n\n${link}\n\nIf you did not ask for this, ignore this email.`);
  }
  return 'If that email has an account, a reset link is on its way.';
}

export async function resetPassword(_, form) {
  const password = String(form.get('password') || '');
  if (password.length < 8 || password.length > 200) return 'Your password needs at least 8 characters.';
  if (await tooMany('set-password', 10)) return 'Too many attempts. Please wait a few minutes.';
  const user = await readToken(String(form.get('token') || ''), 'reset');
  if (!user) return 'This link has expired or was already used. Ask for a new one.';
  await q('update users set pass_hash = $2 where id = $1', [user.id, await hashPassword(password)]);
  await startSession(user.id);
  redirect('/account');
}

export async function logout() {
  await endSession();
  redirect('/');
}

export async function placeOrder(input) {
  if (await tooMany('order', 20)) return { error: 'Too many attempts. Please wait a few minutes.' };
  try {
    const order = await createOrder(input, (await getUser())?.id);
    return { ...order, key: order.rzp ? process.env.RAZORPAY_KEY_ID : null };
  } catch (e) {
    if (e instanceof OrderError) return { error: e.message };
    console.error(e);
    return { error: 'Something went wrong. Please try again.' };
  }
}

export async function confirmPayment({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  if (!validSignature(`${razorpay_order_id}|${razorpay_payment_id}`, razorpay_signature, process.env.RAZORPAY_KEY_SECRET)) return { error: 'We could not verify that payment. If money was taken, please message us.' };
  return { id: await markPaid(razorpay_order_id, razorpay_payment_id) };
}

export async function subscribe(_, form) {
  const email = String(form.get('email') || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120 || (await tooMany('subscribe'))) return 'Please enter a valid email.';
  await q('insert into subscribers (email) values ($1) on conflict do nothing', [email]);
  return 'You are on the list.';
}
