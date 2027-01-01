import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router/tabs";
import type { ColorValue } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fr } from "../../i18n/fr";
import type { IconName } from "../../ui/components";
import { useTheme } from "../../ui/theme";

const icon = (name: IconName, focusedName: IconName) =>
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <Ionicons name={focused ? focusedName : name} size={22} color={color as string} />;
  };

export default function TabsLayout() {
  const t = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { backgroundColor: t.surface, borderTopColor: t.border, height: 60 + bottom, paddingTop: 4 },
        tabBarActiveTintColor: t.accent,
        tabBarInactiveTintColor: t.faint,
        tabBarLabelStyle: { fontSize: 11, lineHeight: 15, fontWeight: "600" },
        sceneStyle: { backgroundColor: t.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: fr.tabs.play, tabBarIcon: icon("play-circle-outline", "play-circle") }} />
      <Tabs.Screen name="stats" options={{ title: fr.tabs.stats, tabBarIcon: icon("stats-chart-outline", "stats-chart") }} />
      <Tabs.Screen name="reglages" options={{ title: fr.tabs.settings, tabBarIcon: icon("options-outline", "options") }} />
    </Tabs>
  );
}
