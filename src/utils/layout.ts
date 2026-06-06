import { useMemo } from "react";
import { useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const TAB_BAR_BASE_HEIGHT = 56;

export function useAppLayout() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  return useMemo(() => {
    const isCompact = width < 360;
    const isNarrow = width < 400;
    const horizontalPadding = isCompact ? 14 : isNarrow ? 18 : 20;
    const tabBarHeight = TAB_BAR_BASE_HEIGHT + Math.max(insets.bottom, 8);
    const fabBottom = tabBarHeight + 12;
    const scrollBottomPadding = tabBarHeight + 28;

    const scale = (base: number) => {
      if (width >= 400) {
        return base;
      }
      if (width >= 360) {
        return Math.round(base * 0.9);
      }
      return Math.round(base * 0.82);
    };

    return {
      width,
      height,
      isCompact,
      isNarrow,
      horizontalPadding,
      tabBarHeight,
      fabBottom,
      scrollBottomPadding,
      scale,
      useSingleColumnCards: isCompact,
    };
  }, [width, height, insets.bottom]);
}

export const responsiveRow = {
  flexDirection: "row" as const,
  flexWrap: "wrap" as const,
  gap: 10,
};

export const responsiveColumnItem = {
  flexGrow: 1,
  flexShrink: 1,
  minWidth: 140,
};
