-- Per-phone switch: hide the plan on the phone's "My Plan" screen (the phone was
-- passed on to someone else with the shop's OK). The lock still follows the plan.
alter table devices add column if not exists plan_hidden boolean not null default false;
