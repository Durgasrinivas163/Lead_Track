import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Db, Lead } from '../types';
import { sortedStages } from '../utils/logic';
import { EmptyState } from './ui';

/** Leads by stage (Recharts — the one place a chart genuinely helps). */
export default function StageChart({ db, leads }: { db: Db; leads: Lead[] }) {
  const data = sortedStages(db).map((s) => ({ stage: s.name, leads: leads.filter((l) => l.stageId === s.id).length }));
  if (leads.length === 0) return <EmptyState title="No leads yet" hint="Leads by stage will appear here." />;
  return (
    <div className="h-64 w-full" aria-label="Bar chart of leads by stage">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 24 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="stage" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" interval={0} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
          <Tooltip />
          <Bar dataKey="leads" fill="#047857" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
