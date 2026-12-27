-- LeadTrack — Meetings Management migration (additive only; does not modify existing tables).
-- Run in Supabase SQL Editor after 20261223000001_init.sql, or with: supabase db push

create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  meeting_title text not null check (length(trim(meeting_title)) > 0),
  meeting_type text not null check (meeting_type in (
    'target_review',
    'performance_review',
    'business_discussion',
    'monthly_review',
    'general_meeting'
  )),
  participant_id uuid not null references public.profiles (id) on delete restrict,
  participant_role text not null check (participant_role in ('do', 'agent')),
  meeting_date date not null,
  start_time time not null,
  end_time time not null,
  location text not null default '',
  agenda text not null default '',
  target_amount numeric not null default 0 check (target_amount >= 0),
  expected_achievement numeric not null default 0 check (expected_achievement >= 0),
  actual_achievement numeric check (actual_achievement is null or actual_achievement >= 0),
  meeting_status text not null default 'scheduled' check (meeting_status in (
    'scheduled',
    'completed',
    'cancelled',
    'rescheduled'
  )),
  notes text not null default '',
  discussion_summary text not null default '',
  performance_observations text not null default '',
  challenges text not null default '',
  action_items text not null default '',
  remarks text not null default '',
  next_followup_date date,
  cancellation_reason text not null default '',
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_time > start_time)
);

create index if not exists meetings_date_idx on public.meetings (meeting_date);
create index if not exists meetings_participant_idx on public.meetings (participant_id);
create index if not exists meetings_status_idx on public.meetings (meeting_status);
create index if not exists meetings_created_by_idx on public.meetings (created_by);

-- Keep updated_at current on every write.
create or replace function public.meetings_before_write()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists meetings_before_write on public.meetings;
create trigger meetings_before_write before insert or update on public.meetings
  for each row execute function public.meetings_before_write();

-- ---------- Row Level Security ----------
alter table public.meetings enable row level security;

-- Read: Master Admin sees all; DO sees own meetings and meetings with own agents;
-- Agent sees meetings assigned to them (or created by them).
drop policy if exists meetings_select on public.meetings;
create policy meetings_select on public.meetings for select to authenticated
  using (
    public.my_role() is not null
    and (
      public.is_master()
      or participant_id = auth.uid()
      or created_by = auth.uid()
      or public.can_see_agent(participant_id)
    )
  );

-- Insert: Master Admin can schedule with any DO/agent; DO can schedule within own team.
drop policy if exists meetings_insert on public.meetings;
create policy meetings_insert on public.meetings for insert to authenticated
  with check (
    public.my_role() in ('master_admin', 'do')
    and created_by = auth.uid()
    and public.can_see_agent(participant_id)
  );

-- Update (edit, reschedule, cancel, record outcome): Master Admin or DO in scope.
drop policy if exists meetings_update on public.meetings;
create policy meetings_update on public.meetings for update to authenticated
  using (
    public.my_role() in ('master_admin', 'do')
    and (public.is_master() or created_by = auth.uid() or public.can_see_agent(participant_id))
  )
  with check (
    public.my_role() in ('master_admin', 'do')
    and (public.is_master() or created_by = auth.uid() or public.can_see_agent(participant_id))
  );

-- Delete: Master Admin or the meeting's creator (DO in scope).
drop policy if exists meetings_delete on public.meetings;
create policy meetings_delete on public.meetings for delete to authenticated
  using (
    public.is_master()
    or (public.my_role() = 'do' and created_by = auth.uid() and public.can_see_agent(participant_id))
  );
