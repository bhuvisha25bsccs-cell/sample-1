import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLElement> {
  tone?: 'default' | 'soft' | 'warm';
  children: ReactNode;
}

export default function Card({ tone = 'default', className = '', children, ...rest }: CardProps) {
  const toneClass = tone === 'default' ? '' : ` card--${tone}`;
  return (
    <section className={`card${toneClass} ${className}`.trim()} {...rest}>
      {children}
    </section>
  );
}
