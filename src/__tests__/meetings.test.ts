import { describe, expect, it } from 'vitest';
import { seedDb } from '../lib/seed';
import {
  cancelMeeting,
  createMeeting,
  deleteMeeting,
  recordMeetingOutcome,
  rescheduleMeeting,
  updateMeeting,
} from '../services/meetings';
import {
  assignableParticipants,
  meetingAchievement,
  meetingStats,
  safeMeetingUrl,
  upcomingMeetings,
  validateMeetingInput,
  visibleMeetings,
} from '../utils/meetings';

const db = () => seedDb(new Date('2026-12-27T10:00:00+05:30'));
const user = (d: ReturnType<typeof db>, id: string) => d.profiles.find((p) => p.id === id)!;

describe('meetings CRUD, permissions & isolation', () => {
  it('starts with no hardcoded sample meetings', () => {
    const d = db();
    expect(d.meetings).toEqual([]);
  });

  it('Master Admin can schedule with DO or Agent; actualAchievement stays null', () => {
    const d = db();
    const next = createMeeting(d, user(d, 'u-master'), {
      meetingTitle: 'Monthly Target Review',
      meetingType: 'monthly_review',
      participantRole: 'do',
      participantId: 'u-doa',
      meetingDate: '2026-12-28',
      startTime: '10:00',
      endTime: '11:00',
      location: 'https://meet.google.com/abc-defg-hij',
      agenda: 'Review Q4 targets',
      targetAmount: 500000,
      expectedAchievement: 500000,
      notes: 'Bring pipeline report',
    });
    expect(next.meetings).toHaveLength(1);
    const m = next.meetings[0];
    expect(m.meetingStatus).toBe('scheduled');
    expect(m.actualAchievement).toBeNull();
    expect(m.expectedAchievement).toBe(500000);
  });

  it('enforces role permissions and team isolation', () => {
    let d = db();
    // Master creates meeting with DO-A and Agent B1
    d = createMeeting(d, user(d, 'u-master'), {
      meetingTitle: 'DO-A Review',
      meetingType: 'target_review',
      participantRole: 'do',
      participantId: 'u-doa',
      meetingDate: '2026-12-28',
      startTime: '09:00',
      endTime: '10:00',
      location: 'Branch Office',
      agenda: '',
      targetAmount: 300000,
      expectedAchievement: 250000,
      notes: '',
    });
    d = createMeeting(d, user(d, 'u-master'), {
      meetingTitle: 'Agent B1 Review',
      meetingType: 'performance_review',
      participantRole: 'agent',
      participantId: 'u-b1',
      meetingDate: '2026-12-28',
      startTime: '11:00',
      endTime: '12:00',
      location: 'Conference Room',
      agenda: '',
      targetAmount: 100000,
      expectedAchievement: 100000,
      notes: '',
    });

    expect(visibleMeetings(d, user(d, 'u-master'))).toHaveLength(2);
    expect(visibleMeetings(d, user(d, 'u-doa')).map((m) => m.meetingTitle)).toEqual(['DO-A Review']);
    expect(visibleMeetings(d, user(d, 'u-b1')).map((m) => m.meetingTitle)).toEqual(['Agent B1 Review']);
    expect(visibleMeetings(d, user(d, 'u-a1'))).toHaveLength(0);

    // Agent cannot schedule
    expect(() =>
      createMeeting(d, user(d, 'u-a1'), {
        meetingTitle: 'Unauthorized',
        meetingType: 'general_meeting',
        participantRole: 'agent',
        participantId: 'u-a1',
        meetingDate: '2026-12-29',
        startTime: '10:00',
        endTime: '11:00',
        location: '',
        agenda: '',
        targetAmount: 0,
        expectedAchievement: 0,
        notes: '',
      }),
    ).toThrow();

    // DO-A cannot schedule with DO-B's agent
    expect(() =>
      createMeeting(d, user(d, 'u-doa'), {
        meetingTitle: 'Cross-team',
        meetingType: 'target_review',
        participantRole: 'agent',
        participantId: 'u-b1',
        meetingDate: '2026-12-29',
        startTime: '10:00',
        endTime: '11:00',
        location: '',
        agenda: '',
        targetAmount: 0,
        expectedAchievement: 0,
        notes: '',
      }),
    ).toThrow();

    expect(assignableParticipants(d, user(d, 'u-doa'), 'agent').map((p) => p.id)).toEqual(['u-a1', 'u-a2']);
  });

  it('validates meeting inputs and end time ordering', () => {
    const errors = validateMeetingInput({
      meetingTitle: '  ',
      participantId: '',
      meetingDate: 'invalid',
      startTime: '11:00',
      endTime: '10:00',
      targetAmount: -10,
      expectedAchievement: -5,
    });
    expect(errors.meetingTitle).toMatch(/required/i);
    expect(errors.participantId).toMatch(/select/i);
    expect(errors.meetingDate).toMatch(/valid/i);
    expect(errors.endTime).toMatch(/after start time/i);
    expect(errors.targetAmount).toMatch(/non-negative/i);
    expect(errors.expectedAchievement).toMatch(/non-negative/i);
  });

  it('supports edit, reschedule, cancel (with reason), and delete', () => {
    let d = createMeeting(db(), user(db(), 'u-master'), {
      meetingTitle: 'Initial Title',
      meetingType: 'business_discussion',
      participantRole: 'agent',
      participantId: 'u-a1',
      meetingDate: '2026-12-27',
      startTime: '10:00',
      endTime: '11:00',
      location: 'Main Hall',
      agenda: 'Pipeline review',
      targetAmount: 200000,
      expectedAchievement: 150000,
      notes: '',
    });
    const id = d.meetings[0].id;

    d = updateMeeting(d, user(d, 'u-master'), id, {
      meetingTitle: 'Updated Title',
      meetingType: 'target_review',
      participantRole: 'agent',
      participantId: 'u-a1',
      meetingDate: '2026-12-27',
      startTime: '10:00',
      endTime: '11:30',
      location: 'Room 2',
      agenda: 'Updated agenda',
      targetAmount: 250000,
      expectedAchievement: 200000,
      notes: 'Updated notes',
    });
    expect(d.meetings[0].meetingTitle).toBe('Updated Title');

    d = rescheduleMeeting(d, user(d, 'u-master'), id, {
      meetingDate: '2026-12-30',
      startTime: '14:00',
      endTime: '15:00',
    });
    expect(d.meetings[0].meetingStatus).toBe('rescheduled');
    expect(d.meetings[0].meetingDate).toBe('2026-12-30');

    expect(() => cancelMeeting(d, user(d, 'u-master'), id, '   ')).toThrow(/reason/i);
    d = cancelMeeting(d, user(d, 'u-master'), id, 'Agent on leave');
    expect(d.meetings[0].meetingStatus).toBe('cancelled');
    expect(d.meetings[0].cancellationReason).toBe('Agent on leave');

    d = deleteMeeting(d, user(d, 'u-master'), id);
    expect(d.meetings).toHaveLength(0);
  });

  it('records outcome and calculates achievement percentage accurately', () => {
    let d = createMeeting(db(), user(db(), 'u-master'), {
      meetingTitle: 'Year-End Review',
      meetingType: 'monthly_review',
      participantRole: 'do',
      participantId: 'u-doa',
      meetingDate: '2026-12-27',
      startTime: '10:00',
      endTime: '11:00',
      location: 'Office',
      agenda: '',
      targetAmount: 500000,
      expectedAchievement: 500000,
      notes: '',
    });
    const id = d.meetings[0].id;

    // Before outcome: actual is null
    expect(meetingAchievement(d.meetings[0]).actual).toBeNull();
    expect(meetingAchievement(d.meetings[0]).percent).toBeNull();

    d = recordMeetingOutcome(d, user(d, 'u-master'), id, {
      actualAchievement: 400000,
      performanceObservations: 'Strong conversion rate',
      discussionSummary: 'Reviewed renewals and proposals',
      challenges: 'Delayed medical approvals',
      actionItems: 'Follow up with underwriting team',
      nextFollowupDate: '2027-01-05',
      remarks: 'On track for next month',
    });

    const m = d.meetings[0];
    expect(m.meetingStatus).toBe('completed');
    const ach = meetingAchievement(m);
    expect(ach.basisAmount).toBe(500000);
    expect(ach.actual).toBe(400000);
    expect(ach.percent).toBe(80);
    expect(ach.difference).toBe(-100000);

    // Completed meeting cannot be rescheduled or cancelled
    expect(() =>
      rescheduleMeeting(d, user(d, 'u-master'), id, {
        meetingDate: '2027-01-02',
        startTime: '10:00',
        endTime: '11:00',
      }),
    ).toThrow(/completed/i);
    expect(() => cancelMeeting(d, user(d, 'u-master'), id, 'reason')).toThrow(/completed/i);

    // Zero expected target gives 0%, never NaN
    const zeroAch = meetingAchievement({ targetAmount: 0, expectedAchievement: 0, actualAchievement: 100 });
    expect(zeroAch.percent).toBe(0);
    expect(Number.isNaN(zeroAch.percent)).toBe(false);
  });

  it('computes summary stats, upcoming list, and safe meeting URLs', () => {
    let d = db();
    d = createMeeting(d, user(d, 'u-master'), {
      meetingTitle: 'Today Meeting',
      meetingType: 'general_meeting',
      participantRole: 'agent',
      participantId: 'u-a1',
      meetingDate: '2026-12-27',
      startTime: '15:00',
      endTime: '16:00',
      location: 'https://meet.google.com/xyz',
      agenda: '',
      targetAmount: 100000,
      expectedAchievement: 100000,
      notes: '',
    });
    d = createMeeting(d, user(d, 'u-master'), {
      meetingTitle: 'Past Completed',
      meetingType: 'target_review',
      participantRole: 'agent',
      participantId: 'u-a2',
      meetingDate: '2026-12-20',
      startTime: '10:00',
      endTime: '11:00',
      location: 'Office',
      agenda: '',
      targetAmount: 100000,
      expectedAchievement: 100000,
      notes: '',
    });
    d = recordMeetingOutcome(d, user(d, 'u-master'), d.meetings[0].id, {
      actualAchievement: 100000,
      performanceObservations: '',
      discussionSummary: '',
      challenges: '',
      actionItems: '',
      nextFollowupDate: null,
      remarks: '',
    });

    const stats = meetingStats(d.meetings, '2026-12-27');
    expect(stats).toEqual({ total: 2, upcoming: 1, completed: 1, cancelled: 0, todayCount: 1 });
    expect(upcomingMeetings(d.meetings, '2026-12-27').map((m) => m.meetingTitle)).toEqual(['Today Meeting']);

    expect(safeMeetingUrl('https://meet.google.com/abc')).toBe('https://meet.google.com/abc');
    expect(safeMeetingUrl('javascript:alert(1)')).toBeNull();
    expect(safeMeetingUrl('Branch Office Room 3')).toBeNull();
  });
});
