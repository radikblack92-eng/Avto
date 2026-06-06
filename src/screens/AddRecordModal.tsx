import { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useGarageStore } from "../store";
import type { ServiceCategory } from "../types";
import type { RootStackParamList } from "../navigation";
import { colors, radii } from "../styles/theme";

type Props = NativeStackScreenProps<RootStackParamList, "AddRecordModal">;

const categories: ServiceCategory[] = [
  "Двигатель",
  "Трансмиссия",
  "Электрика",
  "Ходовая",
  "Кузов",
];

export function AddRecordModal({ navigation, route }: Props) {
  const activeVehicle = useGarageStore((state) => state.getActiveVehicle());
  const getServiceRecordsForVehicle = useGarageStore(
    (state) => state.getServiceRecordsForVehicle,
  );
  const addServiceRecord = useGarageStore((state) => state.addServiceRecord);
  const updateServiceRecord = useGarageStore((state) => state.updateServiceRecord);

  const editingRecordId = route.params?.recordId;
  const editingRecord = useMemo(() => {
    if (!activeVehicle || !editingRecordId) {
      return null;
    }

    return getServiceRecordsForVehicle(activeVehicle.id).find(
      (record) => record.id === editingRecordId,
    ) ?? null;
  }, [activeVehicle, editingRecordId, getServiceRecordsForVehicle]);

  const [date, setDate] = useState(editingRecord?.date ?? new Date().toISOString().slice(0, 10));
  const [mileage, setMileage] = useState(editingRecord ? String(editingRecord.mileage) : "");
  const [category, setCategory] = useState<ServiceCategory>(
    editingRecord?.category ?? "Двигатель",
  );
  const [title, setTitle] = useState(editingRecord?.title ?? "");
  const [laborCost, setLaborCost] = useState(
    editingRecord ? String(editingRecord.labor_cost) : "",
  );
  const [partsCost, setPartsCost] = useState(
    editingRecord ? String(editingRecord.parts_cost) : "",
  );
  const [notes, setNotes] = useState(editingRecord?.notes ?? "");
  const [parts, setParts] = useState(editingRecord?.replaced_parts.join(", ") ?? "");
  const [errorText, setErrorText] = useState<string | null>(null);

  const totalCost = (Number(laborCost) || 0) + (Number(partsCost) || 0);
  const canSubmit = activeVehicle && title.trim().length > 2 && Number(mileage) > 0;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>{editingRecordId ? "Изменить запись" : "Новая запись"}</Text>
      <Text style={styles.subtitle}>
        {editingRecordId
          ? "Обновите данные обслуживания или ремонта."
          : "Добавьте обслуживание, ремонт или замену деталей."}
      </Text>

      <View style={styles.formCard}>
        <FormInput label="Дата (YYYY-MM-DD)" value={date} onChangeText={setDate} />
        <FormInput
          label="Пробег на момент ремонта"
          value={mileage}
          onChangeText={setMileage}
          keyboardType="numeric"
        />
        <FormInput label="Название работ" value={title} onChangeText={setTitle} />
        <FormInput
          label="Стоимость работ, ₽"
          value={laborCost}
          onChangeText={setLaborCost}
          keyboardType="numeric"
        />
        <FormInput
          label="Стоимость запчастей, ₽"
          value={partsCost}
          onChangeText={setPartsCost}
          keyboardType="numeric"
        />
        <FormInput
          label="Заметки"
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={3}
        />
        <FormInput
          label="Список деталей (через запятую)"
          value={parts}
          onChangeText={setParts}
        />
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>Итого по записи</Text>
          <Text style={styles.totalValue}>
            {totalCost.toLocaleString("ru-RU")} ₽
          </Text>
        </View>
      </View>

      <Text style={styles.categoryLabel}>
        Категория
      </Text>
      <View style={styles.categoryGrid}>
        {categories.map((item) => (
          <Pressable
            key={item}
            onPress={() => setCategory(item)}
            style={[styles.chip, category === item && styles.chipActive]}
          >
            <Text style={[styles.chipText, category === item && styles.chipTextActive]}>
              {item}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.actions}>
        {errorText ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{errorText}</Text>
          </View>
        ) : null}
        <Pressable
          disabled={!canSubmit}
          style={({ pressed }) => [
            styles.primaryButton,
            !canSubmit && styles.disabledButton,
            pressed && canSubmit && styles.pressed,
          ]}
          onPress={() => {
            if (!activeVehicle) {
              return;
            }
            const payload = {
              date,
              mileage: Number(mileage),
              category,
              title,
              labor_cost: Number(laborCost) || 0,
              parts_cost: Number(partsCost) || 0,
              total_cost: totalCost,
              notes,
              replaced_parts: parts
                .split(",")
                .map((part) => part.trim())
                .filter(Boolean),
            };

            const result = editingRecordId
              ? updateServiceRecord(activeVehicle.id, editingRecordId, payload)
              : addServiceRecord(activeVehicle.id, payload);

            if (!result.ok) {
              setErrorText(result.error);
              return;
            }

            setErrorText(null);
            navigation.goBack();
          }}
        >
          <Text style={styles.primaryButtonText}>
            {editingRecordId ? "Сохранить изменения" : "Сохранить запись"}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => navigation.goBack()}
          style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
        >
          <Text style={styles.secondaryButtonText}>Отмена</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

interface FormInputProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: KeyboardTypeOptions;
  multiline?: boolean;
  numberOfLines?: number;
}

function FormInput({
  label,
  value,
  onChangeText,
  keyboardType = "default",
  multiline,
  numberOfLines,
}: FormInputProps) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        multiline={multiline}
        numberOfLines={numberOfLines}
        placeholderTextColor={colors.textSubtle}
        style={[styles.input, multiline && styles.multilineInput]}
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
    padding: 16,
    paddingBottom: 34,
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
    marginBottom: 18,
    marginTop: 6,
  },
  formCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    gap: 14,
    padding: 16,
  },
  inputGroup: {
    gap: 7,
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
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  multilineInput: {
    minHeight: 92,
    textAlignVertical: "top",
  },
  totalCard: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderRadius: radii.control,
    borderWidth: 1,
    padding: 14,
  },
  totalLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700",
  },
  totalValue: {
    color: colors.green,
    fontSize: 24,
    fontWeight: "900",
    marginTop: 4,
  },
  categoryLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 10,
    marginTop: 20,
    textTransform: "uppercase",
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  chipActive: {
    backgroundColor: colors.orange,
    borderColor: colors.orange,
  },
  chipText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "800",
  },
  chipTextActive: {
    color: colors.white,
  },
  actions: {
    gap: 12,
    marginTop: 24,
  },
  errorCard: {
    backgroundColor: "rgba(239,68,68,0.14)",
    borderColor: "rgba(239,68,68,0.34)",
    borderRadius: radii.control,
    borderWidth: 1,
    padding: 12,
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 13,
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: colors.orange,
    borderRadius: radii.control,
    paddingVertical: 15,
  },
  disabledButton: {
    opacity: 0.45,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "900",
  },
  secondaryButton: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingVertical: 15,
  },
  secondaryButtonText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
  },
  pressed: {
    opacity: 0.72,
  },
});
