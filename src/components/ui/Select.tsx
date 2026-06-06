import type { SelectHTMLAttributes } from "react";

type Props = SelectHTMLAttributes<HTMLSelectElement>;

export function Select({ className = "", children, ...props }: Props) {
  return (
    <select
      className={`focus-ring w-full min-h-11 rounded-button border border-border bg-bg-900 px-3 py-2 text-sm text-text-primary outline-none transition duration-200 ease-avto-out ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}
