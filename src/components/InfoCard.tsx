import { Text, View, type ViewProps } from "react-native";

interface InfoCardProps extends ViewProps {
  title: string;
  value: string;
  caption?: string;
}

export function InfoCard({ title, value, caption, ...props }: InfoCardProps) {
  return (
    <View className="rounded-2xl bg-zinc-100 p-4 dark:bg-zinc-900" {...props}>
      <Text className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {title}
      </Text>
      <Text className="mt-2 text-xl font-bold text-zinc-900 dark:text-zinc-100">{value}</Text>
      {caption ? (
        <Text className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{caption}</Text>
      ) : null}
    </View>
  );
}
