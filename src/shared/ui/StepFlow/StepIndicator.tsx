import React from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, activeEffect, colorPrimitives, hexToRgba } from "@/theme";

import type { StepIndicatorProps, StepIndicatorState } from "./stepFlow.types";

const CIRCLE_SIZE = 28;
const CONNECTOR_HEIGHT = 2;

export function StepIndicator({
  steps,
  currentStep,
  furthestStep,
  allowStepPressBack = true,
  onStepPress,
  style,
}: StepIndicatorProps) {
  if (steps.length === 0) {
    return null;
  }

  const maxVisited = Math.max(currentStep, furthestStep ?? currentStep);

  return (
    <View
      testID="step-indicator"
      accessibilityRole="tablist"
      style={[styles.container, style]}
    >
      {steps.map((step, index) => {
        const state: StepIndicatorState =
          index === currentStep
            ? "active"
            : index <= maxVisited
              ? "completed"
              : "default";

        const isClickable =
          Boolean(onStepPress) &&
          allowStepPressBack &&
          index !== currentStep &&
          index <= maxVisited;

        const isPrevConnectorFilled = index > 0 && index <= maxVisited;
        const isNextConnectorFilled =
          index < steps.length - 1 && index < maxVisited;

        return (
          <View key={step.key} style={styles.stepItem}>
            <View style={styles.trackRow}>
              <View
                style={[
                  styles.connector,
                  index === 0 ? styles.connectorHidden : null,
                  isPrevConnectorFilled ? styles.connectorActive : null,
                ]}
              />

              <Pressable
                testID={`step-indicator-item-${index}`}
                accessibilityRole="button"
                accessibilityLabel={`Bước ${index + 1}: ${step.label}`}
                accessibilityState={{
                  selected: state === "active",
                  disabled: !isClickable,
                }}
                disabled={!isClickable}
                hitSlop={10}
                onPress={isClickable ? () => onStepPress?.(index) : undefined}
                style={({ pressed }) => [
                  styles.circle,
                  state === "active"
                    ? styles.circleActive
                    : state === "completed"
                      ? styles.circleCompleted
                      : styles.circleDefault,
                  isClickable ? activeEffect(pressed, "pressedScale") : null,
                ]}
              >
                <ThemedText
                  type="smallBold"
                  style={[
                    styles.numberText,
                    state === "active"
                      ? styles.numberActive
                      : state === "completed"
                        ? styles.numberCompleted
                        : styles.numberDefault,
                  ]}
                >
                  {index + 1}
                </ThemedText>
              </Pressable>

              <View
                style={[
                  styles.connector,
                  index === steps.length - 1 ? styles.connectorHidden : null,
                  isNextConnectorFilled ? styles.connectorActive : null,
                ]}
              />
            </View>

            <ThemedText
              type="caption"
              numberOfLines={1}
              ellipsizeMode="tail"
              style={[
                styles.label,
                state === "active"
                  ? styles.labelActive
                  : state === "completed"
                    ? styles.labelCompleted
                    : styles.labelDefault,
              ]}
            >
              {step.label}
            </ThemedText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    width: "100%",
    paddingVertical: 8,
  },
  stepItem: {
    flex: 1,
    alignItems: "center",
    minWidth: 0,
  },
  trackRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  connector: {
    flex: 1,
    height: CONNECTOR_HEIGHT,
    backgroundColor: Colors.light.divider,
  },
  connectorHidden: {
    backgroundColor: "transparent",
  },
  connectorActive: {
    backgroundColor: Colors.light.primary,
  },
  circle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  circleActive: {
    backgroundColor: Colors.light.primary,
  },
  circleCompleted: {
    backgroundColor: colorPrimitives.red[100],
    borderWidth: 1.5,
    borderColor: Colors.light.primary,
  },
  circleDefault: {
    backgroundColor: hexToRgba(colorPrimitives.neutral[100], 0.45),
  },
  numberText: {
    fontWeight: "600",
    lineHeight: 16,
  },
  numberActive: {
    color: Colors.light.surface,
  },
  numberCompleted: {
    color: Colors.light.primary,
  },
  numberDefault: {
    color: Colors.light.textSecondary,
  },
  label: {
    marginTop: 6,
    paddingHorizontal: 2,
    textAlign: "center",
  },
  labelActive: {
    color: Colors.light.primary,
    fontWeight: "600",
  },
  labelCompleted: {
    color: Colors.light.text,
  },
  labelDefault: {
    color: Colors.light.textSecondary,
  },
});
