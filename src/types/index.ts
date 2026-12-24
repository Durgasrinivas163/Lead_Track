export type Role = 'master_admin' | 'do' | 'agent';
export type StageKind = 'open' | 'won' | 'lost';
/** visit = logged agent visit; do_meeting = completed DO meeting. Both count as "meetings held". */
export type ActivityType = 'visit' | 'do_meeting' | 'note' | 'followup';

export interface Profile {
  id: string;
  name: string;
  email: string;
  /** Demo mode only. In Supabase mode passwords live in Supabase Auth, never in profiles. */
  password?: string;
  role: Role;
  /** Agent: their DO's id (or Master Admin's id for the master's own agents).
   *  DO: their own id. Master Admin: null. */
  doId: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Stage { id: string; name: string; order: number; kind: StageKind; active: boolean }
export interface RefItem { id: string; name: string; active: boolean }

export interface Lead {
  id: string;
  name: string; // customer name
  mobile: string; // normalized 10-digit Indian mobile
  area: string;
  occupation: string;
  source: string;
  product: string; // product interest
  expectedPremium: number; // expected annual premium
  actualPremium: number | null; // required when Policy Issued
  stageId: string;
  notes: string;
  nextFollowUp: string | null; // ISO date
  agentId: string; // assigned agent
  teamDoId: string; // associated Development Officer (duplicate-mobile scope)
  issuedAt: string | null; // set on entering Policy Issued, cleared on leaving it
  createdAt: string;
  updatedAt: string;
}

export interface StageHistory {
  id: string;
  leadId: string;
  oldStageId: string | null;
  newStageId: string;
  changedBy: string;
  changedAt: string;
}

export interface Activity {
  id: string;
  leadId: string;
  agentId: string;
  type: ActivityType;
  note: string;
  createdBy: string;
  createdAt: string;
}

export interface Target {
  id: string;
  agentId: string;
  month: string; // YYYY-MM in IST
  leads: number;
  meetings: number;
  policies: number;
  premium: number;
}

export interface Db {
  profiles: Profile[];
  stages: Stage[];
  products: RefItem[];
  sources: RefItem[];
  leads: Lead[];
  history: StageHistory[];
  activities: Activity[];
  targets: Target[];
}

export const ROLE_LABEL: Record<Role, string> = {
  master_admin: 'Master Admin',
  do: 'Development Officer',
  agent: 'Agent',
};
