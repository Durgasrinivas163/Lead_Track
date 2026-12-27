import { useMemo, useState } from 'react';
import {
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  CalendarX2,
  Clock,
  ExternalLink,
  MapPin,
  Plus,
  Search,
  X,
} from 'lucide-react';
import type { Db, Meeting, MeetingStatus, MeetingType, Profile } from '../types';
import { MEETING_STATUS_LABEL, MEETING_TYPE_LABEL } from '../types';
import MeetingForm from '../components/MeetingForm';
import MeetingTable from '../components/MeetingTable';
import MeetingDetailView from '../components/MeetingDetailView';
import MeetingOutcomeModal from '../components/MeetingOutcomeModal';
import { CancelMeetingModal, RescheduleMeetingModal } from '../components/MeetingActionModals';
import { MeetingStatusBadge } from '../components/MeetingBadge';
import { ConfirmDialog, EmptyState, StatCard, btnPrimary, btnSecondary, inputCls } from '../components/ui';
import {
  cancelMeeting,
  createMeeting,
  deleteMeeting,
  recordMeetingOutcome,
  rescheduleMeeting,
  updateMeeting,
} from '../services/meetings';
import {
  canManageMeetings,
  currentIstDate,
  filterableParticipants,
  formatMeetingDate,
  formatTimeRange,
  getMeetingInScope,
  meetingStats,
  safeMeetingUrl,
  upcomingMeetings,
  visibleMeetings,
} from '../utils/meetings';
import type { Mutate } from './shared';

const MEETING_TYPES = Object.keys(MEETING_TYPE_LABEL) as MeetingType[];
const MEETING_STATUSES = Object.keys(MEETING_STATUS_LABEL) as MeetingStatus[];

export default function MeetingsPage({
  db,
  user,
  mutate,
  selectedMeetingId,
  onOpenMeeting,
  onBackToList,
}: {
  db: Db;
  user: Profile;
  mutate: Mutate;
  selectedMeetingId: string | null;
  onOpenMeeting: (id: string) => void;
  onBackToList: () => void;
}) {
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [participantFilter, setParticipantFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [scheduling, setScheduling] = useState(false);
  const [editing, setEditing] = useState<Meeting | null>(null);
  const [outcomeTarget, setOutcomeTarget] = useState<Meeting | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<Meeting | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Meeting | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Meeting | null>(null);

  const today = currentIstDate();
  const canSchedule = canManageMeetings(user);

  const allVisible = useMemo(() => visibleMeetings(db, user), [db, user]);
  const stats = useMemo(() => meetingStats(allVisible, today), [allVisible, today]);
  const upcoming = useMemo(() => upcomingMeetings(allVisible, today).slice(0, 6), [allVisible, today]);
  const participantOptions = useMemo(() => filterableParticipants(db, user, allVisible), [db, user, allVisible]);

  const participantName = (id: string) => db.profiles.find((p) => p.id === id)?.name ?? '—';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allVisible
      .filter((m) => !dateFilter || m.meetingDate === dateFilter)
      .filter((m) => !participantFilter || m.participantId === participantFilter)
      .filter((m) => !typeFilter || m.meetingType === typeFilter)
      .filter((m) => !statusFilter || m.meetingStatus === statusFilter)
      .filter((m) => {
        if (!q) return true;
        const pName = participantName(m.participantId);
        return `${m.meetingTitle} ${pName} ${m.location} ${m.agenda}`.toLowerCase().includes(q);
      })
      .sort((a, b) => `${b.meetingDate} ${b.startTime}`.localeCompare(`${a.meetingDate} ${a.startTime}`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allVisible, db.profiles, search, dateFilter, participantFilter, typeFilter, statusFilter]);

  const hasFilters = Boolean(search || dateFilter || participantFilter || typeFilter || statusFilter);
  const clearFilters = () => {
    setSearch('');
    setDateFilter('');
    setParticipantFilter('');
    setTypeFilter('');
    setStatusFilter('');
  };

  const selectedMeeting = selectedMeetingId ? getMeetingInScope(db, user, selectedMeetingId) : null;

  const modals = (
    <>
      {scheduling && (
        <MeetingForm
          db={db}
          actor={user}
          onCancel={() => setScheduling(false)}
          onSubmit={(input) => {
            mutate((d) => createMeeting(d, user, input), 'Meeting scheduled.');
            setScheduling(false);
          }}
        />
      )}

      {editing && (
        <MeetingForm
          db={db}
          actor={user}
          initial={editing}
          onCancel={() => setEditing(null)}
          onSubmit={(input) => {
            const id = editing.id;
            mutate((d) => updateMeeting(d, user, id, input), 'Meeting updated.');
            setEditing(null);
          }}
        />
      )}

      {outcomeTarget && (
        <MeetingOutcomeModal
          meeting={outcomeTarget}
          onCancel={() => setOutcomeTarget(null)}
          onSubmit={(input) => {
            const id = outcomeTarget.id;
            mutate((d) => recordMeetingOutcome(d, user, id, input), 'Meeting outcome saved.');
            setOutcomeTarget(null);
          }}
        />
      )}

      {rescheduleTarget && (
        <RescheduleMeetingModal
          meeting={rescheduleTarget}
          onCancel={() => setRescheduleTarget(null)}
          onSubmit={(input) => {
            const id = rescheduleTarget.id;
            mutate((d) => rescheduleMeeting(d, user, id, input), 'Meeting rescheduled.');
            setRescheduleTarget(null);
          }}
        />
      )}

      {cancelTarget && (
        <CancelMeetingModal
          meeting={cancelTarget}
          onCancel={() => setCancelTarget(null)}
          onConfirm={(reason) => {
            const id = cancelTarget.id;
            mutate((d) => cancelMeeting(d, user, id, reason), 'Meeting cancelled.');
            setCancelTarget(null);
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete Meeting?"
          message={`Are you sure you want to permanently delete "${deleteTarget.meetingTitle}"? This cannot be undone.`}
          confirmLabel="Delete Meeting"
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => {
            const id = deleteTarget.id;
            mutate((d) => deleteMeeting(d, user, id), 'Meeting deleted.');
            setDeleteTarget(null);
            if (selectedMeetingId === id) onBackToList();
          }}
        />
      )}
    </>
  );

  // Detail route view (#/meetings/<id>)
  if (selectedMeetingId) {
    if (!selectedMeeting) {
      return (
        <div className="space-y-4">
          <button type="button" onClick={onBackToList} className={btnSecondary}>Back to Meetings</button>
          <EmptyState title="Meeting not found" hint="It may have been deleted or is outside your access scope." />
        </div>
      );
    }
    return (
      <>
        <MeetingDetailView
          db={db}
          user={user}
          meeting={selectedMeeting}
          onBack={onBackToList}
          onEdit={() => setEditing(selectedMeeting)}
          onOutcome={() => setOutcomeTarget(selectedMeeting)}
          onReschedule={() => setRescheduleTarget(selectedMeeting)}
          onCancel={() => setCancelTarget(selectedMeeting)}
          onDelete={() => setDeleteTarget(selectedMeeting)}
        />
        {modals}
      </>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Meetings Management</h1>
          <p className="text-sm text-slate-500">
            Organize target reviews, performance discussions, and follow-ups with DOs and Agents.
          </p>
        </div>
        {canSchedule && (
          <button type="button" onClick={() => setScheduling(true)} className={`${btnPrimary} shrink-0`}>
            <Plus className="h-4 w-4" aria-hidden />
            Schedule Meeting
          </button>
        )}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Total Meetings" value={stats.total} icon={<CalendarDays className="h-5 w-5" aria-hidden />} />
        <StatCard label="Upcoming Meetings" value={stats.upcoming} icon={<CalendarClock className="h-5 w-5" aria-hidden />} />
        <StatCard label="Completed Meetings" value={stats.completed} icon={<CalendarCheck2 className="h-5 w-5" aria-hidden />} />
        <StatCard label="Cancelled Meetings" value={stats.cancelled} icon={<CalendarX2 className="h-5 w-5" aria-hidden />} />
        <StatCard label="Today's Meetings" value={stats.todayCount} icon={<Clock className="h-5 w-5" aria-hidden />} />
      </div>

      {/* Upcoming meetings section (actual saved records only) */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Upcoming Meetings</h2>
            <p className="text-xs text-slate-500">Scheduled and rescheduled meetings from today onward.</p>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
            {stats.upcoming} upcoming
          </span>
        </div>

        {upcoming.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
            No upcoming meetings scheduled yet.
          </p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {upcoming.map((m) => {
              const url = safeMeetingUrl(m.location);
              const isToday = m.meetingDate === today;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onOpenMeeting(m.id)}
                  className="flex flex-col rounded-xl border border-slate-200 bg-emerald-50/30 p-3.5 text-left transition hover:border-emerald-300 hover:bg-emerald-50/70"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-1 font-semibold text-slate-900">{m.meetingTitle}</p>
                    <MeetingStatusBadge status={m.meetingStatus} />
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-700">
                    {participantName(m.participantId)} · {m.participantRole === 'do' ? 'DO' : 'Agent'} · {MEETING_TYPE_LABEL[m.meetingType]}
                  </p>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600 tabular-nums">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden />
                    {isToday ? 'Today' : formatMeetingDate(m.meetingDate)} · {formatTimeRange(m.startTime, m.endTime)}
                  </p>
                  {m.location && (
                    <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden />
                      {url ? (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          Meeting Link <ExternalLink className="h-3 w-3" aria-hidden />
                        </span>
                      ) : (
                        <span className="truncate">{m.location}</span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Filters & Meetings List */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            All Meetings{' '}
            <span className="text-sm font-normal text-slate-500">
              {filtered.length} record{filtered.length === 1 ? '' : 's'}
            </span>
          </h2>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline">
              <X className="h-3.5 w-3.5" aria-hidden /> Clear filters
            </button>
          )}
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <label className="relative sm:col-span-2 lg:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
              className={`${inputCls} h-10 pl-9`}
              placeholder="Search meetings…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search meetings"
            />
          </label>
          <input
            type="date"
            className={`${inputCls} h-10`}
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by meeting date"
          />
          <select
            className={`${inputCls} h-10`}
            value={participantFilter}
            onChange={(e) => setParticipantFilter(e.target.value)}
            aria-label="Filter by DO or Agent"
          >
            <option value="">All DOs / Agents</option>
            {participantOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.role === 'do' ? 'DO' : 'Agent'})
              </option>
            ))}
          </select>
          <select
            className={`${inputCls} h-10`}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by meeting type"
          >
            <option value="">All meeting types</option>
            {MEETING_TYPES.map((t) => (
              <option key={t} value={t}>{MEETING_TYPE_LABEL[t]}</option>
            ))}
          </select>
          <select
            className={`${inputCls} h-10`}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by meeting status"
          >
            <option value="">All statuses</option>
            {MEETING_STATUSES.map((s) => (
              <option key={s} value={s}>{MEETING_STATUS_LABEL[s]}</option>
            ))}
          </select>
        </div>

        <MeetingTable
          db={db}
          user={user}
          meetings={filtered}
          onOpen={(m) => onOpenMeeting(m.id)}
          onEdit={(m) => setEditing(m)}
          onOutcome={(m) => setOutcomeTarget(m)}
          onReschedule={(m) => setRescheduleTarget(m)}
          onCancel={(m) => setCancelTarget(m)}
          onDelete={(m) => setDeleteTarget(m)}
        />
      </section>

      {modals}
    </div>
  );
}
