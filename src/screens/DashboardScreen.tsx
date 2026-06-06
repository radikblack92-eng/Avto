import { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  type CompositeNavigationProp,
  useNavigation,
} from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  TrendingUp,
  Wallet,
  Wrench,
} from "lucide-react-native";
import {
  DashboardHeader,
  MaintenanceCard,
  OdometerCard,
} from "../components/dashboard";
import { useGarageStore } from "../store";
import { colors, radii } from "../styles/theme";
import { useAppLayout } from "../utils/layout";
import type { MaintenanceInterval } from "../types";
import type { RootStackParamList, RootTabParamList } from "../navigation";

const EMPTY_MAINTENANCE_INTERVALS: MaintenanceInterval[] = [];

type DashboardNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<RootTabParamList, "Dashboard">,
  NativeStackNavigationProp<RootStackParamList>
>;

const MAINTENANCE_BAR_COLORS: Record<string, string> = {
  "Масло ДВС": "#22c55e",
  "Ремень ГРМ": "#ef4444",
};

function getIntervalProgress(
  currentMileage: number,
  interval: MaintenanceInterval,
) {
  const usedKm = currentMileage - interval.last_replaced_mileage;
  const progressPercent = Math.min(
    100,
    Math.max(0, (usedKm / interval.interval_km) * 100),
  );
  const remainingKm = interval.interval_km - usedKm;

  return { progressPercent, remainingKm };
}

function getVehicleTitle(make: string, model: string) {
  return `${make} ${model}`.trim();
}

export function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { horizontalPadding, scrollBottomPadding, useSingleColumnCards, scale } =
    useAppLayout();
  const navigation = useNavigation<DashboardNavigation>();
  const activeVehicle = useGarageStore((state) => state.getActiveVehicle());
  const updateVehicleMileage = useGarageStore(
    (state) => state.updateVehicleMileage,
  );
  const getServiceRecordsForVehicle = useGarageStore(
    (state) => state.getServiceRecordsForVehicle,
  );

  const [modalVisible, setModalVisible] = useState(false);
  const [mileageInput, setMileageInput] = useState("");
  const intervals = useGarageStore((state) =>
    activeVehicle
      ? state.maintenanceIntervalsByVehicle[activeVehicle.id] ?? EMPTY_MAINTENANCE_INTERVALS
      : EMPTY_MAINTENANCE_INTERVALS,
  );

  const maintenanceCards = useMemo(() => {
    if (!activeVehicle) {
      return [];
    }

    return intervals.map((interval) => {
      const { progressPercent, remainingKm } = getIntervalProgress(
        activeVehicle.current_mileage,
        interval,
      );

      return {
        key: interval.component_name,
        title: interval.component_name,
        progressPercent,
        remainingKm,
        barColor: MAINTENANCE_BAR_COLORS[interval.component_name] ?? "#22c55e",
      };
    });
  }, [activeVehicle, intervals]);

  const oilRemainingKm = useMemo(() => {
    if (!activeVehicle) {
      return null;
    }

    const oilInterval = intervals.find((interval) => interval.component_name === "Масло ДВС");
    if (!oilInterval) {
      return null;
    }

    return (
      oilInterval.last_replaced_mileage +
      oilInterval.interval_km -
      activeVehicle.current_mileage
    );
  }, [activeVehicle, intervals]);

  const oilNextChangeMileage = useMemo(() => {
    const oilInterval = intervals.find((interval) => interval.component_name === "Масло ДВС");
    if (!oilInterval) {
      return null;
    }

    return oilInterval.last_replaced_mileage + oilInterval.interval_km;
  }, [intervals]);

  const monthlyStats = useMemo(() => {
    if (!activeVehicle) {
      return { count: 0, total: 0 };
    }

    const now = new Date();
    const records = getServiceRecordsForVehicle(activeVehicle.id).filter((record) => {
      const diffMs = now.getTime() - new Date(record.date).getTime();
      return diffMs / (1000 * 60 * 60 * 24) <= 30;
    });

    return {
      count: records.length,
      total: records.reduce((sum, record) => sum + record.total_cost, 0),
    };
  }, [activeVehicle, getServiceRecordsForVehicle]);

  if (!activeVehicle) {
    return (
      <View
        style={[styles.emptyContainer, { paddingTop: insets.top }]}
      >
        <Text style={styles.emptyText}>
          Добавьте автомобиль в разделе Гараж.
        </Text>
      </View>
    );
  }

  const vehicleTitle = getVehicleTitle(
    activeVehicle.make,
    activeVehicle.model,
  );

  return (
    <View style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingBottom: scrollBottomPadding,
          paddingTop: insets.top + 16,
          paddingHorizontal: horizontalPadding,
        }}
        showsVerticalScrollIndicator={false}
      >
        <DashboardHeader
          title={vehicleTitle}
          subtitle={`${activeVehicle.year} • ${activeVehicle.license_plate}`}
          onSettingsPress={() => navigation.navigate("Garage")}
          onAddPress={() => navigation.navigate("AddRecordModal")}
        />

        <View style={styles.odometerWrap}>
          <OdometerCard
            mileage={activeVehicle.current_mileage}
            oilNextChangeMileage={oilNextChangeMileage}
            oilRemainingKm={oilRemainingKm}
            onUpdatePress={() => {
              setMileageInput(String(activeVehicle.current_mileage));
              setModalVisible(true);
            }}
          />
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Wallet size={18} color={colors.orange} />
            <Text style={styles.statLabel}>30 дней</Text>
            <Text adjustsFontSizeToFit minimumFontScale={0.8} numberOfLines={1} style={[styles.statValue, { fontSize: scale(16) }]}>
              {monthlyStats.total.toLocaleString("ru-RU")} ₽
            </Text>
          </View>
          <View style={styles.statCard}>
            <Wrench size={18} color={colors.orange} />
            <Text style={styles.statLabel}>Записи</Text>
            <Text style={styles.statValue}>{monthlyStats.count}</Text>
          </View>
          <View style={styles.statCard}>
            <TrendingUp size={18} color={colors.green} />
            <Text style={styles.statLabel}>Статус</Text>
            <Text style={styles.statValue}>OK</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>
            Обслуживание
          </Text>
          <View style={[styles.maintenanceGrid, useSingleColumnCards && styles.maintenanceGridStacked]}>
            {maintenanceCards.map((card) => (
              <MaintenanceCard
                key={card.key}
                title={card.title}
                progressPercent={card.progressPercent}
                remainingKm={card.remainingKm}
                barColor={card.barColor}
                onPress={
                  card.title === "Масло ДВС"
                    ? () => navigation.navigate("Oil")
                    : card.title === "Ремень ГРМ"
                      ? () => navigation.navigate("TimingBelt")
                    : undefined
                }
              />
            ))}
          </View>
        </View>
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Обновить пробег
            </Text>
            <Text style={styles.inputLabel}>
              Пробег, км
            </Text>
            <TextInput
              keyboardType="numeric"
              value={mileageInput}
              onChangeText={setMileageInput}
              placeholder="185400"
              placeholderTextColor="#737373"
              style={styles.input}
            />
            <View style={styles.modalActions}>
              <Pressable
                style={({ pressed }) => [
                  styles.secondaryButton,
                  pressed && styles.pressed,
                ]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.secondaryButtonText}>
                  Отмена
                </Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.pressed,
                ]}
                onPress={() => {
                  const mileage = Number(mileageInput.replace(/\s/g, ""));
                  if (!Number.isNaN(mileage) && mileage > 0) {
                    updateVehicleMileage(activeVehicle.id, mileage);
                  }
                  setModalVisible(false);
                }}
              >
                <Text style={styles.primaryButtonText}>
                  Сохранить
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.background,
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  emptyContainer: {
    alignItems: "center",
    backgroundColor: colors.background,
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 16,
    textAlign: "center",
  },
  odometerWrap: {
    marginTop: 24,
  },
  section: {
    marginTop: 32,
  },
  sectionLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1.1,
    marginBottom: 12,
    textTransform: "uppercase",
  },
  maintenanceGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  maintenanceGridStacked: {
    flexDirection: "column",
  },
  statsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 14,
  },
  statCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 20,
    borderWidth: 1,
    flexGrow: 1,
    flexShrink: 1,
    gap: 6,
    minWidth: 96,
    padding: 14,
  },
  statLabel: {
    color: colors.textSubtle,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  statValue: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
  },
  modalOverlay: {
    backgroundColor: "rgba(0,0,0,0.6)",
    flex: 1,
    justifyContent: "flex-end",
    paddingBottom: 32,
    paddingHorizontal: 20,
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    padding: 20,
  },
  modalTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 16,
  },
  inputLabel: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    color: colors.text,
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 20,
  },
  secondaryButton: {
    alignItems: "center",
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 14,
  },
  secondaryButtonText: {
    color: colors.text,
    fontWeight: "700",
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: colors.orange,
    borderRadius: 18,
    flex: 1,
    paddingVertical: 14,
  },
  primaryButtonText: {
    color: colors.white,
    fontWeight: "800",
  },
  pressed: {
    opacity: 0.72,
  },
});
