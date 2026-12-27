import { requireAdmin } from '@/lib/auth';
import { q } from '@/lib/db';
import { orderText } from '@/lib/notify';
import { getOrders } from '@/lib/orders';
import { whatsapp } from '@/lib/shared';
import { orderAction } from './actions';

export default async function Orders({ searchParams }) {
  await requireAdmin();
  const { msg } = await searchParams;
  const orders = await getOrders();
  const subscribers = await q('select email from subscribers order by created_at desc');
  return (
    <>
      <h1>Orders</h1>
      {msg && <p role="status" className="bulk">{msg}</p>}
      <details className="box">
        <summary>Newsletter sign-ups ({subscribers.length})</summary>
        <p className="order">{subscribers.map((s) => s.email).join(', ') || 'Nobody yet.'}</p>
      </details>
      {!orders.length && <p>No orders yet.</p>}
      {orders.map((o) => {
        const open = ['new', 'confirmed', 'shipped'].includes(o.status) && o.payment !== 'pending';
        const Do = ({ what, children, ghost }) => <button name="what" value={what} className={ghost ? 'btn ghost' : 'btn'}>{children}</button>;
        return (
          <div className="box stack" key={o.id}>
            <b>{o.status.toUpperCase()}{o.expected_date ? ` · due ${o.expected_date}` : ''}</b>
            <pre className="order">{orderText(o)}{'\n'}{o.email}</pre>
            <form action={orderAction} className="buttons">
              <input type="hidden" name="id" value={o.id} />
              {o.status === 'new' && open && <Do what="confirm">Confirm and email</Do>}
              {open && <><input type="date" name="date" aria-label={`Delivery date for order ${o.id}`} defaultValue={o.expected_date || ''} className="date" /><Do what="date">Send delivery date</Do></>}
              {o.status === 'confirmed' && <Do what="shipped">Mark shipped</Do>}
              {o.status === 'shipped' && <Do what="delivered">Mark delivered</Do>}
              {['new', 'confirmed'].includes(o.status) && <Do what="cancelled" ghost>Cancel</Do>}
              <a className="btn wa" target="_blank" rel="noopener noreferrer" href={whatsapp(`91${o.phone}`, `Hi ${o.name}, this is Navika Nest about your order #${o.id}.`)}>WhatsApp</a>
            </form>
          </div>
        );
      })}
    </>
  );
}
