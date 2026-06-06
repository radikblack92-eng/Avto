import type { ButtonHTMLAttributes, PropsWithChildren } from "react";

type Props = PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement>>;

export function Button({ children, className = "", ...props }: Props) {
  return (
    <button
      className={`focus-ring inline-flex min-h-11 items-center justify-center rounded-button border border-border bg-surface-800 px-4 py-2 text-sm font-semibold text-text-primary transition duration-200 ease-avto-out hover:bg-border disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
