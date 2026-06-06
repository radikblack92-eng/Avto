import type { PropsWithChildren } from "react";

interface Props extends PropsWithChildren {
  className?: string;
}

export function Card({ className = "", children }: Props) {
  return (
    <section
      className={`rounded-card border border-neutral-700 bg-surface-800 p-4 ${className}`}
    >
      {children}
    </section>
  );
}
