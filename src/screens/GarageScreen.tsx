import { useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CarFront, Trash2 } from "lucide-react-native";
import { useGarageStore } from "../store";
import { useAppLayout } from "../utils/layout";
import { colors, radii } from "../styles/theme";

export function GarageScreen() {
  const insets = useSafeAreaInsets();
  const { scrollBottomPadding } = useAppLayout();
  const vehicles = useGarageStore((state) => state.vehicles);
  const activeVehicleId = useGarageStore((state) => state.activeVehicleId);
  const setActiveVehicle = useGarageStore((state) => state.setActiveVehicle);
  const addVehicle = useGarageStore((state) => state.addVehicle);
  const deleteVehicle = useGarageStore((state) => state.deleteVehicle);

  const [isFormExpanded, setIsFormExpanded] = useState(false);
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [plate, setPlate] = useState("");
  const [vin, setVin] = useState("");

  const resetForm = () => {
    setMake("");
    setModel("");
    setYear("");
    setPlate("");
    setVin("");
    setIsFormExpanded(false);
  };

  const submitVehicle = () => {
    if (!make.trim() || !model.trim() || !year.trim() || !plate.trim()) {
      Alert.alert("Заполните все поля", "Укажите марку, модель, год и госномер.");
      return;
    }

    const parsedYear = Number(year);
    if (!Number.isFinite(parsedYear) || parsedYear < 1950 || parsedYear > 2100) {
      Alert.alert("Некорректный год", "Введите год выпуска, например 2015.");
      return;
    }

    addVehicle({
      make,
      model,
      year: parsedYear,
      license_plate: plate,
      vin,
    });
    resetForm();
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top + 14 }]}>
      <Text style={styles.eyebrow}>Гараж</Text>
      <Text style={styles.title}>Автомобили</Text>

      <FlatList
        data={vehicles}
        keyExtractor={(item) => item.id}
        style={styles.list}
        contentContainerStyle={{
          gap: 8,
          paddingBottom: scrollBottomPadding,
        }}
        ListHeaderComponent={
          <>
            <View style={[styles.formCard, !isFormExpanded && styles.collapsedFormCard]}>
              <View style={styles.formHeader}>
                <View style={styles.formHeaderText}>
                  <Text style={styles.formTitle}>Добавить автомобиль</Text>
                  {!isFormExpanded ? (
                    <Text style={styles.collapsedHint}>Нажмите «+», чтобы открыть форму</Text>
                  ) : null}
                </View>
                {isFormExpanded ? (
                  <Pressable onPress={resetForm} hitSlop={10}>
                    <Text style={styles.cancelEditText}>Свернуть</Text>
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
                  <GarageInput label="Марка" value={make} onChangeText={setMake} />
                  <GarageInput label="Модель" value={model} onChangeText={setModel} />
                  <GarageInput
                    label="Год"
                    value={year}
                    onChangeText={setYear}
                    keyboardType="numeric"
                  />
                  <GarageInput label="Госномер" value={plate} onChangeText={setPlate} />
                  <GarageInput label="VIN (если есть)" value={vin} onChangeText={setVin} />
                  <Pressable
                    style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
                    onPress={submitVehicle}
                  >
                    <Text style={styles.addButtonText}>Добавить в гараж</Text>
                  </Pressable>
                </>
              ) : null}
            </View>

            <Text style={styles.listSectionLabel}>Мои автомобили</Text>
          </>
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              Пока нет автомобилей. Добавьте первый через форму выше.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const isActive = item.id === activeVehicleId;
          return (
            <View style={[styles.vehicleCard, isActive && styles.activeVehicleCard]}>
              <Pressable
                onPress={() => setActiveVehicle(item.id)}
                style={({ pressed }) => [styles.vehicleInfo, pressed && styles.pressed]}
              >
                <View style={styles.vehicleHeader}>
                  <View style={[styles.vehicleIcon, isActive && styles.activeVehicleIcon]}>
                    <CarFront size={20} color={isActive ? colors.white : colors.orange} />
                  </View>
                  <View style={styles.vehicleTextBlock}>
                    <Text style={[styles.vehicleTitle, isActive && styles.activeVehicleTitle]}>
                      {item.make} {item.model}
                    </Text>
                    <Text
                      style={[styles.vehicleMeta, isActive && styles.activeVehicleMeta]}
                      numberOfLines={2}
                    >
                      {item.year} • {item.license_plate} •{" "}
                      {item.current_mileage.toLocaleString("ru-RU")} км
                    </Text>
                    {item.vin ? (
                      <Text
                        style={[styles.vehicleMeta, isActive && styles.activeVehicleMeta]}
                        numberOfLines={1}
                      >
                        VIN: {item.vin}
                      </Text>
                    ) : null}
                  </View>
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Удалить ${item.make} ${item.model}`}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.deleteButton,
                  isActive && styles.activeDeleteButton,
                  pressed && styles.pressed,
                ]}
                onPress={() => {
                  Alert.alert(
                    "Удалить автомобиль?",
                    `${item.make} ${item.model} будет удалён вместе с историей обслуживания.`,
                    [
                      { text: "Отмена", style: "cancel" },
                      {
                        text: "Удалить",
                        style: "destructive",
                        onPress: () => deleteVehicle(item.id),
                      },
                    ],
                  );
                }}
              >
                <Trash2 size={18} color={isActive ? colors.white : colors.red} />
              </Pressable>
            </View>
          );
        }}
      />
    </View>
  );
}

interface GarageInputProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: "default" | "numeric";
}

function GarageInput({
  label,
  value,
  onChangeText,
  keyboardType = "default",
}: GarageInputProps) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholderTextColor="#737373"
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.background,
    flex: 1,
    paddingHorizontal: 16,
  },
  list: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: -0.7,
    marginBottom: 12,
  },
  eyebrow: {
    color: colors.orange,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  emptyBox: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    marginBottom: 8,
    padding: 18,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  vehicleCard: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    padding: 14,
  },
  activeVehicleCard: {
    backgroundColor: colors.orange,
    borderColor: "#fb923c",
  },
  vehicleHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
  },
  vehicleInfo: {
    flex: 1,
  },
  vehicleTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  vehicleIcon: {
    alignItems: "center",
    backgroundColor: colors.orangeSoft,
    borderRadius: 14,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  activeVehicleIcon: {
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  vehicleTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
  },
  activeVehicleTitle: {
    color: "#ffffff",
  },
  vehicleMeta: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 3,
  },
  activeVehicleMeta: {
    color: "#ffedd5",
  },
  formCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    gap: 12,
    marginBottom: 16,
    padding: 16,
  },
  listSectionLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1.1,
    marginBottom: 8,
    textTransform: "uppercase",
  },
  collapsedFormCard: {
    gap: 0,
    paddingVertical: 14,
  },
  formHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  formHeaderText: {
    flex: 1,
    minWidth: 0,
  },
  deleteButton: {
    alignItems: "center",
    backgroundColor: "rgba(239,68,68,0.12)",
    borderColor: "rgba(239,68,68,0.28)",
    borderRadius: 14,
    borderWidth: 1,
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  activeDeleteButton: {
    backgroundColor: "rgba(255,255,255,0.16)",
    borderColor: "rgba(255,255,255,0.28)",
  },
  formTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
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
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "600",
  },
  input: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderRadius: radii.control,
    borderWidth: 1,
    color: colors.text,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  addButton: {
    alignItems: "center",
    backgroundColor: colors.orange,
    borderRadius: radii.control,
    paddingVertical: 13,
  },
  addButtonText: {
    color: colors.white,
    fontWeight: "800",
  },
  pressed: {
    opacity: 0.72,
  },
});
