-- LeadTrack v2 — initial schema + Row Level Security.
-- Dummy data only. No LIC logo, no LIC system integration.
-- Run in Supabase SQL Editor, or with: supabase db push
--
-- Design decisions:
-- * One `profiles` table holds all three roles. A Development Officer is a profile
--   with role='do' and do_id = their own id; an agent's do_id points at their DO
--   (or at the Master Admin for the master's own agents); Master Admin do_id is null.
-- * Meetings held = lead_activities of type 'visit' + 'do_meeting' (completed DO
--   meetings are recorded as activities; there is no meeting-request workflow).
-- * Stage history is append-only: no UPDATE/DELETE policies exist for it.

create extension if not exists pgcrypto;

-- ---------- Tables ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  email text not null unique,
  role text not null check (role in ('master_admin', 'do', 'agent')),
  do_id uuid references public.profiles (id) on delete set null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (role <> 'agent' or do_id is not null),
  check (role <> 'master_admin' or do_id is null)
);

create table if not exists public.stages (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order int not null,
  kind text not null check (kind in ('open', 'won', 'lost')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lead_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  mobile text not null check (mobile ~ '^[6-9][0-9]{9}$'),
  area text not null default '',
  occupation text not null default '',
  source text not null default '',
  product text not null default '',
  expected_premium numeric not null default 0 check (expected_premium >= 0),
  actual_premium numeric check (actual_premium is null or actual_premium >= 0),
  stage_id uuid not null references public.stages (id) on delete restrict,
  notes text not null default '',
  next_follow_up date,
  agent_id uuid not null references public.profiles (id) on delete restrict,
  team_do_id uuid not null references public.profiles (id) on delete restrict,
  issued_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (team_do_id, mobile)  -- duplicate mobile blocked per DO team only
);
create index if not exists leads_agent_idx on public.leads (agent_id);
create index if not exists leads_team_idx on public.leads (team_do_id);
create index if not exists leads_stage_idx on public.leads (stage_id);
create index if not exists leads_created_idx on public.leads (created_at);

create table if not exists public.lead_stage_history (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  old_stage_id uuid references public.stages (id),
  new_stage_id uuid not null references public.stages (id),
  changed_by uuid not null references public.profiles (id),
  changed_at timestamptz not null default now()
);
create index if not exists history_lead_idx on public.lead_stage_history (lead_id);

create table if not exists public.lead_activities (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads (id) on delete cascade,
  agent_id uuid not null references public.profiles (id),
  type text not null check (type in ('visit', 'do_meeting', 'note', 'followup')),
  note text not null default '',
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);
create index if not exists activities_lead_idx on public.lead_activities (lead_id);
create index if not exists activities_agent_idx on public.lead_activities (agent_id, created_at);

create table if not exists public.monthly_targets (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.profiles (id) on delete cascade,
  target_month text not null check (target_month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'), -- YYYY-MM, IST
  leads int not null default 0 check (leads >= 0),
  meetings int not null default 0 check (meetings >= 0),
  policies int not null default 0 check (policies >= 0),
  premium numeric not null default 0 check (premium >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (agent_id, target_month)
);

-- ---------- Seed reference data (exact stage journey) ----------
insert into public.stages (id, name, sort_order, kind) values
  ('00000000-0000-4000-8000-000000000101', 'New', 1, 'open'),
  ('00000000-0000-4000-8000-000000000102', 'Contacted', 2, 'open'),
  ('00000000-0000-4000-8000-000000000103', 'Met', 3, 'open'),
  ('00000000-0000-4000-8000-000000000104', 'Canvassing', 4, 'open'),
  ('00000000-0000-4000-8000-000000000105', 'DO Meeting', 5, 'open'),
  ('00000000-0000-4000-8000-000000000106', 'Proposal Submitted', 6, 'open'),
  ('00000000-0000-4000-8000-000000000107', 'Policy Issued', 7, 'won'),
  ('00000000-0000-4000-8000-000000000108', 'Lost', 8, 'lost')
on conflict (id) do nothing;

insert into public.products (name) values
  ('Term Plan'), ('Endowment Plan'), ('Money Back Plan'),
  ('Pension Plan'), ('Child Plan'), ('ULIP')
on conflict (name) do nothing;

insert into public.lead_sources (name) values
  ('Referral'), ('Walk-in'), ('Camp'),
  ('Existing Customer'), ('Social Media'), ('Cold Visit')
on conflict (name) do nothing;

-- ---------- Helpers (SECURITY DEFINER so policies do not recurse) ----------
create or replace function public.my_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and active
$$;

create or replace function public.my_do_id()
returns uuid language sql stable security definer set search_path = public as $$
  select do_id from public.profiles where id = auth.uid() and active
$$;

create or replace function public.is_master()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.my_role() = 'master_admin', false)
$$;

-- Master: everyone. DO: self + own agents. Agent: self only.
-- A deactivated profile has my_role() = null, so every policy denies it.
create or replace function public.can_see_agent(target uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select case
    when public.my_role() is null then false
    when public.my_role() = 'master_admin' then true
    when target = auth.uid() then true
    when public.my_role() = 'do' then exists (
      select 1 from public.profiles p where p.id = target and p.role = 'agent' and p.do_id = auth.uid()
    )
    else false
  end
$$;

create or replace function public.can_see_lead(target_lead uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.leads l where l.id = target_lead and public.can_see_agent(l.agent_id)
  )
$$;

-- Keep issued_at consistent with stage kind, whatever the client sends:
-- entering Policy Issued stamps it, leaving clears it (counts decrease).
-- Also require actual premium for issued policies at the database level.
create or replace function public.leads_before_write()
returns trigger language plpgsql security definer set search_path = public as $$
declare k text;
begin
  select kind into k from public.stages where id = new.stage_id;
  if k = 'won' then
    if new.actual_premium is null then
      raise exception 'Actual annual premium is required when a policy is issued.';
    end if;
    if tg_op = 'INSERT' or old.stage_id is distinct from new.stage_id then
      new.issued_at := coalesce(new.issued_at, now());
    end if;
  else
    new.issued_at := null;
  end if;
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists leads_before_write on public.leads;
create trigger leads_before_write before insert or update on public.leads
  for each row execute function public.leads_before_write();

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.stages enable row level security;
alter table public.products enable row level security;
alter table public.lead_sources enable row level security;
alter table public.leads enable row level security;
alter table public.lead_stage_history enable row level security;
alter table public.lead_activities enable row level security;
alter table public.monthly_targets enable row level security;

-- profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated using (
  id = auth.uid() or public.is_master()
  or (public.my_role() = 'do' and role = 'agent' and do_id = auth.uid())
  or (public.my_role() = 'agent' and (role = 'master_admin' or id = public.my_do_id()))
);
drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles for insert to authenticated with check (
  public.is_master()
  or (public.my_role() = 'do' and role = 'agent' and do_id = auth.uid())
);
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (public.is_master() or (public.my_role() = 'do' and role = 'agent' and do_id = auth.uid()))
  with check (public.is_master() or (public.my_role() = 'do' and role = 'agent' and do_id = auth.uid()));
drop policy if exists profiles_delete on public.profiles;
create policy profiles_delete on public.profiles for delete to authenticated using (public.is_master());

-- reference data: readable by any active user, writable by Master Admin only
do $$
declare t text;
begin
  foreach t in array array['stages', 'products', 'lead_sources'] loop
    execute format('drop policy if exists %I_select on public.%I', t, t);
    execute format('create policy %I_select on public.%I for select to authenticated using (public.my_role() is not null)', t, t);
    execute format('drop policy if exists %I_write on public.%I', t, t);
    execute format('create policy %I_write on public.%I for all to authenticated using (public.is_master()) with check (public.is_master())', t, t);
  end loop;
end $$;

-- leads: the data-isolation core. Direct API/URL access outside scope returns nothing.
drop policy if exists leads_select on public.leads;
create policy leads_select on public.leads for select to authenticated
  using (public.can_see_agent(agent_id));
drop policy if exists leads_insert on public.leads;
create policy leads_insert on public.leads for insert to authenticated
  with check (public.can_see_agent(agent_id) and (public.my_role() <> 'agent' or agent_id = auth.uid()));
drop policy if exists leads_update on public.leads;
create policy leads_update on public.leads for update to authenticated
  using (public.can_see_agent(agent_id))
  with check (public.can_see_agent(agent_id) and (public.my_role() <> 'agent' or agent_id = auth.uid()));
drop policy if exists leads_delete on public.leads;
create policy leads_delete on public.leads for delete to authenticated
  using (public.can_see_agent(agent_id) and (public.my_role() <> 'agent' or agent_id = auth.uid()));

-- history + activities follow lead visibility; history is append-only (no update/delete policy)
drop policy if exists history_select on public.lead_stage_history;
create policy history_select on public.lead_stage_history for select to authenticated
  using (public.can_see_lead(lead_id));
drop policy if exists history_insert on public.lead_stage_history;
create policy history_insert on public.lead_stage_history for insert to authenticated
  with check (public.can_see_lead(lead_id) and changed_by = auth.uid());

drop policy if exists activities_select on public.lead_activities;
create policy activities_select on public.lead_activities for select to authenticated
  using (public.can_see_lead(lead_id));
drop policy if exists activities_insert on public.lead_activities;
create policy activities_insert on public.lead_activities for insert to authenticated
  with check (public.can_see_lead(lead_id) and created_by = auth.uid());

-- targets: visible in scope; set by master (anyone) or DO (own agents); agents read-only
drop policy if exists targets_select on public.monthly_targets;
create policy targets_select on public.monthly_targets for select to authenticated
  using (public.can_see_agent(agent_id));
drop policy if exists targets_write on public.monthly_targets;
create policy targets_write on public.monthly_targets for all to authenticated
  using (public.my_role() in ('master_admin', 'do') and public.can_see_agent(agent_id))
  with check (public.my_role() in ('master_admin', 'do') and public.can_see_agent(agent_id));

-- ---------- First Master Admin (secure provisioning) ----------
-- 1. Supabase Dashboard -> Authentication -> Users -> Add user
--    (owner email + strong password, tick Auto Confirm User).
-- 2. Copy that user's UUID, then run in SQL Editor:
--
-- insert into public.profiles (id, name, email, role, do_id)
-- values ('<AUTH_USER_UUID>', 'Master Admin (Owner)', 'owner@example.com', 'master_admin', null);
--
-- 3. Disable public sign-up: Authentication -> Providers -> Email ->
--    turn OFF "Allow new users to sign up". Users are only created by admins.
-- 4. Log in to the app as Master Admin; create DOs/agents from the Team page
--    (create each person's Auth user first, then paste their UUID — see README).
-- Dummy demo data for a live project: see supabase/seed.sql.
