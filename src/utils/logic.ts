import type { Db, Lead, Profile, Target } from '../types';

export const IST = 'Asia/Kolkata';

/** Normalize an Indian mobile to 10 digits. Accepts +91 / 91 / 0 prefixes. Null if invalid. */
export function normalizeMobile(raw: string): string | null {
  let d = raw.replace(/[\s\-()]/g, '');
  if (d.startsWith('+91')) d = d.slice(3);
  else if (d.startsWith('91') && d.length === 12) d = d.slice(2);
  else if (d.startsWith('0') && d.length === 11) d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

export function validateLeadInput(input: { name: string; mobile: string; expectedPremium: string | number }): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.name.trim()) errors.name = 'Customer name is required.';
  if (!String(input.mobile).trim()) errors.mobile = 'Mobile number is required.';
  else if (!normalizeMobile(String(input.mobile))) errors.mobile = 'Enter a valid 10-digit Indian mobile number.';
  const premium = Number(input.expectedPremium);
  if (input.expectedPremium === '' || !Number.isFinite(premium) || premium < 0) {
    errors.expectedPremium = 'Expected annual premium must be a non-negative amount.';
  }
  return errors;
}

/** YYYY-MM bucket for a timestamp, in IST regardless of device timezone. */
export function istMonthKey(iso: string | Date): string {
  const date = typeof iso === 'string' ? new Date(iso) : iso;
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: IST, year: 'numeric', month: '2-digit' }).formatToParts(date);
  const y = parts.find((p) => p.type === 'year')?.value ?? '0000';
  const m = parts.find((p) => p.type === 'month')?.value ?? '00';
  return `${y}-${m}`;
}

export function currentIstMonth(now = new Date()): string {
  return istMonthKey(now);
}

/** Achievement % — 1 of 4 = 25. Zero/invalid target = 0, never NaN. */
export function pct(actual: number, target: number): number {
  if (!target || target <= 0 || !Number.isFinite(actual) || !Number.isFinite(target)) return 0;
  return Math.round((actual / target) * 100);
}

/* ---------------- Scope / isolation (demo analogue of Supabase RLS) ---------------- */

/** Ids of users whose leads `user` may see. Master: everyone. DO: self + own agents. Agent: self only. */
export function visibleAgentIds(db: Db, user: Profile): Set<string> {
  if (user.role === 'master_admin') return new Set(db.profiles.map((p) => p.id));
  if (user.role === 'do') {
    return new Set([user.id, ...db.profiles.filter((p) => p.role === 'agent' && p.doId === user.id).map((p) => p.id)]);
  }
  return new Set([user.id]);
}

export function visibleLeads(db: Db, user: Profile): Lead[] {
  const ids = visibleAgentIds(db, user);
  return db.leads.filter((l) => ids.has(l.agentId));
}

/** Lead only if in scope — direct URL/id access outside scope is denied. */
export function getLeadInScope(db: Db, user: Profile, leadId: string): Lead | null {
  const lead = db.leads.find((l) => l.id === leadId);
  if (!lead) return null;
  return visibleAgentIds(db, user).has(lead.agentId) ? lead : null;
}

export function visibleProfiles(db: Db, user: Profile): Profile[] {
  if (user.role === 'master_admin') return db.profiles;
  if (user.role === 'do') return db.profiles.filter((p) => p.id === user.id || (p.role === 'agent' && p.doId === user.id));
  return db.profiles.filter((p) => p.id === user.id || p.id === user.doId || p.role === 'master_admin');
}

/** Agents must never access administrative pages/operations. */
export function canAdminister(user: Profile): boolean {
  return user.role !== 'agent';
}

/** Team (DO) a lead belongs to. Master's own agents -> master's id. */
export function teamDoIdFor(db: Db, agentId: string): string {
  const agent = db.profiles.find((p) => p.id === agentId);
  if (!agent) return agentId;
  if (agent.role === 'agent') return agent.doId ?? agent.id;
  return agent.id;
}

/** Duplicate mobile within the same DO team only; other teams may reuse the number.
 *  Callers must show a generic message — never reveal the other agent's lead. */
export function findDuplicateMobile(db: Db, teamDoId: string, mobile: string, excludeLeadId?: string): Lead | null {
  const norm = normalizeMobile(mobile);
  if (!norm) return null;
  return db.leads.find((l) => l.teamDoId === teamDoId && l.mobile === norm && l.id !== excludeLeadId) ?? null;
}

export const DUPLICATE_MOBILE_MESSAGE =
  'A lead with this mobile number already exists in your team. Please check with your Development Officer.';

/* ---------------- Stages ---------------- */

export function sortedStages(db: Db) {
  return [...db.stages].filter((s) => s.active).sort((a, b) => a.order - b.order);
}

/** First stage of the journey: New. */
export function firstStage(db: Db) {
  return sortedStages(db)[0];
}

export function stageName(db: Db, stageId: string): string {
  return db.stages.find((s) => s.id === stageId)?.name ?? 'Unknown';
}

/* ---------------- Targets: derived actuals ---------------- */

export interface Actuals { leads: number; meetings: number; policies: number; premium: number }

/**
 * Actuals are derived from records, never stored:
 * - leads: created in the IST month
 * - meetings: logged visits + completed DO meetings in the month
 * - policies/premium: leads currently in Policy Issued whose issuance was in the month,
 *   so moving an issued lead backwards decreases both.
 */
export function actualsFor(db: Db, agentId: string, month: string): Actuals {
  const inMonth = (iso: string | null) => !!iso && istMonthKey(iso) === month;
  const agentLeads = db.leads.filter((l) => l.agentId === agentId);
  const wonIds = new Set(db.stages.filter((s) => s.kind === 'won').map((s) => s.id));
  const issued = agentLeads.filter((l) => wonIds.has(l.stageId) && inMonth(l.issuedAt));
  const meetings = db.activities.filter(
    (a) => a.agentId === agentId && (a.type === 'visit' || a.type === 'do_meeting') && inMonth(a.createdAt),
  ).length;
  return {
    leads: agentLeads.filter((l) => inMonth(l.createdAt)).length,
    meetings,
    policies: issued.length,
    premium: issued.reduce((sum, l) => sum + (l.actualPremium ?? 0), 0),
  };
}

export function targetFor(db: Db, agentId: string, month: string): Target {
  return db.targets.find((t) => t.agentId === agentId && t.month === month)
    ?? { id: '', agentId, month, leads: 0, meetings: 0, policies: 0, premium: 0 };
}

export function formatInr(n: number): string {
  return '₹' + new Intl.NumberFormat('en-IN').format(Number.isFinite(n) ? n : 0);
}

export function uid(): string {
  return crypto.randomUUID();
}
