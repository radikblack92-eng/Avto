import { Pressable, StyleSheet, Text, View, type DimensionValue } from "react-native";
import { colors, radii } from "../../styles/theme";

interface MaintenanceCardProps {
  title: string;
  progressPercent: number;
  remainingKm: number;
  barColor: string;
  onPress?: () => void;
}

export function MaintenanceCard({
  title,
  progressPercent,
  remainingKm,
  barColor,
  onPress,
}: MaintenanceCardProps) {
  const width = `${Math.min(100, Math.max(0, progressPercent))}%` as DimensionValue;

  const statusText =
    remainingKm > 0
      ? `Осталось ${remainingKm.toLocaleString("ru-RU")} км`
      : `Просрочено на ${Math.abs(remainingKm).toLocaleString("ru-RU")} км`;

  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <Text style={styles.title} numberOfLines={2}>
        {title}
      </Text>
      <Text style={styles.status} numberOfLines={2}>
        {statusText}
      </Text>
      <View style={styles.track}>
        <View style={[styles.progress, { backgroundColor: barColor, width }]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    flex: 1,
    minWidth: 0,
    padding: 16,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  status: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 6,
  },
  track: {
    backgroundColor: colors.border,
    borderRadius: 999,
    height: 8,
    marginTop: 18,
    overflow: "hidden",
    width: "100%",
  },
  progress: {
    borderRadius: 999,
    height: "100%",
  },
  pressed: {
    opacity: 0.72,
  },
});
