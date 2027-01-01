import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { countAvailable, getSettings, overview, statsByCategory, type CategoryStats, type Overview } from "../../db/repo";
import { fr } from "../../i18n/fr";
import { category, type CategoryId } from "../../pack/types";
import { Button, Card, ProgressBar, SectionTitle, T } from "../../ui/components";
import { TabScreen } from "../../ui/TabScreen";
import { categoryColors, radius, shadow, spacing, useTheme } from "../../ui/theme";

type Data = { overview: Overview; themes: CategoryStats[]; size: number; available: number };

export default function Home() {
  const db = useSQLiteContext();
  const t = useTheme();
  const [data, setData] = useState<Data | undefined>();

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        setData({
          overview: await overview(db),
          themes: await statsByCategory(db),
          size: (await getSettings(db)).sessionSize,
          available: await countAvailable(db),
        });
      })();
    }, [db]),
  );

  if (!data) return <View style={{ flex: 1, backgroundColor: t.background }} />;
  const { overview: o, themes, size, available } = data;

  return (
    <TabScreen title={fr.appName} right={o.streak > 0 ? <Streak days={o.streak} /> : undefined}>
      <View style={[{ backgroundColor: t.accent, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.lg }, shadow(t)]}>
        <View style={{ gap: spacing.xs }}>
          <T variant="title" color={t.onAccent}>
            {fr.home.quickTitle}
          </T>
          <T color={t.onAccent} style={{ opacity: 0.85 }}>
            {available > 0 ? fr.home.quickDetail(Math.min(size, available)) : fr.home.noQuestions}
          </T>
        </View>
        {available > 0 && <Button label={fr.home.play} icon="play" variant="onAccent" onPress={() => router.push({ pathname: "/partie", params: { kind: "rapide" } })} />}
      </View>

      {o.toReview > 0 && (
        <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/partie", params: { kind: "revision" } })}>
          {({ pressed }) => (
            <Card style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, opacity: pressed ? 0.7 : 1 }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.retrySoft, alignItems: "center", justifyContent: "center" }}>
                <Ionicons name="refresh" size={22} color={t.retry} />
              </View>
              <View style={{ flex: 1 }}>
                <T variant="label">{fr.home.reviewTitle(o.toReview)}</T>
                <T variant="small">{fr.home.reviewDetail}</T>
              </View>
              <Ionicons name="chevron-forward" size={20} color={t.faint} />
            </Card>
          )}
        </Pressable>
      )}

      <SectionTitle>{fr.home.themes}</SectionTitle>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.md }}>
        {themes
          .filter((c) => c.total > 0)
          .map((c) => (
            <ThemeTile key={c.category} stats={c} onPress={() => router.push({ pathname: "/partie", params: { kind: "theme", category: c.category } })} />
          ))}
      </View>
      {o.total === 0 && <T muted>{fr.home.empty}</T>}
    </TabScreen>
  );
}

function Streak({ days }: { days: number }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: t.retrySoft, borderRadius: radius.pill, paddingVertical: 6, paddingHorizontal: 12 }}>
      <Ionicons name="flame" size={16} color={t.retry} />
      <T variant="small" color={t.retry} style={{ fontWeight: "700" }}>
        {fr.home.streak(days)}
      </T>
    </View>
  );
}

function ThemeTile({ stats, onPress }: { stats: CategoryStats; onPress: () => void }) {
  const t = useTheme();
  const c = category(stats.category);
  const colors = categoryColors(stats.category as CategoryId, t);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={c.label} onPress={onPress} style={{ flexBasis: "47%", flexGrow: 1 }}>
      {({ pressed }) => (
        <View style={{ backgroundColor: t.surface, borderColor: t.border, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm, opacity: pressed ? 0.7 : 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center" }}>
              <T style={{ fontSize: 18, lineHeight: 24 }}>{c.glyph}</T>
            </View>
            <T variant="label" numberOfLines={2} style={{ flex: 1, fontSize: 15, lineHeight: 19 }}>
              {c.short}
            </T>
          </View>
          <ProgressBar value={stats.total ? stats.seen / stats.total : 0} color={colors.fg} track={colors.bg} height={4} />
        </View>
      )}
    </Pressable>
  );
}
