-- Partner logins and per-login module access (null = the role's defaults).
alter table shop_staff drop constraint if exists shop_staff_role_check;
alter table shop_staff add constraint shop_staff_role_check check (role in ('salesman', 'agent', 'partner'));
alter table shop_staff add column if not exists modules text[];
