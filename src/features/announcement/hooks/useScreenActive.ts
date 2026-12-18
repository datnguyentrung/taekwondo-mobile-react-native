import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

/** True while the screen is focused AND the app is in the foreground. */
export function useScreenActive(): boolean {
  const [focused, setFocused] = useState(true);
  const [foreground, setForeground] = useState(
    AppState.currentState == null || AppState.currentState === "active",
  );

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      setForeground(state === "active");
    });
    return () => subscription.remove();
  }, []);

  return focused && foreground;
}
