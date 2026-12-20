import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { ChevronRight } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import {
  FloatingActionBar,
  type FloatingActionItem,
} from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, colorPrimitives, radii } from "@/theme";

import { StepIndicator } from "./StepIndicator";
import type { StepFlowProps } from "./stepFlow.types";

function defaultGetErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  if (typeof error === "string" && error.trim().length > 0) {
    return error;
  }
  return "Có lỗi xảy ra khi lưu. Vui lòng thử lại hoặc bấm Hủy để kiểm tra lại thông tin.";
}

export function StepFlow({
  steps,
  currentStep,
  defaultStep = 0,
  onStepChange,
  allowStepPressBack = true,
  onSubmit,
  onSubmitSuccess,
  onSubmitError,
  getErrorMessage = defaultGetErrorMessage,
  confirmDialog,
  nextLabel = "Tiếp theo",
  backLabel = "Quay lại",
  submitLabel = "Lưu",
  actionBarPlacement = "inline",
  confirmationPresentation = "modal",
  submitting = false,
  containerStyle,
  contentContainerStyle,
  indicatorStyle,
  actionBarContainerStyle,
}: StepFlowProps) {
  const maxStepIndex = Math.max(steps.length - 1, 0);
  const clampStep = useCallback(
    (index: number) => Math.min(Math.max(index, 0), maxStepIndex),
    [maxStepIndex],
  );

  const isControlled = currentStep !== undefined;
  const [internalStep, setInternalStep] = useState(() => clampStep(defaultStep));
  const activeStep = clampStep(isControlled ? currentStep : internalStep);

  const [furthestStep, setFurthestStep] = useState(() => activeStep);
  const [validating, setValidating] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [internalSubmitting, setInternalSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isSubmitting = submitting || internalSubmitting;
  const currentStepConfig = steps[activeStep];

  const previousRevisionMapRef = useRef<
    Record<string, string | number | boolean | null | undefined>
  >({});

  useEffect(() => {
    setFurthestStep((prev) => Math.max(prev, activeStep));
  }, [activeStep]);

  useEffect(() => {
    if (!currentStepConfig) {
      return;
    }
    const { key, revisionKey } = currentStepConfig;
    const prevMap = previousRevisionMapRef.current;
    if (Object.prototype.hasOwnProperty.call(prevMap, key)) {
      if (prevMap[key] !== revisionKey) {
        prevMap[key] = revisionKey;
        setFurthestStep(activeStep);
      }
    } else {
      prevMap[key] = revisionKey;
    }
  }, [activeStep, currentStepConfig]);

  const setStep = useCallback(
    (nextIndex: number) => {
      const clamped = clampStep(nextIndex);
      if (!isControlled) {
        setInternalStep(clamped);
      }
      onStepChange?.(clamped);
    },
    [clampStep, isControlled, onStepChange],
  );

  const handleBack = useCallback(() => {
    if (activeStep <= 0 || validating || isSubmitting) {
      return;
    }
    setStep(activeStep - 1);
  }, [activeStep, isSubmitting, setStep, validating]);

  const handleNextOrSave = useCallback(async () => {
    if (!currentStepConfig || validating || isSubmitting) {
      return;
    }
    if (currentStepConfig.canProceed === false) {
      return;
    }

    if (currentStepConfig.onBeforeNext) {
      setValidating(true);
      try {
        const ok = await currentStepConfig.onBeforeNext();
        if (!ok) {
          return;
        }
      } finally {
        setValidating(false);
      }
    }

    const isLastStep = activeStep >= maxStepIndex;
    if (isLastStep) {
      setSubmitError(null);
      setConfirmVisible(true);
    } else {
      const nextIndex = activeStep + 1;
      setFurthestStep((prev) => Math.max(prev, nextIndex));
      setStep(nextIndex);
    }
  }, [activeStep, currentStepConfig, isSubmitting, maxStepIndex, setStep, validating]);

  const handleConfirmSubmit = useCallback(async () => {
    if (isSubmitting) {
      return;
    }
    setInternalSubmitting(true);
    setSubmitError(null);
    try {
      await onSubmit();
      setConfirmVisible(false);
      onSubmitSuccess?.();
    } catch (error) {
      setSubmitError(getErrorMessage(error));
      onSubmitError?.(error);
    } finally {
      setInternalSubmitting(false);
    }
  }, [getErrorMessage, isSubmitting, onSubmit, onSubmitError, onSubmitSuccess]);

  const handleCancelConfirm = useCallback(() => {
    if (isSubmitting) {
      return;
    }
    setConfirmVisible(false);
  }, [isSubmitting]);

  const indicatorSteps = useMemo(
    () => steps.map((step) => ({ key: step.key, label: step.label })),
    [steps],
  );

  const actions = useMemo<FloatingActionItem[]>(() => {
    if (steps.length === 0) {
      return [];
    }
    const isLastStep = activeStep >= maxStepIndex;
    const canProceed = currentStepConfig?.canProceed !== false;
    const items: FloatingActionItem[] = [];

    if (activeStep > 0) {
      items.push({
        key: "step-flow-back",
        testID: "step-flow-back-button",
        label: backLabel,
        variant: "outline",
        disabled: validating || isSubmitting,
        onPress: handleBack,
      });
    }

    items.push({
      key: isLastStep ? "step-flow-submit" : "step-flow-next",
      testID: isLastStep ? "step-flow-submit-button" : "step-flow-next-button",
      label: isLastStep ? submitLabel : nextLabel,
      requiresNetwork: isLastStep,
      variant: "primary",
      disabled: !canProceed || isSubmitting,
      loading: validating,
      icon: isLastStep ? undefined : (
        <AppIcon
          icon={<ChevronRight />}
          size={18}
          color={canProceed ? Colors.light.surface : Colors.light.textSecondary}
        />
      ),
      iconPosition: "right",
      onPress: () => {
        void handleNextOrSave();
      },
    });

    return items;
  }, [
    activeStep,
    backLabel,
    currentStepConfig?.canProceed,
    handleBack,
    handleNextOrSave,
    isSubmitting,
    maxStepIndex,
    nextLabel,
    steps.length,
    submitLabel,
    validating,
  ]);

  if (steps.length === 0) {
    return null;
  }

  return (
    <View testID="step-flow" style={[styles.container, containerStyle]}>
      <StepIndicator
        steps={indicatorSteps}
        currentStep={activeStep}
        furthestStep={furthestStep}
        allowStepPressBack={allowStepPressBack && !validating && !isSubmitting}
        onStepPress={setStep}
        style={indicatorStyle}
      />

      <View
        testID={`step-flow-content-${currentStepConfig.key}`}
        style={[styles.content, contentContainerStyle]}
      >
        {currentStepConfig.content}
      </View>

      <FloatingActionBar
        placement={actionBarPlacement}
        actions={actions}
        containerStyle={actionBarContainerStyle}
      />

      <ConfirmationDialog requiresNetwork
        visible={confirmVisible}
        title={confirmDialog.title}
        description={confirmDialog.description}
        confirmLabel={confirmDialog.confirmLabel ?? submitLabel}
        cancelLabel={confirmDialog.cancelLabel ?? "Hủy"}
        confirmVariant={confirmDialog.confirmVariant ?? "primary"}
        headerIcon={confirmDialog.headerIcon}
        presentation={confirmationPresentation}
        pending={isSubmitting}
        onCancel={handleCancelConfirm}
        onConfirm={() => {
          void handleConfirmSubmit();
        }}
      >
        {confirmDialog.content}
        {submitError ? (
          <View testID="step-flow-submit-error" style={styles.errorBanner}>
            <ThemedText type="bodySmall" style={styles.errorText}>
              {submitError}
            </ThemedText>
          </View>
        ) : null}
      </ConfirmationDialog>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    flexGrow: 1,
    gap: 16,
  },
  content: {
    width: "100%",
    flexGrow: 1,
  },
  errorBanner: {
    borderRadius: radii.sm,
    backgroundColor: colorPrimitives.redStatus[100],
    borderWidth: 1,
    borderColor: colorPrimitives.red[200],
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: {
    color: Colors.light.error,
  },
});
