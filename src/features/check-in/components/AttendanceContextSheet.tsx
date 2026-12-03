import { Image, Pressable, StyleSheet, View } from "react-native";
import { Clock, UserCheck, UserScan } from "reicon-react-native";

import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { Colors, radii } from "@/theme";

import type {
  BackendFaceCheckInContext,
  BackendFaceCheckInResponse,
} from "../types/faceScanner.types";

type ContextAction = "check-in" | "check-out" | "early-leave";

type AttendanceContextSheetProps = {
  visible: boolean;
  response: BackendFaceCheckInResponse | null;
  pendingAction?: { contextId: string; action: ContextAction } | null;
  onAction: (context: BackendFaceCheckInContext, action: ContextAction) => void;
  onNextScan: () => void;
  onClose: () => void;
};

function formatTime(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 5);
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function stateCopy(context: BackendFaceCheckInContext) {
  switch (context.state) {
    case "AVAILABLE":
      return { label: "Sẵn sàng vào học", tone: "positive" as const };
    case "BEFORE_WINDOW":
      return { label: "Chưa đến giờ", tone: "muted" as const };
    case "CHECKED_IN":
      return { label: "Đã vào học", tone: "positive" as const };
    case "OPEN":
      return { label: "Đang học", tone: "warning" as const };
    case "ATTENDANCE_CLOSED":
      return { label: "Đã đóng điểm danh", tone: "warning" as const };
    case "SESSION_NOT_GENERATED":
      return { label: "Chưa thiết lập buổi tập", tone: "muted" as const };
    case "SESSION_UNAVAILABLE":
      return { label: "Buổi tập không khả dụng", tone: "muted" as const };
    default:
      return { label: context.state, tone: "muted" as const };
  }
}

function actionAllowed(context: BackendFaceCheckInContext, action: ContextAction) {
  if (action === "check-in") {
    return context.manualCheckInAllowed ?? context.checkInAllowed ?? false;
  }
  if (action === "check-out") return context.checkOutAllowed;
  return context.earlyLeaveAllowed ?? false;
}

function contextKey(context: BackendFaceCheckInContext) {
  return context.classSessionId ?? `${context.participationId}-${context.sessionDate}`;
}

export function AttendanceContextSheet({
  visible,
  response,
  pendingAction,
  onAction,
  onNextScan,
  onClose,
}: AttendanceContextSheetProps) {
  if (!response) return null;
  const contexts = [...(response.contexts ?? [])].sort((left, right) => {
    if (left.state === "OPEN") return -1;
    if (right.state === "OPEN") return 1;
    return left.startTime.localeCompare(right.startTime);
  });
  const person = response.person;

  return (
    <BottomSheetWindow
      visible={visible}
      title="Lịch điểm danh hôm nay"
      accessibilityLabel="Lựa chọn điểm danh theo lịch hôm nay"
      onClose={onClose}
      footer={
        <FloatingActionBar
          placement="sheet"
          actions={[
            {
              key: "scan-next-person",
              label: "Quét người tiếp theo",
              variant: "primary",
              onPress: onNextScan,
              icon: <AppIcon icon={<UserScan />} size={18} color={Colors.light.surface} />,
            },
          ]}
        />
      }
    >
      <View style={styles.content}>
        <View style={styles.personCard}>
          {person?.faceImagePath ? (
            <Image source={{ uri: person.faceImagePath }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <AppIcon icon={<UserCheck />} size={22} color={Colors.light.primary} />
            </View>
          )}
          <View style={styles.personCopy}>
            <ThemedText type="heading" style={styles.personName} numberOfLines={1}>
              {person?.fullName ?? "Người được nhận diện"}
            </ThemedText>
            <ThemedText type="bodySmall" style={styles.personCode}>
              {person?.personCode ?? ""}
              {typeof response.confidence === "number"
                ? ` · ${Math.round(response.confidence * 100)}% khớp`
                : ""}
            </ThemedText>
          </View>
        </View>

        {response.message ? (
          <ThemedText type="bodySmall" style={styles.intro}>
            {response.message}
          </ThemedText>
        ) : null}

        {contexts.length === 0 ? (
          <View style={styles.emptyCard}>
            <ThemedText type="heading" style={styles.emptyTitle}>
              Không có buổi tập hôm nay
            </ThemedText>
            <ThemedText type="bodySmall" style={styles.emptyCopy}>
              Người này không có lịch học hoặc lịch làm việc trong hôm nay.
            </ThemedText>
          </View>
        ) : (
          contexts.map((context) => {
            const state = stateCopy(context);
            const key = contextKey(context);
            const checkInAllowed = actionAllowed(context, "check-in");
            const checkOutAllowed = actionAllowed(context, "check-out");
            const earlyLeaveAllowed = actionAllowed(context, "early-leave");
            const isPending = pendingAction?.contextId === key;
            const lockedReason = context.disabledReason ?? context.message;
            return (
              <View key={key} style={styles.contextCard}>
                <View style={styles.contextTopRow}>
                  <View style={styles.contextTitleWrap}>
                    <ThemedText type="heading" style={styles.courseName} numberOfLines={2}>
                      {context.courseName}
                    </ThemedText>
                    <ThemedText type="caption" style={styles.timeText}>
                      {context.startTime} – {context.endTime} · {context.contextType === "STAFF" ? "HLV/Nhân sự" : "Học viên"}
                    </ThemedText>
                  </View>
                  <View style={[styles.badge, state.tone === "positive" ? styles.badgePositive : state.tone === "warning" ? styles.badgeWarning : styles.badgeMuted]}>
                    <ThemedText type="caption" style={styles.badgeText}>{state.label}</ThemedText>
                  </View>
                </View>

                {context.checkInTime ? (
                  <ThemedText type="caption" style={styles.recordTime}>
                    Vào học: {formatTime(context.checkInTime)}{context.checkOutTime ? ` · Ra về: ${formatTime(context.checkOutTime)}` : ""}
                  </ThemedText>
                ) : null}
                {lockedReason && !checkInAllowed && !checkOutAllowed && !earlyLeaveAllowed ? (
                  <View style={styles.reasonRow}>
                    <AppIcon icon={<Clock />} size={15} color={Colors.light.textSecondary} />
                    <ThemedText type="caption" style={styles.reasonText}>{lockedReason}</ThemedText>
                  </View>
                ) : null}

                <View style={styles.actions}>
                  <ContextButton label="Vào học" enabled={checkInAllowed} loading={isPending && pendingAction?.action === "check-in"} onPress={() => onAction(context, "check-in")} />
                  <ContextButton label="Ra về" enabled={checkOutAllowed} loading={isPending && pendingAction?.action === "check-out"} onPress={() => onAction(context, "check-out")} />
                  <ContextButton label="Về sớm" enabled={earlyLeaveAllowed} loading={isPending && pendingAction?.action === "early-leave"} onPress={() => onAction(context, "early-leave")} />
                </View>
              </View>
            );
          })
        )}
      </View>
    </BottomSheetWindow>
  );
}

function ContextButton({ label, enabled, loading, onPress }: { label: string; enabled: boolean; loading?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !enabled, busy: loading }} disabled={!enabled || loading} onPress={onPress} style={({ pressed }) => [styles.contextButton, enabled ? styles.contextButtonEnabled : styles.contextButtonDisabled, pressed && enabled ? styles.contextButtonPressed : null]}><ThemedText type="caption" style={[styles.contextButtonText, enabled ? styles.contextButtonTextEnabled : styles.contextButtonTextDisabled]}>{loading ? "Đang xử lý…" : label}</ThemedText></Pressable>;
}

const styles = StyleSheet.create({
  content: { gap: 16, paddingTop: 16, paddingBottom: 24 },
  personCard: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: radii.lg, backgroundColor: Colors.light.backgroundElement, borderWidth: StyleSheet.hairlineWidth, borderColor: Colors.light.divider },
  avatar: { width: 52, height: 52, borderRadius: radii.md, backgroundColor: Colors.light.divider },
  avatarFallback: { width: 52, height: 52, borderRadius: radii.md, alignItems: "center", justifyContent: "center", backgroundColor: Colors.light.primarySoft },
  personCopy: { flex: 1, gap: 3 }, personName: { color: Colors.light.text, fontSize: 16, fontWeight: "700" }, personCode: { color: Colors.light.textSecondary },
  intro: { color: Colors.light.textSecondary, lineHeight: 20 },
  emptyCard: { alignItems: "center", gap: 8, padding: 20, borderRadius: radii.lg, backgroundColor: Colors.light.backgroundElement }, emptyTitle: { color: Colors.light.text, textAlign: "center" }, emptyCopy: { color: Colors.light.textSecondary, textAlign: "center", lineHeight: 20 },
  contextCard: { gap: 10, padding: 14, borderRadius: radii.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: Colors.light.divider, backgroundColor: Colors.light.surface },
  contextTopRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 }, contextTitleWrap: { flex: 1, gap: 4 }, courseName: { color: Colors.light.text, fontSize: 15, lineHeight: 20, fontWeight: "700" }, timeText: { color: Colors.light.textSecondary },
  badge: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: radii.pill }, badgePositive: { backgroundColor: Colors.light.successSoft }, badgeWarning: { backgroundColor: Colors.light.warningSoft }, badgeMuted: { backgroundColor: Colors.light.backgroundElement }, badgeText: { color: Colors.light.text, fontSize: 11, fontWeight: "700" },
  recordTime: { color: Colors.light.textSecondary }, reasonRow: { flexDirection: "row", alignItems: "flex-start", gap: 6 }, reasonText: { flex: 1, color: Colors.light.textSecondary, lineHeight: 17 },
  actions: { flexDirection: "row", gap: 8 }, contextButton: { flex: 1, minHeight: 38, alignItems: "center", justifyContent: "center", paddingHorizontal: 4, borderRadius: radii.md, borderWidth: 1 }, contextButtonEnabled: { borderColor: Colors.light.primary, backgroundColor: Colors.light.primarySoft }, contextButtonDisabled: { borderColor: Colors.light.divider, backgroundColor: Colors.light.backgroundElement }, contextButtonPressed: { opacity: 0.72 }, contextButtonText: { fontWeight: "700", textAlign: "center" }, contextButtonTextEnabled: { color: Colors.light.primary }, contextButtonTextDisabled: { color: Colors.light.textSecondary },
});
