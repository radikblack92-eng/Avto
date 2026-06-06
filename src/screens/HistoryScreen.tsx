import { Alert, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useMemo, useState } from "react";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Pencil, ReceiptText, Trash2 } from "lucide-react-native";
import { useGarageStore } from "../store";
import type { RootStackParamList } from "../navigation";
import { colors, radii } from "../styles/theme";
import type { ServiceRecord } from "../types";

type RootNavigation = NativeStackNavigationProp<RootStackParamList>;
type PeriodFilter = "30d" | "90d" | "all";
const EMPTY_SERVICE_RECORDS: ServiceRecord[] = [];

export function HistoryScreen() {
  const navigation = useNavigation<RootNavigation>();
  const activeVehicle = useGarageStore((state) => state.getActiveVehicle());
  const deleteServiceRecord = useGarageStore((state) => state.deleteServiceRecord);
  const allRecords = useGarageStore((state) =>
    activeVehicle
      ? state.serviceRecordsByVehicle[activeVehicle.id] ?? EMPTY_SERVICE_RECORDS
      : EMPTY_SERVICE_RECORDS,
  );
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | string>("all");

  const records = useMemo(() => {
    const now = new Date();
    return allRecords.filter((record) => {
      if (categoryFilter !== "all" && record.category !== categoryFilter) {
        return false;
      }

      if (periodFilter === "all") {
        return true;
      }

      const diffMs = now.getTime() - new Date(record.date).getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      return periodFilter === "30d" ? diffDays <= 30 : diffDays <= 90;
    });
  }, [allRecords, categoryFilter, periodFilter]);

  const categories = useMemo(
    () => ["all", ...new Set(allRecords.map((record) => record.category))],
    [allRecords],
  );

  const stats = useMemo(() => {
    const totalSpent = records.reduce((sum, record) => sum + record.total_cost, 0);
    const averageCheck = records.length > 0 ? Math.round(totalSpent / records.length) : 0;
    const partsShare =
      totalSpent > 0
        ? Math.round(
            (records.reduce((sum, record) => sum + record.parts_cost, 0) / totalSpent) * 100,
          )
        : 0;

    return { totalSpent, averageCheck, partsShare };
  }, [records]);

  if (!activeVehicle) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>
          В гараже пока нет автомобиля.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.screenTitle}>История сервиса</Text>
      <View style={styles.summaryCard}>
        <View style={styles.summaryIcon}>
          <ReceiptText size={20} color={colors.orange} />
        </View>
        <Text style={styles.summaryLabel}>Расходы по фильтру</Text>
        <Text style={styles.summaryValue}>
          {stats.totalSpent.toLocaleString("ru-RU")} ₽
        </Text>
        <Text style={styles.summaryMeta}>
          Средний чек: {stats.averageCheck.toLocaleString("ru-RU")} ₽ • Доля запчастей:{" "}
          {stats.partsShare}%
        </Text>
      </View>

      <View style={styles.filterRow}>
        {(["30d", "90d", "all"] as PeriodFilter[]).map((period) => (
          <Pressable
            key={period}
            onPress={() => setPeriodFilter(period)}
            style={[styles.chip, periodFilter === period && styles.chipActive]}
          >
            <Text style={[styles.chipText, periodFilter === period && styles.chipTextActive]}>
              {period === "30d" ? "30 дней" : period === "90d" ? "90 дней" : "Все время"}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.filterRow}>
        {categories.map((category) => (
          <Pressable
            key={category}
            onPress={() => setCategoryFilter(category)}
            style={[styles.chip, categoryFilter === category && styles.chipActive]}
          >
            <Text style={[styles.chipText, categoryFilter === category && styles.chipTextActive]}>
              {category === "all" ? "Все категории" : category}
            </Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={records}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              Нет записей обслуживания для текущего авто.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.recordCard, pressed && styles.pressed]}
            onPress={() => navigation.navigate("RecordDetails", { recordId: item.id })}
          >
            <View style={styles.recordHeader}>
              <Text style={styles.recordTitle}>
                {item.title}
              </Text>
              <Text style={styles.recordPrice}>
                {item.total_cost.toLocaleString("ru-RU")} ₽
              </Text>
            </View>
            <Text style={styles.recordMeta}>
              {item.date} • {item.mileage.toLocaleString("ru-RU")} км • {item.category}
            </Text>
            <View style={styles.recordActions}>
              <Pressable
                onPress={(event) => {
                  event.stopPropagation();
                  navigation.navigate("AddRecordModal", { recordId: item.id });
                }}
                style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}
              >
                <Pencil size={15} color={colors.orange} />
                <Text style={styles.actionText}>Изменить</Text>
              </Pressable>
              <Pressable
                onPress={(event) => {
                  event.stopPropagation();
                  if (!activeVehicle) {
                    return;
                  }

                  Alert.alert(
                    "Удалить запись?",
                    `"${item.title}" будет удалена из истории сервиса.`,
                    [
                      { text: "Отмена", style: "cancel" },
                      {
                        text: "Удалить",
                        style: "destructive",
                        onPress: () => deleteServiceRecord(activeVehicle.id, item.id),
                      },
                    ],
                  );
                }}
                style={({ pressed }) => [
                  styles.actionButton,
                  styles.deleteActionButton,
                  pressed && styles.pressed,
                ]}
              >
                <Trash2 size={15} color={colors.red} />
                <Text style={[styles.actionText, styles.deleteActionText]}>Удалить</Text>
              </Pressable>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.background,
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 18,
  },
  screenTitle: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "900",
    letterSpacing: -0.6,
    marginBottom: 16,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    marginBottom: 16,
    padding: 18,
  },
  summaryIcon: {
    alignItems: "center",
    backgroundColor: colors.orangeSoft,
    borderRadius: 14,
    height: 38,
    justifyContent: "center",
    marginBottom: 12,
    width: 38,
  },
  summaryLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  summaryValue: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "900",
    marginTop: 4,
  },
  summaryMeta: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 10,
  },
  chip: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 9,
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
  listContent: {
    paddingBottom: 24,
    paddingTop: 6,
  },
  recordCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    marginBottom: 12,
    padding: 16,
  },
  recordHeader: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  recordTitle: {
    color: colors.text,
    flex: 1,
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 22,
  },
  recordPrice: {
    color: colors.green,
    fontSize: 14,
    fontWeight: "900",
  },
  recordMeta: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 10,
  },
  recordActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
  },
  actionButton: {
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
  actionText: {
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
    marginTop: 24,
    padding: 18,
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
