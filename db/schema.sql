create table if not exists sales (
  id           integer generated always as identity primary key,
  sold_at      timestamptz not null,
  source       text not null check (source in ('till', 'web')),
  amount_pence integer not null check (amount_pence > 0)
);

create index if not exists sales_sold_at on sales (sold_at);
