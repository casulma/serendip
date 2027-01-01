import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

// Feedback is a nicety: never let a failing vibration break the game.
const run = (f: () => Promise<void>) => {
  if (Platform.OS === "web") return;
  f().catch(() => undefined);
};

export const haptic = {
  tap: () => run(() => Haptics.selectionAsync()),
  right: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  wrong: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
