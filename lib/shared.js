// Safe to import from the browser.
export const SIZES = [['Small', 1], ['Medium', 1.4], ['Large', 1.9]];
// the small size costs exactly what was typed in admin; larger sizes round to a price ending in 9
export const priceOf = (p, size = 0) => (size ? Math.max(p.base, Math.round((p.base * SIZES[size][1]) / 10) * 10 - 1) : p.base);
export const GIFT = 'We are also including a surprise gift for you with your order.';
export const shippingFor = (subtotal) => (subtotal >= 1999 || !subtotal ? 0 : 99);
export const rs = (n) => '₹' + Number(n).toLocaleString('en-IN');
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const whatsapp = (number, text) => `https://wa.me/${number || ''}?text=${encodeURIComponent(text)}`;
