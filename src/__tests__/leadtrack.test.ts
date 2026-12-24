import { describe, expect, it } from 'vitest';
import { seedDb } from '../lib/seed';
import { addActivity, addLead, addProfile, changeStage, upsertTarget } from '../services/actions';
import {
  actualsFor, canAdminister, currentIstMonth, getLeadInScope, istMonthKey,
  normalizeMobile, pct, targetFor, validateLeadInput, visibleLeads,
} from '../utils/logic';

const db = () => seedDb(new Date('2026-12-15T10:00:00+05:30'));
const user = (d: ReturnType<typeof db>, id: string) => d.profiles.find((p) => p.id === id)!;
const MONTH = '2026-12';

describe('roles & isolation (scenarios 1,4,5,6,7,8)', () => {
  it('DO-A cannot see DO-B leads and vice versa', () => {
    const d = db();
    const aLeads = visibleLeads(d, user(d, 'u-doa'));
    const bLeads = visibleLeads(d, user(d, 'u-dob'));
    expect(aLeads.length).toBe(6);
    expect(bLeads.length).toBe(3);
    expect(aLeads.every((l) => l.teamDoId === 'u-doa')).toBe(true);
    expect(bLeads.every((l) => l.teamDoId === 'u-dob')).toBe(true);
  });

  it('direct id access to another DO team lead is denied', () => {
    const d = db();
    expect(getLeadInScope(d, user(d, 'u-doa'), 'l-7')).toBeNull(); // DO-B lead
    expect(getLeadInScope(d, user(d, 'u-doa'), 'l-1')?.id).toBe('l-1');
  });

  it('agent cannot access another agent leads', () => {
    const d = db();
    expect(visibleLeads(d, user(d, 'u-a1')).every((l) => l.agentId === 'u-a1')).toBe(true);
    expect(getLeadInScope(d, user(d, 'u-a1'), 'l-4')).toBeNull(); // A2's lead
  });

  it('agent cannot administer or create users; DO creates only own agents', () => {
    const d = db();
    expect(canAdminister(user(d, 'u-a1'))).toBe(false);
    expect(canAdminister(user(d, 'u-doa'))).toBe(true);
    expect(() => addProfile(d, user(d, 'u-a1'), { name: 'X', email: 'x@x.demo', role: 'agent', doId: 'u-doa' })).toThrow();
    expect(() => addProfile(d, user(d, 'u-doa'), { name: 'X', email: 'x@x.demo', role: 'agent', doId: 'u-dob' })).toThrow();
    const next = addProfile(d, user(d, 'u-doa'), { name: 'New Agent', email: 'new@x.demo', role: 'agent', doId: 'u-doa' });
    expect(next.profiles.some((p) => p.email === 'new@x.demo' && p.doId === 'u-doa')).toBe(true);
  });

  it('master admin sees all leads', () => {
    const d = db();
    expect(visibleLeads(d, user(d, 'u-master')).length).toBe(d.leads.length);
  });
});

describe('lead validation & creation (scenarios 9,10,11)', () => {
  it('new lead starts in New stage with a history record', () => {
    const d = db();
    const next = addLead(d, user(d, 'u-a1'), {
      name: 'Test Customer', mobile: '9000000001', area: 'A', occupation: 'B',
      source: 'Referral', product: 'Term Plan', expectedPremium: 10000, notes: '', nextFollowUp: null, agentId: 'u-a1',
    });
    const lead = next.leads.find((l) => l.mobile === '9000000001')!;
    expect(lead.stageId).toBe('s-new');
    expect(next.history.some((h) => h.leadId === lead.id && h.newStageId === 's-new' && h.oldStageId === null)).toBe(true);
  });

  it('missing name, invalid mobile and negative premium produce clear errors', () => {
    const errors = validateLeadInput({ name: ' ', mobile: '12345', expectedPremium: -5 });
    expect(errors.name).toMatch(/required/i);
    expect(errors.mobile).toMatch(/valid/i);
    expect(errors.expectedPremium).toMatch(/non-negative/i);
    expect(normalizeMobile('+91 98765 43210')).toBe('9876543210');
    expect(normalizeMobile('1234567890')).toBeNull();
  });

  it('duplicate mobile within same DO team is rejected, allowed across teams', () => {
    const d = db();
    const base = { name: 'Dup', mobile: '9876543210', area: '', occupation: '', source: 'Referral', product: 'Term Plan', expectedPremium: 1, notes: '', nextFollowUp: null };
    // 9876543210 already belongs to A1 (DO-A team); A2 is same team -> blocked, generic message
    expect(() => addLead(d, user(d, 'u-a2'), { ...base, agentId: 'u-a2' })).toThrow(/already exists in your team/i);
    // B1 is DO-B team -> allowed
    const next = addLead(d, user(d, 'u-b1'), { ...base, agentId: 'u-b1' });
    expect(next.leads.filter((l) => l.mobile === '9876543210').length).toBe(2);
  });
});

describe('stages, history & targets (scenarios 12,13,14,15)', () => {
  it('stage change creates history with previous, new, user, timestamp', () => {
    const d = db();
    const next = changeStage(d, user(d, 'u-a1'), 'l-3', 's-canvassing');
    const h = next.history[next.history.length - 1];
    expect(h).toMatchObject({ leadId: 'l-3', oldStageId: 's-met', newStageId: 's-canvassing', changedBy: 'u-a1' });
    expect(h.changedAt).toBeTruthy();
    // history is append-only: earlier records unchanged
    expect(next.history.length).toBe(d.history.length + 1);
  });

  it('Policy Issued requires actual premium', () => {
    const d = db();
    expect(() => changeStage(d, user(d, 'u-a1'), 'l-2', 's-issued', null)).toThrow(/actual annual premium/i);
    const next = changeStage(d, user(d, 'u-a1'), 'l-2', 's-issued', 23000);
    expect(next.leads.find((l) => l.id === 'l-2')?.actualPremium).toBe(23000);
  });

  it('target of 4 policies with 1 issued displays 25%', () => {
    const d = db();
    expect(targetFor(d, 'u-a1', MONTH).policies).toBe(4);
    expect(actualsFor(d, 'u-a1', MONTH).policies).toBe(1);
    expect(pct(1, 4)).toBe(25);
  });

  it('moving an issued policy backwards decreases count and premium', () => {
    const d = db();
    const before = actualsFor(d, 'u-a1', MONTH);
    expect(before).toMatchObject({ policies: 1, premium: 28500 });
    const next = changeStage(d, user(d, 'u-a1'), 'l-1', 's-proposal');
    const after = actualsFor(next, 'u-a1', MONTH);
    expect(after.policies).toBe(0);
    expect(after.premium).toBe(0);
  });

  it('meetings held = logged visits + completed DO meetings', () => {
    const d = db();
    expect(actualsFor(d, 'u-a1', MONTH).meetings).toBe(4); // 3 visits + 1 DO meeting
    const next = addActivity(d, user(d, 'u-a1'), 'l-3', 'visit', 'Another visit');
    expect(actualsFor(next, 'u-a1', currentIstMonth()).meetings).toBeGreaterThanOrEqual(1);
  });

  it('empty data: zero targets give 0%, never NaN', () => {
    const d = db();
    expect(pct(0, 0)).toBe(0);
    expect(pct(5, 0)).toBe(0);
    expect(Number.isNaN(pct(0, 0))).toBe(false);
    const empty = actualsFor(d, 'nobody', MONTH);
    expect(empty).toEqual({ leads: 0, meetings: 0, policies: 0, premium: 0 });
    const withZero = upsertTarget(d, 'u-a1', '2027-01', { leads: 0, meetings: 0, policies: 0, premium: 0 });
    expect(pct(actualsFor(withZero, 'u-a1', '2027-01').policies, targetFor(withZero, 'u-a1', '2027-01').policies)).toBe(0);
  });

  it('IST month boundary: late-night UTC is next month in IST', () => {
    // 2026-12-31 20:00 UTC = 2027-01-01 01:30 IST
    expect(istMonthKey('2026-12-31T20:00:00Z')).toBe('2027-01');
    // 2026-12-31 18:00 UTC = 2026-12-31 23:30 IST
    expect(istMonthKey('2026-12-31T18:00:00Z')).toBe('2026-12');
  });
});
