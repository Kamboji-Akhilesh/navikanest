create table if not exists users (
  id serial primary key, name text not null, email text not null unique, phone text,
  pass_hash text not null, role text not null default 'customer', created_at timestamptz not null default now()
);
create table if not exists products (
  id text primary key, section text not null, title text not null, blurb text not null default '', base int not null check (base > 0),
  material text not null default '', dim text not null default '', note text not null default '', sort int not null default 0,
  active boolean not null default true
);
create table if not exists variants (
  id serial primary key, product_id text not null references products(id) on delete cascade, name text not null, img text not null,
  unique (product_id, name)
);
create table if not exists orders (
  id serial primary key, user_id int references users(id), name text not null, email text not null, phone text not null,
  street text not null, city text not null, state text not null, pin text not null,
  subtotal int not null, shipping int not null, total int not null,
  method text not null check (method in ('online','cod')),
  payment text not null check (payment in ('pending','paid','cod')),
  rzp_order_id text unique, rzp_payment_id text,
  status text not null default 'new' check (status in ('new','confirmed','shipped','delivered','cancelled')),
  expected_date date, created_at timestamptz not null default now()
);
create table if not exists order_items (
  id serial primary key, order_id int not null references orders(id) on delete cascade, product_id text not null,
  title text not null, color text not null, size text not null, qty int not null check (qty > 0), price int not null, note text not null default ''
);
create table if not exists subscribers (email text primary key, created_at timestamptz not null default now());
