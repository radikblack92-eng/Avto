import { useState } from "react";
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
import { Droplets, Pencil, Trash2 } from "lucide-react-native";
import { useGarageStore } from "../store";
import { colors, radii } from "../styles/theme";
import type { MaintenanceInterval, OilEntry, OilTopUpEntry } from "../types";

const EMPTY_OIL_ENTRIES: OilEntry[] = [];
const EMPTY_OIL_TOP_UP_ENTRIES: OilTopUpEntry[] = [];
const EMPTY_MAINTENANCE_INTERVALS: MaintenanceInterval[] = [];

function parseNumber(value: string) {
  return Number(value.replace(",", ".").replace(/\s/g, ""));
}

export function OilScreen() {
  const activeVehicle = useGarageStore((state) => state.getActiveVehicle());
  const addOilEntry = useGarageStore((state) => state.addOilEntry);
  const updateOilEntry = useGarageStore((state) => state.updateOilEntry);
  const deleteOilEntry = useGarageStore((state) => state.deleteOilEntry);
  const addOilTopUpEntry = useGarageStore((state) => state.addOilTopUpEntry);
  const updateOilTopUpEntry = useGarageStore((state) => state.updateOilTopUpEntry);
  const deleteOilTopUpEntry = useGarageStore((state) => state.deleteOilTopUpEntry);
  const entries = useGarageStore((state) =>
    activeVehicle
      ? state.oilEntriesByVehicle[activeVehicle.id] ?? EMPTY_OIL_ENTRIES
      : EMPTY_OIL_ENTRIES,
  );
  const topUpEntries = useGarageStore((state) =>
    activeVehicle
      ? state.oilTopUpEntriesByVehicle[activeVehicle.id] ?? EMPTY_OIL_TOP_UP_ENTRIES
      : EMPTY_OIL_TOP_UP_ENTRIES,
  );
  const intervals = useGarageStore((state) =>
    activeVehicle
      ? state.maintenanceIntervalsByVehicle[activeVehicle.id] ?? EMPTY_MAINTENANCE_INTERVALS
      : EMPTY_MAINTENANCE_INTERVALS,
  );

  const oilInterval = intervals.find((item) => item.component_name === "Масло ДВС");
  const remainingKm = oilInterval && activeVehicle
    ? oilInterval.last_replaced_mileage + oilInterval.interval_km - activeVehicle.current_mileage
    : null;

  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [isFormExpanded, setIsFormExpanded] = useState(false);
  const [editingTopUpId, setEditingTopUpId] = useState<string | null>(null);
  const [isTopUpFormExpanded, setIsTopUpFormExpanded] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [mileage, setMileage] = useState(activeVehicle?.current_mileage.toString() ?? "");
  const [liters, setLiters] = useState("");
  const [price, setPrice] = useState("");
  const [nextChangeMileageInput, setNextChangeMileageInput] = useState(
    oilInterval
      ? String(oilInterval.last_replaced_mileage + oilInterval.interval_km)
      : activeVehicle
        ? String(activeVehicle.current_mileage + 10000)
        : "",
  );
  const [topUpDate, setTopUpDate] = useState(new Date().toISOString().slice(0, 10));
  const [topUpMileage, setTopUpMileage] = useState(activeVehicle?.current_mileage.toString() ?? "");
  const [topUpLiters, setTopUpLiters] = useState("");
  const [topUpOilName, setTopUpOilName] = useState("");
  const [topUpPrice, setTopUpPrice] = useState("");
  const [topUpNotes, setTopUpNotes] = useState("");

  if (!activeVehicle) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Добавьте автомобиль, чтобы вести журнал масла.</Text>
      </View>
    );
  }

  const oilMileage = parseNumber(mileage);
  const oilLiters = parseNumber(liters);
  const oilPrice = parseNumber(price);
  const nextChangeMileage = parseNumber(nextChangeMileageInput);
  const effectiveOilMileage = editingEntryId ? oilMileage : activeVehicle.current_mileage;
  const nextInterval =
    nextChangeMileage > effectiveOilMileage ? nextChangeMileage - effectiveOilMileage : 0;
  const latestOilMileage = entries[0]?.mileage ?? oilInterval?.last_replaced_mileage ?? null;
  const topUpsAfterLastOil = latestOilMileage === null
    ? []
    : topUpEntries.filter((entry) => entry.mileage >= latestOilMileage);
  const topUpLitersAfterLastOil = topUpsAfterLastOil.reduce((sum, entry) => sum + entry.liters, 0);
  const oilUsageDistance =
    latestOilMileage !== null ? Math.max(activeVehicle.current_mileage - latestOilMileage, 0) : 0;
  const oilConsumptionPer1000 =
    oilUsageDistance > 0 ? (topUpLitersAfterLastOil / oilUsageDistance) * 1000 : 0;

  const resetForm = () => {
    setEditingEntryId(null);
    setIsFormExpanded(false);
    setDate(new Date().toISOString().slice(0, 10));
    setMileage(activeVehicle.current_mileage.toString());
    setLiters("");
    setPrice("");
    setNextChangeMileageInput(
      oilInterval
        ? String(oilInterval.last_replaced_mileage + oilInterval.interval_km)
        : String(activeVehicle.current_mileage + 10000),
    );
  };

  const resetTopUpForm = () => {
    setEditingTopUpId(null);
    setIsTopUpFormExpanded(false);
    setTopUpDate(new Date().toISOString().slice(0, 10));
    setTopUpMileage(activeVehicle.current_mileage.toString());
    setTopUpLiters("");
    setTopUpOilName("");
    setTopUpPrice("");
    setTopUpNotes("");
  };

  const startEditEntry = (entry: OilEntry) => {
    setEditingEntryId(entry.id);
    setIsFormExpanded(true);
    setDate(entry.date);
    setMileage(String(entry.mileage));
    setLiters(String(entry.liters));
    setPrice(String(entry.total_cost));
    setNextChangeMileageInput(String(entry.next_change_mileage));
  };

  const startEditTopUp = (entry: OilTopUpEntry) => {
    setEditingTopUpId(entry.id);
    setIsTopUpFormExpanded(true);
    setTopUpDate(entry.date);
    setTopUpMileage(String(entry.mileage));
    setTopUpLiters(String(entry.liters));
    setTopUpOilName(entry.oil_name);
    setTopUpPrice(String(entry.total_cost));
    setTopUpNotes(entry.notes);
  };

  const submitOilEntry = () => {
    const effectiveMileage = editingEntryId ? oilMileage : activeVehicle.current_mileage;
    const effectiveNextInterval =
      nextChangeMileage > effectiveMileage ? nextChangeMileage - effectiveMileage : 0;
    const payload = {
      date,
      mileage: effectiveMileage,
      liters: oilLiters,
      total_cost: oilPrice,
      next_change_interval_km: effectiveNextInterval,
    };

    const result = editingEntryId
      ? updateOilEntry(activeVehicle.id, editingEntryId, payload)
      : addOilEntry(activeVehicle.id, payload);

    if (!result.ok) {
      Alert.alert("Не удалось сохранить масло", result.error);
      return;
    }

    resetForm();
  };

  const submitOilTopUp = () => {
    const payload = {
      date: topUpDate,
      mileage: editingTopUpId ? parseNumber(topUpMileage) : activeVehicle.current_mileage,
      liters: parseNumber(topUpLiters),
      oil_name: topUpOilName,
      total_cost: parseNumber(topUpPrice) || 0,
      notes: topUpNotes,
    };

    const result = editingTopUpId
      ? updateOilTopUpEntry(activeVehicle.id, editingTopUpId, payload)
      : addOilTopUpEntry(activeVehicle.id, payload);

    if (!result.ok) {
      Alert.alert("Не удалось сохранить доливку", result.error);
      return;
    }

    resetTopUpForm();
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.eyebrow}>Обслуживание</Text>
      <Text style={styles.title}>Масло ДВС</Text>
      <Text style={styles.subtitle}>
        Записывайте замену масла и задавайте интервал до следующей замены.
      </Text>

      <View style={styles.heroCard}>
        <View style={styles.heroIcon}>
          <Droplets size={24} color={colors.orange} />
        </View>
        <Text style={styles.heroLabel}>Следующая замена</Text>
        <Text style={styles.heroValue}>
          {remainingKm === null
            ? "Не задано"
            : remainingKm > 0
              ? `через ${remainingKm.toLocaleString("ru-RU")} км`
              : `просрочено на ${Math.abs(remainingKm).toLocaleString("ru-RU")} км`}
        </Text>
        {oilInterval ? (
          <Text style={styles.heroMeta}>
            Последняя замена: {oilInterval.last_replaced_mileage.toLocaleString("ru-RU")} км
          </Text>
        ) : null}
        <Text style={styles.heroMeta}>
          Текущий пробег: {activeVehicle.current_mileage.toLocaleString("ru-RU")} км
        </Text>
        <View style={styles.topUpStatsRow}>
          <View style={styles.topUpStat}>
            <Text style={styles.topUpStatLabel}>Долито после замены</Text>
            <Text style={styles.topUpStatValue}>{topUpLitersAfterLastOil.toFixed(1)} л</Text>
          </View>
          <View style={styles.topUpStat}>
            <Text style={styles.topUpStatLabel}>Расход масла</Text>
            <Text style={styles.topUpStatValue}>
              {oilConsumptionPer1000 > 0 ? `${oilConsumptionPer1000.toFixed(2)} л` : "—"}
            </Text>
            <Text style={styles.topUpStatSub}>/1000 км</Text>
          </View>
        </View>
      </View>

      <View style={[styles.formCard, !isFormExpanded && styles.collapsedFormCard]}>
        <View style={styles.formHeader}>
          <View>
            <Text style={styles.cardTitle}>
              {editingEntryId ? "Изменить замену" : "Добавить замену"}
            </Text>
            {!isFormExpanded ? (
              <Text style={styles.collapsedHint}>Нажмите, чтобы добавить замену масла</Text>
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
            <FormInput label="Когда залил" value={date} onChangeText={setDate} />
            <View style={styles.twoColumns}>
              <FormInput
                label="Пробег, км"
                value={editingEntryId ? mileage : activeVehicle.current_mileage.toString()}
                onChangeText={setMileage}
                keyboardType="numeric"
                editable={Boolean(editingEntryId)}
              />
              <FormInput
                label="Сколько залил, л"
                value={liters}
                onChangeText={setLiters}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.twoColumns}>
              <FormInput
                label="Цена за масло, ₽"
                value={price}
                onChangeText={setPrice}
                keyboardType="numeric"
              />
              <FormInput
                label="Следующая на пробеге, км"
                value={nextChangeMileageInput}
                onChangeText={setNextChangeMileageInput}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.previewCard}>
              <Text style={styles.previewLabel}>Следующая замена на пробеге</Text>
              <Text style={styles.previewValue}>
                {nextChangeMileage > 0 ? `${nextChangeMileage.toLocaleString("ru-RU")} км` : "—"}
              </Text>
              <Text style={styles.previewMeta}>
                Осталось {nextInterval > 0 ? nextInterval.toLocaleString("ru-RU") : "0"} км.
                Этот пробег сразу обновит карточку «Масло ДВС» на главном экране.
              </Text>
            </View>

            <Pressable
              onPress={submitOilEntry}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
            >
              <Text style={styles.primaryButtonText}>
                {editingEntryId ? "Сохранить изменения" : "Сохранить замену масла"}
              </Text>
            </Pressable>
          </>
        ) : null}
      </View>

      <View style={[styles.formCard, !isTopUpFormExpanded && styles.collapsedFormCard]}>
        <View style={styles.formHeader}>
          <View>
            <Text style={styles.cardTitle}>
              {editingTopUpId ? "Изменить доливку" : "Доливка масла"}
            </Text>
            {!isTopUpFormExpanded ? (
              <Text style={styles.collapsedHint}>Нажмите, чтобы записать доливку масла</Text>
            ) : null}
          </View>
          {isTopUpFormExpanded ? (
            <Pressable onPress={resetTopUpForm} hitSlop={10}>
              <Text style={styles.cancelEditText}>{editingTopUpId ? "Отмена" : "Свернуть"}</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => setIsTopUpFormExpanded(true)}
              style={({ pressed }) => [styles.expandButton, pressed && styles.pressed]}
            >
              <Text style={styles.expandButtonText}>+</Text>
            </Pressable>
          )}
        </View>

        {isTopUpFormExpanded ? (
          <>
            <FormInput label="Когда долил" value={topUpDate} onChangeText={setTopUpDate} />
            <View style={styles.twoColumns}>
              <FormInput
                label="Пробег, км"
                value={editingTopUpId ? topUpMileage : activeVehicle.current_mileage.toString()}
                onChangeText={setTopUpMileage}
                keyboardType="numeric"
                editable={Boolean(editingTopUpId)}
              />
              <FormInput
                label="Сколько долил, л"
                value={topUpLiters}
                onChangeText={setTopUpLiters}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.twoColumns}>
              <FormInput
                label="Масло / вязкость"
                value={topUpOilName}
                onChangeText={setTopUpOilName}
              />
              <FormInput
                label="Цена, ₽"
                value={topUpPrice}
                onChangeText={setTopUpPrice}
                keyboardType="numeric"
              />
            </View>
            <FormInput label="Заметка" value={topUpNotes} onChangeText={setTopUpNotes} />

            <View style={styles.previewCard}>
              <Text style={styles.previewLabel}>Доливка</Text>
              <Text style={styles.previewValue}>
                {parseNumber(topUpLiters) > 0 ? `${parseNumber(topUpLiters).toFixed(1)} л` : "—"}
              </Text>
              <Text style={styles.previewMeta}>
                Доливка не меняет интервал следующей замены, но влияет на аналитику расхода масла.
              </Text>
            </View>

            <Pressable
              onPress={submitOilTopUp}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
            >
              <Text style={styles.primaryButtonText}>
                {editingTopUpId ? "Сохранить изменения" : "Сохранить доливку"}
              </Text>
            </Pressable>
          </>
        ) : null}
      </View>

      <Text style={styles.sectionTitle}>История масла</Text>
      <FlatList
        data={entries}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Замен масла пока нет.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.entryCard}>
            <View style={styles.entryHeader}>
              <View>
                <Text style={styles.entryTitle}>{item.date}</Text>
                <Text style={styles.entryMeta}>
                  {item.mileage.toLocaleString("ru-RU")} км • {item.liters.toFixed(1)} л
                </Text>
              </View>
              <Text style={styles.entryCost}>{item.total_cost.toLocaleString("ru-RU")} ₽</Text>
            </View>
            <Text style={styles.entryMeta}>
              Следующая через {item.next_change_interval_km.toLocaleString("ru-RU")} км • на{" "}
              {item.next_change_mileage.toLocaleString("ru-RU")} км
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
                    "Удалить запись масла?",
                    `Запись от ${item.date} будет удалена.`,
                    [
                      { text: "Отмена", style: "cancel" },
                      {
                        text: "Удалить",
                        style: "destructive",
                        onPress: () => {
                          deleteOilEntry(activeVehicle.id, item.id);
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
        )}
      />

      <Text style={styles.sectionTitle}>История доливок</Text>
      <FlatList
        data={topUpEntries}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Доливок масла пока нет.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.entryCard}>
            <View style={styles.entryHeader}>
              <View>
                <Text style={styles.entryTitle}>{item.oil_name || "Масло"}</Text>
                <Text style={styles.entryMeta}>
                  {item.date} • {item.mileage.toLocaleString("ru-RU")} км • {item.liters.toFixed(1)} л
                </Text>
              </View>
              <Text style={styles.entryCost}>{item.total_cost.toLocaleString("ru-RU")} ₽</Text>
            </View>
            {item.notes ? <Text style={styles.entryMeta}>{item.notes}</Text> : null}
            <View style={styles.entryActions}>
              <Pressable
                onPress={() => startEditTopUp(item)}
                style={({ pressed }) => [styles.entryActionButton, pressed && styles.pressed]}
              >
                <Pencil size={15} color={colors.orange} />
                <Text style={styles.entryActionText}>Изменить</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  Alert.alert(
                    "Удалить доливку?",
                    `Доливка от ${item.date} будет удалена.`,
                    [
                      { text: "Отмена", style: "cancel" },
                      {
                        text: "Удалить",
                        style: "destructive",
                        onPress: () => {
                          deleteOilTopUpEntry(activeVehicle.id, item.id);
                          if (editingTopUpId === item.id) {
                            resetTopUpForm();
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
        )}
      />
    </ScrollView>
  );
}

function FormInput({
  editable = true,
  label,
  keyboardType = "default",
  onChangeText,
  value,
}: {
  editable?: boolean;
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
        editable={editable}
        style={[styles.input, !editable && styles.disabledInput]}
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
  heroCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    marginTop: 18,
    padding: 18,
  },
  heroIcon: {
    alignItems: "center",
    backgroundColor: colors.orangeSoft,
    borderRadius: 16,
    height: 44,
    justifyContent: "center",
    marginBottom: 12,
    width: 44,
  },
  heroLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  heroValue: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "900",
    marginTop: 4,
  },
  heroMeta: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 6,
  },
  topUpStatsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  topUpStat: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    flex: 1,
    padding: 12,
  },
  topUpStatLabel: {
    color: colors.textSubtle,
    fontSize: 11,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  topUpStatValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
    marginTop: 4,
  },
  topUpStatSub: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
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
  formHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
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
  cancelEditText: {
    color: colors.orange,
    fontSize: 13,
    fontWeight: "900",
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
  twoColumns: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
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
  disabledInput: {
    color: colors.textMuted,
    opacity: 0.85,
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
    lineHeight: 19,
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
