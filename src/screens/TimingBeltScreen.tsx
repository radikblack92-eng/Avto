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
import { Pencil, Settings2, Trash2 } from "lucide-react-native";
import { useGarageStore } from "../store";
import { colors, radii } from "../styles/theme";
import type { MaintenanceInterval, TimingBeltEntry } from "../types";

const EMPTY_TIMING_BELT_ENTRIES: TimingBeltEntry[] = [];
const EMPTY_MAINTENANCE_INTERVALS: MaintenanceInterval[] = [];

function parseNumber(value: string) {
  return Number(value.replace(",", ".").replace(/\s/g, ""));
}

export function TimingBeltScreen() {
  const activeVehicle = useGarageStore((state) => state.getActiveVehicle());
  const addTimingBeltEntry = useGarageStore((state) => state.addTimingBeltEntry);
  const updateTimingBeltEntry = useGarageStore((state) => state.updateTimingBeltEntry);
  const deleteTimingBeltEntry = useGarageStore((state) => state.deleteTimingBeltEntry);
  const entries = useGarageStore((state) =>
    activeVehicle
      ? state.timingBeltEntriesByVehicle[activeVehicle.id] ?? EMPTY_TIMING_BELT_ENTRIES
      : EMPTY_TIMING_BELT_ENTRIES,
  );
  const intervals = useGarageStore((state) =>
    activeVehicle
      ? state.maintenanceIntervalsByVehicle[activeVehicle.id] ?? EMPTY_MAINTENANCE_INTERVALS
      : EMPTY_MAINTENANCE_INTERVALS,
  );

  const beltInterval = intervals.find((item) => item.component_name === "Ремень ГРМ");
  const remainingKm = beltInterval && activeVehicle
    ? beltInterval.last_replaced_mileage + beltInterval.interval_km - activeVehicle.current_mileage
    : null;

  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [isFormExpanded, setIsFormExpanded] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [mileage, setMileage] = useState(activeVehicle?.current_mileage.toString() ?? "");
  const [manufacturer, setManufacturer] = useState("");
  const [price, setPrice] = useState("");
  const [nextChangeMileageInput, setNextChangeMileageInput] = useState(
    beltInterval
      ? String(beltInterval.last_replaced_mileage + beltInterval.interval_km)
      : activeVehicle
        ? String(activeVehicle.current_mileage + 60000)
        : "",
  );

  if (!activeVehicle) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Добавьте автомобиль, чтобы вести журнал ГРМ.</Text>
      </View>
    );
  }

  const replacementMileage = parseNumber(mileage);
  const replacementPrice = parseNumber(price);
  const nextChangeMileage = parseNumber(nextChangeMileageInput);
  const effectiveMileage = editingEntryId ? replacementMileage : activeVehicle.current_mileage;
  const nextInterval = nextChangeMileage > effectiveMileage ? nextChangeMileage - effectiveMileage : 0;

  const resetForm = () => {
    setEditingEntryId(null);
    setIsFormExpanded(false);
    setDate(new Date().toISOString().slice(0, 10));
    setMileage(activeVehicle.current_mileage.toString());
    setManufacturer("");
    setPrice("");
    setNextChangeMileageInput(
      beltInterval
        ? String(beltInterval.last_replaced_mileage + beltInterval.interval_km)
        : String(activeVehicle.current_mileage + 60000),
    );
  };

  const startEditEntry = (entry: TimingBeltEntry) => {
    setEditingEntryId(entry.id);
    setIsFormExpanded(true);
    setDate(entry.date);
    setMileage(String(entry.mileage));
    setManufacturer(entry.manufacturer);
    setPrice(String(entry.total_cost));
    setNextChangeMileageInput(String(entry.next_change_mileage));
  };

  const submitEntry = () => {
    const submitMileage = editingEntryId ? replacementMileage : activeVehicle.current_mileage;
    const submitInterval = nextChangeMileage > submitMileage ? nextChangeMileage - submitMileage : 0;
    const payload = {
      date,
      mileage: submitMileage,
      manufacturer,
      total_cost: replacementPrice,
      next_change_interval_km: submitInterval,
    };

    const result = editingEntryId
      ? updateTimingBeltEntry(activeVehicle.id, editingEntryId, payload)
      : addTimingBeltEntry(activeVehicle.id, payload);

    if (!result.ok) {
      Alert.alert("Не удалось сохранить замену ГРМ", result.error);
      return;
    }

    resetForm();
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.eyebrow}>Обслуживание</Text>
      <Text style={styles.title}>Ремень ГРМ</Text>
      <Text style={styles.subtitle}>
        Фиксируйте замену ремня, производителя и пробег следующей плановой замены.
      </Text>

      <View style={styles.heroCard}>
        <View style={styles.heroIcon}>
          <Settings2 size={24} color={colors.orange} />
        </View>
        <Text style={styles.heroLabel}>Следующая замена</Text>
        <Text style={styles.heroValue}>
          {remainingKm === null
            ? "Не задано"
            : remainingKm > 0
              ? `через ${remainingKm.toLocaleString("ru-RU")} км`
              : `просрочено на ${Math.abs(remainingKm).toLocaleString("ru-RU")} км`}
        </Text>
        {beltInterval ? (
          <Text style={styles.heroMeta}>
            Замена на: {(beltInterval.last_replaced_mileage + beltInterval.interval_km).toLocaleString("ru-RU")} км
          </Text>
        ) : null}
        <Text style={styles.heroMeta}>
          Текущий пробег: {activeVehicle.current_mileage.toLocaleString("ru-RU")} км
        </Text>
      </View>

      <View style={[styles.formCard, !isFormExpanded && styles.collapsedFormCard]}>
        <View style={styles.formHeader}>
          <View>
            <Text style={styles.cardTitle}>
              {editingEntryId ? "Изменить замену" : "Добавить замену"}
            </Text>
            {!isFormExpanded ? (
              <Text style={styles.collapsedHint}>Нажмите, чтобы добавить замену ГРМ</Text>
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
            <FormInput label="Дата замены" value={date} onChangeText={setDate} />
            <View style={styles.twoColumns}>
              <FormInput
                label="Пробег, км"
                value={editingEntryId ? mileage : activeVehicle.current_mileage.toString()}
                onChangeText={setMileage}
                keyboardType="numeric"
                editable={Boolean(editingEntryId)}
              />
              <FormInput
                label="Цена, ₽"
                value={price}
                onChangeText={setPrice}
                keyboardType="numeric"
              />
            </View>
            <FormInput
              label="Производитель ремня"
              value={manufacturer}
              onChangeText={setManufacturer}
            />
            <FormInput
              label="Следующая на пробеге, км"
              value={nextChangeMileageInput}
              onChangeText={setNextChangeMileageInput}
              keyboardType="numeric"
            />

            <View style={styles.previewCard}>
              <Text style={styles.previewLabel}>Ориентировочно следующая замена</Text>
              <Text style={styles.previewValue}>
                {nextChangeMileage > 0 ? `${nextChangeMileage.toLocaleString("ru-RU")} км` : "—"}
              </Text>
              <Text style={styles.previewMeta}>
                Осталось {nextInterval > 0 ? nextInterval.toLocaleString("ru-RU") : "0"} км.
                Этот пробег сразу обновит карточку «Ремень ГРМ» на главном экране.
              </Text>
            </View>

            <Pressable
              onPress={submitEntry}
              style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
            >
              <Text style={styles.primaryButtonText}>
                {editingEntryId ? "Сохранить изменения" : "Сохранить замену ГРМ"}
              </Text>
            </Pressable>
          </>
        ) : null}
      </View>

      <Text style={styles.sectionTitle}>История ГРМ</Text>
      <FlatList
        data={entries}
        keyExtractor={(item) => item.id}
        scrollEnabled={false}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Замен ремня пока нет.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.entryCard}>
            <View style={styles.entryHeader}>
              <View style={styles.entryBody}>
                <Text style={styles.entryTitle}>{item.manufacturer}</Text>
                <Text style={styles.entryMeta}>
                  {item.date} • {item.mileage.toLocaleString("ru-RU")} км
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
                    "Удалить запись ГРМ?",
                    `Запись ${item.manufacturer} от ${item.date} будет удалена.`,
                    [
                      { text: "Отмена", style: "cancel" },
                      {
                        text: "Удалить",
                        style: "destructive",
                        onPress: () => {
                          deleteTimingBeltEntry(activeVehicle.id, item.id);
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
  screen: { backgroundColor: colors.background, flex: 1 },
  content: { paddingBottom: 32, paddingHorizontal: 16 },
  eyebrow: {
    color: colors.orange,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  title: { color: colors.text, fontSize: 28, fontWeight: "900", letterSpacing: -0.7 },
  subtitle: { color: colors.textMuted, fontSize: 14, lineHeight: 20, marginTop: 6 },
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
  heroValue: { color: colors.text, fontSize: 28, fontWeight: "900", marginTop: 4 },
  heroMeta: { color: colors.textMuted, fontSize: 13, marginTop: 6 },
  formCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    gap: 13,
    marginTop: 18,
    padding: 16,
  },
  collapsedFormCard: { gap: 0, paddingVertical: 14 },
  formHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  cardTitle: { color: colors.text, fontSize: 17, fontWeight: "900" },
  collapsedHint: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
  },
  cancelEditText: { color: colors.orange, fontSize: 13, fontWeight: "900" },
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
  twoColumns: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  inputGroup: { flexGrow: 1, flexShrink: 1, gap: 7, minWidth: 140 },
  inputLabel: { color: colors.textMuted, fontSize: 13, fontWeight: "700" },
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
  disabledInput: { color: colors.textMuted, opacity: 0.85 },
  previewCard: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderRadius: radii.control,
    borderWidth: 1,
    padding: 14,
  },
  previewLabel: { color: colors.textMuted, fontSize: 13, fontWeight: "700" },
  previewValue: { color: colors.green, fontSize: 24, fontWeight: "900", marginTop: 4 },
  previewMeta: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: 4 },
  primaryButton: {
    alignItems: "center",
    backgroundColor: colors.orange,
    borderRadius: radii.control,
    paddingVertical: 14,
  },
  primaryButtonText: { color: colors.white, fontSize: 15, fontWeight: "900" },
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
    gap: 12,
    justifyContent: "space-between",
  },
  entryBody: { flex: 1 },
  entryTitle: { color: colors.text, fontSize: 16, fontWeight: "900" },
  entryMeta: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: 5 },
  entryCost: { color: colors.green, fontSize: 15, fontWeight: "900" },
  entryActions: { flexDirection: "row", gap: 8, marginTop: 14 },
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
  entryActionText: { color: colors.orange, fontSize: 12, fontWeight: "900" },
  deleteActionText: { color: colors.red },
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
  emptyText: { color: colors.textMuted, fontSize: 15, textAlign: "center" },
  pressed: { opacity: 0.72 },
});
