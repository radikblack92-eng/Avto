import { Text, TextInput, View, type TextInputProps } from "react-native";

interface InputFieldProps extends TextInputProps {
  label: string;
}

export function InputField({ label, ...props }: InputFieldProps) {
  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{label}</Text>
      <TextInput
        className="rounded-xl border border-zinc-300 bg-white px-3 py-3 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
        placeholderTextColor="#9ca3af"
        {...props}
      />
    </View>
  );
}
