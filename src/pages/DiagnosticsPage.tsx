import { useState } from "react";
import { Card } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { Textarea } from "../components/ui/Textarea";
import { useGarageStore } from "../store/useGarageStore";
import { formatDate, integer } from "../utils/format";

export function DiagnosticsPage() {
  const entries = useGarageStore((state) => state.diagnosticEntries);
  const addDiagnosticEntry = useGarageStore((state) => state.addDiagnosticEntry);
  const vehicleMileage = useGarageStore((state) => state.vehicle.current_mileage);

  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    mileage: vehicleMileage,
    obd2_code: "",
    symptoms: "",
    mechanic_recommendation: "",
  });

  const submit = () => {
    if (!form.obd2_code.trim()) {
      return;
    }

    addDiagnosticEntry({
      ...form,
      obd2_code: form.obd2_code.trim().toUpperCase(),
      symptoms: form.symptoms.trim(),
      mechanic_recommendation: form.mechanic_recommendation.trim(),
    });

    setForm((prev) => ({
      ...prev,
      obd2_code: "",
      symptoms: "",
      mechanic_recommendation: "",
    }));
  };

  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-200">Новая диагностика</h2>
        <Input
          type="date"
          value={form.date}
          onChange={(event) => setForm((prev) => ({ ...prev, date: event.target.value }))}
        />
        <Input
          type="number"
          min={0}
          value={form.mileage}
          onChange={(event) =>
            setForm((prev) => ({ ...prev, mileage: Number(event.target.value) || 0 }))
          }
          placeholder="Пробег"
        />
        <Input
          value={form.obd2_code}
          onChange={(event) => setForm((prev) => ({ ...prev, obd2_code: event.target.value }))}
          placeholder="OBD2 код (например, P0420)"
        />
        <Textarea
          value={form.symptoms}
          onChange={(event) => setForm((prev) => ({ ...prev, symptoms: event.target.value }))}
          rows={3}
          placeholder="Симптомы неисправности"
        />
        <Textarea
          value={form.mechanic_recommendation}
          onChange={(event) =>
            setForm((prev) => ({ ...prev, mechanic_recommendation: event.target.value }))
          }
          rows={3}
          placeholder="Рекомендации механика"
        />
        <Button onClick={submit}>Сохранить диагностику</Button>
      </Card>

      <div className="space-y-3">
        {entries.map((entry) => (
          <Card key={entry.id}>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs text-zinc-500">
                {formatDate(entry.date)} · {integer.format(entry.mileage)} км
              </p>
              <p className="rounded-lg border border-amber-700/60 bg-amber-500/10 px-2 py-1 text-xs font-semibold text-amber-300">
                {entry.obd2_code}
              </p>
            </div>
            <p className="text-sm text-zinc-200">{entry.symptoms || "Симптомы не указаны"}</p>
            <p className="mt-2 text-sm text-zinc-400">
              {entry.mechanic_recommendation || "Рекомендации не указаны"}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
