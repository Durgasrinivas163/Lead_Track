import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Inbox, Loader2, X } from 'lucide-react';
import type { StageKind } from '../types';
import { pct } from '../utils/logic';

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-emerald-800">
      <Loader2 className="h-6 w-6 animate-spin" aria-hidden />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/50 px-4 py-10 text-center">
      <Inbox className="h-8 w-8 text-emerald-600" aria-hidden />
      <p className="font-medium text-slate-800">{title}</p>
      {hint && <p className="text-sm text-slate-500">{hint}</p>}
    </div>
  );
}

export function ErrorMessage({ message }: { message: string }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>{message}</span>
    </div>
  );
}

export function SuccessMessage({ message }: { message: string }) {
  return (
    <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>{message}</span>
    </div>
  );
}

export function StatCard({ label, value, sub, icon, onClick }: {
  label: string; value: ReactNode; sub?: string; icon?: ReactNode; onClick?: () => void;
}) {
  const inner = (
    <>
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        {icon && <span className="text-emerald-700">{icon}</span>}
      </div>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    </>
  );
  const cls = 'rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm';
  return onClick
    ? <button type="button" onClick={onClick} className={`${cls} w-full transition hover:border-emerald-300 hover:shadow`}>{inner}</button>
    : <div className={cls}>{inner}</div>;
}

const BADGE: Record<StageKind, string> = {
  open: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  won: 'bg-emerald-600 text-white ring-emerald-600',
  lost: 'bg-red-50 text-red-700 ring-red-200',
};

export function StageBadge({ name, kind }: { name: string; kind: StageKind }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${BADGE[kind]}`}>{name}</span>;
}

export function ProgressBar({ actual, target, label, format }: {
  actual: number; target: number; label: string; format?: (n: number) => string;
}) {
  const percent = pct(actual, target);
  const fmt = format ?? ((n: number) => String(n));
  const remaining = Math.max(target - actual, 0);
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="text-slate-500">
          {fmt(actual)} / {fmt(target)} · <span className="font-semibold text-emerald-800">{percent}%</span>
          {target > 0 && <> · {fmt(remaining)} remaining</>}
        </span>
      </div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${Math.min(percent, 100)}%` }} />
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, message, confirmLabel = 'Delete', onConfirm, onCancel }: {
  title: string; message: string; confirmLabel?: string; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <button type="button" onClick={onCancel} aria-label="Close" className="rounded p-1 text-slate-400 hover:text-slate-700"><X className="h-5 w-5" /></button>
        </div>
        <p className="mt-2 text-sm text-slate-600">{message}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="button" onClick={onConfirm} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

// text-base on mobile (sm:text-sm on desktop) prevents iOS Safari auto-zoom on focus.
export const inputCls = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-base outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 sm:text-sm';
export const labelCls = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500';
export const btnPrimary = 'inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50';
export const btnSecondary = 'inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50';
