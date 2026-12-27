import type { Db, Lead } from '../types';
import { currentIstMonth } from '../utils/logic';

/** Demo-mode seed (dummy data only). Dates are generated in the current IST month
 *  so targets/dashboards always show meaningful numbers. Password for all: Demo@123 */
export function seedDb(now = new Date()): Db {
  const month = currentIstMonth(now);
  const day = (d: number, h = 10) => new Date(`${month}-${String(Math.min(d, 28)).padStart(2, '0')}T${String(h).padStart(2, '0')}:00:00+05:30`).toISOString();
  const ts = day(1);

  const profiles = [
    { id: 'u-master', name: 'Master Admin (Owner)', email: 'master@leadtrack.demo', password: 'Demo@123', role: 'master_admin' as const, doId: null, active: true, createdAt: ts, updatedAt: ts },
    { id: 'u-doa', name: 'DO-A (Anita Rao)', email: 'doa@leadtrack.demo', password: 'Demo@123', role: 'do' as const, doId: 'u-doa', active: true, createdAt: ts, updatedAt: ts },
    { id: 'u-dob', name: 'DO-B (Bharat Kumar)', email: 'dob@leadtrack.demo', password: 'Demo@123', role: 'do' as const, doId: 'u-dob', active: true, createdAt: ts, updatedAt: ts },
    { id: 'u-a1', name: 'Agent A1 (Arun)', email: 'a1@leadtrack.demo', password: 'Demo@123', role: 'agent' as const, doId: 'u-doa', active: true, createdAt: ts, updatedAt: ts },
    { id: 'u-a2', name: 'Agent A2 (Asha)', email: 'a2@leadtrack.demo', password: 'Demo@123', role: 'agent' as const, doId: 'u-doa', active: true, createdAt: ts, updatedAt: ts },
    { id: 'u-b1', name: 'Agent B1 (Bala)', email: 'b1@leadtrack.demo', password: 'Demo@123', role: 'agent' as const, doId: 'u-dob', active: true, createdAt: ts, updatedAt: ts },
  ];

  const stages = [
    { id: 's-new', name: 'New', order: 1, kind: 'open' as const, active: true },
    { id: 's-contacted', name: 'Contacted', order: 2, kind: 'open' as const, active: true },
    { id: 's-met', name: 'Met', order: 3, kind: 'open' as const, active: true },
    { id: 's-canvassing', name: 'Canvassing', order: 4, kind: 'open' as const, active: true },
    { id: 's-do-meeting', name: 'DO Meeting', order: 5, kind: 'open' as const, active: true },
    { id: 's-proposal', name: 'Proposal Submitted', order: 6, kind: 'open' as const, active: true },
    { id: 's-issued', name: 'Policy Issued', order: 7, kind: 'won' as const, active: true },
    { id: 's-lost', name: 'Lost', order: 8, kind: 'lost' as const, active: true },
  ];

  const products = ['Term Plan', 'Endowment Plan', 'Money Back Plan', 'Pension Plan', 'Child Plan', 'ULIP']
    .map((name, i) => ({ id: `p-${i + 1}`, name, active: true }));
  const sources = ['Referral', 'Walk-in', 'Camp', 'Existing Customer', 'Social Media', 'Cold Visit']
    .map((name, i) => ({ id: `src-${i + 1}`, name, active: true }));

  const lead = (partial: Partial<Lead> & Pick<Lead, 'id' | 'name' | 'mobile' | 'agentId' | 'teamDoId' | 'stageId'>): Lead => ({
    area: '', occupation: '', source: 'Referral', product: 'Term Plan',
    expectedPremium: 25000, actualPremium: null, notes: '', nextFollowUp: null,
    issuedAt: null, createdAt: day(2), updatedAt: day(2), ...partial,
  });

  const leads: Lead[] = [
    lead({ id: 'l-1', name: 'Ramesh Gupta', mobile: '9876543210', area: 'Anna Nagar', occupation: 'Shop Owner', source: 'Referral', product: 'Term Plan', expectedPremium: 30000, stageId: 's-issued', actualPremium: 28500, issuedAt: day(6), agentId: 'u-a1', teamDoId: 'u-doa', createdAt: day(2), updatedAt: day(6), notes: 'Policy issued, documents collected.' }),
    lead({ id: 'l-2', name: 'Priya Sharma', mobile: '9812345678', area: 'Velachery', occupation: 'Teacher', source: 'Walk-in', product: 'Child Plan', expectedPremium: 24000, stageId: 's-proposal', agentId: 'u-a1', teamDoId: 'u-doa', createdAt: day(3), nextFollowUp: `${month}-20`, notes: 'Proposal submitted, awaiting medical.' }),
    lead({ id: 'l-3', name: 'Kiran Patel', mobile: '9900011223', area: 'Porur', occupation: 'Engineer', source: 'Social Media', product: 'ULIP', expectedPremium: 60000, stageId: 's-met', agentId: 'u-a1', teamDoId: 'u-doa', createdAt: day(4), nextFollowUp: `${month}-18` }),
    lead({ id: 'l-4', name: 'Divya Nair', mobile: '9742012345', area: 'Adyar', occupation: 'Doctor', source: 'Existing Customer', product: 'Pension Plan', expectedPremium: 50000, stageId: 's-new', agentId: 'u-a2', teamDoId: 'u-doa', createdAt: day(5) }),
    lead({ id: 'l-5', name: 'Mohan Das', mobile: '9654321098', area: 'Tambaram', occupation: 'Driver', source: 'Camp', product: 'Money Back Plan', expectedPremium: 18000, stageId: 's-contacted', agentId: 'u-a2', teamDoId: 'u-doa', createdAt: day(5), nextFollowUp: `${month}-19` }),
    lead({ id: 'l-6', name: 'Suresh Yadav', mobile: '9822012345', area: 'Guindy', occupation: 'Clerk', source: 'Cold Visit', product: 'Endowment Plan', expectedPremium: 20000, stageId: 's-lost', agentId: 'u-a2', teamDoId: 'u-doa', createdAt: day(2), notes: 'Chose another insurer.' }),
    lead({ id: 'l-7', name: 'Anil Verma', mobile: '9933012345', area: 'Mylapore', occupation: 'Banker', source: 'Referral', product: 'Term Plan', expectedPremium: 35000, stageId: 's-do-meeting', agentId: 'u-b1', teamDoId: 'u-dob', createdAt: day(3), nextFollowUp: `${month}-21` }),
    lead({ id: 'l-8', name: 'Reena Thomas', mobile: '9847012345', area: 'Kotturpuram', occupation: 'Nurse', source: 'Walk-in', product: 'Endowment Plan', expectedPremium: 22000, stageId: 's-canvassing', agentId: 'u-b1', teamDoId: 'u-dob', createdAt: day(4) }),
    lead({ id: 'l-9', name: 'Vijay Singh', mobile: '9811012345', area: 'Perungudi', occupation: 'Manager', source: 'Referral', product: 'Pension Plan', expectedPremium: 45000, stageId: 's-new', agentId: 'u-b1', teamDoId: 'u-dob', createdAt: day(6) }),
  ];

  const history = leads.map((l, i) => ({
    id: `h-${i + 1}`, leadId: l.id, oldStageId: null, newStageId: l.stageId,
    changedBy: l.agentId, changedAt: l.createdAt,
  }));

  const activities = [
    { id: 'act-1', leadId: 'l-1', agentId: 'u-a1', type: 'visit' as const, note: 'Home visit, explained term plan.', createdBy: 'u-a1', createdAt: day(3) },
    { id: 'act-2', leadId: 'l-1', agentId: 'u-a1', type: 'do_meeting' as const, note: 'DO meeting completed, proposal approved.', createdBy: 'u-doa', createdAt: day(5) },
    { id: 'act-3', leadId: 'l-2', agentId: 'u-a1', type: 'visit' as const, note: 'Visited school, collected documents.', createdBy: 'u-a1', createdAt: day(4) },
    { id: 'act-4', leadId: 'l-3', agentId: 'u-a1', type: 'visit' as const, note: 'First meeting at office.', createdBy: 'u-a1', createdAt: day(4) },
    { id: 'act-5', leadId: 'l-5', agentId: 'u-a2', type: 'visit' as const, note: 'Met at camp follow-up.', createdBy: 'u-a2', createdAt: day(6) },
    { id: 'act-6', leadId: 'l-7', agentId: 'u-b1', type: 'visit' as const, note: 'Branch visit with customer.', createdBy: 'u-b1', createdAt: day(5) },
  ];

  const targets = [
    { id: 't-a1', agentId: 'u-a1', month, leads: 10, meetings: 8, policies: 4, premium: 100000 },
    { id: 't-a2', agentId: 'u-a2', month, leads: 8, meetings: 6, policies: 2, premium: 50000 },
    { id: 't-b1', agentId: 'u-b1', month, leads: 8, meetings: 6, policies: 3, premium: 75000 },
  ];

  return { profiles, stages, products, sources, leads, history, activities, targets, meetings: [] };
}
