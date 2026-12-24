import type { ActivityType, Db, Lead, Profile, Role } from '../types';
import { DUPLICATE_MOBILE_MESSAGE, findDuplicateMobile, firstStage, normalizeMobile, teamDoIdFor, uid, validateLeadInput } from '../utils/logic';

/** Pure mutations: (db, ...) -> new db. Throw Error with a user-facing message on rule violations.
 *  In Supabase mode the same rules are also enforced by RLS/constraints in Postgres. */

export interface LeadInput {
  name: string; mobile: string; area: string; occupation: string;
  source: string; product: string; expectedPremium: number;
  notes: string; nextFollowUp: string | null; agentId: string;
}

function assertValidLead(db: Db, input: LeadInput, excludeLeadId?: string) {
  const errors = validateLeadInput(input);
  const first = Object.values(errors)[0];
  if (first) throw new Error(first);
  const teamDoId = teamDoIdFor(db, input.agentId);
  if (findDuplicateMobile(db, teamDoId, input.mobile, excludeLeadId)) {
    throw new Error(DUPLICATE_MOBILE_MESSAGE); // generic: never exposes the other agent's lead
  }
  return teamDoId;
}

/** New lead always enters the first stage: New. History record created. */
export function addLead(db: Db, actor: Profile, input: LeadInput, now = new Date()): Db {
  const teamDoId = assertValidLead(db, input);
  const stage = firstStage(db);
  const lead: Lead = {
    id: uid(), name: input.name.trim(), mobile: normalizeMobile(input.mobile)!,
    area: input.area.trim(), occupation: input.occupation.trim(),
    source: input.source, product: input.product,
    expectedPremium: Number(input.expectedPremium), actualPremium: null,
    stageId: stage.id, notes: input.notes.trim(), nextFollowUp: input.nextFollowUp,
    agentId: input.agentId, teamDoId, issuedAt: null,
    createdAt: now.toISOString(), updatedAt: now.toISOString(),
  };
  return {
    ...db,
    leads: [lead, ...db.leads],
    history: [...db.history, { id: uid(), leadId: lead.id, oldStageId: null, newStageId: stage.id, changedBy: actor.id, changedAt: now.toISOString() }],
  };
}

export function updateLead(db: Db, leadId: string, input: LeadInput): Db {
  const teamDoId = assertValidLead(db, input, leadId);
  return {
    ...db,
    leads: db.leads.map((l) => l.id === leadId ? {
      ...l, name: input.name.trim(), mobile: normalizeMobile(input.mobile)!,
      area: input.area.trim(), occupation: input.occupation.trim(),
      source: input.source, product: input.product,
      expectedPremium: Number(input.expectedPremium),
      notes: input.notes.trim(), nextFollowUp: input.nextFollowUp,
      agentId: input.agentId, teamDoId, updatedAt: new Date().toISOString(),
    } : l),
  };
}

export function deleteLead(db: Db, leadId: string): Db {
  return {
    ...db,
    leads: db.leads.filter((l) => l.id !== leadId),
    history: db.history.filter((h) => h.leadId !== leadId),
    activities: db.activities.filter((a) => a.leadId !== leadId),
  };
}

/** Stage change: immutable history record; actual premium required for Policy Issued;
 *  leaving Policy Issued clears issuedAt so counts/premium decrease. */
export function changeStage(db: Db, actor: Profile, leadId: string, newStageId: string, actualPremium?: number | null, now = new Date()): Db {
  const lead = db.leads.find((l) => l.id === leadId);
  if (!lead) throw new Error('Lead not found.');
  const stage = db.stages.find((s) => s.id === newStageId);
  if (!stage) throw new Error('Unknown stage.');
  if (lead.stageId === newStageId) return db;
  let premium = lead.actualPremium;
  let issuedAt = lead.issuedAt;
  if (stage.kind === 'won') {
    premium = actualPremium ?? lead.actualPremium;
    if (premium === null || premium === undefined || !Number.isFinite(premium) || premium < 0) {
      throw new Error('Actual annual premium is required when a policy is issued.');
    }
    issuedAt = now.toISOString();
  } else {
    issuedAt = null;
  }
  return {
    ...db,
    leads: db.leads.map((l) => l.id === leadId
      ? { ...l, stageId: newStageId, actualPremium: premium, issuedAt, updatedAt: now.toISOString() } : l),
    history: [...db.history, { id: uid(), leadId, oldStageId: lead.stageId, newStageId, changedBy: actor.id, changedAt: now.toISOString() }],
  };
}

export function addActivity(db: Db, actor: Profile, leadId: string, type: ActivityType, note: string, now = new Date()): Db {
  const lead = db.leads.find((l) => l.id === leadId);
  if (!lead) throw new Error('Lead not found.');
  return {
    ...db,
    activities: [...db.activities, { id: uid(), leadId, agentId: lead.agentId, type, note: note.trim(), createdBy: actor.id, createdAt: now.toISOString() }],
    leads: db.leads.map((l) => l.id === leadId ? { ...l, updatedAt: now.toISOString() } : l),
  };
}

export function setFollowUp(db: Db, actor: Profile, leadId: string, date: string | null): Db {
  const next = { ...db, leads: db.leads.map((l) => l.id === leadId ? { ...l, nextFollowUp: date, updatedAt: new Date().toISOString() } : l) };
  return addActivity(next, actor, leadId, 'followup', date ? `Next follow-up set to ${date}` : 'Next follow-up cleared');
}

export function upsertTarget(db: Db, agentId: string, month: string, values: { leads: number; meetings: number; policies: number; premium: number }): Db {
  for (const v of Object.values(values)) {
    if (!Number.isFinite(v) || v < 0) throw new Error('Targets must be non-negative numbers.');
  }
  const existing = db.targets.find((t) => t.agentId === agentId && t.month === month);
  if (existing) {
    return { ...db, targets: db.targets.map((t) => t.id === existing.id ? { ...t, ...values } : t) };
  }
  return { ...db, targets: [...db.targets, { id: uid(), agentId, month, ...values }] };
}

/** Create a DO/agent. DOs may only create agents in their own team; agents may create nobody. */
export function addProfile(db: Db, actor: Profile, input: { name: string; email: string; password?: string; role: Role; doId: string | null; id?: string }): Db {
  if (actor.role === 'agent') throw new Error('Agents cannot create users.');
  if (actor.role === 'do' && (input.role !== 'agent' || input.doId !== actor.id)) {
    throw new Error('A Development Officer can only create agents in their own team.');
  }
  if (!input.name.trim()) throw new Error('Name is required.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) throw new Error('Enter a valid email address.');
  if (db.profiles.some((p) => p.email.toLowerCase() === input.email.trim().toLowerCase())) {
    throw new Error('A user with this email already exists.');
  }
  const id = input.id?.trim() || uid();
  const now = new Date().toISOString();
  const profile: Profile = {
    id, name: input.name.trim(), email: input.email.trim().toLowerCase(),
    password: input.password, role: input.role,
    doId: input.role === 'do' ? id : input.role === 'master_admin' ? null : input.doId,
    active: true, createdAt: now, updatedAt: now,
  };
  return { ...db, profiles: [...db.profiles, profile] };
}

export function setProfileActive(db: Db, actor: Profile, profileId: string, active: boolean): Db {
  const target = db.profiles.find((p) => p.id === profileId);
  if (!target) throw new Error('User not found.');
  if (actor.role === 'agent') throw new Error('Agents cannot manage users.');
  if (actor.role === 'do' && !(target.role === 'agent' && target.doId === actor.id)) {
    throw new Error('You can only manage agents in your own team.');
  }
  if (!active && target.role === 'do' && db.profiles.some((p) => p.role === 'agent' && p.doId === target.id && p.active)) {
    throw new Error('This Development Officer still has active agents. Move or deactivate them first.');
  }
  return { ...db, profiles: db.profiles.map((p) => p.id === profileId ? { ...p, active, updatedAt: new Date().toISOString() } : p) };
}

export function addRefItem(db: Db, actor: Profile, kind: 'products' | 'sources', name: string): Db {
  if (actor.role !== 'master_admin') throw new Error('Only the Master Admin can manage products and lead sources.');
  if (!name.trim()) throw new Error('Name is required.');
  if (db[kind].some((i) => i.name.toLowerCase() === name.trim().toLowerCase())) throw new Error('That entry already exists.');
  return { ...db, [kind]: [...db[kind], { id: uid(), name: name.trim(), active: true }] };
}

export function toggleRefItem(db: Db, actor: Profile, kind: 'products' | 'sources', id: string): Db {
  if (actor.role !== 'master_admin') throw new Error('Only the Master Admin can manage products and lead sources.');
  return { ...db, [kind]: db[kind].map((i) => i.id === id ? { ...i, active: !i.active } : i) };
}
