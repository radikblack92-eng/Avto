/** Legacy Zustand store for the Vite web prototype (`src/App.tsx`). Mobile Expo app uses `garageStore.ts`. */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  DiagnosticEntry,
  MaintenanceInterval,
  ServiceCategory,
  ServiceRecord,
  VehicleState,
} from "../types/models";

interface NewServiceRecordInput {
  date: string;
  mileage: number;
  category: ServiceCategory;
  title: string;
  cost: number;
  notes: string;
  replaced_parts: string[];
}

interface NewDiagnosticInput {
  date: string;
  mileage: number;
  obd2_code: string;
  symptoms: string;
  mechanic_recommendation: string;
}

interface GarageState {
  vehicle: VehicleState;
  serviceRecords: ServiceRecord[];
  maintenanceIntervals: MaintenanceInterval[];
  diagnosticEntries: DiagnosticEntry[];
  activeCategoryFilter: ServiceCategory | "all";
  setMileage: (mileage: number) => void;
  setActiveCategoryFilter: (filter: ServiceCategory | "all") => void;
  addServiceRecord: (record: NewServiceRecordInput) => void;
  addDiagnosticEntry: (entry: NewDiagnosticInput) => void;
}

const seedVehicle: VehicleState = {
  id: "vehicle-1",
  current_mileage: 126400,
  make: "Opel",
  model: "Astra H",
  year: 2012,
};

const seedRecords: ServiceRecord[] = [
  {
    id: "sr-1",
    date: "2026-02-14",
    mileage: 121000,
    category: "Двигатель",
    title: "Замена моторного масла и фильтра",
    cost: 7600,
    notes: "Использовано 5W-30, заменена прокладка сливной пробки.",
    replaced_parts: ["Масляный фильтр", "Моторное масло 5W-30", "Прокладка"],
  },
  {
    id: "sr-2",
    date: "2026-03-28",
    mileage: 123500,
    category: "Подвеска",
    title: "Передние стойки стабилизатора",
    cost: 12400,
    notes: "Стук на неровностях устранен.",
    replaced_parts: ["Стойка стабилизатора левая", "Стойка стабилизатора правая"],
  },
  {
    id: "sr-3",
    date: "2026-04-17",
    mileage: 124800,
    category: "Электрика",
    title: "Замена катушек зажигания",
    cost: 18800,
    notes: "Пропуски зажигания на 2 и 4 цилиндрах.",
    replaced_parts: ["Катушка зажигания #2", "Катушка зажигания #4"],
  },
];

const seedIntervals: MaintenanceInterval[] = [
  {
    id: "checkpoint-oil",
    component_name: "Замена масла",
    interval_km: 10000,
    last_replaced_mileage: 121000,
    base_interval_km: 10000,
    last_service_km: 121000,
    k_exp: 1,
    history: [
      {
        id: "oil-1",
        date: "2026-02-14",
        km: 121000,
        cost: 7600,
        parts: ["Масляный фильтр", "Моторное масло 5W-30"],
      },
    ],
  },
  {
    id: "checkpoint-timing",
    component_name: "Ремень ГРМ",
    interval_km: 90000,
    last_replaced_mileage: 50000,
    base_interval_km: 90000,
    last_service_km: 50000,
    k_exp: 0.9,
    history: [],
  },
  {
    id: "checkpoint-spark",
    component_name: "Свечи и катушки",
    interval_km: 30000,
    last_replaced_mileage: 95000,
    base_interval_km: 30000,
    last_service_km: 95000,
    k_exp: 1.1,
    history: [
      {
        id: "spark-1",
        date: "2026-04-17",
        km: 124800,
        cost: 18800,
        parts: ["Катушка зажигания #2", "Катушка зажигания #4"],
      },
    ],
  },
];

const seedDiagnostics: DiagnosticEntry[] = [
  {
    id: "dg-1",
    date: "2026-04-10",
    mileage: 124450,
    obd2_code: "P0302",
    symptoms: "Подергивания на холостом, неравномерная тяга.",
    mechanic_recommendation: "Проверить катушки и свечи на 2 цилиндре.",
  },
];

const uid = () => `${Date.now()}-${Math.floor(Math.random() * 1000)}`;

export const useGarageStore = create<GarageState>()(
  persist(
    (set) => ({
      vehicle: seedVehicle,
      serviceRecords: seedRecords,
      maintenanceIntervals: seedIntervals,
      diagnosticEntries: seedDiagnostics,
      activeCategoryFilter: "all",
      setMileage: (mileage) =>
        set((state) => ({
          vehicle: { ...state.vehicle, current_mileage: mileage },
        })),
      setActiveCategoryFilter: (filter) => set({ activeCategoryFilter: filter }),
      addServiceRecord: (record) =>
        set((state) => ({
          serviceRecords: [{ ...record, id: uid() }, ...state.serviceRecords],
        })),
      addDiagnosticEntry: (entry) =>
        set((state) => ({
          diagnosticEntries: [{ ...entry, id: uid() }, ...state.diagnosticEntries],
        })),
    }),
    {
      name: "avto-garage-store",
      version: 1,
    },
  ),
);
