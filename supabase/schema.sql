begin;

create table if not exists public.rsvp (
    id uuid primary key default gen_random_uuid(),
    guest_name varchar(150) not null check (char_length(btrim(guest_name)) > 0),
    attendance boolean not null,
    guest_count integer not null check (guest_count between 0 and 10),
    message text check (char_length(message) <= 500),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint rsvp_attendance_count check (
        (attendance and guest_count >= 1) or (not attendance and guest_count = 0)
    )
);

create table if not exists public.guestbook (
    id uuid primary key default gen_random_uuid(),
    guest_name varchar(150) not null check (char_length(btrim(guest_name)) > 0),
    message text not null check (char_length(message) between 1 and 500 and char_length(btrim(message)) > 0),
    status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

create table if not exists public.admin_users (
    user_id uuid primary key references auth.users(id) on delete cascade,
    created_at timestamptz not null default now()
);

create table if not exists public.rsvp_capacity (
    singleton boolean primary key default true check (singleton),
    guest_limit integer not null default 500 check (guest_limit > 0),
    confirmed_guests integer not null check (confirmed_guests >= 0)
);

-- Reconcile existing reservations while blocking writes to RSVP.
lock table public.rsvp in share row exclusive mode;
insert into public.rsvp_capacity (singleton, confirmed_guests)
select true, coalesce(sum(guest_count), 0) from public.rsvp where attendance
on conflict (singleton) do update set confirmed_guests = excluded.confirmed_guests;

create or replace function public.digitalkad_update_rsvp_capacity()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
    seat_change integer := 0;
begin
    if tg_op = 'TRUNCATE' then
        update public.rsvp_capacity set confirmed_guests = 0 where singleton;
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

    -- The capacity row serializes seat changes and this condition is checked under its lock.
    update public.rsvp_capacity
    set confirmed_guests = confirmed_guests + seat_change
    where singleton and (seat_change < 0 or confirmed_guests + seat_change <= guest_limit);
    if not found then
        raise exception using errcode = 'PT409', message = 'RSVP_CAPACITY_REACHED';
    end if;
    return null;
end;
$$;

drop trigger if exists rsvp_update_capacity on public.rsvp;
create trigger rsvp_update_capacity after insert or update or delete on public.rsvp
for each row execute function public.digitalkad_update_rsvp_capacity();

drop trigger if exists rsvp_reset_capacity on public.rsvp;
create trigger rsvp_reset_capacity after truncate on public.rsvp
for each statement execute function public.digitalkad_update_rsvp_capacity();

create index if not exists rsvp_created_index on public.rsvp (created_at desc, id desc);
create index if not exists rsvp_attendance_index on public.rsvp (attendance, created_at desc, id desc);
create index if not exists guestbook_created_index on public.guestbook (created_at desc, id desc);
create index if not exists guestbook_status_index on public.guestbook (status, created_at desc, id desc);

create or replace function public.digitalkad_set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

drop trigger if exists rsvp_updated_at on public.rsvp;
create trigger rsvp_updated_at before update on public.rsvp
for each row execute function public.digitalkad_set_updated_at();

drop trigger if exists guestbook_updated_at on public.guestbook;
create trigger guestbook_updated_at before update on public.guestbook
for each row execute function public.digitalkad_set_updated_at();

create or replace function public.rsvp_summary()
returns table (total_submissions bigint, attending_submissions bigint, declined_submissions bigint, total_guests bigint)
language sql stable set search_path = '' as $$
    select count(*), count(*) filter (where attendance), count(*) filter (where not attendance),
           coalesce(sum(guest_count) filter (where attendance), 0)
    from public.rsvp;
$$;

alter table public.rsvp enable row level security;
alter table public.guestbook enable row level security;
alter table public.admin_users enable row level security;
alter table public.rsvp_capacity enable row level security;

revoke all on table public.rsvp, public.guestbook, public.admin_users, public.rsvp_capacity
from public, anon, authenticated, service_role;
grant select, insert, delete on public.rsvp to service_role;
grant select, insert, delete on public.guestbook to service_role;
grant update (status) on public.guestbook to service_role;
grant select on public.admin_users to service_role;
grant select on public.rsvp_capacity to service_role;

revoke all on function public.rsvp_summary() from public, anon, authenticated;
grant execute on function public.rsvp_summary() to service_role;
revoke all on function public.digitalkad_set_updated_at() from public, anon, authenticated;
revoke all on function public.digitalkad_update_rsvp_capacity() from public, anon, authenticated, service_role;

-- After creating the admin in Supabase Authentication, run as the SQL Editor owner:
-- insert into public.admin_users (user_id) values ('ADMIN_AUTH_USER_UUID') on conflict do nothing;

commit;
