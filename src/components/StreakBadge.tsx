interface StreakBadgeProps {
  days: number;
  celebrate?: boolean;
}

export default function StreakBadge({ days, celebrate = false }: StreakBadgeProps) {
  return (
    <span className={`streak-badge${celebrate ? ' streak-badge--celebrate' : ''}`}>
      <span aria-hidden="true">🔥</span>{' '}
      <span>
        {days} {days === 1 ? 'day' : 'days'} in a row
      </span>
    </span>
  );
}
