import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <section
      className={`rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#1e2836] dark:bg-[#121821] sm:p-6 ${className}`}
    >
      {children}
    </section>
  );
}
