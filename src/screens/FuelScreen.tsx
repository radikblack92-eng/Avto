import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Fuel, Gauge, Pencil, ReceiptText, Trash2 } from "lucide-react-native";
import { useGarageStore } from "../store";
import { colors, radii } from "../styles/theme";
import type { FuelEntry, FuelType } from "../types";

const fuelTypes: FuelType[] = ["АИ-92", "АИ-95", "АИ-98", "Дизель", "Газ"];
const EMPTY_FUEL_ENTRIES: FuelEntry[] = [];

function parseNumber(value: string) {
  return Number(value.replace(",", ".").replace(/\s/g, ""));
}

export function FuelScreen() {
  const insets = useSafeAreaInsets();
  const activeVehicle = useGarageStore((state) => state.getActiveVehicle());
  const addFuelEntry = useGarageStore((state) => state.addFuelEntry);
  const updateFuelEntry = useGarageStore((state) => state.updateFuelEntry);
  const deleteFuelEntry = useGarageStore((state) => state.deleteFuelEntry);
  const entries = useGarageStore((state) =>
    activeVehicle
      ? state.fuelEntriesByVehicle[activeVehicle.id] ?? EMPTY_FUEL_ENTRIES
      : EMPTY_FUEL_ENTRIES,
  );

  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [isFormExpanded, setIsFormExpanded] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [fuelType, setFuelType] = useState<FuelType>("АИ-95");
  const [liters, setLiters] = useState("");
  const [price, setPrice] = useState("");
  const [mileage, setMileage] = useState(activeVehicle?.current_mileage.toString() ?? "");
  const [distance, setDistance] = useState("");

  const draftLiters = parseNumber(liters);
  const draftPrice = parseNumber(price);
  const draftDistance = parseNumber(distance);
  const draftTotal = Number.isFinite(draftLiters * draftPrice)
    ? Math.round(draftLiters * draftPrice)
    : 0;
  const draftConsumption =
    draftDistance > 0 && draftLiters > 0 ? (draftLiters / draftDistance) * 100 : 0;

  const stats = useMemo(() => {
    const totalLiters = entries.reduce((sum, entry) => sum + entry.liters, 0);
    const totalCost = entries.reduce((sum, entry) => sum + entry.total_cost, 0);
    const totalDistance = entries.reduce((sum, entry) => sum + entry.distance_km, 0);
    const averagePrice = totalLiters > 0 ? totalCost / totalLiters : 0;
    const consumption = totalDistance > 0 ? (totalLiters / totalDistance) * 100 : 0;
    const costPerKm = totalDistance > 0 ? totalCost / totalDistance : 0;

    return {
      averagePrice,
      consumption,
      costPerKm,
      totalCost,
      totalDistance,
      totalLiters,
    };
  }, [entries]);

  if (!activeVehicle) {
    return (
      <View style={[styles.emptyContainer, { paddingTop: insets.top }]}>
        <Text style={styles.emptyText}>Добавьте автомобиль, чтобы вести учет топлива.</Text>
      </View>
    );
  }

  const resetForm = () => {
    setEditingEntryId(null);
    setIsFormExpanded(false);
    setDate(new Date().toISOString().slice(0, 10));
    setFuelType("АИ-95");
    setLiters("");
    setPrice("");
    setDistance("");
    setMileage(activeVehicle.current_mileage.toString());
  };

  const startEditEntry = (entry: FuelEntry) => {
    setEditingEntryId(entry.id);
    setIsFormExpanded(true);
    setDate(entry.date);
    setFuelType(entry.fuel_type);
    setLiters(String(entry.liters));
    setPrice(String(entry.price_per_liter));
    setMileage(String(entry.mileage));
    setDistance(String(entry.distance_km));
  };

  const submitFuelEntry = () => {
    const payload = {
      date,
      fuel_type: fuelType,
      liters: draftLiters,
      price_per_liter: draftPrice,
      mileage: parseNumber(mileage),
      distance_km: draftDistance,
    };

    const result = editingEntryId
      ? updateFuelEntry(activeVehicle.id, editingEntryId, payload)
      : addFuelEntry(activeVehicle.id, payload);

    if (!result.ok) {
      Alert.alert("Не удалось сохранить заправку", result.error);
      return;
    }

    resetForm();
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.eyebrow}>Расходы</Text>
      <Text style={styles.title}>Топливо</Text>
      <Text style={styles.subtitle}>
        Записывайте заправки и смотрите расход, цену километра и среднюю цену литра.
      </Text>

      <View style={styles.statsGrid}>
        <StatCard
          icon={<Fuel size={19} color={colors.orange} />}
          label="Расход"
          value={stats.consumption > 0 ? `${stats.consumption.toFixed(1)} л` : "—"}
          suffix="/100 км"
        />
        <StatCard
          icon={<ReceiptText size={19} color={colors.green} />}
          label="Цена км"
          value={stats.costPerKm > 0 ? `${stats.costPerKm.toFixed(1)} ₽` : "—"}
          suffix="/км"
        />
        <StatCard
          icon={<Gauge size={19} color={colors.orange} />}
          label="Средняя"
          value={stats.averagePrice > 0 ? `${stats.averagePrice.toFixed(1)} ₽` : "—"}
          suffix="/л"
        />
      </View>

      <View style={[styles.formCard, !isFormExpanded && styles.collapsedFormCard]}>
        <View style={styles.formHeader}>
          <View>
            <Text style={styles.cardTitle}>
              {editingEntryId ? "Изменить заправку" : "Новая заправка"}
            </Text>
            {!isFormExpanded ? (
              <Text style={styles.collapsedHint}>Нажмите, чтобы добавить расход топлива</Text>
            ) : null}
          </View>
          {isFormExpanded ? (
            <Pressable onPress={resetForm} hitSlop={10}>
              <Text style={styles.cancelEditText}>{editingEntryId ? "Отмена" : "Свернуть"}</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => setIsFormExpanded(true)}
              style={({ pressed }) => [styles.expandButton, pressed && styles.pressed]}
            >
              <Text style={styles.expandButtonText}>+</Text>
            </Pressable>
          )}
        </View>

        {isFormExpanded ? (
          <>
            <FormInput label="Дата" value={date} onChangeText={setDate} />
            <Text style={styles.inputLabel}>Тип топлива</Text>
            <View style={styles.fuelTypeRow}>
              {fuelTypes.map((type) => (
                <Pressable
                  key={type}
                  onPress={() => setFuelType(type)}
                  style={[styles.chip, fuelType === type && styles.chipActive]}
                >
                  <Text style={[styles.chipText, fuelType === type && styles.chipTextActive]}>
                    {type}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.twoColumns}>
              <FormInput
                label="Сколько залил, л"
                value={liters}
                onChangeText={setLiters}
                keyboardType="decimal-pad"
              />
              <FormInput
                label="Цена за литр, ₽"
                value={price}
                onChangeText={setPrice}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.twoColumns}>
              <FormInput
                label="Пробег авто, км"
                value={mileage}
                onChangeText={setMileage}
                keyboardType="numeric"
              />
              <FormInput
                label="Проехал, км"
                value={distance}
                onChangeText={setDistance}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.previewCard}>
              <Text style={styles.previewLabel}>Итого</Text>
              <Text style={styles.previewValue}>{draftTotal.toLocaleString("ru-RU")} ₽</Text>
              <Text style={styles.previewMeta}>
                {draftConsumption > 0
                  ? `Расход: ${draftConsumption.toFixed(1)} л/100 км`
                  : "Расход появится после ввода дистанции"}
              </Text>
            </View>

            <Pressable
              onPress={submitFuelEntry}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
            >
              <Text style={styles.primaryButtonText}>
                {editingEntryId ? "Сохранить изменения" : "Сохранить заправку"}
              </Text>
            </Pressable>
          </>
        ) : null}
      </View>

      <Text style={styles.sectionTitle}>История заправок</Text>
      <FlatList
        data={entries}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Заправок пока нет.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const consumption =
            item.distance_km > 0 ? (item.liters / item.distance_km) * 100 : 0;

          return (
            <View style={styles.entryCard}>
              <View style={styles.entryHeader}>
                <View>
                  <Text style={styles.entryTitle}>{item.fuel_type}</Text>
                  <Text style={styles.entryMeta}>
                    {item.date} • {item.mileage.toLocaleString("ru-RU")} км
                  </Text>
                </View>
                <Text style={styles.entryCost}>{item.total_cost.toLocaleString("ru-RU")} ₽</Text>
              </View>
              <Text style={styles.entryMeta}>
                {item.liters.toFixed(1)} л × {item.price_per_liter.toFixed(1)} ₽/л •{" "}
                {item.distance_km.toLocaleString("ru-RU")} км
              </Text>
              <Text style={styles.consumptionText}>
                {consumption > 0 ? `${consumption.toFixed(1)} л/100 км` : "Расход не рассчитан"}
              </Text>
              <View style={styles.entryActions}>
                <Pressable
                  onPress={() => startEditEntry(item)}
                  style={({ pressed }) => [styles.entryActionButton, pressed && styles.pressed]}
                >
                  <Pencil size={15} color={colors.orange} />
                  <Text style={styles.entryActionText}>Изменить</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    Alert.alert(
                      "Удалить заправку?",
                      `${item.fuel_type} от ${item.date} будет удалена из истории.`,
                      [
                        { text: "Отмена", style: "cancel" },
                        {
                          text: "Удалить",
                          style: "destructive",
                          onPress: () => {
                            deleteFuelEntry(activeVehicle.id, item.id);
                            if (editingEntryId === item.id) {
                              resetForm();
                            }
                          },
                        },
                      ],
                    );
                  }}
                  style={({ pressed }) => [
                    styles.entryActionButton,
                    styles.deleteActionButton,
                    pressed && styles.pressed,
                  ]}
                >
                  <Trash2 size={15} color={colors.red} />
                  <Text style={[styles.entryActionText, styles.deleteActionText]}>Удалить</Text>
                </Pressable>
              </View>
            </View>
          );
        }}
      />
    </ScrollView>
  );
}

function StatCard({
  icon,
  label,
  suffix,
  value,
}: {
  icon: ReactNode;
  label: string;
  suffix: string;
  value: string;
}) {
  return (
    <View style={styles.statCard}>
      {icon}
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statSuffix}>{suffix}</Text>
    </View>
  );
}

function FormInput({
  label,
  keyboardType = "default",
  onChangeText,
  value,
}: {
  label: string;
  keyboardType?: KeyboardTypeOptions;
  onChangeText: (value: string) => void;
  value: string;
}) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholderTextColor={colors.textSubtle}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.background,
    flex: 1,
  },
  content: {
    paddingBottom: 32,
    paddingHorizontal: 16,
  },
  eyebrow: {
    color: colors.orange,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: -0.7,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 18,
  },
  statCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 20,
    borderWidth: 1,
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 100,
    padding: 13,
  },
  statLabel: {
    color: colors.textSubtle,
    fontSize: 11,
    fontWeight: "800",
    marginTop: 8,
    textTransform: "uppercase",
  },
  statValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
    marginTop: 4,
  },
  statSuffix: {
    color: colors.textSubtle,
    fontSize: 11,
    marginTop: 2,
  },
  formCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    gap: 13,
    marginTop: 18,
    padding: 16,
  },
  collapsedFormCard: {
    gap: 0,
    paddingVertical: 14,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900",
  },
  collapsedHint: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
  },
  formHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  expandButton: {
    alignItems: "center",
    backgroundColor: colors.orange,
    borderRadius: 16,
    height: 34,
    justifyContent: "center",
    width: 34,
  },
  expandButtonText: {
    color: colors.white,
    fontSize: 22,
    fontWeight: "900",
    lineHeight: 24,
  },
  cancelEditText: {
    color: colors.orange,
    fontSize: 13,
    fontWeight: "900",
  },
  inputGroup: {
    flexGrow: 1,
    flexShrink: 1,
    gap: 7,
    minWidth: 140,
  },
  inputLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700",
  },
  input: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderRadius: radii.control,
    borderWidth: 1,
    color: colors.text,
    fontSize: 15,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  fuelTypeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  chipActive: {
    backgroundColor: colors.orange,
    borderColor: colors.orange,
  },
  chipText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "800",
  },
  chipTextActive: {
    color: colors.white,
  },
  twoColumns: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  previewCard: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderRadius: radii.control,
    borderWidth: 1,
    padding: 14,
  },
  previewLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700",
  },
  previewValue: {
    color: colors.green,
    fontSize: 24,
    fontWeight: "900",
    marginTop: 4,
  },
  previewMeta: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 4,
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: colors.orange,
    borderRadius: radii.control,
    paddingVertical: 14,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "900",
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
    marginBottom: 12,
    marginTop: 22,
  },
  entryCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    marginBottom: 12,
    padding: 16,
  },
  entryHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  entryTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
  },
  entryMeta: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
  entryCost: {
    color: colors.green,
    fontSize: 15,
    fontWeight: "900",
  },
  consumptionText: {
    color: colors.orange,
    fontSize: 13,
    fontWeight: "800",
    marginTop: 8,
  },
  entryActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
  },
  entryActionButton: {
    alignItems: "center",
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  deleteActionButton: {
    backgroundColor: "rgba(239,68,68,0.1)",
    borderColor: "rgba(239,68,68,0.28)",
  },
  entryActionText: {
    color: colors.orange,
    fontSize: 12,
    fontWeight: "900",
  },
  deleteActionText: {
    color: colors.red,
  },
  emptyContainer: {
    alignItems: "center",
    backgroundColor: colors.background,
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    padding: 16,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 15,
    textAlign: "center",
  },
  pressed: {
    opacity: 0.72,
  },
});
