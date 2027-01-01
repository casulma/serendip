import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Alert, Platform, Switch, View } from "react-native";
import { countAvailable, getSettings, overview, resetProgress, saveSettings, type Settings, type StartMode } from "../../db/repo";
import { SESSION_SIZES } from "../../domain/session";
import { fr } from "../../i18n/fr";
import { CATEGORIES, DIFFICULTIES, DIFFICULTY_LABELS } from "../../pack/types";
import { PACK_VERSION } from "../../pack/version.generated";
import { Card, Chip, LinkButton, SectionTitle, T } from "../../ui/components";
import { TabScreen } from "../../ui/TabScreen";
import { spacing, useTheme } from "../../ui/theme";

const START_MODES: StartMode[] = ["choice", "cash", "carre"];

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const t = useTheme();
  const [s, setS] = useState<Settings | undefined>();
  const [counts, setCounts] = useState({ available: 0, total: 0 });

  const refreshCounts = useCallback(async () => setCounts({ available: await countAvailable(db), total: (await overview(db)).total }), [db]);

  useFocusEffect(
    useCallback(() => {
      void getSettings(db).then(setS);
      void refreshCounts();
    }, [db, refreshCounts]),
  );

  if (!s) return <View style={{ flex: 1, backgroundColor: t.background }} />;

  const update = async (next: Settings) => {
    if (next.categories.length === 0 || next.difficulties.length === 0) {
      Alert.alert(fr.settings.atLeastOne);
      return;
    }
    setS(next);
    await saveSettings(db, next);
    await refreshCounts();
  };

  // Keeps the canonical order whatever the order of taps.
  const toggle = <V,>(list: readonly V[], item: V, order: readonly V[]) => order.filter((x) => (x === item ? !list.includes(x) : list.includes(x)));

  const reset = () => {
    const run = () => void resetProgress(db).then(refreshCounts);
    if (Platform.OS === "web") return run();
    Alert.alert(fr.settings.resetTitle, fr.settings.resetBody, [
      { text: fr.settings.cancel, style: "cancel" },
      { text: fr.settings.resetConfirm, style: "destructive", onPress: run },
    ]);
  };

  return (
    <TabScreen title={fr.tabs.settings}>
      <SectionTitle>{fr.settings.game}</SectionTitle>
      <Card style={{ gap: spacing.lg }}>
        <Field label={fr.settings.sessionSize}>
          {SESSION_SIZES.map((n) => (
            <Chip key={n} label={String(n)} active={s.sessionSize === n} onPress={() => update({ ...s, sessionSize: n })} />
          ))}
        </Field>
        <Field label={fr.settings.levels} hint={fr.settings.levelsHint}>
          {DIFFICULTIES.map((d) => (
            <Chip key={d} label={DIFFICULTY_LABELS[d]} active={s.difficulties.includes(d)} onPress={() => update({ ...s, difficulties: toggle(s.difficulties, d, DIFFICULTIES) })} />
          ))}
        </Field>
        <Field label={fr.settings.startMode} hint={fr.settings.startModeHint}>
          {START_MODES.map((m) => (
            <Chip key={m} label={fr.settings.startModes[m]} active={s.startMode === m} onPress={() => update({ ...s, startMode: m })} />
          ))}
        </Field>
      </Card>

      <SectionTitle>{fr.settings.themes}</SectionTitle>
      <Card style={{ gap: spacing.xs }}>
        {CATEGORIES.map((c) => (
          <View key={c.id} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", minHeight: 44 }}>
            <T style={{ flex: 1 }}>
              {c.glyph} {c.label}
            </T>
            <Switch
              value={s.categories.includes(c.id)}
              onValueChange={() => update({ ...s, categories: toggle(s.categories, c.id, CATEGORIES.map((x) => x.id)) })}
              trackColor={{ true: t.accent, false: t.border }}
              accessibilityLabel={c.label}
            />
          </View>
        ))}
        <T variant="small" style={{ marginTop: spacing.sm }}>
          {fr.settings.available(counts.available)}
        </T>
      </Card>

      <SectionTitle>{fr.settings.rules}</SectionTitle>
      <Card>
        <T muted>{fr.settings.rulesBody}</T>
      </Card>

      <SectionTitle>{fr.settings.about}</SectionTitle>
      <Card style={{ gap: spacing.md }}>
        <T variant="small">{fr.settings.credits}</T>
        <T variant="small">{fr.settings.packVersion(PACK_VERSION, counts.total)}</T>
        <LinkButton label={fr.settings.reset} icon="trash-outline" color={t.danger} onPress={reset} />
      </Card>
    </TabScreen>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: spacing.sm }}>
      <T variant="label">{label}</T>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>{children}</View>
      {hint && <T variant="small">{hint}</T>}
    </View>
  );
}
