import { Pressable, StyleSheet, Text, View } from "react-native";
import { formatOdometer } from "../../utils/format";
import { useAppLayout } from "../../utils/layout";
import { colors, radii, shadow } from "../../styles/theme";

interface OdometerCardProps {
  mileage: number;
  oilNextChangeMileage?: number | null;
  oilRemainingKm?: number | null;
  onUpdatePress: () => void;
}

export function OdometerCard({
  mileage,
  oilNextChangeMileage,
  oilRemainingKm,
  onUpdatePress,
}: OdometerCardProps) {
  const { scale, isCompact } = useAppLayout();

  return (
    <View style={[styles.card, isCompact && styles.cardCompact]}>
      <Text style={styles.label}>Текущий пробег</Text>
      <Text
        adjustsFontSizeToFit
        minimumFontScale={0.65}
        numberOfLines={1}
        style={[styles.mileage, { fontSize: scale(46), lineHeight: scale(52) }]}
      >
        {formatOdometer(mileage)}
      </Text>
      {oilRemainingKm !== undefined ? (
        <View style={styles.oilBox}>
          <Text style={styles.oilHint} numberOfLines={2}>
            {oilNextChangeMileage
              ? `Замена масла на ${oilNextChangeMileage.toLocaleString("ru-RU")} км`
              : "Следующая замена масла не задана"}
          </Text>
          {oilRemainingKm !== null ? (
            <Text style={styles.oilSubHint}>
              {oilRemainingKm > 0
                ? `Осталось ${oilRemainingKm.toLocaleString("ru-RU")} км`
                : `Просрочено на ${Math.abs(oilRemainingKm).toLocaleString("ru-RU")} км`}
            </Text>
          ) : null}
        </View>
      ) : null}
      <Pressable
        onPress={onUpdatePress}
        hitSlop={12}
        style={({ pressed }) => [styles.updateButton, pressed && styles.pressed]}
      >
        <Text style={styles.updateText}>Обновить</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingVertical: 36,
    ...shadow,
  },
  cardCompact: {
    paddingHorizontal: 16,
    paddingVertical: 28,
  },
  label: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.8,
    marginBottom: 10,
    textTransform: "uppercase",
  },
  mileage: {
    color: colors.text,
    fontWeight: "900",
    letterSpacing: -1.2,
    textAlign: "center",
    width: "100%",
  },
  updateButton: {
    marginTop: 18,
  },
  oilHint: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "900",
    textAlign: "center",
  },
  oilBox: {
    backgroundColor: colors.surfaceElevated,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  oilSubHint: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
    textAlign: "center",
  },
  updateText: {
    color: colors.orange,
    fontSize: 16,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.7,
  },
});
