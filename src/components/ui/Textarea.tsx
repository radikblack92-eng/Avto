import type { TextareaHTMLAttributes } from "react";

type Props = TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Textarea({ className = "", ...props }: Props) {
  return (
    <textarea
      className={`focus-ring w-full rounded-button border border-border bg-bg-900 px-3 py-2 text-sm text-text-primary outline-none transition duration-200 ease-avto-out placeholder:text-text-secondary ${className}`}
      {...props}
    />
  );
}
