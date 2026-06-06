export type ProgressStatus = "ok" | "warning" | "critical" | "overdue";

export function getProgressStatus(value: number): ProgressStatus {
  if (value > 100) return "overdue";
  if (value >= 90) return "critical";
  if (value >= 70) return "warning";
  return "ok";
}

export function getProgressColorClass(value: number) {
  const status = getProgressStatus(value);

  if (status === "ok") return "bg-success";
  if (status === "warning") return "bg-warning";
  return "bg-danger";
}
