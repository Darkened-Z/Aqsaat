-- Each staff login can have its own unlock PIN (scrypt hash), with lock-out after wrong tries.
alter table shop_staff add column if not exists pin_hash text;
alter table shop_staff add column if not exists pin_len smallint;
alter table shop_staff add column if not exists pin_fails smallint not null default 0;
alter table shop_staff add column if not exists pin_block_until timestamptz;
