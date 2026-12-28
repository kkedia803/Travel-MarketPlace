-- Accounts created before this schema have a login but no profile, and would look signed out.
insert into public.profiles (id, full_name)
select id, left(nullif(trim(raw_user_meta_data ->> 'full_name'), ''), 120) from auth.users
on conflict (id) do nothing;
