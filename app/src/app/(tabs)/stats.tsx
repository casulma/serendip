import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { View } from "react-native";
import { overview, statsByCategory, statsByMode, type CategoryStats, type ModeStats, type Overview } from "../../db/repo";
import type { AnswerMode } from "../../domain/session";
import { fr } from "../../i18n/fr";
import { category, type CategoryId } from "../../pack/types";
import { Card, ProgressBar, SectionTitle, T } from "../../ui/components";
import { TabScreen } from "../../ui/TabScreen";
import { categoryColors, modeColor, spacing, useTheme } from "../../ui/theme";

const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
const MODES: Exclude<AnswerMode, "pass">[] = ["cash", "carre", "duo"];

export default function Stats() {
  const db = useSQLiteContext();
  const t = useTheme();
  const [data, setData] = useState<{ o: Overview; cats: CategoryStats[]; modes: ModeStats } | undefined>();

  useFocusEffect(
    useCallback(() => {
      void (async () => setData({ o: await overview(db), cats: await statsByCategory(db), modes: await statsByMode(db) }))();
    }, [db]),
  );

  if (!data) return <View style={{ flex: 1, backgroundColor: t.background }} />;
  const { o, cats, modes } = data;

  return (
    <TabScreen title={fr.tabs.stats}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.md }}>
        <Tile label={fr.stats.games} value={String(o.games)} />
        <Tile label={fr.stats.rate} value={o.answered > 0 ? `${pct(o.correct, o.answered)} %` : fr.stats.noAnswer} />
        <Tile label={fr.stats.streak} value={fr.stats.streakValue(o.streak)} color={o.streak > 0 ? t.retry : undefined} />
        <Tile label={fr.stats.known} value={String(o.known)} detail={`/ ${o.total}`} />
      </View>

      {o.answered === 0 ? (
        <Card>
          <T muted>{fr.stats.none}</T>
        </Card>
      ) : (
        <>
          <SectionTitle>{fr.stats.howYouAnswer}</SectionTitle>
          <Card style={{ gap: spacing.md }}>
            {MODES.map((m) => (
              <View key={m} style={{ gap: 6 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
                  <T variant="label">{fr.modes[m].name}</T>
                  <T variant="small">{modes[m].answered > 0 ? fr.stats.modeLine(modes[m].correct, modes[m].answered) : fr.stats.noAnswer}</T>
                </View>
                <ProgressBar value={modes[m].answered ? modes[m].correct / modes[m].answered : 0} color={modeColor(m, t)} />
              </View>
            ))}
          </Card>

          <SectionTitle>{fr.stats.byCategory}</SectionTitle>
          <Card style={{ gap: spacing.lg }}>
            {cats
              .filter((c) => c.total > 0)
              .map((c) => {
                const colors = categoryColors(c.category as CategoryId, t);
                return (
                  <View key={c.category} style={{ gap: 6 }}>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: spacing.sm }}>
                      <T variant="label" numberOfLines={1} style={{ flex: 1 }}>
                        {category(c.category).glyph} {category(c.category).label}
                      </T>
                      <T variant="label" color={c.answered > 0 ? colors.fg : t.faint}>
                        {c.answered > 0 ? `${pct(c.correct, c.answered)} %` : fr.stats.noAnswer}
                      </T>
                    </View>
                    <ProgressBar value={c.answered ? c.correct / c.answered : 0} color={colors.fg} track={colors.bg} />
                    <T variant="small">{fr.stats.seen(c.seen, c.total)}</T>
                  </View>
                );
              })}
          </Card>
        </>
      )}
    </TabScreen>
  );
}

function Tile({ label, value, detail, color }: { label: string; value: string; detail?: string; color?: string }) {
  return (
    <Card style={{ flexBasis: "47%", flexGrow: 1, padding: spacing.lg, gap: 2 }}>
      <T variant="overline">{label}</T>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 4 }}>
        <T variant="title" color={color}>
          {value}
        </T>
        {detail && <T variant="small">{detail}</T>}
      </View>
    </Card>
  );
}
