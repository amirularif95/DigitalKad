begin;

create table if not exists public.azreen_rsvp (like public.rsvp including all);
create table if not exists public.azreen_guestbook (like public.guestbook including all);
create table if not exists public.azreen_rsvp_capacity (like public.rsvp_capacity including all);
create table if not exists public.azreen_admin_users (
    user_id uuid primary key references auth.users(id) on delete cascade,
    created_at timestamptz not null default now()
);

lock table public.azreen_rsvp in share row exclusive mode;
insert into public.azreen_rsvp_capacity (singleton, confirmed_guests)
select true, coalesce(sum(guest_count), 0) from public.azreen_rsvp where attendance
on conflict (singleton) do update set confirmed_guests = excluded.confirmed_guests;

create or replace function public.digitalkad_update_azreen_rsvp_capacity()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
    seat_change integer := 0;
begin
    if tg_op = 'TRUNCATE' then
        update public.azreen_rsvp_capacity set confirmed_guests = 0 where singleton;
        return null;
    end if;
    if tg_op in ('UPDATE', 'DELETE') and old.attendance then
        seat_change := seat_change - old.guest_count;
    end if;
    if tg_op in ('INSERT', 'UPDATE') and new.attendance then
        seat_change := seat_change + new.guest_count;
    end if;
    if seat_change = 0 then
        return null;
    end if;

    update public.azreen_rsvp_capacity
    set confirmed_guests = confirmed_guests + seat_change
    where singleton and (seat_change < 0 or confirmed_guests + seat_change <= guest_limit);
    if not found then
        raise exception using errcode = 'PT409', message = 'RSVP_CAPACITY_REACHED';
    end if;
    return null;
end;
$$;

drop trigger if exists rsvp_update_capacity on public.azreen_rsvp;
create trigger rsvp_update_capacity after insert or update or delete on public.azreen_rsvp
for each row execute function public.digitalkad_update_azreen_rsvp_capacity();

drop trigger if exists rsvp_reset_capacity on public.azreen_rsvp;
create trigger rsvp_reset_capacity after truncate on public.azreen_rsvp
for each statement execute function public.digitalkad_update_azreen_rsvp_capacity();

drop trigger if exists rsvp_updated_at on public.azreen_rsvp;
create trigger rsvp_updated_at before update on public.azreen_rsvp
for each row execute function public.digitalkad_set_updated_at();

drop trigger if exists guestbook_updated_at on public.azreen_guestbook;
create trigger guestbook_updated_at before update on public.azreen_guestbook
for each row execute function public.digitalkad_set_updated_at();

create or replace function public.azreen_rsvp_summary()
returns table (total_submissions bigint, attending_submissions bigint, declined_submissions bigint, total_guests bigint)
language sql stable set search_path = '' as $$
    select count(*), count(*) filter (where attendance), count(*) filter (where not attendance),
           coalesce(sum(guest_count) filter (where attendance), 0)
    from public.azreen_rsvp;
$$;

alter table public.azreen_rsvp enable row level security;
alter table public.azreen_guestbook enable row level security;
alter table public.azreen_admin_users enable row level security;
alter table public.azreen_rsvp_capacity enable row level security;

revoke all on table public.azreen_rsvp, public.azreen_guestbook, public.azreen_admin_users, public.azreen_rsvp_capacity
from public, anon, authenticated, service_role;
grant select, insert, delete on public.azreen_rsvp to service_role;
grant select, insert, delete on public.azreen_guestbook to service_role;
grant update (status) on public.azreen_guestbook to service_role;
grant select on public.azreen_admin_users, public.azreen_rsvp_capacity to service_role;

revoke all on function public.azreen_rsvp_summary() from public, anon, authenticated;
grant execute on function public.azreen_rsvp_summary() to service_role;
revoke all on function public.digitalkad_update_azreen_rsvp_capacity() from public, anon, authenticated, service_role;

-- Grant Azreen-side admin access to an existing Supabase Authentication user:
-- insert into public.azreen_admin_users (user_id) values ('AZREEN_AUTH_USER_UUID') on conflict do nothing;

commit;
