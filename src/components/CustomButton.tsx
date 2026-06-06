import { Pressable, Text, type PressableProps } from "react-native";

interface CustomButtonProps extends PressableProps {
  title: string;
}

export function CustomButton({ title, ...props }: CustomButtonProps) {
  return (
    <Pressable
      className="items-center rounded-2xl bg-blue-600 px-4 py-3 active:opacity-80"
      {...props}
    >
      <Text className="text-base font-semibold text-white">{title}</Text>
    </Pressable>
  );
}
