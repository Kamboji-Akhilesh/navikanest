import Link from 'next/link';

export default function NotFound() {
  return <main className="wrap flow"><div className="box center"><h1>We could not find that page</h1><p>The piece may have sold out.</p><Link className="btn" href="/">Back to the shop</Link></div></main>;
}
