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

export type MeetingType =
  | 'target_review'
  | 'performance_review'
  | 'business_discussion'
  | 'monthly_review'
  | 'general_meeting';

export type MeetingStatus = 'scheduled' | 'completed' | 'cancelled' | 'rescheduled';

export type ParticipantRole = 'do' | 'agent';

export interface Meeting {
  id: string;
  meetingTitle: string;
  meetingType: MeetingType;
  participantId: string;
  participantRole: ParticipantRole;
  meetingDate: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  location: string; // physical location or meeting URL
  agenda: string;
  targetAmount: number;
  expectedAchievement: number;
  actualAchievement: number | null; // only populated once recorded on outcome
  meetingStatus: MeetingStatus;
  notes: string;
  discussionSummary: string;
  performanceObservations: string;
  challenges: string;
  actionItems: string;
  remarks: string;
  nextFollowupDate: string | null; // YYYY-MM-DD
  cancellationReason: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export const MEETING_TYPE_LABEL: Record<MeetingType, string> = {
  target_review: 'Target Review',
  performance_review: 'Performance Review',
  business_discussion: 'Business Discussion',
  monthly_review: 'Monthly Review',
  general_meeting: 'General Meeting',
};

export const MEETING_STATUS_LABEL: Record<MeetingStatus, string> = {
  scheduled: 'Scheduled',
  completed: 'Completed',
  cancelled: 'Cancelled',
  rescheduled: 'Rescheduled',
};

export interface Db {
  profiles: Profile[];
  stages: Stage[];
  products: RefItem[];
  sources: RefItem[];
  leads: Lead[];
  history: StageHistory[];
  activities: Activity[];
  targets: Target[];
  meetings: Meeting[];
}

export const ROLE_LABEL: Record<Role, string> = {
  master_admin: 'Master Admin',
  do: 'Development Officer',
  agent: 'Agent',
};
