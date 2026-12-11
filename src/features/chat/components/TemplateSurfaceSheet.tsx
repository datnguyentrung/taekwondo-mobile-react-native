import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, Spacing } from "@/theme";

import {
  DynamicUiRenderer,
  type DraftStore,
} from "../generative-ui/DynamicUiRenderer";
import type { Capabilities } from "../generative-ui/context";
import { createUiTheme } from "../generative-ui/primitives";
import type { CompiledTemplateBundle } from "../generative-ui/template-cache";
import type { InteractionEvent } from "../generative-ui/types";

interface TemplateSurfaceSheetProps {
  visible: boolean;
  bundle: CompiledTemplateBundle | null;
  messages: Record<string, unknown>[];
  onInteraction: (
    event: InteractionEvent,
  ) => Promise<{ completed?: boolean } | void>;
  onClose: () => void;
  capabilities?: Capabilities;
  stateStore?: DraftStore;
}

export function TemplateSurfaceSheet({
  visible,
  bundle,
  messages,
  onInteraction,
  onClose,
  capabilities,
  stateStore,
}: TemplateSurfaceSheetProps) {
  const themeOverride = useMemo(() => createUiTheme(Colors.light, false), []);

  if (!bundle) {
    return null;
  }

  return (
    <BottomSheetWindow
      visible={visible}
      title={bundle.display.title}
      onClose={onClose}
      scrollable
      heightRatio={0.88}
    >
      <View style={styles.container}>
        {bundle.display.subtitle ? (
          <ThemedText style={styles.subtitle}>
            {bundle.display.subtitle}
          </ThemedText>
        ) : null}
        <DynamicUiRenderer
          messages={messages}
          messageId={`tpl-${bundle.templateId}`}
          onInteraction={onInteraction}
          theme={themeOverride}
          capabilities={capabilities}
          stateStore={stateStore}
        />
      </View>
    </BottomSheetWindow>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.five,
    gap: Spacing.two,
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
});
