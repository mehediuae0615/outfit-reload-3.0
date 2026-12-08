-- Outfit Reload 3.0 shared maintenance mode (GitHub + Blogger)
-- Run once in Supabase SQL Editor. Uses the existing store_settings table and its existing public-read/admin-write RLS policies.
insert into public.store_settings(key,value)
values ('site_maintenance', '{"warningEnabled":false,"maintenanceEnabled":false,"title":"We’ll be back soon","message":"We’re making a few improvements to give you a better shopping experience. Please check back soon.","endAt":null,"autoDisableAtEnd":true}')
on conflict (key) do nothing;
