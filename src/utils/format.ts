export const currency = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
});

export const integer = new Intl.NumberFormat("ru-RU");

export function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(isoDate));
}

export function formatOdometer(km: number): string {
  const value = integer.format(km).replace(/\u00A0/g, " ");
  return `${value} км`;
}

export function monthKey(isoDate: string): string {
  return new Intl.DateTimeFormat("ru-RU", {
    month: "long",
    year: "numeric",
  }).format(new Date(isoDate));
}
