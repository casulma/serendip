import Ionicons from "@expo/vector-icons/Ionicons";
import type { ComponentProps, ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { category, DIFFICULTY_LABELS, type CategoryId, type Difficulty } from "../pack/types";
import { categoryColors, radius, shadow, spacing, useTheme } from "./theme";

export type IconName = ComponentProps<typeof Ionicons>["name"];

// ---------------------------------------------------------------- text

/** French typography: no line break before « ? ! : ; » or inside guillemets. */
export const typo = (s: string) => s.replace(/ ([?!:;»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");

const VARIANTS = {
  display: { fontSize: 34, lineHeight: 40, fontWeight: "800", letterSpacing: -0.8 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: "800", letterSpacing: -0.4 },
  question: { fontSize: 23, lineHeight: 31, fontWeight: "700", letterSpacing: -0.2 },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: "700" },
  body: { fontSize: 16, lineHeight: 23, fontWeight: "400" },
  label: { fontSize: 16, lineHeight: 22, fontWeight: "700" },
  small: { fontSize: 13.5, lineHeight: 19, fontWeight: "400" },
  overline: { fontSize: 12, lineHeight: 16, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
} as const satisfies Record<string, TextStyle>;

/** All text goes through this, so sizes and colours stay consistent. */
export function T({
  variant = "body",
  color,
  muted,
  center,
  style,
  numberOfLines,
  children,
}: {
  variant?: keyof typeof VARIANTS;
  color?: string;
  muted?: boolean;
  center?: boolean;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  children: ReactNode;
}) {
  const t = useTheme();
  const base = variant === "overline" || variant === "small" ? t.muted : t.text;
  return (
    <Text numberOfLines={numberOfLines} style={[VARIANTS[variant], { color: color ?? (muted ? t.muted : base) }, center && { textAlign: "center" }, style]}>
      {typeof children === "string" ? typo(children) : children}
    </Text>
  );
}

// ---------------------------------------------------------------- surfaces

export function Card({ children, style, flat }: { children: ReactNode; style?: StyleProp<ViewStyle>; flat?: boolean }) {
  const t = useTheme();
  return <View style={[styles.card, { backgroundColor: t.surface, borderColor: t.border }, !flat && shadow(t), style]}>{children}</View>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: spacing.sm }}>
      <T variant="overline">{children}</T>
      {right}
    </View>
  );
}

// ---------------------------------------------------------------- actions

export function Button({
  label,
  onPress,
  variant = "primary",
  icon,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "onAccent";
  icon?: IconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const k =
    variant === "primary"
      ? { bg: t.accent, pressed: t.accentPressed, fg: t.onAccent, border: t.accent }
      : variant === "onAccent"
        ? { bg: t.onAccent, pressed: t.accentSoft, fg: t.accent, border: t.onAccent }
        : { bg: t.surface, pressed: t.sunken, fg: t.text, border: t.border };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: pressed ? k.pressed : k.bg, borderColor: k.border, opacity: disabled ? 0.4 : 1 }, style]}
    >
      {icon && <Ionicons name={icon} size={20} color={k.fg} />}
      <T variant="label" color={k.fg}>
        {label}
      </T>
    </Pressable>
  );
}

/** A quiet text action: "Je passe", "J'avais bon"… */
export function LinkButton({ label, onPress, icon, color }: { label: string; onPress: () => void; icon?: IconName; color?: string }) {
  const t = useTheme();
  const c = color ?? t.muted;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={({ pressed }) => [styles.link, { opacity: pressed ? 0.6 : 1 }]}>
      {icon && <Ionicons name={icon} size={16} color={c} />}
      <T variant="small" color={c} style={{ fontWeight: "700" }}>
        {label}
      </T>
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label }: { icon: IconName; onPress: () => void; label: string }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={10}
      style={({ pressed }) => [styles.iconButton, { backgroundColor: pressed ? t.sunken : "transparent" }]}
    >
      <Ionicons name={icon} size={24} color={t.text} />
    </Pressable>
  );
}

/** A selectable pill: session size, level… */
export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={[styles.chip, { backgroundColor: active ? t.accent : t.surface, borderColor: active ? t.accent : t.border }]}
    >
      <T variant="small" color={active ? t.onAccent : t.text} style={{ fontWeight: "700" }}>
        {label}
      </T>
    </Pressable>
  );
}

// ---------------------------------------------------------------- badges

export function CategoryBadge({ id }: { id: CategoryId }) {
  const t = useTheme();
  const c = categoryColors(id, t);
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <T variant="small" color={c.fg} style={{ fontWeight: "700" }}>
        {category(id).glyph} {category(id).short}
      </T>
    </View>
  );
}

/** The level of a question: one to three filled dots. */
export function LevelDots({ level }: { level: Difficulty }) {
  const t = useTheme();
  return (
    <View accessibilityLabel={`Niveau ${DIFFICULTY_LABELS[level].toLowerCase()}`} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={{ flexDirection: "row", gap: 3 }}>
        {[1, 2, 3].map((i) => (
          <View key={i} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: i <= level ? t.muted : t.border }} />
        ))}
      </View>
      <T variant="small">{DIFFICULTY_LABELS[level]}</T>
    </View>
  );
}

/** Marks a question that comes back: missed, or found only with choices. */
export function RetryBadge() {
  const t = useTheme();
  return (
    <View accessibilityLabel="Question à revoir" style={[styles.badge, { backgroundColor: t.retrySoft, flexDirection: "row", alignItems: "center", gap: 4 }]}>
      <Ionicons name="refresh" size={13} color={t.retry} />
      <T variant="small" color={t.retry} style={{ fontWeight: "700" }}>
        À revoir
      </T>
    </View>
  );
}

export function ProgressBar({ value, color, track, height = 6 }: { value: number; color?: string; track?: string; height?: number }) {
  const t = useTheme();
  return (
    <View style={{ height, borderRadius: radius.pill, backgroundColor: track ?? t.sunken, overflow: "hidden" }}>
      <View style={{ width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`, height: "100%", borderRadius: radius.pill, backgroundColor: color ?? t.accent }} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.lg, padding: spacing.lg },
  button: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  link: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: spacing.sm },
  iconButton: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  chip: { minHeight: 40, minWidth: 52, alignItems: "center", justifyContent: "center", borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: spacing.lg },
  badge: { alignSelf: "flex-start", borderRadius: radius.pill, paddingVertical: 4, paddingHorizontal: 10 },
});
