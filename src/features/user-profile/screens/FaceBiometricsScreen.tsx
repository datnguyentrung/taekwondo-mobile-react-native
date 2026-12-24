import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import {
  Camera,
  CheckCircle,
  LockOpen,
  ShieldCheck,
  Trash6,
} from "reicon-react-native";

import { useAuthSession } from "@/features/authentication";
import {
  useGrantFaceConsent,
  usePerson,
  usePersonFaceConsent,
  useUpdatePersonFaceEmbedding,
  useWithdrawFaceConsent,
  type FaceConsentStatus,
} from "@/features/person";
import {
  cleanupTempImageFile,
  prepareAvatarImage,
} from "@/features/person/utils/prepareAvatarImage";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import { AppIcon } from "@/shared/ui/AppIcon";
import { AdminButton } from "@/shared/ui/admin/AdministrationPrimitives";
import { CancellableLoadingOverlay } from "@/shared/ui/CancellableLoadingOverlay";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { ExternalLink } from "@/shared/ui/ExternalLink";
import { FloatingActionBar, type FloatingActionItem } from "@/shared/ui/FloatingActionBar";
import {
  SkeletonAvatar,
  SkeletonBlock,
  SkeletonText,
} from "@/shared/ui/skeleton";
import { StatusBadge, type StatusBadgeTone } from "@/shared/ui/StatusBadge";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { activeEffect, Colors, effects, hexToRgba, radii } from "@/theme";

const FACE_CONSENT_POLICY_VERSION = "face-v1.0";
const PRIVACY_POLICY_URL = process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL?.trim() || "";

const DISCLOSURE_ITEMS: readonly { title: string; body: string }[] = [
  {
    title: "Dữ liệu thu thập",
    body: "Ảnh khuôn mặt đăng ký và vector đặc trưng sinh trắc học (512 chiều). Tách biệt hoàn toàn với ảnh đại diện hiển thị.",
  },
  {
    title: "Mục đích sử dụng",
    body: "Chỉ dùng để nhận diện điểm danh nội bộ tại câu lạc bộ. Tuyệt đối không dùng cho marketing, quảng cáo hoặc theo dõi ngoài phạm vi.",
  },
  {
    title: "Xử lý & lưu trữ",
    body: "Ảnh được gửi tới máy chủ TaekLink qua kết nối bảo mật để tạo vector đặc trưng; không lưu file tạm sau khi xử lý xong.",
  },
  {
    title: "Thời hạn lưu giữ",
    body: "Trong thời gian học viên/nhân sự còn hoạt động tại CLB và xóa trong vòng 7 ngày sau khi rút đồng ý hoặc có yêu cầu xóa.",
  },
  {
    title: "Ai được phép truy cập",
    body: "Chỉ hệ thống điểm danh tự động và quản trị viên được phân quyền trong cùng cơ sở.",
  },
  {
    title: "Rút đồng ý & xóa dữ liệu",
    body: "Thực hiện bất cứ lúc nào tại màn hình này. Không ảnh hưởng ảnh đại diện, gói học, số dư hay lịch sử điểm danh.",
  },
  {
    title: "Phương thức điểm danh thay thế",
    body: "Nếu không đồng ý, bạn vẫn có thể điểm danh thủ công bởi huấn luyện viên hoặc nhân viên cơ sở.",
  },
];

function statusPresentation(status: FaceConsentStatus): {
  label: string;
  tone: StatusBadgeTone;
} {
  switch (status) {
    case "GRANTED":
      return { label: "Đã đồng ý", tone: "success" };
    case "LEGACY_PENDING":
      return { label: "Cần bổ sung đồng ý", tone: "warning" };
    case "WITHDRAWN":
      return { label: "Đã rút đồng ý", tone: "primary" };
    default:
      return { label: "Chưa đăng ký", tone: "neutral" };
  }
}

export default function FaceBiometricsScreen() {
  const params = useLocalSearchParams<{ personId?: string }>();
  const { activeContext } = useAuthSession();
  const personId = params.personId || activeContext?.personId;
  const offline = useIsReadOnly();
  const toast = useToast();

  const personQuery = usePerson(personId);
  const consentQuery = usePersonFaceConsent(personId);
  const grantConsent = useGrantFaceConsent();
  const withdrawConsent = useWithdrawFaceConsent();
  const updateFaceEmbedding = useUpdatePersonFaceEmbedding();

  const [accepted, setAccepted] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingLabel, setProcessingLabel] = useState<string | null>(null);

  const consent = consentQuery.data;
  const status: FaceConsentStatus = consent?.status ?? "NOT_GRANTED";
  const badge = statusPresentation(status);
  const isGranted = status === "GRANTED";
  const isLegacyPending = status === "LEGACY_PENDING";
  const canGrant = Boolean(consent?.canGrantConsent);
  const canWithdrawOrDelete = Boolean(consent?.canWithdrawOrDelete);
  const hasFaceData = Boolean(consent?.hasFaceData);

  const handleCaptureAndRegister = async () => {
    if (!personId) return;
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      toast.show({
        message: "Vui lòng cấp quyền máy ảnh để đăng ký khuôn mặt điểm danh.",
        variant: "warning",
      });
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    let tempUri: string | undefined;
    setIsProcessing(true);
    try {
      setProcessingLabel("Đang chuẩn bị ảnh khuôn mặt");
      const file = await prepareAvatarImage(asset);
      tempUri = file.uri !== asset.uri ? file.uri : undefined;
      setProcessingLabel("Đang đăng ký dữ liệu nhận diện");
      await updateFaceEmbedding.mutateAsync({ personId, file });
      await consentQuery.refetch();
      toast.show({
        message: "Đã đăng ký dữ liệu khuôn mặt cho điểm danh.",
        variant: "success",
      });
    } catch {
      toast.show({
        message: "Không thể đăng ký dữ liệu khuôn mặt. Vui lòng thử lại.",
        variant: "error",
      });
    } finally {
      await cleanupTempImageFile(tempUri);
      setIsProcessing(false);
      setProcessingLabel(null);
    }
  };

  const handleGrant = async (registerAfter: boolean) => {
    if (!personId || !accepted) return;
    setIsProcessing(true);
    try {
      setProcessingLabel("Đang ghi nhận đồng ý");
      await grantConsent.mutateAsync({
        personId,
        request: {
          policyVersion: FACE_CONSENT_POLICY_VERSION,
          accepted: true,
          source: "MOBILE",
        },
      });
      setAccepted(false);
      toast.show({
        message: "Đã ghi nhận sự đồng ý xử lý dữ liệu khuôn mặt.",
        variant: "success",
      });
    } catch {
      toast.show({
        message: "Không thể ghi nhận đồng ý. Vui lòng kiểm tra quyền hồ sơ.",
        variant: "error",
      });
      return;
    } finally {
      setIsProcessing(false);
      setProcessingLabel(null);
    }

    if (registerAfter) {
      await handleCaptureAndRegister();
    }
  };

  const handleWithdraw = async () => {
    if (!personId) return;
    setConfirmWithdraw(false);
    setIsProcessing(true);
    try {
      setProcessingLabel("Đang rút đồng ý và xóa dữ liệu khuôn mặt");
      await withdrawConsent.mutateAsync({
        personId,
        request: { deleteFaceData: true },
      });
      toast.show({
        message: "Đã rút đồng ý và xóa dữ liệu khuôn mặt.",
        variant: "success",
      });
    } catch {
      toast.show({
        message: "Không thể rút đồng ý hoặc xóa dữ liệu khuôn mặt.",
        variant: "error",
      });
    } finally {
      setIsProcessing(false);
      setProcessingLabel(null);
    }
  };

  const actions: FloatingActionItem[] = [];
  if (isGranted) {
    if (canGrant || consent?.canWithdrawOrDelete) {
      actions.push({
        label: hasFaceData ? "Cập nhật khuôn mặt" : "Đăng ký khuôn mặt",
        variant: "primary",
        flex: 1.3,
        disabled: offline || isProcessing,
        onPress: () => void handleCaptureAndRegister(),
      });
    }
    if (canWithdrawOrDelete) {
      actions.push({
        label: "Xóa dữ liệu khuôn mặt",
        variant: "ghost",
        flex: 0,
        disabled: offline || isProcessing,
        accessibilityLabel: "Xóa dữ liệu khuôn mặt",
        icon: <AppIcon icon={<Trash6 />} size={28} color={Colors.light.error} />,
        onPress: () => setConfirmWithdraw(true),
      });
    }
  } else if (canGrant) {
    actions.push({
      label: isLegacyPending ? "Xác nhận đồng ý" : "Đồng ý & đăng ký",
      variant: "primary",
      flex: 1.3,
      disabled: offline || isProcessing || !accepted,
      onPress: () => void handleGrant(!isLegacyPending),
    });
    if (isLegacyPending && hasFaceData && canWithdrawOrDelete) {
      actions.push({
        label: "Xóa dữ liệu khuôn mặt",
        variant: "ghost",
        flex: 0,
        disabled: offline || isProcessing,
        accessibilityLabel: "Xóa dữ liệu khuôn mặt cũ",
        icon: <AppIcon icon={<Trash6 />} size={28} color={Colors.light.error} />,
        onPress: () => setConfirmWithdraw(true),
      });
    }
  }

  return (
    <StackScreenLayout
      title="Dữ liệu khuôn mặt"
      refreshEnabled
      refreshing={consentQuery.isRefetching || personQuery.isRefetching}
      onRefresh={() => {
        void consentQuery.refetch();
        void personQuery.refetch();
      }}
      floatingContent={
        actions.length > 0 ? <FloatingActionBar actions={actions} /> : undefined
      }
    >
      <View style={styles.container}>
        {consentQuery.isLoading && !consent ? (
          <View style={styles.card}>
            <View style={styles.statusHeader}>
              <SkeletonAvatar size={44} />
              <View style={styles.statusCopy}>
                <SkeletonText width="65%" />
                <SkeletonText width="48%" />
              </View>
              <SkeletonBlock width={84} height={26} borderRadius={radii.pill} />
            </View>
          </View>
        ) : consentQuery.isError && !consent ? (
          <View style={styles.card}>
            <ThemedText type="title" style={styles.cardTitle}>
              Không thể tải trạng thái dữ liệu khuôn mặt
            </ThemedText>
            <ThemedText type="bodySmall" style={styles.secondaryText}>
              Vui lòng kiểm tra kết nối mạng và thử lại.
            </ThemedText>
            <AdminButton
              label="Thử lại"
              variant="secondary"
              onPress={() => void consentQuery.refetch()}
            />
          </View>
        ) : (
        <View style={styles.card}>
          <View style={styles.statusHeader}>
            <View style={styles.iconCircle}>
              <AppIcon
                icon={<ShieldCheck />}
                size={24}
                color={Colors.light.primary}
              />
            </View>
            <View style={styles.statusCopy}>
              <ThemedText type="title" style={styles.cardTitle}>
                {personQuery.data?.fullName || "Hồ sơ cá nhân"}
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.secondaryText}>
                {hasFaceData
                  ? "Đã có dữ liệu nhận diện khuôn mặt"
                  : "Chưa đăng ký dữ liệu nhận diện khuôn mặt"}
              </ThemedText>
            </View>
            <StatusBadge label={badge.label} tone={badge.tone} showDot />
          </View>

          {consent?.grantedAt ? (
            <ThemedText type="bodySmall" style={styles.metaText}>
              Phiên bản: {consent.policyVersion || FACE_CONSENT_POLICY_VERSION} • Đồng ý bởi:{" "}
              {consent.grantedByRelationship === "GUARDIAN"
                ? "Phụ huynh / Người giám hộ"
                : "Chủ sở hữu"}
            </ThemedText>
          ) : null}

          {!canGrant && !isGranted ? (
            <View style={styles.noticeBox}>
              <AppIcon
                icon={<LockOpen />}
                size={18}
                color={Colors.light.warning}
              />
              <ThemedText type="bodySmall" style={styles.noticeText}>
                {consent?.isMinor
                  ? "Hồ sơ học viên dưới 18 tuổi cần phụ huynh hoặc người giám hộ hợp pháp xác nhận đồng ý trước khi đăng ký."
                  : "Chỉ chủ sở hữu hồ sơ hoặc phụ huynh/người giám hộ hợp pháp mới được cấp sự đồng ý xử lý dữ liệu khuôn mặt."}
              </ThemedText>
            </View>
          ) : null}
        </View>
        )}

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <AppIcon icon={<Camera />} size={20} color={Colors.light.primary} />
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Thông tin công bố
            </ThemedText>
          </View>
          <View style={styles.disclosureList}>
            {DISCLOSURE_ITEMS.map((item) => (
              <View key={item.title} style={styles.disclosureRow}>
                <ThemedText type="featureLabel" style={styles.disclosureTitle}>
                  {item.title}
                </ThemedText>
                <ThemedText type="bodySmall" style={styles.disclosureBody}>
                  {item.body}
                </ThemedText>
              </View>
            ))}
          </View>

          {PRIVACY_POLICY_URL ? (
            <ExternalLink
              href={PRIVACY_POLICY_URL as Href & string}
              style={styles.policyLink}
            >
              <ThemedText type="action" style={styles.policyLinkText}>
                Xem Chính sách quyền riêng tư
              </ThemedText>
            </ExternalLink>
          ) : null}
        </View>

        {!isGranted && canGrant ? (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: accepted }}
            onPress={() => setAccepted((prev) => !prev)}
            style={({ pressed }) => [
              styles.checkboxCard,
              accepted ? styles.checkboxCardActive : null,
              activeEffect(pressed, "pressedHighlight"),
            ]}
          >
            <View
              style={[
                styles.checkboxBox,
                accepted ? styles.checkboxBoxChecked : null,
              ]}
            >
              {accepted ? (
                <AppIcon
                  icon={<CheckCircle weight="Filled" />}
                  size={20}
                  color={Colors.light.primary}
                />
              ) : null}
            </View>
            <ThemedText type="bodySmall" style={styles.checkboxText}>
              {consent?.isMinor
                ? `Tôi là phụ huynh/người giám hộ hợp pháp của ${personQuery.data?.fullName || "học viên"} và chủ động đồng ý cho TaekLink thu thập, xử lý dữ liệu khuôn mặt chỉ để điểm danh nội bộ.`
                : "Tôi đã đọc thông tin trên và chủ động đồng ý cho TaekLink thu thập, xử lý dữ liệu khuôn mặt của tôi chỉ để điểm danh nội bộ."}
            </ThemedText>
          </Pressable>
        ) : null}
      </View>

      <ConfirmationDialog
        visible={confirmWithdraw}
        title="Rút đồng ý & xóa dữ liệu khuôn mặt?"
        description="Hệ thống sẽ ngừng nhận diện khuôn mặt ngay lập tức và xóa ảnh đăng ký cùng vector khuôn mặt. Ảnh đại diện, tài khoản, gói học, số dư và lịch sử điểm danh vẫn được giữ nguyên."
        confirmLabel="Xóa dữ liệu"
        cancelLabel="Hủy"
        confirmVariant="danger"
        requiresNetwork
        onCancel={() => setConfirmWithdraw(false)}
        onConfirm={() => void handleWithdraw()}
      />

      <CancellableLoadingOverlay
        visible={isProcessing}
        message={processingLabel || "Đang xử lý..."}
      />
    </StackScreenLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 12,
    paddingHorizontal: 16,
    paddingBottom: 140,
    gap: 16,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    padding: 16,
    gap: 12,
    ...effects.soft,
  },
  statusHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: hexToRgba(Colors.light.primary, 0.1),
    alignItems: "center",
    justifyContent: "center",
  },
  statusCopy: {
    flex: 1,
    gap: 2,
  },
  cardTitle: {
    color: Colors.light.text,
  },
  secondaryText: {
    color: Colors.light.textSecondary,
  },
  metaText: {
    color: Colors.light.textSecondary,
  },
  noticeBox: {
    flexDirection: "row",
    gap: 8,
    padding: 12,
    borderRadius: radii.md,
    backgroundColor: hexToRgba(Colors.light.warning, 0.1),
    alignItems: "flex-start",
  },
  noticeText: {
    flex: 1,
    color: Colors.light.text,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    color: Colors.light.text,
  },
  disclosureList: {
    gap: 12,
  },
  disclosureRow: {
    gap: 2,
  },
  disclosureTitle: {
    color: Colors.light.text,
  },
  disclosureBody: {
    color: Colors.light.textSecondary,
  },
  policyLink: {
    paddingVertical: 6,
    alignSelf: "flex-start",
  },
  policyLinkText: {
    color: Colors.light.primary,
  },
  checkboxCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: Colors.light.surface,
    borderRadius: radii.md,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.light.divider,
  },
  checkboxCardActive: {
    borderColor: Colors.light.primary,
    backgroundColor: hexToRgba(Colors.light.primary, 0.04),
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderRadius: radii.sm,
    borderWidth: 1.5,
    borderColor: Colors.light.divider,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  checkboxBoxChecked: {
    borderColor: Colors.light.primary,
  },
  checkboxText: {
    flex: 1,
    color: Colors.light.text,
  },
});
