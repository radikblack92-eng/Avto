import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  DiagnosticReport,
  FuelEntry,
  MaintenanceInterval,
  OilEntry,
  OilTopUpEntry,
  ServiceRecord,
  TimingBeltEntry,
  VehicleState,
} from "../types/garage";

export interface CreateServiceRecordInput {
  date: string;
  mileage: number;
  category: ServiceRecord["category"];
  title: string;
  labor_cost: number;
  parts_cost: number;
  total_cost: number;
  notes: string;
  replaced_parts: string[];
}

export interface CreateVehicleInput {
  make: string;
  model: string;
  year: number;
  license_plate: string;
  vin?: string;
  current_mileage?: number;
}

export interface CreateFuelEntryInput {
  date: string;
  mileage: number;
  fuel_type: FuelEntry["fuel_type"];
  liters: number;
  price_per_liter: number;
  distance_km: number;
}

export interface CreateOilEntryInput {
  date: string;
  mileage: number;
  liters: number;
  total_cost: number;
  next_change_interval_km: number;
}

export interface CreateOilTopUpEntryInput {
  date: string;
  mileage: number;
  liters: number;
  oil_name: string;
  total_cost: number;
  notes: string;
}

export interface CreateTimingBeltEntryInput {
  date: string;
  mileage: number;
  manufacturer: string;
  total_cost: number;
  next_change_interval_km: number;
}

interface GarageState {
  vehicles: VehicleState[];
  activeVehicleId: string | null;
  serviceRecordsByVehicle: Record<string, ServiceRecord[]>;
  maintenanceIntervalsByVehicle: Record<string, MaintenanceInterval[]>;
  diagnosticReportsByVehicle: Record<string, DiagnosticReport[]>;
  fuelEntriesByVehicle: Record<string, FuelEntry[]>;
  oilEntriesByVehicle: Record<string, OilEntry[]>;
  oilTopUpEntriesByVehicle: Record<string, OilTopUpEntry[]>;
  timingBeltEntriesByVehicle: Record<string, TimingBeltEntry[]>;
  addVehicle: (payload: CreateVehicleInput) => void;
  deleteVehicle: (vehicleId: string) => void;
  setActiveVehicle: (vehicleId: string) => void;
  updateVehicleMileage: (vehicleId: string, mileage: number) => void;
  addServiceRecord: (
    vehicleId: string,
    payload: CreateServiceRecordInput,
  ) => { ok: true } | { ok: false; error: string };
  updateServiceRecord: (
    vehicleId: string,
    recordId: string,
    payload: CreateServiceRecordInput,
  ) => { ok: true } | { ok: false; error: string };
  deleteServiceRecord: (vehicleId: string, recordId: string) => void;
  addFuelEntry: (
    vehicleId: string,
    payload: CreateFuelEntryInput,
  ) => { ok: true } | { ok: false; error: string };
  updateFuelEntry: (
    vehicleId: string,
    entryId: string,
    payload: CreateFuelEntryInput,
  ) => { ok: true } | { ok: false; error: string };
  deleteFuelEntry: (vehicleId: string, entryId: string) => void;
  addOilEntry: (
    vehicleId: string,
    payload: CreateOilEntryInput,
  ) => { ok: true } | { ok: false; error: string };
  updateOilEntry: (
    vehicleId: string,
    entryId: string,
    payload: CreateOilEntryInput,
  ) => { ok: true } | { ok: false; error: string };
  deleteOilEntry: (vehicleId: string, entryId: string) => void;
  addOilTopUpEntry: (
    vehicleId: string,
    payload: CreateOilTopUpEntryInput,
  ) => { ok: true } | { ok: false; error: string };
  updateOilTopUpEntry: (
    vehicleId: string,
    entryId: string,
    payload: CreateOilTopUpEntryInput,
  ) => { ok: true } | { ok: false; error: string };
  deleteOilTopUpEntry: (vehicleId: string, entryId: string) => void;
  addTimingBeltEntry: (
    vehicleId: string,
    payload: CreateTimingBeltEntryInput,
  ) => { ok: true } | { ok: false; error: string };
  updateTimingBeltEntry: (
    vehicleId: string,
    entryId: string,
    payload: CreateTimingBeltEntryInput,
  ) => { ok: true } | { ok: false; error: string };
  deleteTimingBeltEntry: (vehicleId: string, entryId: string) => void;
  upsertMaintenanceInterval: (
    vehicleId: string,
    interval: MaintenanceInterval,
  ) => void;
  addDiagnosticReport: (vehicleId: string, report: DiagnosticReport) => void;
  getActiveVehicle: () => VehicleState | null;
  getServiceRecordsForVehicle: (vehicleId: string) => ServiceRecord[];
  getIntervalsForVehicle: (vehicleId: string) => MaintenanceInterval[];
  getDiagnosticReportsForVehicle: (vehicleId: string) => DiagnosticReport[];
  getFuelEntriesForVehicle: (vehicleId: string) => FuelEntry[];
  getOilEntriesForVehicle: (vehicleId: string) => OilEntry[];
  getOilTopUpEntriesForVehicle: (vehicleId: string) => OilTopUpEntry[];
  getTimingBeltEntriesForVehicle: (vehicleId: string) => TimingBeltEntry[];
  exportBackup: () => string;
  importBackup: (rawBackup: string) => { ok: true } | { ok: false; error: string };
}

const uid = () => `${Date.now()}-${Math.floor(Math.random() * 100000)}`;

const makeVehicleId = () => `vh-${uid()}`;
const makeRecordId = () => `sr-${uid()}`;
const makeFuelEntryId = () => `fe-${uid()}`;
const makeOilEntryId = () => `oe-${uid()}`;
const makeOilTopUpEntryId = () => `otu-${uid()}`;
const makeTimingBeltEntryId = () => `tb-${uid()}`;

const initialVehicleId = "vh-seed-1";

function createDefaultMaintenanceIntervals(mileage: number): MaintenanceInterval[] {
  const baseMileage = Math.max(0, mileage);
  return [
    { component_name: "Масло ДВС", interval_km: 10000, last_replaced_mileage: baseMileage },
    { component_name: "Ремень ГРМ", interval_km: 60000, last_replaced_mileage: baseMileage },
  ];
}

function validateServiceRecord(payload: CreateServiceRecordInput): string | null {
  const hasIsoDate = /^\d{4}-\d{2}-\d{2}$/.test(payload.date);
  if (!hasIsoDate) {
    return "Дата должна быть в формате YYYY-MM-DD.";
  }
  if (!Number.isFinite(payload.mileage) || payload.mileage <= 0) {
    return "Пробег должен быть больше 0.";
  }
  if (payload.title.trim().length < 3) {
    return "Название работ слишком короткое.";
  }
  if (payload.labor_cost < 0 || payload.parts_cost < 0 || payload.total_cost < 0) {
    return "Суммы не могут быть отрицательными.";
  }
  if (payload.labor_cost + payload.parts_cost !== payload.total_cost) {
    return "Общая сумма должна быть равна сумме работ и запчастей.";
  }
  return null;
}

function validateFuelEntry(payload: CreateFuelEntryInput): string | null {
  if (payload.date.trim().length === 0) {
    return "Укажите дату заправки.";
  }
  if (!Number.isFinite(payload.mileage) || payload.mileage <= 0) {
    return "Пробег должен быть больше 0.";
  }
  if (!Number.isFinite(payload.liters) || payload.liters <= 0) {
    return "Количество литров должно быть больше 0.";
  }
  if (!Number.isFinite(payload.price_per_liter) || payload.price_per_liter <= 0) {
    return "Цена за литр должна быть больше 0.";
  }
  if (!Number.isFinite(payload.distance_km) || payload.distance_km < 0) {
    return "Пробег после прошлой заправки не может быть отрицательным.";
  }
  return null;
}

function validateOilEntry(payload: CreateOilEntryInput): string | null {
  if (payload.date.trim().length === 0) {
    return "Укажите дату замены масла.";
  }
  if (!Number.isFinite(payload.mileage) || payload.mileage <= 0) {
    return "Пробег должен быть больше 0.";
  }
  if (!Number.isFinite(payload.liters) || payload.liters <= 0) {
    return "Количество масла должно быть больше 0.";
  }
  if (!Number.isFinite(payload.total_cost) || payload.total_cost < 0) {
    return "Цена масла не может быть отрицательной.";
  }
  if (!Number.isFinite(payload.next_change_interval_km) || payload.next_change_interval_km <= 0) {
    return "Интервал следующей замены должен быть больше 0.";
  }
  return null;
}

function validateOilTopUpEntry(payload: CreateOilTopUpEntryInput): string | null {
  if (payload.date.trim().length === 0) {
    return "Укажите дату доливки масла.";
  }
  if (!Number.isFinite(payload.mileage) || payload.mileage <= 0) {
    return "Пробег должен быть больше 0.";
  }
  if (!Number.isFinite(payload.liters) || payload.liters <= 0) {
    return "Количество долитого масла должно быть больше 0.";
  }
  if (!Number.isFinite(payload.total_cost) || payload.total_cost < 0) {
    return "Цена не может быть отрицательной.";
  }
  return null;
}

function validateTimingBeltEntry(payload: CreateTimingBeltEntryInput): string | null {
  if (payload.date.trim().length === 0) {
    return "Укажите дату замены ремня.";
  }
  if (!Number.isFinite(payload.mileage) || payload.mileage <= 0) {
    return "Пробег должен быть больше 0.";
  }
  if (payload.manufacturer.trim().length < 2) {
    return "Укажите производителя ремня.";
  }
  if (!Number.isFinite(payload.total_cost) || payload.total_cost < 0) {
    return "Цена не может быть отрицательной.";
  }
  if (!Number.isFinite(payload.next_change_interval_km) || payload.next_change_interval_km <= 0) {
    return "Интервал следующей замены должен быть больше 0.";
  }
  return null;
}

function sortOilEntries(entries: OilEntry[]): OilEntry[] {
  return [...entries].sort((a, b) => b.mileage - a.mileage || b.date.localeCompare(a.date));
}

function sortOilTopUpEntries(entries: OilTopUpEntry[]): OilTopUpEntry[] {
  return [...entries].sort((a, b) => b.mileage - a.mileage || b.date.localeCompare(a.date));
}

function sortTimingBeltEntries(entries: TimingBeltEntry[]): TimingBeltEntry[] {
  return [...entries].sort((a, b) => b.mileage - a.mileage || b.date.localeCompare(a.date));
}

function syncOilInterval(
  intervalsByVehicle: Record<string, MaintenanceInterval[]>,
  vehicleId: string,
  entries: OilEntry[],
): Record<string, MaintenanceInterval[]> {
  const latestOilEntry = sortOilEntries(entries)[0];
  const currentIntervals = intervalsByVehicle[vehicleId] ?? [];

  if (!latestOilEntry) {
    return intervalsByVehicle;
  }

  const nextOilInterval: MaintenanceInterval = {
    component_name: "Масло ДВС",
    interval_km: latestOilEntry.next_change_interval_km,
    last_replaced_mileage: latestOilEntry.mileage,
  };

  const hasOilInterval = currentIntervals.some((item) => item.component_name === "Масло ДВС");
  const nextIntervals = hasOilInterval
    ? currentIntervals.map((item) =>
        item.component_name === "Масло ДВС" ? nextOilInterval : item,
      )
    : [...currentIntervals, nextOilInterval];

  return {
    ...intervalsByVehicle,
    [vehicleId]: nextIntervals,
  };
}

function syncTimingBeltInterval(
  intervalsByVehicle: Record<string, MaintenanceInterval[]>,
  vehicleId: string,
  entries: TimingBeltEntry[],
): Record<string, MaintenanceInterval[]> {
  const latestEntry = sortTimingBeltEntries(entries)[0];
  const currentIntervals = intervalsByVehicle[vehicleId] ?? [];

  if (!latestEntry) {
    return intervalsByVehicle;
  }

  const nextInterval: MaintenanceInterval = {
    component_name: "Ремень ГРМ",
    interval_km: latestEntry.next_change_interval_km,
    last_replaced_mileage: latestEntry.mileage,
  };

  const hasInterval = currentIntervals.some((item) => item.component_name === "Ремень ГРМ");
  const nextIntervals = hasInterval
    ? currentIntervals.map((item) =>
        item.component_name === "Ремень ГРМ" ? nextInterval : item,
      )
    : [...currentIntervals, nextInterval];

  return {
    ...intervalsByVehicle,
    [vehicleId]: nextIntervals,
  };
}

function normalizeRecord(record: ServiceRecord): ServiceRecord {
  const laborCost = typeof record.labor_cost === "number" ? Math.max(record.labor_cost, 0) : 0;
  const partsCost = typeof record.parts_cost === "number" ? Math.max(record.parts_cost, 0) : 0;
  const totalCost =
    typeof record.total_cost === "number" ? Math.max(record.total_cost, 0) : laborCost + partsCost;

  return {
    ...record,
    labor_cost: laborCost,
    parts_cost: partsCost,
    total_cost: totalCost,
  };
}

interface BackupPayload {
  version: number;
  exported_at: string;
  data: Pick<
    GarageState,
    | "vehicles"
    | "activeVehicleId"
    | "serviceRecordsByVehicle"
    | "maintenanceIntervalsByVehicle"
    | "diagnosticReportsByVehicle"
    | "fuelEntriesByVehicle"
    | "oilEntriesByVehicle"
    | "oilTopUpEntriesByVehicle"
    | "timingBeltEntriesByVehicle"
  >;
}

export const useGarageStore = create<GarageState>()(
  persist(
    (set, get) => ({
      vehicles: [],
      activeVehicleId: null,
      serviceRecordsByVehicle: {},
      maintenanceIntervalsByVehicle: {},
      diagnosticReportsByVehicle: {},
      fuelEntriesByVehicle: {},
      oilEntriesByVehicle: {},
      oilTopUpEntriesByVehicle: {},
      timingBeltEntriesByVehicle: {},
      addVehicle: (payload) =>
        set((state) => {
          const vehicleId = makeVehicleId();
          const mileage = payload.current_mileage ?? 0;
          const vehicle: VehicleState = {
            id: vehicleId,
            make: payload.make.trim(),
            model: payload.model.trim(),
            year: payload.year,
            license_plate: payload.license_plate.trim().toUpperCase(),
            vin: payload.vin?.trim().toUpperCase() || undefined,
            current_mileage: mileage,
          };

          return {
            vehicles: [...state.vehicles, vehicle],
            activeVehicleId: vehicleId,
            serviceRecordsByVehicle: {
              ...state.serviceRecordsByVehicle,
              [vehicleId]: [],
            },
            maintenanceIntervalsByVehicle: {
              ...state.maintenanceIntervalsByVehicle,
              [vehicleId]: createDefaultMaintenanceIntervals(mileage),
            },
            diagnosticReportsByVehicle: {
              ...state.diagnosticReportsByVehicle,
              [vehicleId]: [],
            },
            fuelEntriesByVehicle: {
              ...state.fuelEntriesByVehicle,
              [vehicleId]: [],
            },
            oilEntriesByVehicle: {
              ...state.oilEntriesByVehicle,
              [vehicleId]: [],
            },
            oilTopUpEntriesByVehicle: {
              ...state.oilTopUpEntriesByVehicle,
              [vehicleId]: [],
            },
            timingBeltEntriesByVehicle: {
              ...state.timingBeltEntriesByVehicle,
              [vehicleId]: [],
            },
          };
        }),
      deleteVehicle: (vehicleId) =>
        set((state) => {
          const nextVehicles = state.vehicles.filter((vehicle) => vehicle.id !== vehicleId);
          const omitVehicleId = <T extends Record<string, unknown>>(map: T) =>
            Object.fromEntries(
              Object.entries(map).filter(([id]) => id !== vehicleId),
            ) as T;
          const serviceRecordsByVehicle = omitVehicleId(state.serviceRecordsByVehicle);
          const maintenanceIntervalsByVehicle = omitVehicleId(
            state.maintenanceIntervalsByVehicle,
          );
          const diagnosticReportsByVehicle = omitVehicleId(state.diagnosticReportsByVehicle);
          const fuelEntriesByVehicle = omitVehicleId(state.fuelEntriesByVehicle);
          const oilEntriesByVehicle = omitVehicleId(state.oilEntriesByVehicle);
          const oilTopUpEntriesByVehicle = omitVehicleId(state.oilTopUpEntriesByVehicle);
          const timingBeltEntriesByVehicle = omitVehicleId(
            state.timingBeltEntriesByVehicle,
          );

          const activeVehicleId =
            state.activeVehicleId === vehicleId
              ? nextVehicles[0]?.id ?? null
              : state.activeVehicleId;

          return {
            vehicles: nextVehicles,
            activeVehicleId,
            serviceRecordsByVehicle,
            maintenanceIntervalsByVehicle,
            diagnosticReportsByVehicle,
            fuelEntriesByVehicle,
            oilEntriesByVehicle,
            oilTopUpEntriesByVehicle,
            timingBeltEntriesByVehicle,
          };
        }),
      setActiveVehicle: (vehicleId) =>
        set((state) => {
          const exists = state.vehicles.some((item) => item.id === vehicleId);
          if (!exists) {
            return state;
          }
          return { activeVehicleId: vehicleId };
        }),
      updateVehicleMileage: (vehicleId, mileage) =>
        set((state) => ({
          vehicles: state.vehicles.map((vehicle) =>
            vehicle.id === vehicleId
              ? { ...vehicle, current_mileage: Math.max(mileage, 0) }
              : vehicle,
          ),
        })),
      addServiceRecord: (vehicleId, payload) =>
        {
          const validationError = validateServiceRecord(payload);
          if (validationError) {
            return { ok: false, error: validationError };
          }

          set((state) => {
            const existing = state.serviceRecordsByVehicle[vehicleId] ?? [];
            const nextRecord: ServiceRecord = {
              id: makeRecordId(),
              date: payload.date,
              mileage: payload.mileage,
              category: payload.category,
              title: payload.title.trim(),
              labor_cost: payload.labor_cost,
              parts_cost: payload.parts_cost,
              total_cost: payload.total_cost,
              notes: payload.notes.trim(),
              replaced_parts: payload.replaced_parts.map((part) => part.trim()).filter(Boolean),
            };

            const sorted = [nextRecord, ...existing].sort((a, b) =>
              b.date.localeCompare(a.date),
            );

            return {
              serviceRecordsByVehicle: {
                ...state.serviceRecordsByVehicle,
                [vehicleId]: sorted,
              },
            };
          });

          return { ok: true };
        },
      updateServiceRecord: (vehicleId, recordId, payload) => {
        const validationError = validateServiceRecord(payload);
        if (validationError) {
          return { ok: false, error: validationError };
        }

        set((state) => {
          const existing = state.serviceRecordsByVehicle[vehicleId] ?? [];
          const updated = existing
            .map((record) =>
              record.id === recordId
                ? {
                    ...record,
                    date: payload.date,
                    mileage: payload.mileage,
                    category: payload.category,
                    title: payload.title.trim(),
                    labor_cost: payload.labor_cost,
                    parts_cost: payload.parts_cost,
                    total_cost: payload.total_cost,
                    notes: payload.notes.trim(),
                    replaced_parts: payload.replaced_parts
                      .map((part) => part.trim())
                      .filter(Boolean),
                  }
                : record,
            )
            .sort((a, b) => b.date.localeCompare(a.date));

          return {
            serviceRecordsByVehicle: {
              ...state.serviceRecordsByVehicle,
              [vehicleId]: updated,
            },
          };
        });

        return { ok: true };
      },
      deleteServiceRecord: (vehicleId, recordId) =>
        set((state) => ({
          serviceRecordsByVehicle: {
            ...state.serviceRecordsByVehicle,
            [vehicleId]: (state.serviceRecordsByVehicle[vehicleId] ?? []).filter(
              (record) => record.id !== recordId,
            ),
          },
        })),
      addFuelEntry: (vehicleId, payload) => {
        const validationError = validateFuelEntry(payload);
        if (validationError) {
          return { ok: false, error: validationError };
        }

        set((state) => {
          const existing = state.fuelEntriesByVehicle[vehicleId] ?? [];
          const nextEntry: FuelEntry = {
            id: makeFuelEntryId(),
            date: payload.date.trim(),
            mileage: payload.mileage,
            fuel_type: payload.fuel_type,
            liters: payload.liters,
            price_per_liter: payload.price_per_liter,
            distance_km: payload.distance_km,
            total_cost: Math.round(payload.liters * payload.price_per_liter),
          };

          const sorted = [nextEntry, ...existing].sort((a, b) =>
            b.date.localeCompare(a.date),
          );

          return {
            fuelEntriesByVehicle: {
              ...state.fuelEntriesByVehicle,
              [vehicleId]: sorted,
            },
          };
        });

        return { ok: true };
      },
      updateFuelEntry: (vehicleId, entryId, payload) => {
        const validationError = validateFuelEntry(payload);
        if (validationError) {
          return { ok: false, error: validationError };
        }

        set((state) => {
          const existing = state.fuelEntriesByVehicle[vehicleId] ?? [];
          const updated = existing
            .map((entry) =>
              entry.id === entryId
                ? {
                    ...entry,
                    date: payload.date.trim(),
                    mileage: payload.mileage,
                    fuel_type: payload.fuel_type,
                    liters: payload.liters,
                    price_per_liter: payload.price_per_liter,
                    distance_km: payload.distance_km,
                    total_cost: Math.round(payload.liters * payload.price_per_liter),
                  }
                : entry,
            )
            .sort((a, b) => b.date.localeCompare(a.date));

          return {
            fuelEntriesByVehicle: {
              ...state.fuelEntriesByVehicle,
              [vehicleId]: updated,
            },
          };
        });

        return { ok: true };
      },
      deleteFuelEntry: (vehicleId, entryId) =>
        set((state) => ({
          fuelEntriesByVehicle: {
            ...state.fuelEntriesByVehicle,
            [vehicleId]: (state.fuelEntriesByVehicle[vehicleId] ?? []).filter(
              (entry) => entry.id !== entryId,
            ),
          },
        })),
      addOilEntry: (vehicleId, payload) => {
        const validationError = validateOilEntry(payload);
        if (validationError) {
          return { ok: false, error: validationError };
        }

        set((state) => {
          const existing = state.oilEntriesByVehicle[vehicleId] ?? [];
          const nextEntry: OilEntry = {
            id: makeOilEntryId(),
            date: payload.date.trim(),
            mileage: payload.mileage,
            liters: payload.liters,
            total_cost: Math.round(payload.total_cost),
            next_change_interval_km: payload.next_change_interval_km,
            next_change_mileage: payload.mileage + payload.next_change_interval_km,
          };
          const nextEntries = sortOilEntries([nextEntry, ...existing]);

          return {
            oilEntriesByVehicle: {
              ...state.oilEntriesByVehicle,
              [vehicleId]: nextEntries,
            },
            maintenanceIntervalsByVehicle: syncOilInterval(
              state.maintenanceIntervalsByVehicle,
              vehicleId,
              nextEntries,
            ),
          };
        });

        return { ok: true };
      },
      updateOilEntry: (vehicleId, entryId, payload) => {
        const validationError = validateOilEntry(payload);
        if (validationError) {
          return { ok: false, error: validationError };
        }

        set((state) => {
          const existing = state.oilEntriesByVehicle[vehicleId] ?? [];
          const nextEntries = sortOilEntries(
            existing.map((entry) =>
              entry.id === entryId
                ? {
                    ...entry,
                    date: payload.date.trim(),
                    mileage: payload.mileage,
                    liters: payload.liters,
                    total_cost: Math.round(payload.total_cost),
                    next_change_interval_km: payload.next_change_interval_km,
                    next_change_mileage: payload.mileage + payload.next_change_interval_km,
                  }
                : entry,
            ),
          );

          return {
            oilEntriesByVehicle: {
              ...state.oilEntriesByVehicle,
              [vehicleId]: nextEntries,
            },
            maintenanceIntervalsByVehicle: syncOilInterval(
              state.maintenanceIntervalsByVehicle,
              vehicleId,
              nextEntries,
            ),
          };
        });

        return { ok: true };
      },
      deleteOilEntry: (vehicleId, entryId) =>
        set((state) => {
          const nextEntries = (state.oilEntriesByVehicle[vehicleId] ?? []).filter(
            (entry) => entry.id !== entryId,
          );

          return {
            oilEntriesByVehicle: {
              ...state.oilEntriesByVehicle,
              [vehicleId]: nextEntries,
            },
            maintenanceIntervalsByVehicle: syncOilInterval(
              state.maintenanceIntervalsByVehicle,
              vehicleId,
              nextEntries,
            ),
          };
        }),
      addOilTopUpEntry: (vehicleId, payload) => {
        const validationError = validateOilTopUpEntry(payload);
        if (validationError) {
          return { ok: false, error: validationError };
        }

        set((state) => {
          const existing = state.oilTopUpEntriesByVehicle[vehicleId] ?? [];
          const nextEntry: OilTopUpEntry = {
            id: makeOilTopUpEntryId(),
            date: payload.date.trim(),
            mileage: payload.mileage,
            liters: payload.liters,
            oil_name: payload.oil_name.trim(),
            total_cost: Math.round(payload.total_cost),
            notes: payload.notes.trim(),
          };

          return {
            oilTopUpEntriesByVehicle: {
              ...state.oilTopUpEntriesByVehicle,
              [vehicleId]: sortOilTopUpEntries([nextEntry, ...existing]),
            },
          };
        });

        return { ok: true };
      },
      updateOilTopUpEntry: (vehicleId, entryId, payload) => {
        const validationError = validateOilTopUpEntry(payload);
        if (validationError) {
          return { ok: false, error: validationError };
        }

        set((state) => {
          const existing = state.oilTopUpEntriesByVehicle[vehicleId] ?? [];
          return {
            oilTopUpEntriesByVehicle: {
              ...state.oilTopUpEntriesByVehicle,
              [vehicleId]: sortOilTopUpEntries(
                existing.map((entry) =>
                  entry.id === entryId
                    ? {
                        ...entry,
                        date: payload.date.trim(),
                        mileage: payload.mileage,
                        liters: payload.liters,
                        oil_name: payload.oil_name.trim(),
                        total_cost: Math.round(payload.total_cost),
                        notes: payload.notes.trim(),
                      }
                    : entry,
                ),
              ),
            },
          };
        });

        return { ok: true };
      },
      deleteOilTopUpEntry: (vehicleId, entryId) =>
        set((state) => ({
          oilTopUpEntriesByVehicle: {
            ...state.oilTopUpEntriesByVehicle,
            [vehicleId]: (state.oilTopUpEntriesByVehicle[vehicleId] ?? []).filter(
              (entry) => entry.id !== entryId,
            ),
          },
        })),
      addTimingBeltEntry: (vehicleId, payload) => {
        const validationError = validateTimingBeltEntry(payload);
        if (validationError) {
          return { ok: false, error: validationError };
        }

        set((state) => {
          const existing = state.timingBeltEntriesByVehicle[vehicleId] ?? [];
          const nextEntry: TimingBeltEntry = {
            id: makeTimingBeltEntryId(),
            date: payload.date.trim(),
            mileage: payload.mileage,
            manufacturer: payload.manufacturer.trim(),
            total_cost: Math.round(payload.total_cost),
            next_change_interval_km: payload.next_change_interval_km,
            next_change_mileage: payload.mileage + payload.next_change_interval_km,
          };
          const nextEntries = sortTimingBeltEntries([nextEntry, ...existing]);

          return {
            timingBeltEntriesByVehicle: {
              ...state.timingBeltEntriesByVehicle,
              [vehicleId]: nextEntries,
            },
            maintenanceIntervalsByVehicle: syncTimingBeltInterval(
              state.maintenanceIntervalsByVehicle,
              vehicleId,
              nextEntries,
            ),
          };
        });

        return { ok: true };
      },
      updateTimingBeltEntry: (vehicleId, entryId, payload) => {
        const validationError = validateTimingBeltEntry(payload);
        if (validationError) {
          return { ok: false, error: validationError };
        }

        set((state) => {
          const existing = state.timingBeltEntriesByVehicle[vehicleId] ?? [];
          const nextEntries = sortTimingBeltEntries(
            existing.map((entry) =>
              entry.id === entryId
                ? {
                    ...entry,
                    date: payload.date.trim(),
                    mileage: payload.mileage,
                    manufacturer: payload.manufacturer.trim(),
                    total_cost: Math.round(payload.total_cost),
                    next_change_interval_km: payload.next_change_interval_km,
                    next_change_mileage: payload.mileage + payload.next_change_interval_km,
                  }
                : entry,
            ),
          );

          return {
            timingBeltEntriesByVehicle: {
              ...state.timingBeltEntriesByVehicle,
              [vehicleId]: nextEntries,
            },
            maintenanceIntervalsByVehicle: syncTimingBeltInterval(
              state.maintenanceIntervalsByVehicle,
              vehicleId,
              nextEntries,
            ),
          };
        });

        return { ok: true };
      },
      deleteTimingBeltEntry: (vehicleId, entryId) =>
        set((state) => {
          const nextEntries = (state.timingBeltEntriesByVehicle[vehicleId] ?? []).filter(
            (entry) => entry.id !== entryId,
          );

          return {
            timingBeltEntriesByVehicle: {
              ...state.timingBeltEntriesByVehicle,
              [vehicleId]: nextEntries,
            },
            maintenanceIntervalsByVehicle: syncTimingBeltInterval(
              state.maintenanceIntervalsByVehicle,
              vehicleId,
              nextEntries,
            ),
          };
        }),
      upsertMaintenanceInterval: (vehicleId, interval) =>
        set((state) => {
          const list = state.maintenanceIntervalsByVehicle[vehicleId] ?? [];
          const index = list.findIndex(
            (item) => item.component_name === interval.component_name,
          );

          const updatedList =
            index === -1
              ? [...list, interval]
              : list.map((item, currentIndex) =>
                  currentIndex === index ? interval : item,
                );

          return {
            maintenanceIntervalsByVehicle: {
              ...state.maintenanceIntervalsByVehicle,
              [vehicleId]: updatedList,
            },
          };
        }),
      addDiagnosticReport: (vehicleId, report) =>
        set((state) => {
          const existing = state.diagnosticReportsByVehicle[vehicleId] ?? [];

          return {
            diagnosticReportsByVehicle: {
              ...state.diagnosticReportsByVehicle,
              [vehicleId]: [report, ...existing],
            },
          };
        }),
      getActiveVehicle: () => {
        const { vehicles, activeVehicleId } = get();
        if (!activeVehicleId) {
          return null;
        }
        return vehicles.find((item) => item.id === activeVehicleId) ?? null;
      },
      getServiceRecordsForVehicle: (vehicleId) =>
        get().serviceRecordsByVehicle[vehicleId] ?? [],
      getIntervalsForVehicle: (vehicleId) =>
        get().maintenanceIntervalsByVehicle[vehicleId] ?? [],
      getDiagnosticReportsForVehicle: (vehicleId) =>
        get().diagnosticReportsByVehicle[vehicleId] ?? [],
      getFuelEntriesForVehicle: (vehicleId) =>
        get().fuelEntriesByVehicle[vehicleId] ?? [],
      getOilEntriesForVehicle: (vehicleId) =>
        get().oilEntriesByVehicle[vehicleId] ?? [],
      getOilTopUpEntriesForVehicle: (vehicleId) =>
        get().oilTopUpEntriesByVehicle[vehicleId] ?? [],
      getTimingBeltEntriesForVehicle: (vehicleId) =>
        get().timingBeltEntriesByVehicle[vehicleId] ?? [],
      exportBackup: () => {
        const {
          vehicles,
          activeVehicleId,
          serviceRecordsByVehicle,
          maintenanceIntervalsByVehicle,
          diagnosticReportsByVehicle,
          fuelEntriesByVehicle,
          oilEntriesByVehicle,
          oilTopUpEntriesByVehicle,
          timingBeltEntriesByVehicle,
        } = get();
        const payload: BackupPayload = {
          version: 1,
          exported_at: new Date().toISOString(),
          data: {
            vehicles,
            activeVehicleId,
            serviceRecordsByVehicle,
            maintenanceIntervalsByVehicle,
            diagnosticReportsByVehicle,
            fuelEntriesByVehicle,
            oilEntriesByVehicle,
            oilTopUpEntriesByVehicle,
            timingBeltEntriesByVehicle,
          },
        };
        return JSON.stringify(payload, null, 2);
      },
      importBackup: (rawBackup) => {
        try {
          const parsed = JSON.parse(rawBackup) as Partial<BackupPayload>;
          if (!parsed || typeof parsed !== "object" || !parsed.data) {
            return { ok: false, error: "Некорректный JSON бэкапа." };
          }

          const vehicles = Array.isArray(parsed.data.vehicles) ? parsed.data.vehicles : [];
          const activeVehicleId =
            typeof parsed.data.activeVehicleId === "string" ? parsed.data.activeVehicleId : null;
          const serviceRecordsByVehicle = parsed.data.serviceRecordsByVehicle ?? {};
          const maintenanceIntervalsByVehicle = parsed.data.maintenanceIntervalsByVehicle ?? {};
          const diagnosticReportsByVehicle = parsed.data.diagnosticReportsByVehicle ?? {};
          const fuelEntriesByVehicle = parsed.data.fuelEntriesByVehicle ?? {};
          const oilEntriesByVehicle = parsed.data.oilEntriesByVehicle ?? {};
          const oilTopUpEntriesByVehicle = parsed.data.oilTopUpEntriesByVehicle ?? {};
          const timingBeltEntriesByVehicle = parsed.data.timingBeltEntriesByVehicle ?? {};

          if (vehicles.length === 0) {
            return { ok: false, error: "Бэкап не содержит автомобилей." };
          }

          const validVehicleIds = new Set(vehicles.map((vehicle) => vehicle.id));
          const normalizedActiveVehicleId =
            activeVehicleId && validVehicleIds.has(activeVehicleId)
              ? activeVehicleId
              : vehicles[0]?.id ?? null;

          set({
            vehicles,
            activeVehicleId: normalizedActiveVehicleId,
            serviceRecordsByVehicle: Object.fromEntries(
              Object.entries(serviceRecordsByVehicle).map(([vehicleId, records]) => [
                vehicleId,
                Array.isArray(records) ? records.map((record) => normalizeRecord(record)) : [],
              ]),
            ),
            maintenanceIntervalsByVehicle: Object.fromEntries(
              Object.entries(maintenanceIntervalsByVehicle).map(([vehicleId, intervals]) => [
                vehicleId,
                Array.isArray(intervals) ? intervals : [],
              ]),
            ),
            diagnosticReportsByVehicle: Object.fromEntries(
              Object.entries(diagnosticReportsByVehicle).map(([vehicleId, reports]) => [
                vehicleId,
                Array.isArray(reports) ? reports : [],
              ]),
            ),
            fuelEntriesByVehicle: Object.fromEntries(
              Object.entries(fuelEntriesByVehicle).map(([vehicleId, entries]) => [
                vehicleId,
                Array.isArray(entries) ? entries : [],
              ]),
            ),
            oilEntriesByVehicle: Object.fromEntries(
              Object.entries(oilEntriesByVehicle).map(([vehicleId, entries]) => [
                vehicleId,
                Array.isArray(entries) ? entries : [],
              ]),
            ),
            oilTopUpEntriesByVehicle: Object.fromEntries(
              Object.entries(oilTopUpEntriesByVehicle).map(([vehicleId, entries]) => [
                vehicleId,
                Array.isArray(entries) ? entries : [],
              ]),
            ),
            timingBeltEntriesByVehicle: Object.fromEntries(
              Object.entries(timingBeltEntriesByVehicle).map(([vehicleId, entries]) => [
                vehicleId,
                Array.isArray(entries) ? entries : [],
              ]),
            ),
          });

          return { ok: true };
        } catch {
          return { ok: false, error: "Не удалось прочитать JSON. Проверьте формат." };
        }
      },
    }),
    {
      name: "garage-storage-v1",
      version: 8,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persistedState, version) => {
        if (!persistedState || typeof persistedState !== "object") {
          return persistedState;
        }

        let nextState = persistedState;

        if (version < 2) {
          const state = persistedState as {
            serviceRecordsByVehicle?: Record<string, ServiceRecord[]>;
          };

          const migratedRecords = Object.fromEntries(
            Object.entries(state.serviceRecordsByVehicle ?? {}).map(([vehicleId, records]) => [
              vehicleId,
              records.map((record) => ({
                ...record,
                labor_cost:
                  typeof record.labor_cost === "number" ? record.labor_cost : record.total_cost,
                parts_cost: typeof record.parts_cost === "number" ? record.parts_cost : 0,
              })),
            ]),
          );

          nextState = {
            ...persistedState,
            serviceRecordsByVehicle: migratedRecords,
          };
        }

        if (version < 3) {
          nextState = {
            ...nextState,
            fuelEntriesByVehicle:
              "fuelEntriesByVehicle" in nextState
                ? (nextState as { fuelEntriesByVehicle?: Record<string, FuelEntry[]> })
                    .fuelEntriesByVehicle
                : {},
          };
        }

        if (version < 4) {
          nextState = {
            ...nextState,
            oilEntriesByVehicle:
              "oilEntriesByVehicle" in nextState
                ? (nextState as { oilEntriesByVehicle?: Record<string, OilEntry[]> })
                    .oilEntriesByVehicle
                : {},
          };
        }

        if (version < 5) {
          nextState = {
            ...nextState,
            timingBeltEntriesByVehicle:
              "timingBeltEntriesByVehicle" in nextState
                ? (nextState as {
                    timingBeltEntriesByVehicle?: Record<string, TimingBeltEntry[]>;
                  }).timingBeltEntriesByVehicle
                : {},
          };
        }

        if (version < 6) {
          nextState = {
            ...nextState,
            oilTopUpEntriesByVehicle:
              "oilTopUpEntriesByVehicle" in nextState
                ? (nextState as { oilTopUpEntriesByVehicle?: Record<string, OilTopUpEntry[]> })
                    .oilTopUpEntriesByVehicle
                : {},
          };
        }

        if (version < 7) {
          type PersistedGarage = {
            vehicles?: VehicleState[];
            activeVehicleId?: string | null;
            serviceRecordsByVehicle?: Record<string, ServiceRecord[]>;
            maintenanceIntervalsByVehicle?: Record<string, MaintenanceInterval[]>;
            diagnosticReportsByVehicle?: Record<string, DiagnosticReport[]>;
            fuelEntriesByVehicle?: Record<string, FuelEntry[]>;
            oilEntriesByVehicle?: Record<string, OilEntry[]>;
            oilTopUpEntriesByVehicle?: Record<string, OilTopUpEntry[]>;
            timingBeltEntriesByVehicle?: Record<string, TimingBeltEntry[]>;
          };

          const state = nextState as PersistedGarage;
          const omitSeedVehicle = <T,>(map: Record<string, T> = {}) =>
            Object.fromEntries(
              Object.entries(map).filter(([id]) => id !== initialVehicleId),
            ) as Record<string, T>;

          const vehicles = (state.vehicles ?? []).filter(
            (vehicle) => vehicle.id !== initialVehicleId,
          );
          const activeVehicleId =
            state.activeVehicleId === initialVehicleId
              ? vehicles[0]?.id ?? null
              : vehicles.some((vehicle) => vehicle.id === state.activeVehicleId)
                ? state.activeVehicleId ?? null
                : vehicles[0]?.id ?? null;

          const maintenanceIntervalsByVehicle = omitSeedVehicle(
            state.maintenanceIntervalsByVehicle,
          );
          for (const vehicle of vehicles) {
            const intervals = maintenanceIntervalsByVehicle[vehicle.id] ?? [];
            if (intervals.length === 0) {
              maintenanceIntervalsByVehicle[vehicle.id] = createDefaultMaintenanceIntervals(
                vehicle.current_mileage,
              );
            }
          }

          return {
            vehicles,
            activeVehicleId,
            serviceRecordsByVehicle: omitSeedVehicle(state.serviceRecordsByVehicle),
            maintenanceIntervalsByVehicle,
            diagnosticReportsByVehicle: omitSeedVehicle(state.diagnosticReportsByVehicle),
            fuelEntriesByVehicle: omitSeedVehicle(state.fuelEntriesByVehicle),
            oilEntriesByVehicle: omitSeedVehicle(state.oilEntriesByVehicle),
            oilTopUpEntriesByVehicle: omitSeedVehicle(state.oilTopUpEntriesByVehicle),
            timingBeltEntriesByVehicle: omitSeedVehicle(state.timingBeltEntriesByVehicle),
          };
        }

        if (version < 8) {
          nextState = {
            ...nextState,
            diagnosticReportsByVehicle:
              "diagnosticReportsByVehicle" in nextState
                ? (nextState as {
                    diagnosticReportsByVehicle?: Record<string, DiagnosticReport[]>;
                  }).diagnosticReportsByVehicle
                : {},
          };
        }

        return nextState;
      },
      partialize: (state) => ({
        vehicles: state.vehicles,
        activeVehicleId: state.activeVehicleId,
        serviceRecordsByVehicle: state.serviceRecordsByVehicle,
        maintenanceIntervalsByVehicle: state.maintenanceIntervalsByVehicle,
        diagnosticReportsByVehicle: state.diagnosticReportsByVehicle,
        fuelEntriesByVehicle: state.fuelEntriesByVehicle,
        oilEntriesByVehicle: state.oilEntriesByVehicle,
        oilTopUpEntriesByVehicle: state.oilTopUpEntriesByVehicle,
        timingBeltEntriesByVehicle: state.timingBeltEntriesByVehicle,
      }),
    },
  ),
);
