import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  Car,
  Droplets,
  Settings,
  Sparkles,
  Wrench,
} from "lucide-react";
import type { MaintenanceInterval } from "../types/models";
import { ProgressBar } from "../components/ui/ProgressBar";
import { formatOdometer, integer } from "../utils/format";
import { getProgressStatus } from "../utils/progress";
import { useGarageStore } from "../store/useGarageStore";

const apiContract = {
  vehicle: "GET /vehicle/{id} -> { id, name, current_km }",
  checkpoints:
    "GET /vehicle/{id}/checkpoints -> [{ id, title, base_interval_km, last_service_km, k_exp, history[] }]",
  service:
    "POST /vehicle/{id}/service -> { checkpoint_id, km, date, cost, parts[] } returns updated checkpoint",
  notifications: "POST /notifications/schedule -> { vehicle_id, checkpoint_id, notify_at }",
} as const;

const cardIcons = [Droplets, Wrench, Sparkles];

function normalizeCheckpoint(interval: MaintenanceInterval, index: number) {
  const baseInterval = interval.base_interval_km ?? interval.interval_km;
  const lastServiceKm = interval.last_service_km ?? interval.last_replaced_mileage;

  return {
    id: interval.id ?? `checkpoint-${index}`,
    title: interval.component_name,
    baseInterval,
    lastServiceKm,
    kExp: interval.k_exp ?? 1,
    Icon: cardIcons[index % cardIcons.length],
  };
}

function getProgressMeta(progressPercent: number, remainingKm: number) {
  const status = getProgressStatus(progressPercent);

  if (status === "overdue") {
    return {
      label: "Просрочено",
      className: "border-danger/70 bg-danger/10 text-danger animate-critical-pulse",
      meta: `+${integer.format(Math.abs(remainingKm))} км`,
    };
  }

  if (status === "critical") {
    return {
      label: "Critical",
      className: "border-danger/70 bg-danger/10 text-danger",
      meta: `осталось ${integer.format(Math.max(0, remainingKm))} км`,
    };
  }

  if (status === "warning") {
    return {
      label: "План",
      className: "border-warning/70 bg-warning/10 text-warning",
      meta: `осталось ${integer.format(Math.max(0, remainingKm))} км`,
    };
  }

  return {
    label: "OK",
    className: "border-success/70 bg-success/10 text-success",
    meta: `осталось ${integer.format(Math.max(0, remainingKm))} км`,
  };
}

function DashboardHeader({ title }: { title: string }) {
  return (
    <header className="flex h-14 items-center justify-between border-b border-border px-4">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-button border border-border bg-surface-800">
          <Car size={20} className="text-accent" aria-hidden="true" />
        </div>
        <p className="truncate text-base font-semibold text-text-primary">{title}</p>
      </div>
      <button
        type="button"
        className="focus-ring flex h-11 w-11 items-center justify-center rounded-button text-text-secondary transition duration-200 ease-avto-out hover:text-text-primary"
        aria-label="Открыть настройки"
      >
        <Settings size={22} aria-hidden="true" />
      </button>
    </header>
  );
}

function OdometerCard({
  km,
  draftKm,
  isEditing,
  isAnimating,
  onDraftChange,
  onUpdate,
  onCancel,
  onSubmit,
}: {
  km: number;
  draftKm: string;
  isEditing: boolean;
  isAnimating: boolean;
  onDraftChange: (value: string) => void;
  onUpdate: () => void;
  onCancel: () => void;
  onSubmit: () => void;
}) {
  return (
    <section
      className={`flex min-h-40 flex-col items-center justify-center rounded-card border border-border bg-surface-800 px-6 py-8 ${
        isAnimating ? "animate-odometer-glow" : ""
      }`}
      aria-labelledby="odometer-title"
    >
      <p id="odometer-title" className="text-sm text-text-secondary">
        Текущий пробег
      </p>
      <p
        className={`mt-3 text-center text-[56px] font-bold leading-none tracking-[-0.04em] text-text-primary transition duration-300 ease-avto-out ${
          isAnimating ? "scale-[1.035]" : "scale-100"
        }`}
      >
        {formatOdometer(km).replace(" км", "")}
      </p>
      <span className="mt-2 text-sm text-text-secondary">км</span>
      <button
        type="button"
        onClick={onUpdate}
        className="focus-ring mt-4 min-h-11 rounded-button px-4 text-sm font-semibold text-accent transition duration-200 ease-avto-out hover:bg-accent/10 active:scale-95"
      >
        Обновить
      </button>
      {isEditing && (
        <div className="mt-3 flex w-full max-w-64 items-center gap-2">
          <label className="sr-only" htmlFor="dashboard-mileage">
            Новый пробег
          </label>
          <input
            id="dashboard-mileage"
            type="number"
            min={0}
            inputMode="numeric"
            value={draftKm}
            onChange={(event) => onDraftChange(event.target.value)}
            className="focus-ring min-h-11 w-full rounded-button border border-border bg-bg-900 px-3 text-sm text-text-primary"
          />
          <button
            type="button"
            onClick={onSubmit}
            className="focus-ring min-h-11 rounded-button bg-accent px-3 text-sm font-semibold text-white"
          >
            OK
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="focus-ring min-h-11 rounded-button px-3 text-sm font-semibold text-text-secondary"
          >
            ×
          </button>
        </div>
      )}
    </section>
  );
}

function StatusCard({
  title,
  meta,
  progressPercent,
  remainingKm,
  icon: Icon,
  onRemind,
  onService,
}: {
  title: string;
  meta: string;
  progressPercent: number;
  remainingKm: number;
  icon: typeof Wrench;
  onRemind: () => void;
  onService: () => void;
}) {
  const status = getProgressStatus(progressPercent);
  const progressMeta = getProgressMeta(progressPercent, remainingKm);

  return (
    <article
      tabIndex={0}
      className="focus-ring flex h-[110px] w-40 shrink-0 flex-col rounded-xl border border-neutral-700 bg-surface-800 p-3 transition duration-300 ease-avto-out hover:-translate-y-1.5 focus-visible:-translate-y-1.5"
      aria-label={`${title}: ${Math.round(progressPercent)}% интервала`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex h-9 w-9 items-center justify-center rounded-chip border border-border bg-bg-900 text-accent">
          <Icon size={18} aria-hidden="true" />
        </div>
        <span className={`rounded-chip border px-2 py-1 text-[10px] font-semibold ${progressMeta.className}`}>
          {progressMeta.label}
        </span>
      </div>
      <h3 className="mt-2 truncate text-sm font-semibold text-text-primary">{title}</h3>
      <p className="truncate text-xs text-text-secondary">{meta}</p>
      <ProgressBar value={progressPercent} className="mt-auto" label={progressMeta.meta} />
      {status === "warning" && (
        <button
          type="button"
          onClick={onRemind}
          className="focus-ring mt-2 min-h-11 rounded-button text-xs font-semibold text-warning"
        >
          Напомнить
        </button>
      )}
      {(status === "critical" || status === "overdue") && (
        <button
          type="button"
          onClick={onService}
          className="focus-ring mt-2 min-h-11 rounded-button text-xs font-semibold text-danger"
        >
          Записаться
        </button>
      )}
    </article>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4 p-4" aria-label="Загрузка Dashboard">
      <div className="h-40 animate-pulse rounded-card border border-border bg-surface-800" />
      <div className="flex gap-3 overflow-hidden">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-[110px] w-40 shrink-0 animate-pulse rounded-xl bg-surface-800" />
        ))}
      </div>
    </div>
  );
}

export function DashboardPage() {
  const vehicle = useGarageStore((state) => state.vehicle);
  const maintenanceIntervals = useGarageStore((state) => state.maintenanceIntervals);
  const setMileage = useGarageStore((state) => state.setMileage);
  const [isLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isOdometerAnimating, setIsOdometerAnimating] = useState(false);
  const [isEditingMileage, setIsEditingMileage] = useState(false);
  const [draftMileage, setDraftMileage] = useState(vehicle.current_mileage.toString());

  const intervalProgress = useMemo(() => {
    return maintenanceIntervals.map((interval, index) => {
      const checkpoint = normalizeCheckpoint(interval, index);
      const used = vehicle.current_mileage - checkpoint.lastServiceKm;
      const adjustedInterval = checkpoint.baseInterval * checkpoint.kExp;
      const progressPercent = (used / adjustedInterval) * 100;
      const remainingKm = adjustedInterval - used;

      return {
        ...checkpoint,
        progressPercent,
        remainingKm: Math.round(remainingKm),
        adjustedInterval: Math.round(adjustedInterval),
      };
    });
  }, [maintenanceIntervals, vehicle.current_mileage]);

  const warningCheckpoint = intervalProgress.find((item) => {
    const status = getProgressStatus(item.progressPercent);
    return status === "warning" || status === "critical" || status === "overdue";
  });

  const vehicleTitle = `${vehicle.make} ${vehicle.model}`;

  useEffect(() => {
    if (!toast) return;

    const timeoutId = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timeoutId);
  }, [toast]);

  const triggerOdometerUpdate = () => {
    setDraftMileage(vehicle.current_mileage.toString());
    setIsEditingMileage(true);
  };

  const submitMileage = () => {
    const nextMileage = Number(draftMileage);

    if (!Number.isFinite(nextMileage) || nextMileage < 0) {
      setToast("Введите корректный пробег");
      return;
    }

    setMileage(Math.round(nextMileage));
    setIsEditingMileage(false);
    setIsOdometerAnimating(true);
    window.setTimeout(() => setIsOdometerAnimating(false), 300);
  };

  const scheduleReminder = (checkpointId: string) => {
    if (!checkpointId) {
      setToast(`Ошибка API: ${apiContract.notifications}`);
      return;
    }

    setToast("Напоминание запланировано");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bg-900 text-text-primary">
        <DashboardHeader title={vehicleTitle} />
        <DashboardSkeleton />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-900 text-text-primary">
      <DashboardHeader title={vehicleTitle} />
      <main className="space-y-6 px-4 py-4">
        {toast && (
          <div
            role="status"
            className="rounded-button border border-accent/50 bg-accent/10 px-4 py-3 text-sm text-accent"
          >
            {toast}
          </div>
        )}

        <OdometerCard
          km={vehicle.current_mileage}
          draftKm={draftMileage}
          isEditing={isEditingMileage}
          isAnimating={isOdometerAnimating}
          onDraftChange={setDraftMileage}
          onUpdate={triggerOdometerUpdate}
          onCancel={() => setIsEditingMileage(false)}
          onSubmit={submitMileage}
        />

        {warningCheckpoint && (
          <section className="rounded-card border border-warning/50 bg-warning/10 p-4" aria-label="Рекомендация ТО">
            <div className="flex items-start gap-3">
              <CalendarClock className="mt-0.5 shrink-0 text-warning" size={20} aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-text-primary">Запланируйте ТО</h2>
                <p className="mt-1 text-xs text-text-secondary">
                  {warningCheckpoint.title}: {Math.round(warningCheckpoint.progressPercent)}% интервала.
                </p>
              </div>
              <button
                type="button"
                onClick={() => scheduleReminder(warningCheckpoint.id)}
                className="focus-ring ml-auto flex min-h-11 min-w-11 items-center justify-center rounded-button text-warning"
                aria-label="Напомнить о ТО"
              >
                <Bell size={18} aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        <section aria-labelledby="maintenance-title">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="maintenance-title" className="text-base font-semibold text-text-primary">
              Обслуживание
            </h2>
            <span className="text-xs text-text-secondary">Kexp учитывается</span>
          </div>
          <div className="scrollbar-none -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
            {intervalProgress.map((item) => (
              <StatusCard
                key={item.id}
                title={item.title}
                meta={`${integer.format(item.adjustedInterval)} км / K ${item.kExp.toFixed(1)}`}
                progressPercent={item.progressPercent}
                remainingKm={item.remainingKm}
                icon={item.Icon}
                onRemind={() => scheduleReminder(item.id)}
                onService={() => setToast(`Откройте запись в сервис: ${apiContract.service}`)}
              />
            ))}
          </div>
        </section>

        {intervalProgress.some((item) => getProgressStatus(item.progressPercent) === "overdue") && (
          <div role="alert" className="rounded-button border border-danger/60 bg-danger/10 p-3 text-sm text-danger">
            <AlertTriangle className="mr-2 inline" size={16} aria-hidden="true" />
            Есть просроченное обслуживание. Push-уведомление будет отправлено после интеграции API.
          </div>
        )}
      </main>
    </div>
  );
}
