import { getProgressColorClass, getProgressStatus } from "../../utils/progress";

interface Props {
  value: number;
  label?: string;
  showValue?: boolean;
  className?: string;
}

export function ProgressBar({ value, label, showValue = false, className = "" }: Props) {
  const safeProgress = Math.max(0, Math.min(value, 100));
  const status = getProgressStatus(value);

  return (
    <div className={`space-y-2 ${className}`}>
      {(label || showValue) && (
        <div className="flex items-center justify-between gap-3 text-xs text-text-secondary">
          {label && <span>{label}</span>}
          {showValue && <span>{Math.round(value)}%</span>}
        </div>
      )}
      <div
        className="h-[6px] w-full overflow-hidden rounded-full bg-border"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(safeProgress)}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ease-avto-out ${getProgressColorClass(value)} ${
            status === "critical" || status === "overdue" ? "animate-critical-pulse" : ""
          }`}
          style={{ width: `${safeProgress}%` }}
        />
      </div>
    </div>
  );
}
