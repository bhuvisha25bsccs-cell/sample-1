import type { ReactNode } from 'react';

export type FeedbackTone = 'success' | 'retry' | 'error' | 'info';

interface FeedbackMessageProps {
  tone: FeedbackTone;
  children: ReactNode;
  live?: boolean;
}

export default function FeedbackMessage({ tone, children, live = true }: FeedbackMessageProps) {
  const role = !live ? undefined : tone === 'error' ? 'alert' : 'status';
  return (
    <div
      className={`feedback feedback--${tone}`}
      role={role}
      aria-live={live ? (tone === 'error' ? 'assertive' : 'polite') : undefined}
    >
      {children}
    </div>
  );
}
