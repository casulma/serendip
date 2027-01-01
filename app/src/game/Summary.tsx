import Ionicons from "@expo/vector-icons/Ionicons";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MAX_POINTS, points, type AnswerMode } from "../domain/session";
import { fr } from "../i18n/fr";
import { Button, Card, ProgressBar, SectionTitle, T } from "../ui/components";
import { modeColor, radius, spacing, useTheme } from "../ui/theme";
import type { Result } from "./types";

const message = (ratio: number) => {
  const m = fr.game.messages;
  return ratio === 1 ? m.perfect : ratio >= 0.75 ? m.great : ratio >= 0.5 ? m.good : ratio >= 0.25 ? m.fair : m.low;
};

export function Summary({ results, onAgain, onHome }: { results: Result[]; onAgain: () => void; onHome: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const score = results.reduce((n, r) => n + points(r.mode, r.correct), 0);
  const max = results.length * MAX_POINTS;
  const right = results.filter((r) => r.correct).length;
  const ratio = max ? score / max : 0;

  return (
    <>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}>
        <Card style={{ alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xl }}>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: spacing.sm }}>
            <T color={t.accent} style={{ fontSize: 64, lineHeight: 70, fontWeight: "800", letterSpacing: -2 }}>
              {score}
            </T>
            <T muted>{fr.game.scoreOutOf(max)}</T>
          </View>
          <View style={{ alignSelf: "stretch" }}>
            <ProgressBar value={ratio} height={8} />
          </View>
          <T variant="label">{fr.game.correctCount(right, results.length)}</T>
          <T variant="small" center>
            {message(ratio)}
          </T>
          <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm }}>
            {(["cash", "carre", "duo"] as const).map((m) => (
              <ModeCount key={m} mode={m} right={results.filter((r) => r.mode === m && r.correct).length} />
            ))}
          </View>
        </Card>

        <SectionTitle>{fr.game.recap}</SectionTitle>
        <Card style={{ gap: spacing.lg }}>
          {results.map((r) => (
            <View key={r.q.id} style={{ flexDirection: "row", gap: spacing.md, alignItems: "flex-start" }}>
              <Ionicons name={r.correct ? "checkmark-circle" : "close-circle"} size={22} color={r.correct ? t.success : t.danger} style={{ marginTop: 1 }} />
              <View style={{ flex: 1, gap: 2 }}>
                <T variant="small" color={t.text}>
                  {r.q.question}
                </T>
                <T variant="small" color={t.text} style={{ fontWeight: "700" }}>
                  {r.q.answer}
                </T>
              </View>
              <T variant="small" color={r.correct ? modeColor(r.mode, t) : t.faint} style={{ fontWeight: "700" }}>
                {r.correct ? `+${points(r.mode, true)}` : "0"}
              </T>
            </View>
          ))}
        </Card>
      </ScrollView>

      <View style={{ flexDirection: "row", gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: insets.bottom + spacing.md, backgroundColor: t.background, borderTopWidth: 1, borderTopColor: t.border }}>
        <Button label={fr.game.home} variant="secondary" onPress={onHome} style={{ flex: 1 }} />
        <Button label={fr.game.again} icon="refresh" onPress={onAgain} style={{ flex: 1 }} />
      </View>
    </>
  );
}

function ModeCount({ mode, right }: { mode: Exclude<AnswerMode, "pass">; right: number }) {
  const t = useTheme();
  const color = modeColor(mode, t);
  return (
    <View style={{ alignItems: "center", minWidth: 76, backgroundColor: `${color}1C`, borderRadius: radius.md, paddingVertical: spacing.sm, paddingHorizontal: spacing.md }}>
      <T variant="heading" color={color}>
        {right}
      </T>
      <T variant="small" color={color} style={{ fontWeight: "700" }}>
        {fr.modes[mode].name}
      </T>
    </View>
  );
}
