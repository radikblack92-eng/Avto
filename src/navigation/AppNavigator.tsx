import { NavigationContainer, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Bot, Car, Fuel, Gauge, History, ShoppingBag } from "lucide-react-native";
import {
  AddRecordModal,
  DashboardScreen,
  DiagnosticsScreen,
  FuelScreen,
  GarageScreen,
  HistoryScreen,
  MarketScreen,
  OilScreen,
  RecordDetailsScreen,
  TimingBeltScreen,
} from "../screens";
import type { RootStackParamList, RootTabParamList } from "./types";
import { colors } from "../styles/theme";
import { TAB_BAR_BASE_HEIGHT } from "../utils/layout";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<RootTabParamList>();

function RootTabs() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = TAB_BAR_BASE_HEIGHT + Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        sceneStyle: {
          backgroundColor: colors.background,
        },
        tabBarStyle: {
          backgroundColor: "#111113",
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: tabBarHeight,
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 8,
        },
        tabBarActiveTintColor: colors.orange,
        tabBarInactiveTintColor: colors.textSubtle,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "800",
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          title: "Главная",
          tabBarIcon: ({ color, size }) => <Gauge color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Fuel"
        component={FuelScreen}
        options={{
          title: "Топливо",
          tabBarIcon: ({ color, size }) => <Fuel color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Diagnostics"
        component={DiagnosticsScreen}
        options={{
          title: "Механик",
          tabBarIcon: ({ color, size }) => <Bot color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Market"
        component={MarketScreen}
        options={{
          title: "Маркет",
          tabBarIcon: ({ color, size }) => <ShoppingBag color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{
          title: "История",
          tabBarIcon: ({ color, size }) => <History color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Garage"
        component={GarageScreen}
        options={{
          title: "Гараж",
          tabBarIcon: ({ color, size }) => <Car color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  return (
    <NavigationContainer theme={DarkTheme}>
      <Stack.Navigator
        screenOptions={{
          contentStyle: { backgroundColor: colors.background },
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: "900" },
        }}
      >
        <Stack.Screen
          name="RootTabs"
          component={RootTabs}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="AddRecordModal"
          component={AddRecordModal}
          options={{ presentation: "modal", title: "Новая запись" }}
        />
        <Stack.Screen
          name="Oil"
          component={OilScreen}
          options={{ title: "Масло ДВС" }}
        />
        <Stack.Screen
          name="TimingBelt"
          component={TimingBeltScreen}
          options={{ title: "Ремень ГРМ" }}
        />
        <Stack.Screen
          name="RecordDetails"
          component={RecordDetailsScreen}
          options={{ title: "Детали обслуживания" }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
