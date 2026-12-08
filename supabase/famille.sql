-- TNR Famille — the family app and Oscar's coach app (labo/index.html, labo/coach.html).
-- Run once in Supabase > SQL Editor. Nothing here touches the TNR Athletics tables.
-- Who can do what:
--   * Oscar (coach account) reads everything, writes programmes and messages, invites people.
--   * A family member writes and reads only their own documents, and only once Oscar has invited their e-mail.

create table if not exists public.fam_allow (
  email text primary key,
  name text,
  added_at timestamptz not null default now()
);
create table if not exists public.fam_docs (
  uid uuid not null references auth.users (id) on delete cascade,
  col text not null check (col ~ '^[a-z]{2,12}$'),
  id text not null check (length(id) between 1 and 40),
  data jsonb not null,
  ts bigint not null,
  srv_at timestamptz not null default clock_timestamp(),
  primary key (uid, col, id)
);
create index if not exists fam_docs_srv_at on public.fam_docs (srv_at);
alter table public.fam_allow enable row level security;
alter table public.fam_docs enable row level security;

create or replace function public.fam_is_coach() returns boolean
language sql stable as $$ select coalesce(auth.jwt() ->> 'email', '') = 'oscarbracq@yahoo.com' $$;

create or replace function public.fam_is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.fam_allow where email = lower(coalesce(auth.jwt() ->> 'email', '')))
$$;

-- Reading: the coach sees all, a member sees their own documents.
drop policy if exists fam_docs_read on public.fam_docs;
create policy fam_docs_read on public.fam_docs for select to authenticated
  using (public.fam_is_coach() or (uid = auth.uid() and public.fam_is_member()));
-- The invitation list: the coach only.
drop policy if exists fam_allow_coach on public.fam_allow;
create policy fam_allow_coach on public.fam_allow for all to authenticated
  using (public.fam_is_coach()) with check (public.fam_is_coach());
-- No insert/update/delete policy on fam_docs: writing goes only through fam_put below.

-- Writing one document. The newest version wins (ts = time on the phone or the PC, in ms).
create or replace function public.fam_put(p_uid uuid, p_col text, p_id text, p_data jsonb, p_ts bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (public.fam_is_coach() or (p_uid = auth.uid() and public.fam_is_member())) then raise exception 'non autorisé' using errcode = '42501'; end if;
  if octet_length(p_data::text) > 200000 then raise exception 'document trop gros'; end if;
  -- The coach writes only what is his: programme, messages.
  if public.fam_is_coach() and p_uid <> auth.uid() and p_col not in ('prog', 'msg') then raise exception 'non autorisé' using errcode = '42501'; end if;
  insert into public.fam_docs (uid, col, id, data, ts, srv_at) values (p_uid, p_col, p_id, p_data, p_ts, clock_timestamp())
  on conflict (uid, col, id) do update set data = excluded.data, ts = excluded.ts, srv_at = clock_timestamp()
    where public.fam_docs.ts <= excluded.ts;
end $$;

-- The app asks this first: if it answers true, the server is ready (otherwise everything stays on the phone).
create or replace function public.fam_ready() returns boolean language sql stable as $$ select true $$;

revoke all on function public.fam_put(uuid, text, text, jsonb, bigint) from public, anon;
grant execute on function public.fam_put(uuid, text, text, jsonb, bigint) to authenticated;
grant execute on function public.fam_ready() to anon, authenticated;
grant select on public.fam_docs to authenticated;
grant select, insert, update, delete on public.fam_allow to authenticated;
