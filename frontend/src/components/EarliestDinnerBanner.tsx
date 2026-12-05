import { formatTime } from '../lib/time';
import './EarliestDinnerBanner.css';

interface EarliestDinnerBannerProps {
  dinnerTime: Date;
  earliestDinner: Date;
}

/** Information only: the plan is already recalculated for the earliest achievable dinner. */
export function EarliestDinnerBanner({ dinnerTime, earliestDinner }: EarliestDinnerBannerProps) {
  return (
    <div className="earliest-dinner-banner" role="status">
      Dinner at {formatTime(dinnerTime)} can no longer be met. The earliest achievable dinner is{' '}
      <strong>{formatTime(earliestDinner)}</strong>.
    </div>
  );
}
