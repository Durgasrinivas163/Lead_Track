# LeadTrack — Lead and Target Tracking Portal

A lead, stage-history and monthly-target tracking CRM for LIC agents and their
Development Officers (DOs). Bluconn Internship Program — Round 2 project.

- **Stack:** React + TypeScript (strict) + Vite, Tailwind CSS, Lucide React icons,
  Recharts (leads-by-stage chart), Supabase (PostgreSQL + Auth + Row Level Security),
  Vercel hosting.
- **Dummy data only.** No LIC logo or LIC branding, no LIC system integration,
  no premium calculation, payments, SMS or WhatsApp.
- **Two modes:**
  1. **Demo mode (default, zero setup):** with no Supabase env vars set, the app runs
     instantly with seeded dummy users/data in `localStorage`, so evaluators can log
     in immediately. Demo mode mirrors the same role/isolation rules in code
     (`src/utils/logic.ts`). It is for evaluation only.
  2. **Supabase mode (production):** set `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`
     and the app uses real Supabase Auth and PostgreSQL, with data isolation enforced
     by Row Level Security policies in the database — not just frontend filters.
     There is no fake-auth bypass in this mode and no public sign-up.

## Demo logins (demo mode only)

Password for every demo account: `Demo@123` (click a chip on the login screen).

| Email | Role |
|---|---|
| `master@leadtrack.demo` | Master Admin (owner, sees everything) |
| `doa@leadtrack.demo` | DO-A — agents A1, A2 |
| `dob@leadtrack.demo` | DO-B — agent B1 |
| `a1@leadtrack.demo` | Agent A1 (under DO-A) |
| `a2@leadtrack.demo` | Agent A2 (under DO-A) |
| `b1@leadtrack.demo` | Agent B1 (under DO-B) |

Seed data: 9 leads across both DO teams (including one issued policy), stage
history, visits/DO meetings, and current-month targets (Agent A1: 4 policies
target, 1 issued = 25%). Use **Reset demo data** on the login screen or Settings
to restore the seed.

## 1. Project setup

Requirements: Node.js 18+ and npm. Optionally, a free [Supabase](https://supabase.com)
project and a [Vercel](https://vercel.com) account for production.

```bash
git clone <your-repo-url> leadtrack
cd leadtrack
```

## 2. Dependency installation

```bash
npm install
```

## 3. Environment variable configuration

Demo mode needs **no** environment variables. For Supabase mode:

```bash
cp .env.example .env.local
```

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-publishable-key
```

Use only the **anon / publishable** key. The `service_role` key must never appear
in browser code, env files committed to git, or this repo. `.env*` is gitignored
(except `.env.example`).

## 4. Supabase project configuration

1. Create a project at [supabase.com](https://supabase.com).
2. **Authentication → Providers → Email:** turn **OFF** "Allow new users to sign up"
   (no public registration — users are created only by admins).
3. **Project Settings → API:** copy the Project URL and anon/publishable key into
   `.env.local` (step 3) and later into Vercel.

## 5. Database migration execution

**SQL Editor → New query** → paste the whole of
`supabase/migrations/20261223000001_init.sql` → **Run**.
(With the Supabase CLI instead: `supabase db push`.)

This creates `profiles`, `stages`, `products`, `lead_sources`, `leads`,
`lead_stage_history`, `lead_activities`, `monthly_targets` — UUID primary keys,
foreign keys, check constraints (valid mobile, non-negative premiums/targets),
unique duplicate-mobile-per-team, indexes, created/updated timestamps — seeds the
8 stages / 6 products / 6 sources, enables RLS on every table, and installs the
isolation policies. A trigger requires actual premium for issued policies and
keeps `issued_at` consistent when a lead moves backwards.

## 6. First Master Admin creation

1. **Authentication → Users → Add user:** owner email + strong password, tick
   **Auto Confirm User**.
2. Copy that user's **UUID**, then in the SQL Editor run:

   ```sql
   insert into public.profiles (id, name, email, role, do_id)
   values ('<AUTH_USER_UUID>', 'Master Admin (Owner)', 'owner@example.com', 'master_admin', null);
   ```

3. Log in to the app as the Master Admin. To add DOs/agents in Supabase mode:
   first create the person's Auth user (Authentication → Users, same email,
   auto-confirm), then add them on the app's **Team** page and paste their Auth
   UUID. (A browser-only app cannot create Auth users without exposing the
   service_role key, which must never ship; a production version would add a
   small Edge Function for provisioning.)

## 7. Dummy data setup

- **Demo mode:** automatic — seeded Master/DO-A/DO-B/agents, leads, history,
  activities and targets (see Demo logins above).
- **Supabase mode:** after creating the demo users' Auth accounts + profiles,
  adapt and run `supabase/seed.sql` (replace the UUID placeholders).

## 8. Local development

```bash
npm run dev        # http://localhost:5173
npm test           # Vitest unit tests (15 tests)
npm run build      # tsc (strict) + production build into dist/
npm run preview    # preview the production build
```

## 9. Production deployment (Vercel)

1. Push this folder to a GitHub repository (do not commit `node_modules/`,
   `dist/` or `.env*` — `.gitignore` covers them).
2. [vercel.com](https://vercel.com) → **Add New → Project** → import the repo.
   Vercel auto-detects Vite; `vercel.json` already sets the build command,
   `dist` output and SPA rewrite.
3. For Supabase mode: **Settings → Environment Variables** → add
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. (Skip for demo mode.)
4. **Deploy**, open the URL, and log in. Auth works on the deployed domain
   because Supabase Auth is called directly from the browser with the anon key.

## 10. PWA — installable, works offline, responsive

The production build is a **Progressive Web App** (`vite-plugin-pwa` in
`vite.config.ts`): `dist/manifest.webmanifest` + a Workbox service worker
(`/sw.js`) precache the app shell, so LeadTrack can be **installed** on
Android/desktop (browser install prompt — shown as a small pill in the app)
or iOS (**Share → Add to Home Screen**) and opened offline like a native app.
Supabase API calls are deliberately *not* cached, so data is always fresh
when online; after deploys, `vercel.json` serves `/sw.js` with
`Cache-Control: no-cache` so updates arrive immediately (`registerType:
autoUpdate`). Icons live in `public/icons/`, theme color `#047857`.

Layout is fluid at every width — no dead space beside the sidebar:

- **Desktop (≥768px):** fixed 240px sidebar; the content column is offset by
  exactly that width and centered only within the remaining space.
- **Tablet:** table columns disclose progressively (Area/Follow-up at `lg`,
  Created at `xl`) instead of squeezing/wrapping.
- **Mobile (<768px):** slim top bar + app-style **bottom navigation**
  (safe-area aware), compact lead cards, search + stage filter on one row,
  16px inputs (no iOS focus zoom), `100dvh` and viewport-fit handling.

## How security / RLS isolation works

- Exactly three roles: `master_admin`, `do`, `agent`. One `profiles` table;
  an agent's `do_id` points at their DO (or the Master Admin for the master's
  own agents); a DO's `do_id` is their own id; Master Admin's is null.
- Helper functions `my_role()`, `is_master()`, `can_see_agent(uuid)`,
  `can_see_lead(uuid)` (`SECURITY DEFINER`, so policies don't recurse).
  `my_role()` returns null for a **deactivated** profile, so every policy
  denies a deactivated user even with a live session.
- `leads`: visible/writable only if `can_see_agent(agent_id)` — Master sees all,
  a DO sees self + own agents, an agent sees only self. Direct API or URL access
  (`#/leads/<id>`) outside scope returns nothing / "access denied".
- `lead_stage_history` is append-only (no update/delete policies) and follows
  lead visibility, as do `lead_activities` and `monthly_targets`.
- Targets: readable in scope; writable by Master (anyone) or DO (own agents);
  agents are read-only. Products/sources/stages: readable by active users,
  writable by Master Admin only.
- Duplicate mobile: `unique (team_do_id, mobile)` — blocked within one DO team
  with a generic message that never exposes another agent's lead; allowed
  across teams.
- Passwords are stored only by Supabase Auth (hashed); never in `profiles`,
  never in plaintext in production. Demo-mode passwords are dummy-only.

## Features

- **Leads:** add/view/edit/delete (with confirmation)/search, stage filter,
  table on desktop, cards on mobile (from 360px). Fields: customer name, mobile
  (validated 10-digit Indian mobile, `+91` normalized), area, occupation, source,
  product interest, expected annual premium, stage, notes, next follow-up,
  assigned agent, associated DO, created date. New leads start at **New**.
- **Stages:** New → Contacted → Met → Canvassing → DO Meeting → Proposal
  Submitted → Policy Issued, plus Lost. Every change writes an immutable history
  record (previous, new, changed-by, timestamp). Actual annual premium is
  required for Policy Issued; moving an issued lead backwards decreases the
  issued count and premium contribution.
- **Activities:** record visits, completed DO meetings, notes, follow-up dates.
- **Monthly targets** per agent: leads added, meetings held (logged visits +
  completed DO meetings), policies issued, actual premium — bucketed by
  **IST (Asia/Kolkata)** month. Target vs actual shows target, actual, remaining,
  percentage and progress bars (1 of 4 policies = 25%; zero target = 0%, never NaN).
- **Dashboards:** Master (DOs, active agents, leads, issued, premium, overall
  target performance, leads-by-stage chart), DO (team only: agents, leads,
  by-stage chart, issued, team target vs actual, per-agent performance),
  Agent (my leads, new/contacted/in-progress/issued/lost, upcoming follow-ups,
  my target vs actual).

### Documented decisions

- **Meetings held:** the meeting-request workflow is a later-phase item, so
  completed DO meetings are recorded as a `do_meeting` activity; meetings held =
  visits + completed DO meetings, exactly as defined.
- **DOs/agents tables:** represented as `profiles` rows with `role` + `do_id`
  instead of separate tables — simpler and keeps RLS in one place.
- **Routing:** hash routes (`#/leads/<id>`) so direct links work on any static
  host; scope is checked on the page and enforced by RLS in Supabase mode.
- **Out of scope (per spec):** premium calculation, payments, LIC/SMS/WhatsApp
  integration, AI scoring, chatbot, offline sync, notifications, meeting
  requests, stale detection, CSV export, reassignment, PWA.

## Project structure

```
src/
  components/   Sidebar-free reusable UI: StatCard, StageBadge, ProgressBar,
                ConfirmDialog, LeadForm, LeadTable, TargetVsActual, StageChart
  pages/        Leads, LeadDetail, Targets, Team, Settings
  auth/         LoginPage (no public sign-up)
  master-admin/ MasterDashboard
  development-officer/ DoDashboard
  agent/        AgentDashboard
  layouts/      AppLayout (desktop sidebar, mobile nav) + hash routes
  services/     actions.ts — pure mutations enforcing business rules
  hooks/        useHashRoute
  types/        domain types
  lib/          seed, demo store, Supabase client + load/sync
  utils/        logic.ts — validation, IST months, scoping, target actuals
  __tests__/    Vitest tests
supabase/
  migrations/   schema + RLS + reference-data seed
  seed.sql      optional dummy data for a live project
```

## Tests

```bash
npm test
```

15 tests covering the spec scenarios at logic level: DO-A/DO-B isolation,
direct-id denial, agent-vs-agent isolation, agent admin block, DO creates only
own agents, Master sees all, new lead = New + history, validation errors,
duplicate mobile per team, stage-history records, actual-premium requirement,
1/4 = 25%, issued-backwards decreases counts/premium, meetings definition,
empty data without NaN, and the IST month boundary.

## Known limitations (honest list)

- **Supabase mode is wired but not live-tested** against a real project (no
  Supabase credentials were available while building). Schema/RLS SQL and the
  client load/sync code are complete; the first real run should verify
  cross-team API access (DO-A querying DO-B leads returns nothing) and may need
  small fixes.
- **Creating users in Supabase mode** is two steps (Auth user in the dashboard,
  then Team page with the UUID) — see step 6 for why.
- **Demo mode is single-device:** data lives in that browser's `localStorage`;
  different devices have separate demo data. Reset restores the seed.
- The production JS bundle is ~936 kB (Recharts); Vite prints a chunk-size
  warning. It loads fine; code-splitting is a possible later optimization.
