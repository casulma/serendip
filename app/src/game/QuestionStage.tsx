import Ionicons from "@expo/vector-icons/Ionicons";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useMemo, useState } from "react";
import { Animated, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { GameQuestion, StartMode } from "../db/repo";
import { checkAnswer } from "../domain/answer";
import { layoutChoices, MODE_POINTS, points, type AnswerMode } from "../domain/session";
import { fr } from "../i18n/fr";
import { Button, Card, CategoryBadge, LevelDots, LinkButton, RetryBadge, T, type IconName } from "../ui/components";
import { haptic } from "../ui/haptics";
import { modeColor, radius, spacing, useTheme } from "../ui/theme";
import type { Result } from "./types";

type Stage = "choice" | "cash" | "carre" | "duo";
type PlayMode = Exclude<AnswerMode, "pass">;
const MODE_ICONS: Record<PlayMode, IconName> = { cash: "create-outline", carre: "grid-outline", duo: "swap-horizontal-outline" };

export function QuestionStage({
  q,
  startMode,
  last,
  onAnswered,
  onOverride,
  onNext,
}: {
  q: GameQuestion;
  startMode: StartMode;
  last: boolean;
  onAnswered: (r: Result) => Promise<void>;
  onOverride: () => Promise<void>;
  onNext: () => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [stage, setStage] = useState<Stage>(startMode);
  const [input, setInput] = useState("");
  const [result, setResult] = useState<Result | undefined>();
  const choices = useMemo(() => layoutChoices(q.answer, q.choices), [q]);

  const finish = (r: Result) => {
    if (result) return;
    setResult(r);
    if (r.correct) haptic.right();
    else haptic.wrong();
    void onAnswered(r);
  };
  const pick = (choice: string, mode: "carre" | "duo") => finish({ q, mode, correct: choice === q.answer, input: choice, typo: false, overridden: false });
  const submit = () => {
    if (!input.trim()) return;
    const v = checkAnswer(input, q.answer, q.accept);
    finish({ q, mode: "cash", correct: v.correct, input: input.trim(), typo: v.correct && !v.exact, overridden: false });
  };
  const pass = () => finish({ q, mode: "pass", correct: false, input: "", typo: false, overridden: false });
  const go = (s: Stage) => {
    haptic.tap();
    setStage(s);
  };

  const shown = result ? (result.mode === "carre" ? choices.carre : result.mode === "duo" ? choices.duo : undefined) : stage === "carre" ? choices.carre : stage === "duo" ? choices.duo : undefined;

  return (
    <>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
        <Card style={{ gap: spacing.md, paddingVertical: spacing.xl }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm }}>
            <CategoryBadge id={q.category} />
            {q.retry && <RetryBadge />}
            <View style={{ flex: 1 }} />
            <LevelDots level={q.difficulty} />
          </View>
          <T variant="question">{q.question}</T>
        </Card>

        {!result && stage === "choice" && (
          <View style={{ gap: spacing.md }}>
            <T variant="overline">{fr.game.howToAnswer}</T>
            {(["cash", "carre", "duo"] as const).map((m) => (
              <ModeOption key={m} mode={m} onPress={() => go(m)} />
            ))}
            <View style={{ alignItems: "center" }}>
              <LinkButton label={fr.game.pass} onPress={pass} />
            </View>
          </View>
        )}

        {!result && stage === "cash" && (
          <View style={{ gap: spacing.md }}>
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder={fr.game.placeholder}
                placeholderTextColor={t.faint}
                autoFocus
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="done"
                onSubmitEditing={submit}
                accessibilityLabel={fr.game.placeholder}
                style={{ flex: 1, minHeight: 56, color: t.text, backgroundColor: t.surface, borderColor: t.accent, borderWidth: 2, borderRadius: radius.md, paddingHorizontal: spacing.lg, fontSize: 18 }}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={fr.game.submit}
                disabled={!input.trim()}
                onPress={submit}
                style={({ pressed }) => ({ width: 56, height: 56, borderRadius: radius.md, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? t.accentPressed : t.accent, opacity: input.trim() ? 1 : 0.4 })}
              >
                <Ionicons name="arrow-forward" size={26} color={t.onAccent} />
              </Pressable>
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.md }}>
              <LinkButton label={`${fr.game.toCarre} · ${fr.points(MODE_POINTS.carre)}`} icon={MODE_ICONS.carre} color={modeColor("carre", t)} onPress={() => go("carre")} />
              <LinkButton label={fr.game.pass} onPress={pass} />
            </View>
          </View>
        )}

        {shown && (
          <View style={{ gap: spacing.md }}>
            {shown.map((c, i) => (
              <Choice
                key={c}
                letter={"ABCD"[i]!}
                label={c}
                state={!result ? "idle" : c === q.answer ? "right" : c === result.input ? "wrong" : "dimmed"}
                onPress={result ? undefined : () => pick(c, stage === "duo" ? "duo" : "carre")}
              />
            ))}
            {!result && (
              <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.md }}>
                {stage === "carre" ? (
                  <LinkButton label={`${fr.game.toDuo} · ${fr.points(MODE_POINTS.duo)}`} icon={MODE_ICONS.duo} color={modeColor("duo", t)} onPress={() => go("duo")} />
                ) : (
                  <View />
                )}
                <LinkButton label={fr.game.pass} onPress={pass} />
              </View>
            )}
          </View>
        )}

        {result && (
          <Feedback
            result={result}
            onOverride={async () => {
              await onOverride();
              haptic.right();
              setResult({ ...result, mode: "cash", correct: true, overridden: true });
            }}
          />
        )}
      </ScrollView>

      {result && (
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: insets.bottom + spacing.md, backgroundColor: t.background, borderTopWidth: 1, borderTopColor: t.border }}>
          <Button label={last ? fr.game.finish : fr.game.next} icon={last ? "trophy-outline" : "arrow-forward"} onPress={onNext} />
        </View>
      )}
    </>
  );
}

function ModeOption({ mode, onPress }: { mode: PlayMode; onPress: () => void }) {
  const t = useTheme();
  const color = modeColor(mode, t);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${fr.modes[mode].name}, ${fr.modes[mode].hint}, ${fr.points(MODE_POINTS[mode])}`} onPress={onPress}>
      {({ pressed }) => (
        <View
          style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 68, backgroundColor: pressed ? t.sunken : t.surface, borderColor: t.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md }}
        >
          <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: `${color}22`, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name={MODE_ICONS[mode]} size={22} color={color} />
          </View>
          <View style={{ flex: 1 }}>
            <T variant="heading">{fr.modes[mode].name}</T>
            <T variant="small">{fr.modes[mode].hint}</T>
          </View>
          <T variant="label" color={color}>
            {fr.points(MODE_POINTS[mode])}
          </T>
        </View>
      )}
    </Pressable>
  );
}

function Choice({ letter, label, state, onPress }: { letter: string; label: string; state: "idle" | "right" | "wrong" | "dimmed"; onPress?: () => void }) {
  const t = useTheme();
  const k =
    state === "right"
      ? { bg: t.successSoft, border: t.success, fg: t.success }
      : state === "wrong"
        ? { bg: t.dangerSoft, border: t.danger, fg: t.danger }
        : { bg: t.surface, border: t.border, fg: t.text };
  return (
    <Pressable accessibilityRole="button" disabled={!onPress} onPress={onPress}>
      {({ pressed }) => (
        <View
          style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 60, backgroundColor: pressed ? t.sunken : k.bg, borderColor: k.border, borderWidth: state === "right" || state === "wrong" ? 2 : 1, borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, opacity: state === "dimmed" ? 0.45 : 1 }}
        >
          <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: state === "idle" || state === "dimmed" ? t.sunken : "transparent", alignItems: "center", justifyContent: "center" }}>
            {state === "right" ? <Ionicons name="checkmark-circle" size={28} color={k.fg} /> : state === "wrong" ? <Ionicons name="close-circle" size={28} color={k.fg} /> : <T variant="small" style={{ fontWeight: "800" }}>{letter}</T>}
          </View>
          <T variant="label" color={k.fg} style={{ flex: 1, fontSize: 17 }}>
            {label}
          </T>
        </View>
      )}
    </Pressable>
  );
}

function Feedback({ result, onOverride }: { result: Result; onOverride: () => Promise<void> }) {
  const t = useTheme();
  const { q } = result;
  const [appear] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(appear, { toValue: 1, duration: 220, useNativeDriver: true }).start();
  }, [appear]);

  const color = result.correct ? t.success : t.danger;
  const title = result.correct ? fr.game.right : result.mode === "pass" ? fr.game.passed : fr.game.wrong;
  const note = result.overridden
    ? fr.game.overridden
    : result.correct
      ? result.mode === "cash"
        ? q.retry
          ? fr.game.caughtUp
          : undefined
        : fr.game.helpedReturn
      : fr.game.willReturn;
  const canOverride = !result.correct && result.mode === "cash";

  return (
    <Animated.View style={{ opacity: appear, transform: [{ translateY: appear.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
      <Card flat style={{ gap: spacing.md, backgroundColor: result.correct ? t.successSoft : t.dangerSoft, borderColor: color, borderWidth: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
          <Ionicons name={result.correct ? "checkmark-circle" : "close-circle"} size={28} color={color} />
          <T variant="heading" color={color} style={{ flex: 1 }}>
            {title}
          </T>
          {result.correct && (
            <T variant="label" color={color}>
              +{fr.points(points(result.mode, true))}
            </T>
          )}
        </View>

        {(result.mode === "cash" || result.mode === "pass") && (
          <View style={{ gap: 2 }}>
            {!result.correct && <T variant="overline">{fr.game.theAnswer}</T>}
            {!result.correct && <T variant="title">{q.answer}</T>}
            {result.typo && <T variant="small">{fr.game.spelling(q.answer)}</T>}
            {!result.correct && result.mode === "cash" && <T variant="small">{fr.game.yourAnswer(result.input)}</T>}
          </View>
        )}

        <T>{q.explanation}</T>
        {note && <T variant="small">{note}</T>}

        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: spacing.md }}>
          <LinkButton
            label={fr.game.article}
            icon="open-outline"
            color={t.text}
            onPress={() => void WebBrowser.openBrowserAsync(`https://fr.wikipedia.org/wiki/${encodeURIComponent(q.wikipedia.replace(/ /g, "_"))}`)}
          />
          {canOverride && <LinkButton label={fr.game.override} icon="hand-left-outline" color={t.text} onPress={() => void onOverride()} />}
        </View>
      </Card>
    </Animated.View>
  );
}
