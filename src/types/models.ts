export type ServiceCategory =
  | "Двигатель"
  | "Трансмиссия"
  | "Электрика"
  | "Подвеска"
  | "Кузов";

export interface ServiceRecord {
  id: string;
  date: string;
  mileage: number;
  category: ServiceCategory;
  title: string;
  cost: number;
  notes: string;
  replaced_parts: string[];
}

export interface VehicleState {
  id: string;
  current_mileage: number;
  make: string;
  model: string;
  year: number;
}

export interface CheckpointHistoryEntry {
  id: string;
  date: string;
  km: number;
  cost: number;
  parts: string[];
}

export interface MaintenanceInterval {
  id: string;
  component_name: string;
  interval_km: number;
  last_replaced_mileage: number;
  base_interval_km: number;
  last_service_km: number;
  k_exp: number;
  history: CheckpointHistoryEntry[];
}

export interface DiagnosticEntry {
  id: string;
  date: string;
  mileage: number;
  obd2_code: string;
  symptoms: string;
  mechanic_recommendation: string;
}

export type AppTab = "dashboard" | "history" | "garage";
