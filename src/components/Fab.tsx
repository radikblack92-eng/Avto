import { Plus } from "lucide-react";

interface Props {
  onClick: () => void;
}

export function Fab({ onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="focus-ring group fixed bottom-24 right-6 z-40 inline-flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-accent text-white transition duration-200 ease-avto-out active:scale-[0.96]"
      aria-label="Добавить запись"
    >
      <span className="absolute h-8 w-8 rounded-full bg-white/40 opacity-0 group-active:animate-ripple" aria-hidden="true" />
      <Plus size={30} strokeWidth={2.5} aria-hidden="true" />
    </button>
  );
}
