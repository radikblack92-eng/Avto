import { useMemo, useState } from "react";
import { ChevronDown, Clock3 } from "lucide-react";
import { Card } from "../components/ui/Card";
import { Select } from "../components/ui/Select";
import { useGarageStore } from "../store/useGarageStore";
import { SERVICE_CATEGORIES } from "../utils/constants";
import { currency, formatDate, integer } from "../utils/format";

export function ServiceHistoryPage() {
  const records = useGarageStore((state) => state.serviceRecords);
  const filter = useGarageStore((state) => state.activeCategoryFilter);
  const setFilter = useGarageStore((state) => state.setActiveCategoryFilter);
  const [expandedId, setExpandedId] = useState<string | null>(records[0]?.id ?? null);

  const filteredRecords = useMemo(() => {
    if (filter === "all") {
      return records;
    }
    return records.filter((record) => record.category === filter);
  }, [filter, records]);

  return (
    <main className="space-y-4 px-4 py-4">
      <Card className="space-y-3">
        <h1 className="text-xl font-bold text-text-primary">История обслуживания</h1>
        <p className="text-sm text-text-secondary">Timeline всех сервисных записей</p>
        <label className="block space-y-2">
          <span className="text-sm font-semibold text-text-primary">Фильтр по категории</span>
          <Select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)}>
            <option value="all">Все категории</option>
            {SERVICE_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </Select>
        </label>
      </Card>

      {filteredRecords.length === 0 ? (
        <Card className="flex min-h-44 flex-col items-center justify-center text-center">
          <Clock3 size={28} className="text-accent" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-text-primary">История пуста</h2>
          <p className="mt-1 text-sm text-text-secondary">Добавьте сервисную запись через кнопку на Dashboard.</p>
        </Card>
      ) : (
        <section className="relative py-1" aria-label="Timeline сервисной истории">
          <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-border" aria-hidden="true" />
          <div className="space-y-4">
            {filteredRecords.map((record, index) => {
              const isExpanded = expandedId === record.id;

              return (
                <article key={record.id} className="relative grid grid-cols-[1fr_24px_1fr] items-start gap-2">
                  <div className={index % 2 === 0 ? "col-start-1" : "col-start-3"} />
                  <div className="col-start-2 flex justify-center pt-5">
                    <span
                      className="z-10 h-3 w-3 rounded-full border-2 border-accent bg-bg-900"
                      aria-hidden="true"
                    />
                  </div>
                  <Card className={`${index % 2 === 0 ? "col-start-3" : "col-start-1 row-start-1"} p-0`}>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : record.id)}
                      className="focus-ring flex min-h-11 w-full items-start justify-between gap-3 rounded-card p-4 text-left"
                      aria-expanded={isExpanded}
                      aria-controls={`history-panel-${record.id}`}
                    >
                      <span>
                        <span className="block text-xs text-text-secondary">{record.category}</span>
                        <span className="mt-1 block text-sm font-semibold text-text-primary">{record.title}</span>
                        <span className="mt-1 block text-xs text-text-secondary">
                          {formatDate(record.date)} · {integer.format(record.mileage)} км
                        </span>
                      </span>
                      <span className="text-sm font-semibold text-accent">{currency.format(record.cost)}</span>
                      <ChevronDown
                        size={16}
                        className={`mt-1 shrink-0 text-text-secondary transition duration-300 ease-avto-out ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    <div
                      id={`history-panel-${record.id}`}
                      className={`grid transition-all duration-300 ease-avto-out ${
                        isExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="space-y-3 border-t border-border px-4 pb-4 pt-3 text-sm text-text-secondary">
                          <p>{record.notes || "Комментарий не указан"}</p>
                          <div>
                            <p className="mb-2 text-xs uppercase tracking-wide text-text-secondary">
                              Замененные детали
                            </p>
                            {record.replaced_parts.length > 0 ? (
                              <ul className="space-y-1 text-text-primary">
                                {record.replaced_parts.map((part) => (
                                  <li key={part}>• {part}</li>
                                ))}
                              </ul>
                            ) : (
                              <p>Детали не указаны</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
