import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement>;

export function Input({ className = "", ...props }: Props) {
  return (
    <input
      className={`focus-ring w-full min-h-11 rounded-button border border-border bg-bg-900 px-3 py-2 text-sm text-text-primary outline-none transition duration-200 ease-avto-out placeholder:text-text-secondary ${className}`}
      {...props}
    />
  );
}
