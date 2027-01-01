import { router, useLocalSearchParams } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, BackHandler, KeyboardAvoidingView, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { drawGame, finishGame, getSettings, overrideAsCorrect, recordAnswer, startGame, type GameQuestion, type GameSpec, type StartMode } from "../db/repo";
import { points } from "../domain/session";
import { QuestionStage } from "../game/QuestionStage";
import { Summary } from "../game/Summary";
import type { Result } from "../game/types";
import { fr } from "../i18n/fr";
import { isCategoryId } from "../pack/types";
import { Button, Card, IconButton, T } from "../ui/components";
import { radius, spacing, useTheme } from "../ui/theme";

const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));

export default function GameRoute() {
  const { kind, category } = useLocalSearchParams<{ kind?: string; category?: string }>();
  const [round, setRound] = useState(0);
  const spec = useMemo<GameSpec>(
    () => (kind === "revision" ? { kind: "revision" } : kind === "theme" && isCategoryId(category) ? { kind: "theme", category } : { kind: "rapide" }),
    [kind, category],
  );
  // A new key starts a fresh game with fresh state.
  return <Game key={round} spec={spec} onAgain={() => setRound((r) => r + 1)} />;
}

type Loaded = { questions: GameQuestion[]; gameId: number; startMode: StartMode };

function Game({ spec, onAgain }: { spec: GameSpec; onAgain: () => void }) {
  const db = useSQLiteContext();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [game, setGame] = useState<Loaded | undefined>();
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Result[]>([]);

  useEffect(() => {
    let alive = true;
    void (async () => {
      const questions = await drawGame(db, spec);
      const { startMode } = await getSettings(db);
      const gameId = questions.length > 0 ? await startGame(db, spec, questions.length) : 0;
      if (alive) setGame({ questions, gameId, startMode });
    })();
    return () => {
      alive = false;
    };
  }, [db, spec]);

  const total = game?.questions.length ?? 0;
  const finished = total > 0 && index >= total;
  const inProgress = results.length > 0 && !finished;

  const quit = useCallback(() => {
    if (!inProgress || Platform.OS === "web") return leave();
    Alert.alert(fr.game.quitTitle, fr.game.quitBody, [
      { text: fr.game.quitCancel, style: "cancel" },
      { text: fr.game.quitConfirm, style: "destructive", onPress: leave },
    ]);
  }, [inProgress]);

  // Android back button: same question as the close button.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      quit();
      return true;
    });
    return () => sub.remove();
  }, [quit]);

  if (!game) return <ActivityIndicator style={{ flex: 1, backgroundColor: t.background }} color={t.accent} />;

  const score = results.reduce((n, r) => n + points(r.mode, r.correct), 0);
  const q = game.questions[index];

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.background, paddingTop: insets.top }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.md, height: 52 }}>
        <IconButton icon="close" label={fr.game.close} onPress={quit} />
        {q ? (
          <>
            <Segments total={total} index={index} results={results} />
            <View style={{ minWidth: 56, alignItems: "flex-end" }}>
              <T variant="label" color={t.accent}>
                {fr.points(score)}
              </T>
            </View>
          </>
        ) : (
          <T variant="heading">{spec.kind === "revision" ? fr.game.reviewTitle : fr.game.resultTitle}</T>
        )}
      </View>

      {total === 0 ? (
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <Card style={{ gap: spacing.sm }}>
            <T variant="heading">{fr.game.nothing}</T>
            <T muted>{spec.kind === "revision" ? fr.game.nothingReview : fr.game.nothingNew}</T>
          </Card>
          <Button label={fr.game.home} variant="secondary" onPress={leave} />
        </View>
      ) : q ? (
        <QuestionStage
          key={q.id}
          q={q}
          startMode={game.startMode}
          last={index + 1 === total}
          onAnswered={async (r) => {
            setResults((rs) => [...rs, r]);
            await recordAnswer(db, game.gameId, q, { mode: r.mode, correct: r.correct });
          }}
          onOverride={async () => {
            await overrideAsCorrect(db, game.gameId, q);
            setResults((rs) => rs.map((r) => (r.q.id === q.id ? { ...r, mode: "cash", correct: true, overridden: true } : r)));
          }}
          onNext={() => {
            if (index + 1 === total) void finishGame(db, game.gameId);
            setIndex((i) => i + 1);
          }}
        />
      ) : (
        <Summary results={results} onAgain={onAgain} onHome={leave} />
      )}
    </KeyboardAvoidingView>
  );
}

/** One small bar per question: green or red once answered, dark for the current one. */
function Segments({ total, index, results }: { total: number; index: number; results: Result[] }) {
  const t = useTheme();
  return (
    <View accessibilityLabel={`Question ${index + 1} sur ${total}`} style={{ flex: 1, flexDirection: "row", gap: 3 }}>
      {Array.from({ length: total }, (_, i) => {
        const r = results[i];
        return <View key={i} style={{ flex: 1, height: 6, borderRadius: radius.pill, backgroundColor: r ? (r.correct ? t.success : t.danger) : i === index ? t.text : t.border }} />;
      })}
    </View>
  );
}
