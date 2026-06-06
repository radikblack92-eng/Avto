export type ServiceCategory =
  | "Двигатель"
  | "Трансмиссия"
  | "Электрика"
  | "Ходовая"
  | "Кузов";

export interface ServiceRecord {
  id: string;
  date: string;
  mileage: number;
  category: ServiceCategory;
  title: string;
  labor_cost: number;
  parts_cost: number;
  total_cost: number;
  notes: string;
  replaced_parts: string[];
}

export interface VehicleState {
  id: string;
  current_mileage: number;
  make: string;
  model: string;
  year: number;
  license_plate: string;
  vin?: string;
}

export interface MaintenanceInterval {
  component_name: string;
  interval_km: number;
  last_replaced_mileage: number;
}

export interface DiagnosticPartTag {
  id: string;
  label: string;
  search_query: string;
  system: ServiceCategory;
  confidence: number;
}

export interface DiagnosticCause {
  id: string;
  title: string;
  confidence: number;
  explanation: string;
}

export interface DiagnosticReport {
  id: string;
  vehicle_id: string;
  created_at: string;
  mileage: number;
  symptoms: string;
  obd2_code?: string;
  summary: string;
  safety_note: string;
  likely_causes: DiagnosticCause[];
  checks: string[];
  part_tags: DiagnosticPartTag[];
}

export type MarketplaceProvider =
  | "ozon"
  | "yandex"
  | "wildberries"
  | "aliexpress"
  | "avito";

export interface MarketplaceOffer {
  id: string;
  provider: MarketplaceProvider;
  title: string;
  price: number;
  rating: number;
  image_url: string;
  delivery_label: string;
  affiliate_url: string;
  is_demo?: boolean;
  compatibility_note?: string;
}

export type FuelType = "АИ-92" | "АИ-95" | "АИ-98" | "Дизель" | "Газ";

export interface FuelEntry {
  id: string;
  date: string;
  mileage: number;
  fuel_type: FuelType;
  liters: number;
  price_per_liter: number;
  distance_km: number;
  total_cost: number;
}

export interface OilEntry {
  id: string;
  date: string;
  mileage: number;
  liters: number;
  total_cost: number;
  next_change_interval_km: number;
  next_change_mileage: number;
}

export interface OilTopUpEntry {
  id: string;
  date: string;
  mileage: number;
  liters: number;
  oil_name: string;
  total_cost: number;
  notes: string;
}

export interface TimingBeltEntry {
  id: string;
  date: string;
  mileage: number;
  manufacturer: string;
  total_cost: number;
  next_change_interval_km: number;
  next_change_mileage: number;
}
