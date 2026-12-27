import type { Db, Meeting, ParticipantRole, Profile } from '../types';
import { IST, pct, visibleAgentIds } from './logic';

/** Today's YYYY-MM-DD date in IST regardless of device timezone. */
export function currentIstDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const y = parts.find((p) => p.type === 'year')?.value ?? '0000';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function formatMeetingDate(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr || '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export function formatTime12(hhmm: string): string {
  if (!hhmm || !hhmm.includes(':')) return hhmm || '—';
  const [hRaw, mRaw] = hhmm.slice(0, 5).split(':');
  const h = Number(hRaw);
  const m = Number(mRaw);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatTimeRange(startTime: string, endTime: string): string {
  return `${formatTime12(startTime)} – ${formatTime12(endTime)}`;
}

/** Only allow http(s) meeting URLs to be rendered as clickable anchors. */
export function safeMeetingUrl(location: string): string | null {
  const trimmed = location.trim();
  if (!/^https?:\/\/\S+$/i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/* ---------------- Scope & authorization (mirrors Supabase RLS) ---------------- */

export function canManageMeetings(user: Profile): boolean {
  return user.role === 'master_admin' || user.role === 'do';
}

export function visibleMeetings(db: Db, user: Profile): Meeting[] {
  const meetings = db.meetings ?? [];
  if (user.role === 'master_admin') return meetings;
  const agentIds = visibleAgentIds(db, user);
  return meetings.filter(
    (m) => m.participantId === user.id || m.createdBy === user.id || agentIds.has(m.participantId),
  );
}

export function getMeetingInScope(db: Db, user: Profile, meetingId: string): Meeting | null {
  const visible = visibleMeetings(db, user);
  return visible.find((m) => m.id === meetingId) ?? null;
}

export function canEditMeeting(db: Db, user: Profile, meeting: Meeting): boolean {
  if (user.role === 'master_admin') return true;
  if (user.role !== 'do') return false;
  return meeting.createdBy === user.id || visibleAgentIds(db, user).has(meeting.participantId);
}

export function canDeleteMeeting(db: Db, user: Profile, meeting: Meeting): boolean {
  if (user.role === 'master_admin') return true;
  if (user.role !== 'do') return false;
  return meeting.createdBy === user.id && visibleAgentIds(db, user).has(meeting.participantId);
}

/** Existing active profiles selectable for a meeting role within user's scope. */
export function assignableParticipants(db: Db, user: Profile, role: ParticipantRole): Profile[] {
  if (user.role === 'master_admin') {
    return db.profiles.filter((p) => p.active && p.role === role);
  }
  if (user.role === 'do') {
    if (role === 'do') return db.profiles.filter((p) => p.active && p.id === user.id);
    return db.profiles.filter((p) => p.active && p.role === 'agent' && p.doId === user.id);
  }
  return [];
}

/** All profiles in scope eligible to appear in DO/Agent filter dropdown. */
export function filterableParticipants(db: Db, user: Profile, meetings: Meeting[]): Profile[] {
  const usedIds = new Set(meetings.map((m) => m.participantId));
  return db.profiles
    .filter((p) => (p.role === 'do' || p.role === 'agent') && (usedIds.has(p.id) || (p.active && (user.role === 'master_admin' || p.id === user.id || p.doId === user.id))))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/* ---------------- Summary stats & upcoming list ---------------- */

export interface MeetingStats {
  total: number;
  upcoming: number;
  completed: number;
  cancelled: number;
  todayCount: number;
}

export function isUpcomingMeeting(meeting: Meeting, today = currentIstDate()): boolean {
  return (meeting.meetingStatus === 'scheduled' || meeting.meetingStatus === 'rescheduled') && meeting.meetingDate >= today;
}

export function meetingStats(meetings: Meeting[], today = currentIstDate()): MeetingStats {
  return {
    total: meetings.length,
    upcoming: meetings.filter((m) => isUpcomingMeeting(m, today)).length,
    completed: meetings.filter((m) => m.meetingStatus === 'completed').length,
    cancelled: meetings.filter((m) => m.meetingStatus === 'cancelled').length,
    todayCount: meetings.filter((m) => m.meetingDate === today).length,
  };
}

export function upcomingMeetings(meetings: Meeting[], today = currentIstDate()): Meeting[] {
  return meetings
    .filter((m) => isUpcomingMeeting(m, today))
    .sort((a, b) => `${a.meetingDate} ${a.startTime}`.localeCompare(`${b.meetingDate} ${b.startTime}`));
}

/* ---------------- Target vs actual achievement ---------------- */

export interface MeetingAchievement {
  basisLabel: 'Expected Achievement' | 'Target Amount';
  basisAmount: number;
  actual: number | null;
  percent: number | null;
  difference: number | null;
}

/** Achievement % compares actualAchievement against expectedAchievement (or targetAmount if expected is 0).
 *  Never treats expectedAchievement as actual completed business. */
export function meetingAchievement(meeting: Pick<Meeting, 'targetAmount' | 'expectedAchievement' | 'actualAchievement'>): MeetingAchievement {
  const useExpected = meeting.expectedAchievement > 0;
  const basisLabel = useExpected ? 'Expected Achievement' : 'Target Amount';
  const basisAmount = useExpected ? meeting.expectedAchievement : meeting.targetAmount;
  const actual = meeting.actualAchievement;
  if (actual === null || actual === undefined || !Number.isFinite(actual)) {
    return { basisLabel, basisAmount, actual: null, percent: null, difference: null };
  }
  return {
    basisLabel,
    basisAmount,
    actual,
    percent: pct(actual, basisAmount),
    difference: actual - basisAmount,
  };
}

/* ---------------- Validation ---------------- */

export interface MeetingValidationInput {
  meetingTitle: string;
  participantId: string;
  meetingDate: string;
  startTime: string;
  endTime: string;
  targetAmount: string | number;
  expectedAchievement: string | number;
}

export function validateMeetingInput(input: MeetingValidationInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.meetingTitle.trim()) errors.meetingTitle = 'Meeting title is required.';
  if (!input.participantId.trim()) errors.participantId = 'Select a DO or Agent.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.meetingDate)) errors.meetingDate = 'Choose a valid meeting date.';
  if (!/^\d{2}:\d{2}/.test(input.startTime)) errors.startTime = 'Enter a valid start time.';
  if (!/^\d{2}:\d{2}/.test(input.endTime)) errors.endTime = 'Enter a valid end time.';
  if (/^\d{2}:\d{2}/.test(input.startTime) && /^\d{2}:\d{2}/.test(input.endTime) && input.endTime.slice(0, 5) <= input.startTime.slice(0, 5)) {
    errors.endTime = 'End time must be after start time.';
  }
  const target = Number(input.targetAmount);
  if (input.targetAmount === '' || !Number.isFinite(target) || target < 0) {
    errors.targetAmount = 'Target amount must be a non-negative amount.';
  }
  const expected = Number(input.expectedAchievement);
  if (input.expectedAchievement === '' || !Number.isFinite(expected) || expected < 0) {
    errors.expectedAchievement = 'Expected achievement must be a non-negative amount.';
  }
  return errors;
}

export interface MeetingOutcomeValidationInput {
  actualAchievement: string | number;
  nextFollowupDate: string;
}

export function validateOutcomeInput(input: MeetingOutcomeValidationInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const actual = Number(input.actualAchievement);
  if (input.actualAchievement === '' || !Number.isFinite(actual) || actual < 0) {
    errors.actualAchievement = 'Actual achievement must be a non-negative amount.';
  }
  if (input.nextFollowupDate && !/^\d{4}-\d{2}-\d{2}$/.test(input.nextFollowupDate)) {
    errors.nextFollowupDate = 'Enter a valid follow-up date.';
  }
  return errors;
}
