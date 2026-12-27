import {
  ArrowLeft,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Pencil,
  Trash2,
  UserRound,
  XCircle,
} from 'lucide-react';
import type { Db, Meeting, Profile } from '../types';
import { MEETING_TYPE_LABEL, ROLE_LABEL } from '../types';
import { formatInr } from '../utils/logic';
import {
  canDeleteMeeting,
  canEditMeeting,
  formatMeetingDate,
  formatTimeRange,
  meetingAchievement,
  safeMeetingUrl,
} from '../utils/meetings';
import { MeetingStatusBadge } from './MeetingBadge';
import { btnPrimary, btnSecondary } from './ui';

export default function MeetingDetailView({
  db,
  user,
  meeting,
  onBack,
  onEdit,
  onOutcome,
  onReschedule,
  onCancel,
  onDelete,
}: {
  db: Db;
  user: Profile;
  meeting: Meeting;
  onBack: () => void;
  onEdit: () => void;
  onOutcome: () => void;
  onReschedule: () => void;
  onCancel: () => void;
  onDelete: () => void;
}) {
  const participant = db.profiles.find((p) => p.id === meeting.participantId);
  const creator = db.profiles.find((p) => p.id === meeting.createdBy);
  const editable = canEditMeeting(db, user, meeting);
  const deletable = canDeleteMeeting(db, user, meeting);
  const ach = meetingAchievement(meeting);
  const meetingUrl = safeMeetingUrl(meeting.location);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={onBack} className={btnSecondary}>
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back to Meetings
        </button>
        <div className="flex flex-wrap items-center gap-2">
          {editable && meeting.meetingStatus !== 'cancelled' && (
            <button type="button" onClick={onOutcome} className={btnPrimary}>
              <CheckCircle2 className="h-4 w-4" aria-hidden />
              {meeting.meetingStatus === 'completed' ? 'Update Outcome' : 'Record Outcome'}
            </button>
          )}
          {editable && (
            <button type="button" onClick={onEdit} className={btnSecondary}>
              <Pencil className="h-4 w-4" aria-hidden /> Edit
            </button>
          )}
          {editable && meeting.meetingStatus !== 'completed' && (
            <button type="button" onClick={onReschedule} className={btnSecondary}>
              <CalendarClock className="h-4 w-4" aria-hidden /> Reschedule
            </button>
          )}
          {editable && meeting.meetingStatus !== 'completed' && meeting.meetingStatus !== 'cancelled' && (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
            >
              <XCircle className="h-4 w-4" aria-hidden /> Cancel
            </button>
          )}
          {deletable && (
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" aria-hidden /> Delete
            </button>
          )}
        </div>
      </div>

      {/* Header card */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">{meeting.meetingTitle}</h1>
              <MeetingStatusBadge status={meeting.meetingStatus} />
            </div>
            <p className="mt-1 text-sm text-slate-500">{MEETING_TYPE_LABEL[meeting.meetingType]}</p>
          </div>
          {creator && (
            <p className="text-xs text-slate-500">Scheduled by <span className="font-medium text-slate-700">{creator.name}</span></p>
          )}
        </div>

        <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-start gap-2.5">
            <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Assigned {meeting.participantRole === 'do' ? 'DO' : 'Agent'}</p>
              <p className="text-sm font-medium text-slate-900">{participant?.name ?? '—'}</p>
              <p className="text-xs text-slate-500">{ROLE_LABEL[meeting.participantRole]}</p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Date</p>
              <p className="text-sm font-medium tabular-nums text-slate-900">{formatMeetingDate(meeting.meetingDate)}</p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Time</p>
              <p className="text-sm font-medium tabular-nums text-slate-900">{formatTimeRange(meeting.startTime, meeting.endTime)}</p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Location / Link</p>
              {meetingUrl ? (
                <a href={meetingUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:underline">
                  Open Meeting Link <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </a>
              ) : (
                <p className="break-words text-sm font-medium text-slate-900">{meeting.location || '—'}</p>
              )}
            </div>
          </div>
        </div>

        {meeting.meetingStatus === 'cancelled' && meeting.cancellationReason && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            <span className="font-semibold">Cancellation Reason:</span> {meeting.cancellationReason}
          </div>
        )}
      </section>

      {/* Target & Achievement tracking */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">Target &amp; Achievement Tracking</h2>
          {ach.percent !== null && (
            <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-900">
              {ach.percent}% Achieved
            </span>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Target Amount</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">{formatInr(meeting.targetAmount)}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Expected Achievement</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">{formatInr(meeting.expectedAchievement)}</p>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">Actual Achievement</p>
            <p className="mt-1 text-lg font-bold tabular-nums text-emerald-900">
              {ach.actual !== null ? formatInr(ach.actual) : 'Not recorded yet'}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Variance vs {ach.basisLabel}</p>
            <p className={`mt-1 text-lg font-bold tabular-nums ${ach.difference === null ? 'text-slate-400' : ach.difference >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
              {ach.difference === null
                ? '—'
                : `${ach.difference >= 0 ? '+' : '-'}${formatInr(Math.abs(ach.difference))}`}
            </p>
          </div>
        </div>

        {ach.percent !== null && (
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-xs text-slate-600">
              <span>Achievement progress (Actual vs {ach.basisLabel})</span>
              <span className="font-semibold text-emerald-800">{ach.percent}%</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={ach.percent} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${Math.min(ach.percent, 100)}%` }} />
            </div>
          </div>
        )}
      </section>

      {/* Agenda & Notes */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Meeting Agenda</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{meeting.agenda || 'No agenda added.'}</p>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Meeting Notes</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{meeting.notes || 'No notes added.'}</p>
        </section>
      </div>

      {/* Outcome section */}
      {(meeting.meetingStatus === 'completed' || meeting.discussionSummary || meeting.performanceObservations || meeting.challenges || meeting.actionItems || meeting.remarks || meeting.nextFollowupDate) && (
        <section className="rounded-xl border border-emerald-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">Meeting Outcome</h2>
            {meeting.nextFollowupDate && (
              <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
                Next Follow-up: {formatMeetingDate(meeting.nextFollowupDate)}
              </span>
            )}
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Performance Observations</h3>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{meeting.performanceObservations || '—'}</p>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Discussion Summary</h3>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{meeting.discussionSummary || '—'}</p>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Challenges Identified</h3>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{meeting.challenges || '—'}</p>
            </div>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Next Action Items</h3>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{meeting.actionItems || '—'}</p>
            </div>
            <div className="sm:col-span-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Additional Remarks</h3>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{meeting.remarks || '—'}</p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
