import { Pressable, StyleSheet, Text, View } from "react-native";
import { Plus, Settings } from "lucide-react-native";
import { useAppLayout } from "../../utils/layout";
import { colors, radii } from "../../styles/theme";

interface DashboardHeaderProps {
  title: string;
  onSettingsPress: () => void;
  onAddPress: () => void;
  subtitle?: string;
}

export function DashboardHeader({
  title,
  subtitle,
  onSettingsPress,
  onAddPress,
}: DashboardHeaderProps) {
  const { scale } = useAppLayout();

  return (
    <View style={styles.container}>
      <View style={styles.textBlock}>
        <Text style={styles.eyebrow}>LogDrive</Text>
        <Text
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          numberOfLines={2}
          style={[styles.title, { fontSize: scale(28) }]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.actions}>
        <Pressable
          onPress={onAddPress}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Добавить запись обслуживания"
          style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
        >
          <Plus size={22} color={colors.white} strokeWidth={2.6} />
        </Pressable>
        <Pressable
          onPress={onSettingsPress}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Настройки"
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Settings size={22} color={colors.orange} strokeWidth={2} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  textBlock: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: colors.text,
    fontWeight: "900",
    letterSpacing: -0.7,
  },
  eyebrow: {
    color: colors.orange,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.4,
    marginBottom: 4,
    textTransform: "uppercase",
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 3,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
  },
  addButton: {
    alignItems: "center",
    backgroundColor: colors.orange,
    borderRadius: radii.control,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  button: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.control,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  pressed: {
    opacity: 0.7,
  },
});
