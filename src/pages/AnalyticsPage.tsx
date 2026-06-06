import { useMemo } from "react";
import { Card } from "../components/ui/Card";
import { useGarageStore } from "../store/useGarageStore";
import { currency, monthKey } from "../utils/format";

export function AnalyticsPage() {
  const records = useGarageStore((state) => state.serviceRecords);

  const monthly = useMemo(() => {
    const map = new Map<string, number>();
    for (const record of records) {
      const key = monthKey(record.date);
      map.set(key, (map.get(key) ?? 0) + record.cost);
    }
    return Array.from(map.entries()).map(([month, total]) => ({ month, total }));
  }, [records]);

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const record of records) {
      map.set(record.category, (map.get(record.category) ?? 0) + record.cost);
    }
    return Array.from(map.entries()).map(([category, total]) => ({ category, total }));
  }, [records]);

  const maxMonthly = Math.max(...monthly.map((item) => item.total), 1);
  const maxCategory = Math.max(...byCategory.map((item) => item.total), 1);
  const grandTotal = records.reduce((acc, item) => acc + item.cost, 0);

  return (
    <div className="space-y-4">
      <Card>
        <p className="text-xs uppercase tracking-wide text-zinc-500">Общие расходы</p>
        <p className="mt-2 text-3xl font-bold text-zinc-100">{currency.format(grandTotal)}</p>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-200">По месяцам</h2>
        {monthly.map((item) => (
          <div key={item.month} className="space-y-1">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span className="capitalize">{item.month}</span>
              <span>{currency.format(item.total)}</span>
            </div>
            <div className="h-2 rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-sky-500"
                style={{ width: `${(item.total / maxMonthly) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </Card>

      <Card className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-200">По категориям</h2>
        {byCategory.map((item) => (
          <div key={item.category} className="space-y-1">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>{item.category}</span>
              <span>{currency.format(item.total)}</span>
            </div>
            <div className="h-2 rounded-full bg-zinc-800">
              <div
                className="h-full rounded-full bg-violet-500"
                style={{ width: `${(item.total / maxCategory) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}
