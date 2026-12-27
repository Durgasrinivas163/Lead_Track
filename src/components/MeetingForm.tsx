import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, X } from 'lucide-react';
import type { Db, Meeting, MeetingType, ParticipantRole, Profile } from '../types';
import { MEETING_TYPE_LABEL } from '../types';
import type { MeetingFormInput } from '../services/meetings';
import { assignableParticipants, currentIstDate, validateMeetingInput } from '../utils/meetings';
import { ErrorMessage, btnPrimary, btnSecondary, inputCls, labelCls } from './ui';

const MEETING_TYPES = Object.keys(MEETING_TYPE_LABEL) as MeetingType[];

export default function MeetingForm({
  db,
  actor,
  initial,
  onSubmit,
  onCancel,
}: {
  db: Db;
  actor: Profile;
  initial?: Meeting;
  onSubmit: (input: MeetingFormInput) => void;
  onCancel: () => void;
}) {
  const defaultRole: ParticipantRole = initial?.participantRole ?? (actor.role === 'do' ? 'agent' : 'do');
  const [meetingTitle, setMeetingTitle] = useState(initial?.meetingTitle ?? '');
  const [meetingType, setMeetingType] = useState<MeetingType>(initial?.meetingType ?? 'target_review');
  const [participantRole, setParticipantRole] = useState<ParticipantRole>(defaultRole);
  const [participantId, setParticipantId] = useState(initial?.participantId ?? '');
  const [meetingDate, setMeetingDate] = useState(initial?.meetingDate ?? currentIstDate());
  const [startTime, setStartTime] = useState(initial?.startTime ?? '10:00');
  const [endTime, setEndTime] = useState(initial?.endTime ?? '11:00');
  const [location, setLocation] = useState(initial?.location ?? '');
  const [agenda, setAgenda] = useState(initial?.agenda ?? '');
  const [targetAmount, setTargetAmount] = useState(initial ? String(initial.targetAmount) : '0');
  const [expectedAchievement, setExpectedAchievement] = useState(initial ? String(initial.expectedAchievement) : '0');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');

  const participants = useMemo(
    () => assignableParticipants(db, actor, participantRole),
    [db, actor, participantRole],
  );

  // Keep participantId in sync when switching DO / Agent role (avoid invalid stale selection)
  useEffect(() => {
    if (participants.some((p) => p.id === participantId)) return;
    setParticipantId(participants[0]?.id ?? '');
  }, [participants, participantId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const validation = validateMeetingInput({
      meetingTitle,
      participantId,
      meetingDate,
      startTime,
      endTime,
      targetAmount,
      expectedAchievement,
    });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setErrors({});
    try {
      onSubmit({
        meetingTitle,
        meetingType,
        participantRole,
        participantId,
        meetingDate,
        startTime,
        endTime,
        location,
        agenda,
        targetAmount: Number(targetAmount),
        expectedAchievement: Number(expectedAchievement),
        notes,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save meeting.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4" role="dialog" aria-modal="true" aria-label={initial ? 'Edit meeting' : 'Schedule meeting'}>
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CalendarDays className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {initial ? 'Edit Meeting' : 'Schedule New Meeting'}
              </h2>
              <p className="text-xs text-slate-500">
                Plan target discussions with existing Development Officers or Agents.
              </p>
            </div>
          </div>
          <button type="button" onClick={onCancel} aria-label="Close" className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          {formError && <ErrorMessage message={formError} />}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="meeting-title">Meeting Title *</label>
              <input
                id="meeting-title"
                className={inputCls}
                value={meetingTitle}
                onChange={(e) => setMeetingTitle(e.target.value)}
                placeholder="e.g. Monthly Target Review — Q4"
              />
              {errors.meetingTitle && <p className="mt-1 text-xs text-red-600">{errors.meetingTitle}</p>}
            </div>

            <div>
              <label className={labelCls} htmlFor="meeting-type">Meeting Type *</label>
              <select
                id="meeting-type"
                className={inputCls}
                value={meetingType}
                onChange={(e) => setMeetingType(e.target.value as MeetingType)}
              >
                {MEETING_TYPES.map((t) => (
                  <option key={t} value={t}>{MEETING_TYPE_LABEL[t]}</option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelCls} htmlFor="meeting-role">Meeting With *</label>
              <select
                id="meeting-role"
                className={inputCls}
                value={participantRole}
                onChange={(e) => setParticipantRole(e.target.value as ParticipantRole)}
              >
                <option value="do">Development Officer (DO)</option>
                <option value="agent">Agent</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="meeting-participant">
                Select {participantRole === 'do' ? 'Development Officer' : 'Agent'} *
              </label>
              <select
                id="meeting-participant"
                className={inputCls}
                value={participantId}
                onChange={(e) => setParticipantId(e.target.value)}
                disabled={participants.length === 0}
              >
                {participants.length === 0 ? (
                  <option value="">No active {participantRole === 'do' ? 'DOs' : 'agents'} found in your scope</option>
                ) : (
                  participants.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.email})</option>
                  ))
                )}
              </select>
              {errors.participantId && <p className="mt-1 text-xs text-red-600">{errors.participantId}</p>}
            </div>

            <div>
              <label className={labelCls} htmlFor="meeting-date">Meeting Date *</label>
              <input
                id="meeting-date"
                type="date"
                className={inputCls}
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
              />
              {errors.meetingDate && <p className="mt-1 text-xs text-red-600">{errors.meetingDate}</p>}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className={labelCls} htmlFor="meeting-start">Start Time *</label>
                <input
                  id="meeting-start"
                  type="time"
                  className={inputCls}
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
                {errors.startTime && <p className="mt-1 text-xs text-red-600">{errors.startTime}</p>}
              </div>
              <div>
                <label className={labelCls} htmlFor="meeting-end">End Time *</label>
                <input
                  id="meeting-end"
                  type="time"
                  className={inputCls}
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
                {errors.endTime && <p className="mt-1 text-xs text-red-600">{errors.endTime}</p>}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="meeting-location">Location or Meeting Link</label>
              <input
                id="meeting-location"
                className={inputCls}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Branch office room or https://meet.google.com/..."
              />
            </div>

            <div>
              <label className={labelCls} htmlFor="meeting-target">Target Amount (₹)</label>
              <input
                id="meeting-target"
                type="number"
                min={0}
                step="any"
                className={inputCls}
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
              />
              {errors.targetAmount && <p className="mt-1 text-xs text-red-600">{errors.targetAmount}</p>}
            </div>

            <div>
              <label className={labelCls} htmlFor="meeting-expected">Expected Achievement (₹)</label>
              <input
                id="meeting-expected"
                type="number"
                min={0}
                step="any"
                className={inputCls}
                value={expectedAchievement}
                onChange={(e) => setExpectedAchievement(e.target.value)}
              />
              {errors.expectedAchievement && <p className="mt-1 text-xs text-red-600">{errors.expectedAchievement}</p>}
            </div>

            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="meeting-agenda">Meeting Agenda</label>
              <textarea
                id="meeting-agenda"
                rows={3}
                className={inputCls}
                value={agenda}
                onChange={(e) => setAgenda(e.target.value)}
                placeholder="Key topics, target milestones, and review items..."
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="meeting-notes">Additional Notes</label>
              <textarea
                id="meeting-notes"
                rows={2}
                className={inputCls}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Preparation details or reminders..."
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" onClick={onCancel} className={btnSecondary}>Cancel</button>
            <button type="submit" disabled={participants.length === 0} className={btnPrimary}>
              {initial ? 'Save Changes' : 'Schedule Meeting'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
