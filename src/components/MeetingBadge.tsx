import type { MeetingStatus } from '../types';
import { MEETING_STATUS_LABEL } from '../types';

const STATUS_STYLE: Record<MeetingStatus, string> = {
  scheduled: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  completed: 'bg-emerald-700 text-white ring-emerald-700',
  cancelled: 'bg-red-50 text-red-700 ring-red-200',
  rescheduled: 'bg-amber-50 text-amber-800 ring-amber-200',
};

export function MeetingStatusBadge({ status }: { status: MeetingStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${STATUS_STYLE[status]}`}>
      {MEETING_STATUS_LABEL[status]}
    </span>
  );
}
