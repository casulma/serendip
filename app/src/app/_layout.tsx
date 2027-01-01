import { Stack } from "expo-router";
import { SQLiteProvider, type SQLiteDatabase } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";
import { Suspense } from "react";
import { ActivityIndicator, View } from "react-native";
import { importPackIfNeeded } from "../db/importPack";
import { migrate } from "../db/schema";
import { fr } from "../i18n/fr";
import { T } from "../ui/components";
import { spacing, useTheme } from "../ui/theme";

async function init(db: SQLiteDatabase) {
  await migrate(db);
  await importPackIfNeeded(db);
}

function Loading() {
  const t = useTheme();
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, backgroundColor: t.background, padding: spacing.xl }}>
      <ActivityIndicator color={t.accent} />
      <T variant="heading">{fr.loading}</T>
      <T variant="small" center>
        {fr.loadingDetail}
      </T>
    </View>
  );
}

export default function RootLayout() {
  const t = useTheme();
  return (
    <Suspense fallback={<Loading />}>
      <SQLiteProvider databaseName="serendip-quiz.db" onInit={init} useSuspense>
        <StatusBar style="auto" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.background } }}>
          <Stack.Screen name="(tabs)" />
          {/* A game is left with its own close button, which asks before dropping it. */}
          <Stack.Screen name="partie" options={{ gestureEnabled: false, animation: "slide_from_bottom" }} />
        </Stack>
      </SQLiteProvider>
    </Suspense>
  );
}
