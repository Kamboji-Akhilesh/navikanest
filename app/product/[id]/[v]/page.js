import { notFound } from 'next/navigation';
import ProductView from '@/components/ProductView';
import { getProducts } from '@/lib/catalog';

const find = async (id) => (await getProducts()).find((p) => p.id === id);

export async function generateMetadata({ params }) {
  return { title: `${(await find((await params).id))?.title || 'Not found'} · Navika Nest` };
}

export default async function Page({ params }) {
  const { id, v } = await params;
  if (!/^\d{1,3}$/.test(v) || !(await find(id))?.variants[v]) notFound();
  return <ProductView key={`${id}-${v}`} id={id} initial={Number(v)} />;
}
