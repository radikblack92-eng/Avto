import { useMemo, useState } from "react";
import { Car, History, House } from "lucide-react";
import type { AppTab } from "./types/models";
import { DashboardPage } from "./pages/DashboardPage";
import { ServiceHistoryPage } from "./pages/ServiceHistoryPage";
import { Fab } from "./components/Fab";
import { Card } from "./components/ui/Card";
import { Button } from "./components/ui/Button";
import { Input } from "./components/ui/Input";
import { Select } from "./components/ui/Select";
import { Textarea } from "./components/ui/Textarea";
import { SERVICE_CATEGORIES } from "./utils/constants";
import { useGarageStore } from "./store/useGarageStore";

const tabs: { id: AppTab; label: string; icon: typeof House }[] = [
  { id: "dashboard", label: "Главная", icon: House },
  { id: "history", label: "История", icon: History },
  { id: "garage", label: "Гараж", icon: Car },
];

function GaragePage() {
  const vehicle = useGarageStore((state) => state.vehicle);

  return (
    <main className="space-y-4 px-4 py-4">
      <Card>
        <p className="text-xs uppercase tracking-wide text-text-secondary">Автомобиль</p>
        <h1 className="mt-2 text-2xl font-bold text-text-primary">
          {vehicle.make} {vehicle.model}
        </h1>
        <p className="mt-1 text-sm text-text-secondary">{vehicle.year} год</p>
      </Card>
    </main>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>("dashboard");
  const addServiceRecord = useGarageStore((state) => state.addServiceRecord);
  const currentMileage = useGarageStore((state) => state.vehicle.current_mileage);

  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickForm, setQuickForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    mileage: currentMileage,
    category: SERVICE_CATEGORIES[0],
    title: "",
    cost: 0,
    notes: "",
    replaced_parts: "",
  });

  const content = useMemo(() => {
    if (activeTab === "dashboard") return <DashboardPage />;
    if (activeTab === "history") return <ServiceHistoryPage />;
    return <GaragePage />;
  }, [activeTab]);

  const submitQuickRecord = () => {
    if (!quickForm.title.trim()) {
      return;
    }

    addServiceRecord({
      date: quickForm.date,
      mileage: quickForm.mileage,
      category: quickForm.category,
      title: quickForm.title.trim(),
      cost: quickForm.cost,
      notes: quickForm.notes.trim(),
      replaced_parts: quickForm.replaced_parts
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean),
    });

    setShowQuickAdd(false);
    setQuickForm((prev) => ({
      ...prev,
      title: "",
      cost: 0,
      notes: "",
      replaced_parts: "",
    }));
  };

  return (
    <div className="mx-auto min-h-screen max-w-md bg-bg-900 pb-24 text-text-primary">
      {content}

      {activeTab === "dashboard" && <Fab onClick={() => setShowQuickAdd(true)} />}

      {showQuickAdd && (
        <div className="fixed inset-0 z-40 flex items-end bg-black/60 p-4">
          <Card className="w-full space-y-3">
            <h2 className="text-base font-semibold text-text-primary">Новая сервисная запись</h2>
            <Input
              type="date"
              value={quickForm.date}
              onChange={(event) => setQuickForm((prev) => ({ ...prev, date: event.target.value }))}
            />
            <Input
              type="number"
              min={0}
              value={quickForm.mileage}
              onChange={(event) =>
                setQuickForm((prev) => ({ ...prev, mileage: Number(event.target.value) || 0 }))
              }
              placeholder="Пробег"
            />
            <Select
              value={quickForm.category}
              onChange={(event) =>
                setQuickForm((prev) => ({
                  ...prev,
                  category: event.target.value as (typeof SERVICE_CATEGORIES)[number],
                }))
              }
            >
              {SERVICE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
            <Input
              value={quickForm.title}
              onChange={(event) => setQuickForm((prev) => ({ ...prev, title: event.target.value }))}
              placeholder="Название работ"
            />
            <Input
              type="number"
              min={0}
              value={quickForm.cost}
              onChange={(event) =>
                setQuickForm((prev) => ({ ...prev, cost: Number(event.target.value) || 0 }))
              }
              placeholder="Стоимость"
            />
            <Input
              value={quickForm.replaced_parts}
              onChange={(event) =>
                setQuickForm((prev) => ({ ...prev, replaced_parts: event.target.value }))
              }
              placeholder="Детали (через запятую)"
            />
            <Textarea
              rows={3}
              value={quickForm.notes}
              onChange={(event) => setQuickForm((prev) => ({ ...prev, notes: event.target.value }))}
              placeholder="Примечания"
            />
            <div className="grid grid-cols-2 gap-2">
              <Button className="w-full" onClick={() => setShowQuickAdd(false)}>
                Отмена
              </Button>
              <Button className="w-full border-accent bg-accent text-white hover:bg-accent/90" onClick={submitQuickRecord}>
                Сохранить
              </Button>
            </div>
          </Card>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-border bg-bg-900/95 backdrop-blur">
        <div className="mx-auto grid max-w-md grid-cols-3 px-2 py-2">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`focus-ring flex min-h-11 flex-col items-center justify-center gap-1 rounded-button px-2 py-2 text-xs transition duration-200 ease-avto-out ${
                activeTab === id ? "text-accent" : "text-text-secondary hover:text-text-primary"
              }`}
              aria-current={activeTab === id ? "page" : undefined}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
