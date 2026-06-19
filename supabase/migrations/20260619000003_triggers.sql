-- Kreave triggers — Phase 0
-- Auto-provision a profile (+ role-specific row) whenever an auth user is created.
-- Role + display name are read from the user's metadata, set at signup.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_role text;
  user_name text;
begin
  user_role := coalesce(new.raw_user_meta_data ->> 'role', 'creator');
  user_name := coalesce(
    new.raw_user_meta_data ->> 'display_name',
    split_part(new.email, '@', 1)
  );

  -- guard against unexpected role values
  if user_role not in ('creator', 'brand') then
    user_role := 'creator';
  end if;

  insert into public.profiles (id, role, display_name)
  values (new.id, user_role, user_name)
  on conflict (id) do nothing;

  if user_role = 'creator' then
    insert into public.creator_profiles (id)
    values (new.id)
    on conflict (id) do nothing;
  else
    insert into public.brand_profiles (id, company_name)
    values (new.id, user_name)
    on conflict (id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
