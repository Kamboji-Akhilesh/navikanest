import { requireAdmin } from '@/lib/auth';
import { getProducts } from '@/lib/catalog';
import { addProduct, updateProduct } from '../actions';

export default async function Products({ searchParams }) {
  await requireAdmin();
  const { msg } = await searchParams;
  const products = await getProducts({ all: true });
  const photo = (name) => <input type="file" name={name} accept="image/jpeg,image/png,image/webp" />;
  return (
    <>
      <h1>Products</h1>
      {msg && <p role="status" className="bulk">{msg}</p>}
      <details className="box">
        <summary>Add a product</summary>
        <form action={addProduct} className="stack">
          <label>Name<input name="title" required maxLength={80} /></label>
          <label>Section<input name="section" required list="sections" maxLength={60} /></label>
          <datalist id="sections">{[...new Set(products.map((p) => p.section))].map((s) => <option key={s} value={s} />)}</datalist>
          <label>Price for the small size (₹)<input name="price" type="number" min="1" max="100000" required /></label>
          <label>Short description<input name="blurb" maxLength={200} /></label>
          <label>Material<input name="material" maxLength={200} /></label>
          <label>Base size<input name="dim" maxLength={60} placeholder="12 in round" /></label>
          {[0, 1, 2, 3].map((i) => <div className="three" key={i}><label>Colour {i + 1}<input name={`color${i}`} maxLength={40} required={i === 0} /></label><label>Photo (max 5 MB each){photo(`photo${i}`)}</label></div>)}
          <button className="btn">Add to shop</button>
        </form>
      </details>
      {products.map((p) => (
        <form action={updateProduct} className="box stack" key={p.id}>
          <input type="hidden" name="id" value={p.id} />
          <b>{p.title} <span className="muted">{p.section}</span></b>
          <div className="thumbs">{p.variants.map((v) => <figure key={v.name}><img src={v.img} alt="" /><figcaption>{v.name}</figcaption></figure>)}</div>
          <div className="three">
            <label>Price (₹)<input name="price" type="number" min="1" max="100000" defaultValue={p.base} required /></label>
            <label>Add or replace a colour<input name="color" maxLength={40} /></label>
            <label>Its photo{photo('photo')}</label>
          </div>
          <label className="check"><input type="checkbox" name="active" defaultChecked={p.active} /> Visible in the shop (untick when sold out)</label>
          <button className="btn">Save</button>
        </form>
      ))}
    </>
  );
}
