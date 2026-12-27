import { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import type { Meeting } from '../types';
import type { MeetingOutcomeInput } from '../services/meetings';
import { formatInr } from '../utils/logic';
import { meetingAchievement, validateOutcomeInput } from '../utils/meetings';
import { ErrorMessage, btnPrimary, btnSecondary, inputCls, labelCls } from './ui';

export default function MeetingOutcomeModal({
  meeting,
  onSubmit,
  onCancel,
}: {
  meeting: Meeting;
  onSubmit: (input: MeetingOutcomeInput) => void;
  onCancel: () => void;
}) {
  const [actualAchievement, setActualAchievement] = useState(
    meeting.actualAchievement !== null ? String(meeting.actualAchievement) : '',
  );
  const [performanceObservations, setPerformanceObservations] = useState(meeting.performanceObservations);
  const [discussionSummary, setDiscussionSummary] = useState(meeting.discussionSummary);
  const [challenges, setChallenges] = useState(meeting.challenges);
  const [actionItems, setActionItems] = useState(meeting.actionItems);
  const [nextFollowupDate, setNextFollowupDate] = useState(meeting.nextFollowupDate ?? '');
  const [remarks, setRemarks] = useState(meeting.remarks);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');

  const parsedActual = actualAchievement === '' ? null : Number(actualAchievement);
  const preview = meetingAchievement({
    targetAmount: meeting.targetAmount,
    expectedAchievement: meeting.expectedAchievement,
    actualAchievement: parsedActual !== null && Number.isFinite(parsedActual) && parsedActual >= 0 ? parsedActual : null,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const validation = validateOutcomeInput({ actualAchievement, nextFollowupDate });
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setErrors({});
    try {
      onSubmit({
        actualAchievement: Number(actualAchievement),
        performanceObservations,
        discussionSummary,
        challenges,
        actionItems,
        nextFollowupDate: nextFollowupDate || null,
        remarks,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save meeting outcome.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4" role="dialog" aria-modal="true" aria-label="Record meeting outcome">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Record Meeting Outcome</h2>
              <p className="text-xs text-slate-500">{meeting.meetingTitle} · Marks status as Completed</p>
            </div>
          </div>
          <button type="button" onClick={onCancel} aria-label="Close" className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          {formError && <ErrorMessage message={formError} />}

          {/* Live target vs actual calculation */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{preview.basisLabel}</p>
                <p className="mt-0.5 font-bold tabular-nums text-slate-900">{formatInr(preview.basisAmount)}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Actual Achieved</p>
                <p className="mt-0.5 font-bold tabular-nums text-emerald-800">
                  {preview.actual !== null ? formatInr(preview.actual) : '—'}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Difference</p>
                <p className={`mt-0.5 font-bold tabular-nums ${preview.difference === null ? 'text-slate-500' : preview.difference >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                  {preview.difference === null ? '—' : `${preview.difference >= 0 ? '+' : '-'}${formatInr(Math.abs(preview.difference))}`}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Achievement %</p>
                <p className="mt-0.5 font-bold tabular-nums text-emerald-900">
                  {preview.percent !== null ? `${preview.percent}%` : '—'}
                </p>
              </div>
            </div>
            {preview.percent !== null && (
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all"
                  style={{ width: `${Math.min(preview.percent, 100)}%` }}
                />
              </div>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls} htmlFor="outcome-actual">Actual Target Achieved (₹) *</label>
              <input
                id="outcome-actual"
                type="number"
                min={0}
                step="any"
                className={inputCls}
                value={actualAchievement}
                onChange={(e) => setActualAchievement(e.target.value)}
                placeholder="e.g. 400000"
              />
              {errors.actualAchievement && <p className="mt-1 text-xs text-red-600">{errors.actualAchievement}</p>}
            </div>

            <div>
              <label className={labelCls} htmlFor="outcome-followup">Next Follow-up Date</label>
              <input
                id="outcome-followup"
                type="date"
                className={inputCls}
                value={nextFollowupDate}
                onChange={(e) => setNextFollowupDate(e.target.value)}
              />
              {errors.nextFollowupDate && <p className="mt-1 text-xs text-red-600">{errors.nextFollowupDate}</p>}
            </div>

            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="outcome-observations">Performance Observations</label>
              <textarea id="outcome-observations" rows={2} className={inputCls} value={performanceObservations} onChange={(e) => setPerformanceObservations(e.target.value)} placeholder="Key performance strengths and gaps observed..." />
            </div>

            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="outcome-summary">Discussion Summary</label>
              <textarea id="outcome-summary" rows={2} className={inputCls} value={discussionSummary} onChange={(e) => setDiscussionSummary(e.target.value)} placeholder="Summary of points discussed during the meeting..." />
            </div>

            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="outcome-challenges">Challenges Identified</label>
              <textarea id="outcome-challenges" rows={2} className={inputCls} value={challenges} onChange={(e) => setChallenges(e.target.value)} placeholder="Roadblocks, pipeline delays, or support needed..." />
            </div>

            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="outcome-actions">Next Action Items</label>
              <textarea id="outcome-actions" rows={2} className={inputCls} value={actionItems} onChange={(e) => setActionItems(e.target.value)} placeholder="Concrete follow-up actions and owners..." />
            </div>

            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="outcome-remarks">Additional Remarks</label>
              <textarea id="outcome-remarks" rows={2} className={inputCls} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Any final notes or remarks..." />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" onClick={onCancel} className={btnSecondary}>Cancel</button>
            <button type="submit" className={btnPrimary}>Save Outcome &amp; Complete</button>
          </div>
        </form>
      </div>
    </div>
  );
}
