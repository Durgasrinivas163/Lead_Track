import type { Actuals } from '../utils/logic';
import { formatInr } from '../utils/logic';
import type { Target } from '../types';
import { EmptyState, ProgressBar } from './ui';

/** Monthly target vs actual: target, actual, remaining, % and progress bars. */
export default function TargetVsActual({ target, actuals, month }: { target: Target; actuals: Actuals; month: string }) {
  const hasTarget = target.leads + target.meetings + target.policies + target.premium > 0;
  if (!hasTarget) {
    return <EmptyState title={`No target set for ${month}`} hint="A Development Officer can set monthly targets from the Targets page." />;
  }
  return (
    <div className="space-y-4">
      <ProgressBar label="Leads added" actual={actuals.leads} target={target.leads} />
      <ProgressBar label="Meetings held" actual={actuals.meetings} target={target.meetings} />
      <ProgressBar label="Policies issued" actual={actuals.policies} target={target.policies} />
      <ProgressBar label="Actual annual premium" actual={actuals.premium} target={target.premium} format={formatInr} />
    </div>
  );
}
