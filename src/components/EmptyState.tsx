import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: string;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}

export default function EmptyState({ icon = '🌱', title, children, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <span className="empty-state__icon" aria-hidden="true">
        {icon}
      </span>
      <h2>{title}</h2>
      <div className="empty-state__body">{children}</div>
      {action && <div className="row empty-state__action">{action}</div>}
    </div>
  );
}
