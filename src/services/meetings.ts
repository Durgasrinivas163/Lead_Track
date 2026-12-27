import type { Db, Meeting, MeetingType, ParticipantRole, Profile } from '../types';
import { uid, visibleAgentIds } from '../utils/logic';
import { canDeleteMeeting, canEditMeeting, canManageMeetings, validateMeetingInput, validateOutcomeInput } from '../utils/meetings';

export interface MeetingFormInput {
  meetingTitle: string;
  meetingType: MeetingType;
  participantRole: ParticipantRole;
  participantId: string;
  meetingDate: string;
  startTime: string;
  endTime: string;
  location: string;
  agenda: string;
  targetAmount: number;
  expectedAchievement: number;
  notes: string;
}

export interface MeetingRescheduleInput {
  meetingDate: string;
  startTime: string;
  endTime: string;
  location?: string;
  notes?: string;
}

export interface MeetingOutcomeInput {
  actualAchievement: number;
  performanceObservations: string;
  discussionSummary: string;
  challenges: string;
  actionItems: string;
  nextFollowupDate: string | null;
  remarks: string;
}

function assertValidParticipant(db: Db, actor: Profile, role: ParticipantRole, participantId: string): Profile {
  if (!canManageMeetings(actor)) {
    throw new Error('Only the Master Admin or a Development Officer can schedule or modify meetings.');
  }
  const participant = db.profiles.find((p) => p.id === participantId && p.active);
  if (!participant) throw new Error('Selected DO or Agent was not found.');
  if (participant.role !== role) throw new Error('Selected user does not match the chosen participant role.');
  if (actor.role === 'do' && !visibleAgentIds(db, actor).has(participant.id)) {
    throw new Error('You can only schedule meetings with yourself or agents in your own team.');
  }
  return participant;
}

function assertValidForm(input: MeetingFormInput) {
  const errors = validateMeetingInput(input);
  const first = Object.values(errors)[0];
  if (first) throw new Error(first);
}

export function createMeeting(db: Db, actor: Profile, input: MeetingFormInput, now = new Date()): Db {
  assertValidForm(input);
  const participant = assertValidParticipant(db, actor, input.participantRole, input.participantId);
  const ts = now.toISOString();
  const meeting: Meeting = {
    id: uid(),
    meetingTitle: input.meetingTitle.trim(),
    meetingType: input.meetingType,
    participantId: participant.id,
    participantRole: input.participantRole,
    meetingDate: input.meetingDate,
    startTime: input.startTime.slice(0, 5),
    endTime: input.endTime.slice(0, 5),
    location: input.location.trim(),
    agenda: input.agenda.trim(),
    targetAmount: Number(input.targetAmount),
    expectedAchievement: Number(input.expectedAchievement),
    actualAchievement: null, // strictly populated only when outcome is recorded
    meetingStatus: 'scheduled',
    notes: input.notes.trim(),
    discussionSummary: '',
    performanceObservations: '',
    challenges: '',
    actionItems: '',
    remarks: '',
    nextFollowupDate: null,
    cancellationReason: '',
    createdBy: actor.id,
    createdAt: ts,
    updatedAt: ts,
  };
  return { ...db, meetings: [meeting, ...(db.meetings ?? [])] };
}

export function updateMeeting(db: Db, actor: Profile, meetingId: string, input: MeetingFormInput, now = new Date()): Db {
  const existing = (db.meetings ?? []).find((m) => m.id === meetingId);
  if (!existing) throw new Error('Meeting not found.');
  if (!canEditMeeting(db, actor, existing)) throw new Error('You do not have permission to edit this meeting.');
  assertValidForm(input);
  const participant = assertValidParticipant(db, actor, input.participantRole, input.participantId);
  return {
    ...db,
    meetings: (db.meetings ?? []).map((m) => m.id === meetingId ? {
      ...m,
      meetingTitle: input.meetingTitle.trim(),
      meetingType: input.meetingType,
      participantId: participant.id,
      participantRole: input.participantRole,
      meetingDate: input.meetingDate,
      startTime: input.startTime.slice(0, 5),
      endTime: input.endTime.slice(0, 5),
      location: input.location.trim(),
      agenda: input.agenda.trim(),
      targetAmount: Number(input.targetAmount),
      expectedAchievement: Number(input.expectedAchievement),
      notes: input.notes.trim(),
      updatedAt: now.toISOString(),
    } : m),
  };
}

export function rescheduleMeeting(db: Db, actor: Profile, meetingId: string, input: MeetingRescheduleInput, now = new Date()): Db {
  const existing = (db.meetings ?? []).find((m) => m.id === meetingId);
  if (!existing) throw new Error('Meeting not found.');
  if (!canEditMeeting(db, actor, existing)) throw new Error('You do not have permission to reschedule this meeting.');
  if (existing.meetingStatus === 'completed') throw new Error('Completed meetings cannot be rescheduled.');
  const errors = validateMeetingInput({
    meetingTitle: existing.meetingTitle,
    participantId: existing.participantId,
    meetingDate: input.meetingDate,
    startTime: input.startTime,
    endTime: input.endTime,
    targetAmount: existing.targetAmount,
    expectedAchievement: existing.expectedAchievement,
  });
  const first = Object.values(errors)[0];
  if (first) throw new Error(first);

  return {
    ...db,
    meetings: (db.meetings ?? []).map((m) => m.id === meetingId ? {
      ...m,
      meetingDate: input.meetingDate,
      startTime: input.startTime.slice(0, 5),
      endTime: input.endTime.slice(0, 5),
      location: input.location !== undefined ? input.location.trim() : m.location,
      notes: input.notes !== undefined ? input.notes.trim() : m.notes,
      meetingStatus: 'rescheduled',
      cancellationReason: '',
      updatedAt: now.toISOString(),
    } : m),
  };
}

export function cancelMeeting(db: Db, actor: Profile, meetingId: string, reason: string, now = new Date()): Db {
  const existing = (db.meetings ?? []).find((m) => m.id === meetingId);
  if (!existing) throw new Error('Meeting not found.');
  if (!canEditMeeting(db, actor, existing)) throw new Error('You do not have permission to cancel this meeting.');
  if (existing.meetingStatus === 'completed') throw new Error('Completed meetings cannot be cancelled.');
  const trimmed = reason.trim();
  if (!trimmed) throw new Error('Please provide a reason for cancelling this meeting.');
  return {
    ...db,
    meetings: (db.meetings ?? []).map((m) => m.id === meetingId ? {
      ...m,
      meetingStatus: 'cancelled',
      cancellationReason: trimmed,
      updatedAt: now.toISOString(),
    } : m),
  };
}

export function recordMeetingOutcome(db: Db, actor: Profile, meetingId: string, input: MeetingOutcomeInput, now = new Date()): Db {
  const existing = (db.meetings ?? []).find((m) => m.id === meetingId);
  if (!existing) throw new Error('Meeting not found.');
  if (!canEditMeeting(db, actor, existing)) throw new Error('You do not have permission to record outcomes for this meeting.');
  if (existing.meetingStatus === 'cancelled') throw new Error('Cannot record outcome for a cancelled meeting.');
  const errors = validateOutcomeInput({
    actualAchievement: input.actualAchievement,
    nextFollowupDate: input.nextFollowupDate ?? '',
  });
  const first = Object.values(errors)[0];
  if (first) throw new Error(first);

  return {
    ...db,
    meetings: (db.meetings ?? []).map((m) => m.id === meetingId ? {
      ...m,
      actualAchievement: Number(input.actualAchievement),
      performanceObservations: input.performanceObservations.trim(),
      discussionSummary: input.discussionSummary.trim(),
      challenges: input.challenges.trim(),
      actionItems: input.actionItems.trim(),
      remarks: input.remarks.trim(),
      nextFollowupDate: input.nextFollowupDate || null,
      meetingStatus: 'completed',
      updatedAt: now.toISOString(),
    } : m),
  };
}

export function deleteMeeting(db: Db, actor: Profile, meetingId: string): Db {
  const existing = (db.meetings ?? []).find((m) => m.id === meetingId);
  if (!existing) throw new Error('Meeting not found.');
  if (!canDeleteMeeting(db, actor, existing)) throw new Error('You do not have permission to delete this meeting.');
  return {
    ...db,
    meetings: (db.meetings ?? []).filter((m) => m.id !== meetingId),
  };
}
