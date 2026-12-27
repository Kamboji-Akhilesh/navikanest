import Link from 'next/link';
import { logout } from '@/app/actions';
import LoginForm from '@/components/LoginForm';
import { getUser } from '@/lib/auth';
import { getOrders } from '@/lib/orders';
import { rs } from '@/lib/shared';

export default async function Account() {
  const user = await getUser();
  if (!user) return <main className="account"><LoginForm /></main>;
  const orders = await getOrders('where o.user_id = $1', [user.id]);
  return (
    <main className="wrap flow stack">
      <h1>Hi {user.name}</h1>
      <div className="buttons">
        {user.role === 'admin' && <Link className="btn" href="/admin">Open admin</Link>}
        <form action={logout}><button className="btn ghost">Log out</button></form>
      </div>
      <h2>Your orders</h2>
      {!orders.length && <p>No orders yet.</p>}
      {orders.map((o) => (
        <div className="box" key={o.id}>
          <b>Order #{o.id} · {rs(o.total)} · {o.payment === 'pending' ? 'Payment not completed' : o.status}</b>
          {o.expected_date && <div>Expected by {o.expected_date}</div>}
          {o.items.map((i) => <div className="muted" key={i.id}>{i.title}, {i.color}, {i.size} × {i.qty}</div>)}
        </div>
      ))}
    </main>
  );
}
