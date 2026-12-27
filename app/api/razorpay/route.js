import { markPaid, validSignature } from '@/lib/orders';

// Razorpay calls this even if the customer closes the browser after paying.
export async function POST(request) {
  const raw = await request.text();
  if (!validSignature(raw, request.headers.get('x-razorpay-signature'), process.env.RAZORPAY_WEBHOOK_SECRET)) return new Response('bad signature', { status: 400 });
  const event = JSON.parse(raw);
  if (event.event === 'order.paid') await markPaid(event.payload.order.entity.id, event.payload.payment.entity.id);
  return new Response('ok');
}
