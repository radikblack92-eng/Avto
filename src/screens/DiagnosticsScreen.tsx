import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import { Bot, ShieldAlert, Sparkles } from "lucide-react-native";
import {
  diagnoseVehicleSymptoms,
  type VehicleJournalContext,
} from "../services/diagnosticAssistant";
import { useGarageStore } from "../store";
import { colors, radii } from "../styles/theme";
import type { DiagnosticPartTag, DiagnosticReport } from "../types";
import type { RootTabParamList } from "../navigation";

type DiagnosticsNavigation = BottomTabNavigationProp<RootTabParamList, "Diagnostics">;

const EMPTY_REPORTS: DiagnosticReport[] = [];

export function DiagnosticsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<DiagnosticsNavigation>();
  const activeVehicle = useGarageStore((state) => state.getActiveVehicle());
  const vehicles = useGarageStore((state) => state.vehicles);
  const serviceRecordsByVehicle = useGarageStore((state) => state.serviceRecordsByVehicle);
  const fuelEntriesByVehicle = useGarageStore((state) => state.fuelEntriesByVehicle);
  const oilEntriesByVehicle = useGarageStore((state) => state.oilEntriesByVehicle);
  const oilTopUpEntriesByVehicle = useGarageStore((state) => state.oilTopUpEntriesByVehicle);
  const timingBeltEntriesByVehicle = useGarageStore((state) => state.timingBeltEntriesByVehicle);
  const maintenanceIntervalsByVehicle = useGarageStore((state) => state.maintenanceIntervalsByVehicle);
  const diagnosticReportsByVehicle = useGarageStore((state) => state.diagnosticReportsByVehicle);
  const addDiagnosticReport = useGarageStore((state) => state.addDiagnosticReport);
  const getServiceRecordsForVehicle = useGarageStore((state) => state.getServiceRecordsForVehicle);
  const getFuelEntriesForVehicle = useGarageStore((state) => state.getFuelEntriesForVehicle);
  const getOilEntriesForVehicle = useGarageStore((state) => state.getOilEntriesForVehicle);
  const getOilTopUpEntriesForVehicle = useGarageStore((state) => state.getOilTopUpEntriesForVehicle);
  const getTimingBeltEntriesForVehicle = useGarageStore((state) => state.getTimingBeltEntriesForVehicle);
  const getIntervalsForVehicle = useGarageStore((state) => state.getIntervalsForVehicle);
  const reports = useGarageStore((state) =>
    activeVehicle
      ? state.diagnosticReportsByVehicle[activeVehicle.id] ?? EMPTY_REPORTS
      : EMPTY_REPORTS,
  );

  const [symptoms, setSymptoms] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeReport, setActiveReport] = useState<DiagnosticReport | null>(reports[0] ?? null);

  if (!activeVehicle) {
    return (
      <View style={[styles.emptyContainer, { paddingTop: insets.top }]}>
        <Text style={styles.emptyText}>Добавьте автомобиль, чтобы использовать AI-механика.</Text>
      </View>
    );
  }

  const openMarket = (tag: DiagnosticPartTag) => {
    navigation.navigate("Market", {
      initialQuery: tag.search_query,
      partLabel: tag.label,
    });
  };

  const submitDiagnostics = async () => {
    const trimmedSymptoms = symptoms.trim();
    if (trimmedSymptoms.length < 8) {
      Alert.alert("Спросите подробнее", "Например: почему вырос расход топлива или какое масло выбрать.");
      return;
    }

    setIsLoading(true);
    try {
      const allVehicleContexts: VehicleJournalContext[] = vehicles.map((vehicle) => ({
        vehicle,
        serviceRecords: serviceRecordsByVehicle[vehicle.id] ?? [],
        fuelEntries: fuelEntriesByVehicle[vehicle.id] ?? [],
        oilEntries: oilEntriesByVehicle[vehicle.id] ?? [],
        oilTopUpEntries: oilTopUpEntriesByVehicle[vehicle.id] ?? [],
        timingBeltEntries: timingBeltEntriesByVehicle[vehicle.id] ?? [],
        maintenanceIntervals: maintenanceIntervalsByVehicle[vehicle.id] ?? [],
        diagnosticReports: diagnosticReportsByVehicle[vehicle.id] ?? [],
      }));

      const report = await diagnoseVehicleSymptoms({
        vehicle: activeVehicle,
        mileage: activeVehicle.current_mileage,
        symptoms: trimmedSymptoms,
        serviceRecords: getServiceRecordsForVehicle(activeVehicle.id),
        fuelEntries: getFuelEntriesForVehicle(activeVehicle.id),
        oilEntries: getOilEntriesForVehicle(activeVehicle.id),
        oilTopUpEntries: getOilTopUpEntriesForVehicle(activeVehicle.id),
        timingBeltEntries: getTimingBeltEntriesForVehicle(activeVehicle.id),
        maintenanceIntervals: getIntervalsForVehicle(activeVehicle.id),
        allVehicleContexts,
      });

      addDiagnosticReport(activeVehicle.id, report);
      setActiveReport(report);
      setSymptoms("");
    } catch {
      Alert.alert("Диагностика недоступна", "Не удалось подготовить отчет. Попробуйте позже.");
    } finally {
      setIsLoading(false);
    }
  };

  const reportToShow = activeReport ?? reports[0] ?? null;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.eyebrow}>LogDrive AI</Text>
      <Text style={styles.title}>AI Механик</Text>
      <Text style={styles.subtitle}>
        Задайте любой вопрос по авто. AI учитывает весь журнал приложения: гараж, сервис,
        топливо, масло, доливки, ГРМ, прошлые отчеты и запчасти.
      </Text>

      <View style={styles.vehicleCard}>
        <View style={styles.vehicleIcon}>
          <Bot size={22} color={colors.orange} />
        </View>
        <View style={styles.vehicleInfo}>
          <Text style={styles.vehicleTitle}>
            {activeVehicle.make} {activeVehicle.model}
          </Text>
          <Text style={styles.vehicleMeta}>
            {activeVehicle.year} • {activeVehicle.current_mileage.toLocaleString("ru-RU")} км
          </Text>
          {activeVehicle.vin ? (
            <Text style={styles.vehicleMeta} numberOfLines={1}>
              VIN: {activeVehicle.vin}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.cardTitle}>Что хотите узнать?</Text>
        <TextInput
          value={symptoms}
          onChangeText={setSymptoms}
          multiline
          numberOfLines={5}
          placeholder="Например: почему вырос расход топлива, какое масло выбрать или что проверить перед заменой детали"
          placeholderTextColor={colors.textSubtle}
          style={[styles.input, styles.symptomsInput]}
        />
        <Pressable
          disabled={isLoading}
          onPress={submitDiagnostics}
          style={({ pressed }) => [
            styles.primaryButton,
            isLoading && styles.disabledButton,
            pressed && !isLoading && styles.pressed,
          ]}
        >
          <Sparkles size={18} color={colors.white} />
          <Text style={styles.primaryButtonText}>
            {isLoading ? "Думаю..." : "Спросить AI"}
          </Text>
        </Pressable>
      </View>

      {reportToShow ? (
        <ReportCard report={reportToShow} onTagPress={openMarket} />
      ) : (
        <View style={styles.emptyReportCard}>
          <Text style={styles.emptyReportTitle}>Пока нет отчетов</Text>
          <Text style={styles.emptyReportText}>
            Первый отчет появится здесь и сохранится в истории текущего автомобиля.
          </Text>
        </View>
      )}

      {reports.length > 1 ? (
        <View style={styles.historyBlock}>
          <Text style={styles.sectionTitle}>История диагностик</Text>
          {reports.slice(0, 5).map((report) => (
            <Pressable
              key={report.id}
              onPress={() => setActiveReport(report)}
              style={({ pressed }) => [styles.historyCard, pressed && styles.pressed]}
            >
              <Text style={styles.historyTitle} numberOfLines={1}>
                {report.symptoms}
              </Text>
              <Text style={styles.historyMeta}>
                {new Date(report.created_at).toLocaleDateString("ru-RU")} •{" "}
                {report.mileage.toLocaleString("ru-RU")} км
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

interface ReportCardProps {
  report: DiagnosticReport;
  onTagPress: (tag: DiagnosticPartTag) => void;
}

function ReportCard({ report, onTagPress }: ReportCardProps) {
  return (
    <View style={styles.reportCard}>
      <View style={styles.reportHeader}>
        <View>
          <Text style={styles.cardTitle}>Ответ AI</Text>
          <Text style={styles.reportDate}>
            {new Date(report.created_at).toLocaleString("ru-RU", {
              day: "2-digit",
              month: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </Text>
        </View>
        <View style={styles.aiBadge}>
          <Text style={styles.aiBadgeText}>AI</Text>
        </View>
      </View>

      <Text style={styles.summaryText}>{report.summary}</Text>

      <View style={styles.safetyCard}>
        <ShieldAlert size={18} color={colors.orange} />
        <Text style={styles.safetyText}>{report.safety_note}</Text>
      </View>

      <Text style={styles.sectionTitle}>Разбор</Text>
      {report.likely_causes.map((cause) => (
        <View key={cause.id} style={styles.causeCard}>
          <View style={styles.causeHeader}>
            <Text style={styles.causeTitle}>{cause.title}</Text>
            <Text style={styles.confidenceText}>{cause.confidence}%</Text>
          </View>
          <View style={styles.confidenceTrack}>
            <View style={[styles.confidenceFill, { width: `${cause.confidence}%` }]} />
          </View>
          <Text style={styles.causeExplanation}>{cause.explanation}</Text>
        </View>
      ))}

      <Text style={styles.sectionTitle}>Что проверить</Text>
      {report.checks.map((check) => (
        <Text key={check} style={styles.checkItem}>
          • {check}
        </Text>
      ))}

      {report.part_tags.length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>Детали для поиска</Text>
          <View style={styles.tagsWrap}>
            {report.part_tags.map((tag) => (
              <Pressable
                key={tag.id}
                onPress={() => onTagPress(tag)}
                style={({ pressed }) => [styles.partTag, pressed && styles.pressed]}
              >
                <Text style={styles.partTagText}>{tag.label}</Text>
                <Text style={styles.partTagMeta}>{tag.confidence}%</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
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
  eyebrow: {
    color: colors.orange,
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "900",
    letterSpacing: -0.8,
    marginTop: 2,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 18,
    marginTop: 6,
  },
  vehicleCard: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    marginBottom: 14,
    padding: 16,
  },
  vehicleIcon: {
    alignItems: "center",
    backgroundColor: colors.orangeSoft,
    borderRadius: 16,
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  vehicleInfo: {
    flex: 1,
  },
  vehicleTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
  },
  vehicleMeta: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 3,
  },
  formCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    gap: 12,
    padding: 16,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900",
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
  symptomsInput: {
    minHeight: 110,
    textAlignVertical: "top",
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: colors.orange,
    borderRadius: radii.control,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    paddingVertical: 14,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: "900",
  },
  disabledButton: {
    opacity: 0.62,
  },
  reportCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    gap: 14,
    marginTop: 16,
    padding: 16,
  },
  reportHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  reportDate: {
    color: colors.textSubtle,
    fontSize: 12,
    marginTop: 3,
  },
  aiBadge: {
    backgroundColor: colors.orange,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  aiBadgeText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "900",
  },
  summaryText: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 22,
  },
  safetyCard: {
    alignItems: "flex-start",
    backgroundColor: colors.orangeSoft,
    borderColor: "rgba(249,115,22,0.32)",
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    gap: 9,
    padding: 12,
  },
  safetyText: {
    color: "#fed7aa",
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
    marginTop: 4,
  },
  causeCard: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    gap: 8,
    padding: 12,
  },
  causeHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  causeTitle: {
    color: colors.text,
    flex: 1,
    fontSize: 14,
    fontWeight: "900",
  },
  confidenceText: {
    color: colors.orange,
    fontSize: 13,
    fontWeight: "900",
  },
  confidenceTrack: {
    backgroundColor: colors.background,
    borderRadius: 999,
    height: 6,
    overflow: "hidden",
  },
  confidenceFill: {
    backgroundColor: colors.orange,
    height: "100%",
  },
  causeExplanation: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  checkItem: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  tagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  partTag: {
    alignItems: "center",
    backgroundColor: colors.orange,
    borderRadius: radii.pill,
    flexDirection: "row",
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  partTagText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: "900",
  },
  partTagMeta: {
    color: "#ffedd5",
    fontSize: 12,
    fontWeight: "900",
  },
  emptyReportCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    marginTop: 16,
    padding: 18,
  },
  emptyReportTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
  },
  emptyReportText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  historyBlock: {
    gap: 10,
    marginTop: 18,
  },
  historyCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    padding: 13,
  },
  historyTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  historyMeta: {
    color: colors.textSubtle,
    fontSize: 12,
    marginTop: 4,
  },
  pressed: {
    opacity: 0.72,
  },
});
