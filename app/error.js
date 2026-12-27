'use client';

export default function Error({ reset }) {
  return <main className="wrap flow"><div className="box center"><h1>Something went wrong</h1><p>Please try again. If it keeps happening, message us.</p><button className="btn" onClick={reset}>Try again</button></div></main>;
}
