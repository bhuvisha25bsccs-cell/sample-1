import type { ReactNode } from 'react';

export type FeedbackTone = 'success' | 'retry' | 'error' | 'info';

interface FeedbackMessageProps {
  tone: FeedbackTone;
  children: ReactNode;
  live?: boolean;
}

export default function FeedbackMessage({ tone, children, live = true }: FeedbackMessageProps) {
  return (
    <div className={`feedback feedback--${tone}`} role={live ? 'status' : undefined} aria-live={live ? 'polite' : undefined}>
      {children}
    </div>
  );
}
