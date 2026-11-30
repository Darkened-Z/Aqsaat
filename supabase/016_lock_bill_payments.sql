-- Months of Device Lock billing the developer has been paid for. Server-only (service key).
create table if not exists lock_bill_payments (
  month text primary key check (month ~ '^\d{4}-\d{2}$'),
  amount integer not null check (amount >= 0),
  paid_at timestamptz not null default now()
);
alter table lock_bill_payments enable row level security;
