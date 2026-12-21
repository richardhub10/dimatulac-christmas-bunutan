-- ============================================================================
-- Dimatulac Family Reunion — Christmas Bunutan (Supabase Schema)
-- Applied to Supabase project: Dimatulac Bunutan (olzvxkwdwlbdesfkdggg)
-- ============================================================================

create table if not exists public.bunutan_state (
  id text primary key,
  seed text not null,
  generated_at timestamptz not null default now(),
  pairings jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.bunutan_claims (
  participant_id text primary key,
  seed text not null,
  revealed_at timestamptz,
  pin_hash text,
  locked boolean not null default true,
  updated_at timestamptz not null default now()
);

create index if not exists idx_bunutan_claims_seed on public.bunutan_claims (seed);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.bunutan_state to anon, authenticated;
grant select, insert, update, delete on public.bunutan_claims to anon, authenticated;

alter table public.bunutan_state enable row level security;
alter table public.bunutan_claims enable row level security;

drop policy if exists "Allow anon read bunutan_state" on public.bunutan_state;
drop policy if exists "Allow anon insert bunutan_state" on public.bunutan_state;
drop policy if exists "Allow anon update bunutan_state" on public.bunutan_state;
drop policy if exists "Allow anon read bunutan_claims" on public.bunutan_claims;
drop policy if exists "Allow anon insert bunutan_claims" on public.bunutan_claims;
drop policy if exists "Allow anon update bunutan_claims" on public.bunutan_claims;
drop policy if exists "Allow anon delete bunutan_claims" on public.bunutan_claims;

create policy "Allow anon read bunutan_state"
  on public.bunutan_state for select
  to anon, authenticated
  using (id = 'active');

create policy "Allow anon insert bunutan_state"
  on public.bunutan_state for insert
  to anon, authenticated
  with check (id = 'active');

create policy "Allow anon update bunutan_state"
  on public.bunutan_state for update
  to anon, authenticated
  using (id = 'active')
  with check (id = 'active');

create policy "Allow anon read bunutan_claims"
  on public.bunutan_claims for select
  to anon, authenticated
  using (participant_id <> '');

create policy "Allow anon insert bunutan_claims"
  on public.bunutan_claims for insert
  to anon, authenticated
  with check (participant_id <> '' and seed <> '');

create policy "Allow anon update bunutan_claims"
  on public.bunutan_claims for update
  to anon, authenticated
  using (participant_id <> '')
  with check (participant_id <> '' and seed <> '');

create policy "Allow anon delete bunutan_claims"
  on public.bunutan_claims for delete
  to anon, authenticated
  using (participant_id <> '');
