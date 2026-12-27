import { CalendarClock, CheckCircle2, ExternalLink, Eye, Pencil, Trash2, XCircle } from 'lucide-react';
import type { Db, Meeting, Profile } from '../types';
import { MEETING_TYPE_LABEL } from '../types';
import { canDeleteMeeting, canEditMeeting, formatMeetingDate, formatTimeRange, safeMeetingUrl } from '../utils/meetings';
import { MeetingStatusBadge } from './MeetingBadge';
import { EmptyState } from './ui';

export default function MeetingTable({
  db,
  user,
  meetings,
  onOpen,
  onEdit,
  onOutcome,
  onReschedule,
  onCancel,
  onDelete,
}: {
  db: Db;
  user: Profile;
  meetings: Meeting[];
  onOpen: (meeting: Meeting) => void;
  onEdit: (meeting: Meeting) => void;
  onOutcome: (meeting: Meeting) => void;
  onReschedule: (meeting: Meeting) => void;
  onCancel: (meeting: Meeting) => void;
  onDelete: (meeting: Meeting) => void;
}) {
  if (meetings.length === 0) {
    return (
      <EmptyState
        title="No meetings found"
        hint="Schedule a meeting or adjust your search and filters to see records here."
      />
    );
  }

  const participantName = (id: string) => db.profiles.find((p) => p.id === id)?.name ?? '—';
  const th = 'whitespace-nowrap px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-emerald-900';
  const td = 'whitespace-nowrap px-3 py-2.5 align-middle';
  const actionBtn = 'rounded-lg p-1.5 text-slate-500 transition hover:bg-emerald-50 hover:text-emerald-800';

  const renderLocation = (location: string) => {
    if (!location) return <span className="text-slate-400">—</span>;
    const url = safeMeetingUrl(location);
    if (url) {
      return (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex max-w-[160px] items-center gap-1 truncate text-emerald-700 hover:underline"
        >
          <span className="truncate">Meeting Link</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
        </a>
      );
    }
    return <span className="block max-w-[160px] truncate">{location}</span>;
  };

  return (
    <>
      {/* Mobile cards */}
      <div className="space-y-2 md:hidden">
        {meetings.map((m) => {
          const editable = canEditMeeting(db, user, m);
          const deletable = canDeleteMeeting(db, user, m);
          return (
            <div key={m.id} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
              <button type="button" onClick={() => onOpen(m)} className="w-full text-left">
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 truncate font-semibold text-slate-900">{m.meetingTitle}</p>
                  <MeetingStatusBadge status={m.meetingStatus} />
                </div>
                <p className="mt-1 truncate text-[13px] text-slate-700">
                  {participantName(m.participantId)}{' '}
                  <span className="text-xs text-slate-500">({m.participantRole === 'do' ? 'DO' : 'Agent'})</span>
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {MEETING_TYPE_LABEL[m.meetingType]} · {formatMeetingDate(m.meetingDate)} · {formatTimeRange(m.startTime, m.endTime)}
                </p>
                {m.location && (
                  <div className="mt-0.5 text-xs text-slate-600">{renderLocation(m.location)}</div>
                )}
              </button>
              <div className="mt-2.5 flex items-center justify-end gap-1 border-t border-slate-100 pt-2">
                <button type="button" onClick={() => onOpen(m)} className={actionBtn} title="View details" aria-label="View details">
                  <Eye className="h-4 w-4" />
                </button>
                {editable && m.meetingStatus !== 'cancelled' && (
                  <button type="button" onClick={() => onOutcome(m)} className={actionBtn} title="Record outcome" aria-label="Record outcome">
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                )}
                {editable && (
                  <button type="button" onClick={() => onEdit(m)} className={actionBtn} title="Edit" aria-label="Edit meeting">
                    <Pencil className="h-4 w-4" />
                  </button>
                )}
                {editable && m.meetingStatus !== 'completed' && (
                  <button type="button" onClick={() => onReschedule(m)} className={actionBtn} title="Reschedule" aria-label="Reschedule meeting">
                    <CalendarClock className="h-4 w-4" />
                  </button>
                )}
                {editable && m.meetingStatus !== 'completed' && m.meetingStatus !== 'cancelled' && (
                  <button type="button" onClick={() => onCancel(m)} className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700" title="Cancel meeting" aria-label="Cancel meeting">
                    <XCircle className="h-4 w-4" />
                  </button>
                )}
                {deletable && (
                  <button type="button" onClick={() => onDelete(m)} className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-700" title="Delete meeting" aria-label="Delete meeting">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm md:block">
        <table className="w-full min-w-[820px] text-[13px]">
          <thead className="bg-emerald-50">
            <tr>
              <th scope="col" className={th}>Meeting Title</th>
              <th scope="col" className={th}>DO / Agent Name</th>
              <th scope="col" className={th}>Meeting Type</th>
              <th scope="col" className={th}>Date</th>
              <th scope="col" className={th}>Time</th>
              <th scope="col" className={th}>Location</th>
              <th scope="col" className={th}>Status</th>
              <th scope="col" className={`${th} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {meetings.map((m) => {
              const editable = canEditMeeting(db, user, m);
              const deletable = canDeleteMeeting(db, user, m);
              return (
                <tr key={m.id} onClick={() => onOpen(m)} className="cursor-pointer transition hover:bg-emerald-50/60">
                  <td className={`${td} max-w-[200px] truncate font-medium text-slate-900`}>{m.meetingTitle}</td>
                  <td className={td}>
                    <span className="font-medium text-slate-800">{participantName(m.participantId)}</span>{' '}
                    <span className="text-xs text-slate-500">({m.participantRole === 'do' ? 'DO' : 'Agent'})</span>
                  </td>
                  <td className={td}>{MEETING_TYPE_LABEL[m.meetingType]}</td>
                  <td className={`${td} tabular-nums`}>{formatMeetingDate(m.meetingDate)}</td>
                  <td className={`${td} tabular-nums`}>{formatTimeRange(m.startTime, m.endTime)}</td>
                  <td className={td}>{renderLocation(m.location)}</td>
                  <td className={td}><MeetingStatusBadge status={m.meetingStatus} /></td>
                  <td className={`${td} text-right`} onClick={(e) => e.stopPropagation()}>
                    <div className="inline-flex items-center justify-end gap-0.5">
                      <button type="button" onClick={() => onOpen(m)} className={actionBtn} title="View details" aria-label="View details">
                        <Eye className="h-4 w-4" />
                      </button>
                      {editable && m.meetingStatus !== 'cancelled' && (
                        <button type="button" onClick={() => onOutcome(m)} className={actionBtn} title="Record outcome" aria-label="Record outcome">
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                      )}
                      {editable && (
                        <button type="button" onClick={() => onEdit(m)} className={actionBtn} title="Edit" aria-label="Edit meeting">
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                      {editable && m.meetingStatus !== 'completed' && (
                        <button type="button" onClick={() => onReschedule(m)} className={actionBtn} title="Reschedule" aria-label="Reschedule meeting">
                          <CalendarClock className="h-4 w-4" />
                        </button>
                      )}
                      {editable && m.meetingStatus !== 'completed' && m.meetingStatus !== 'cancelled' && (
                        <button type="button" onClick={() => onCancel(m)} className="rounded-lg p-1.5 text-slate-500 transition hover:bg-red-50 hover:text-red-700" title="Cancel meeting" aria-label="Cancel meeting">
                          <XCircle className="h-4 w-4" />
                        </button>
                      )}
                      {deletable && (
                        <button type="button" onClick={() => onDelete(m)} className="rounded-lg p-1.5 text-slate-500 transition hover:bg-red-50 hover:text-red-700" title="Delete meeting" aria-label="Delete meeting">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
