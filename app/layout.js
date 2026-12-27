import { Dancing_Script, Jost } from 'next/font/google';
import { CartProvider, Header, StoreProvider, TabBar } from '@/components/Shop';
import { getUser } from '@/lib/auth';
import { getProducts } from '@/lib/catalog';
import Footer from '@/components/Footer';
import './globals.css';

const script = Dancing_Script({ subsets: ['latin'], weight: '700', variable: '--script' });
const sans = Jost({ subsets: ['latin'], variable: '--sans' });

export const metadata = { title: 'Navika Nest · Crafts & Gifts', description: 'Handmade crafts and gifts, made to order.', icons: { icon: '/img/logo.webp' } };

export const dynamic = 'force-dynamic';

export default async function Layout({ children }) {
  const user = await getUser();
  const store = { products: await getProducts(), user, number: process.env.WHATSAPP || '', instagram: process.env.INSTAGRAM || '' };
  return (
    <html lang="en" className={`${script.variable} ${sans.variable}`}>
      <body>
        <StoreProvider value={store}><CartProvider>
          <Header />
          {children}
          <Footer />
          <TabBar />
        </CartProvider></StoreProvider>
      </body>
    </html>
  );
}
