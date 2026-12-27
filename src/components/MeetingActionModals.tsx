import { useState } from 'react';
import { CalendarClock, X, XCircle } from 'lucide-react';
import type { Meeting } from '../types';
import type { MeetingRescheduleInput } from '../services/meetings';
import { ErrorMessage, btnPrimary, btnSecondary, inputCls, labelCls } from './ui';

export function RescheduleMeetingModal({
  meeting,
  onSubmit,
  onCancel,
}: {
  meeting: Meeting;
  onSubmit: (input: MeetingRescheduleInput) => void;
  onCancel: () => void;
}) {
  const [meetingDate, setMeetingDate] = useState(meeting.meetingDate);
  const [startTime, setStartTime] = useState(meeting.startTime);
  const [endTime, setEndTime] = useState(meeting.endTime);
  const [location, setLocation] = useState(meeting.location);
  const [notes, setNotes] = useState(meeting.notes);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!meetingDate) {
      setError('Choose a new meeting date.');
      return;
    }
    if (!startTime || !endTime || endTime <= startTime) {
      setError('End time must be after start time.');
      return;
    }
    try {
      onSubmit({ meetingDate, startTime, endTime, location, notes });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reschedule meeting.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true" aria-label="Reschedule meeting">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-amber-600" aria-hidden />
            <h2 className="text-lg font-semibold text-slate-900">Reschedule Meeting</h2>
          </div>
          <button type="button" onClick={onCancel} aria-label="Close" className="rounded p-1 text-slate-400 hover:text-slate-700"><X className="h-5 w-5" /></button>
        </div>
        <p className="mt-1 text-xs text-slate-500">{meeting.meetingTitle}</p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3" noValidate>
          {error && <ErrorMessage message={error} />}
          <div>
            <label className={labelCls} htmlFor="resched-date">New Date *</label>
            <input id="resched-date" type="date" className={inputCls} value={meetingDate} onChange={(e) => setMeetingDate(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls} htmlFor="resched-start">Start Time *</label>
              <input id="resched-start" type="time" className={inputCls} value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
            <div>
              <label className={labelCls} htmlFor="resched-end">End Time *</label>
              <input id="resched-end" type="time" className={inputCls} value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
          </div>
          <div>
            <label className={labelCls} htmlFor="resched-location">Location / Link</label>
            <input id="resched-location" className={inputCls} value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <div>
            <label className={labelCls} htmlFor="resched-notes">Notes</label>
            <textarea id="resched-notes" rows={2} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onCancel} className={btnSecondary}>Cancel</button>
            <button type="submit" className={btnPrimary}>Save Reschedule</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CancelMeetingModal({
  meeting,
  onConfirm,
  onCancel,
}: {
  meeting: Meeting;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState(meeting.cancellationReason);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Please enter a reason for cancelling this meeting.');
      return;
    }
    setError('');
    try {
      onConfirm(reason.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not cancel meeting.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true" aria-label="Cancel meeting">
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <XCircle className="h-5 w-5 text-red-600" aria-hidden />
            <h2 className="text-lg font-semibold text-slate-900">Cancel Meeting?</h2>
          </div>
          <button type="button" onClick={onCancel} aria-label="Close" className="rounded p-1 text-slate-400 hover:text-slate-700"><X className="h-5 w-5" /></button>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          Are you sure you want to cancel <span className="font-semibold text-slate-900">{meeting.meetingTitle}</span>? The status will be updated to Cancelled.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3" noValidate>
          {error && <ErrorMessage message={error} />}
          <div>
            <label className={labelCls} htmlFor="cancel-reason">Cancellation Reason *</label>
            <textarea
              id="cancel-reason"
              rows={3}
              className={inputCls}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain why this meeting is being cancelled..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onCancel} className={btnSecondary}>Keep Meeting</button>
            <button type="submit" className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">
              Confirm Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
