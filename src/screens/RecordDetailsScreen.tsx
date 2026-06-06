import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useMemo } from "react";
import { useGarageStore } from "../store";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStackParamList } from "../navigation";
import { colors, radii } from "../styles/theme";

type Props = NativeStackScreenProps<RootStackParamList, "RecordDetails">;

export function RecordDetailsScreen({ route }: Props) {
  const activeVehicle = useGarageStore((state) => state.getActiveVehicle());
  const getServiceRecordsForVehicle = useGarageStore(
    (state) => state.getServiceRecordsForVehicle,
  );

  const record = useMemo(() => {
    if (!activeVehicle) {
      return null;
    }
    return getServiceRecordsForVehicle(activeVehicle.id).find(
      (item) => item.id === route.params.recordId,
    );
  }, [activeVehicle, getServiceRecordsForVehicle, route.params.recordId]);

  if (!record) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.mutedText}>Запись не найдена.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{record.title}</Text>
      <Text style={styles.meta}>
        {record.date} • {record.mileage.toLocaleString("ru-RU")} км
      </Text>
      <Text style={styles.price}>
        {record.total_cost.toLocaleString("ru-RU")} ₽
      </Text>
      <Text style={styles.meta}>
        Работы: {record.labor_cost.toLocaleString("ru-RU")} ₽ • Запчасти:{" "}
        {record.parts_cost.toLocaleString("ru-RU")} ₽
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Заметки</Text>
        <Text style={styles.bodyText}>{record.notes || "Нет заметок"}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          Замененные детали
        </Text>
        {record.replaced_parts.length === 0 ? (
          <Text style={styles.bodyText}>Не указано</Text>
        ) : (
          record.replaced_parts.map((part) => (
            <Text key={part} style={styles.bodyText}>
              • {part}
            </Text>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.background,
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: -0.7,
    lineHeight: 34,
  },
  meta: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  price: {
    color: colors.green,
    fontSize: 30,
    fontWeight: "900",
    marginTop: 18,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    marginTop: 16,
    padding: 16,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
    marginBottom: 10,
  },
  bodyText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 2,
  },
  emptyContainer: {
    alignItems: "center",
    backgroundColor: colors.background,
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  mutedText: {
    color: colors.textMuted,
    fontSize: 15,
  },
});
