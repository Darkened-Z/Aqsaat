-- Ties a login to its person on the Staff page (the staff record's id in the shop data).
alter table shop_staff add column if not exists staff_id text;
