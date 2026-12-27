import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';

export const metadata = { title: 'Admin · Navika Nest', robots: { index: false } };

export default async function AdminLayout({ children }) {
  await requireAdmin();
  return (
    <main className="wrap flow stack">
      <nav aria-label="Admin" className="buttons"><Link className="btn ghost" href="/admin">Orders</Link><Link className="btn ghost" href="/admin/products">Products</Link></nav>
      {children}
    </main>
  );
}
