import { useState } from "react";
import type * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { ImageBackground, Modal, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChevronRight, Gallery, InfoCircle, Trash6, X } from "reicon-react-native";

import { SurfaceCard } from "@/features/student-commerce/components/StudentCommercePrimitives";
import type { StudentSummaryView } from "@/features/student-commerce/types";
import { AppIcon } from "@/shared/ui/AppIcon";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { ThemedText } from "@/shared/ui/ThemedText";
import { UserAvatar } from "@/shared/ui/UserAvatar";
import { formatVnd } from "@/shared/utils/currency";
import {
  activeEffect,
  colorPrimitives,
  Colors,
  fontFamilies,
  hexToRgba,
  radii,
  typography,
} from "@/theme";
import type { WalletTopUpRequestResponse } from "../api/wallet-top-up-request.dto";

const cardWallet2Image = require("../../../../assets/images/card_wallet_2.png");

type TopUpProofStepProps = {
  student: StudentSummaryView;
  isActiveStudent: boolean;
  balance: number;
  amount: number;
  amountInWords: string;
  note: string;
  isDirect: boolean;
  transferImage?: ImagePicker.ImagePickerAsset;
  latestRequest: WalletTopUpRequestResponse | null;
  statusLabel: Record<WalletTopUpRequestResponse["status"], string>;
  onPickImage: () => void;
  onRemoveImage: () => void;
};

function formatBirthDate(value?: string | null): string {
  if (!value) return "Chưa cập nhật ngày sinh";
  const [year, month, day] = value.slice(0, 10).split("-");
  return year && month && day ? `${day}/${month}/${year}` : value;
}

export function TopUpProofStep({
  student,
  isActiveStudent,
  balance,
  amount,
  amountInWords,
  note,
  isDirect,
  transferImage,
  latestRequest,
  statusLabel,
  onPickImage,
  onRemoveImage,
}: TopUpProofStepProps) {
  const [previewVisible, setPreviewVisible] = useState(false);
  const trimmedNote = note.trim();

  return (
    <>
      <View style={styles.cleanCard}>
        <View style={styles.studentRow}>
          <UserAvatar
            name={student.fullName}
            imageUrl={student.faceImagePath}
            gender={student.gender}
            size={48}
          />
          <View style={styles.studentInfo}>
            <ThemedText type="title" numberOfLines={1} style={styles.blackText}>
              {student.fullName}
            </ThemedText>
            <ThemedText type="bodySmall" numberOfLines={1} style={styles.secondaryText}>
              {formatBirthDate(student.birthDate)} · {student.beltLabel}
            </ThemedText>
          </View>
          <View style={styles.inlineStatus}>
            <View
              style={[
                styles.statusDot,
                isActiveStudent ? styles.statusDotActive : styles.statusDotNeutral,
              ]}
            />
            <ThemedText
              type="bodySmall"
              numberOfLines={1}
              style={isActiveStudent ? styles.statusTextActive : styles.secondaryText}
            >
              {isActiveStudent ? "Hoạt động" : student.statusLabel}
            </ThemedText>
          </View>
        </View>
      </View>

      <ImageBackground
        source={cardWallet2Image}
        resizeMode="cover"
        style={styles.heroAmountCard}
        imageStyle={styles.heroAmountCardImage}
        accessibilityIgnoresInvertColors
      >
        <ThemedText type="bodySmall" style={styles.heroLabel}>
          Số tiền nạp
        </ThemedText>
        <ThemedText selectable style={styles.heroAmountValue}>
          +{formatVnd(amount)}
        </ThemedText>
        {amountInWords ? (
          <ThemedText type="bodySmall" style={styles.heroSubtitle}>
            {amountInWords}
          </ThemedText>
        ) : null}
        {trimmedNote ? (
          <View style={styles.heroNoteRow}>
            <ThemedText type="bodySmall" numberOfLines={2} style={styles.heroNoteText}>
              Nội dung: {trimmedNote}
            </ThemedText>
          </View>
        ) : null}
      </ImageBackground>

      <View style={styles.cleanCard}>
        <View style={styles.balanceCompareRow}>
          <View style={styles.balanceCol}>
            <ThemedText type="bodySmall" style={styles.secondaryText}>
              Số dư hiện tại
            </ThemedText>
            <ThemedText type="heading" selectable style={[styles.blackText, styles.tabularNums]}>
              {formatVnd(balance)}
            </ThemedText>
          </View>

          <View style={styles.arrowBadge}>
            <AppIcon icon={<ChevronRight />} size={16} color={Colors.light.textSecondary} />
          </View>

          <View style={[styles.balanceCol, styles.balanceColRight]}>
            <ThemedText type="bodySmall" style={styles.secondaryText}>
              {isDirect ? "Số dư sau giao dịch" : "Số dư dự kiến"}
            </ThemedText>
            <ThemedText
              type="heading"
              selectable
              style={[styles.blackText, styles.tabularNums, styles.boldWeight]}
            >
              {formatVnd(balance + amount)}
            </ThemedText>
          </View>
        </View>
      </View>

      <View style={styles.cleanCard}>
        {transferImage ? (
          <View style={styles.proofRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Xem ảnh chuyển khoản"
              onPress={() => setPreviewVisible(true)}
              style={({ pressed }) => [
                styles.proofThumbWrap,
                activeEffect(pressed, "pressedScale"),
              ]}
            >
              <Image
                source={{ uri: transferImage.uri }}
                contentFit="cover"
                style={styles.proofThumb}
              />
            </Pressable>

            <View style={styles.proofInfo}>
              <ThemedText type="action" style={styles.blackText}>
                Ảnh chuyển khoản <ThemedText type="action" style={styles.requiredMark}>*</ThemedText>
              </ThemedText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Xem ảnh chuyển khoản"
                hitSlop={6}
                onPress={() => setPreviewVisible(true)}
                style={({ pressed }) => [
                  styles.viewImageInlineRow,
                  activeEffect(pressed, "pressed"),
                ]}
              >
                <ThemedText style={styles.viewImageUnderlineText}>
                  Xem ảnh
                </ThemedText>
                <AppIcon icon={<ChevronRight />} size={14} color={Colors.light.primaryPressed} />
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Thay đổi ảnh chuyển khoản"
              hitSlop={8}
              onPress={onPickImage}
              style={({ pressed }) => [
                styles.viewImageAction,
                activeEffect(pressed, "pressed"),
              ]}
            >
              <ThemedText type="bodySmall" style={styles.viewImageText}>
                Thay đổi
              </ThemedText>
            </Pressable>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thêm ảnh chuyển khoản"
            onPress={onPickImage}
            style={({ pressed }) => [
              styles.proofRow,
              activeEffect(pressed, "pressed"),
            ]}
          >
            <View style={styles.proofPlaceholderIcon}>
              <AppIcon icon={<Gallery />} size={22} color={Colors.light.primaryPressed} />
            </View>
            <View style={styles.proofInfo}>
              <ThemedText type="action" style={styles.blackText}>
                Ảnh chuyển khoản <ThemedText type="action" style={styles.requiredMark}>*</ThemedText>
              </ThemedText>
              <ThemedText type="bodySmall" style={styles.secondaryText}>
                JPG / PNG · tối đa 5 MB
              </ThemedText>
            </View>
            <ThemedText type="bodySmall" style={styles.viewImageText}>
              Chọn ảnh ›
            </ThemedText>
          </Pressable>
        )}
      </View>

      <View style={styles.helperRow}>
        <AppIcon icon={<InfoCircle />} size={16} color={Colors.light.textSecondary} />
        <ThemedText type="bodySmall" style={styles.helperText}>
          {isDirect
            ? "Chỉ xác nhận khi đã đối soát tiền thực nhận."
            : "Số dư chỉ tăng sau khi nhân viên tài chính đối soát và duyệt."}
        </ThemedText>
      </View>

      {!isDirect && latestRequest ? (
        <SurfaceCard soft style={styles.latestCard}>
          <ThemedText type="title" style={styles.blackText}>
            Yêu cầu gần nhất
          </ThemedText>
          <View style={styles.latestRow}>
            <ThemedText type="bodySmall" style={[styles.secondaryText, styles.tabularNums]}>
              {formatVnd(latestRequest.amount)}
            </ThemedText>
            <ThemedText type="bodySmall" style={styles.primaryText}>
              {statusLabel[latestRequest.status]}
            </ThemedText>
          </View>
          {latestRequest.rejectionReason ? (
            <ThemedText type="bodySmall" style={styles.errorText}>
              {latestRequest.rejectionReason}
            </ThemedText>
          ) : null}
        </SurfaceCard>
      ) : null}

      <Modal
        visible={previewVisible && Boolean(transferImage)}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewVisible(false)}
      >
        <SafeAreaView style={styles.previewBackdrop}>
          <View style={styles.previewHeader}>
            <ThemedText type="title" numberOfLines={1} style={styles.previewTitle}>
              {transferImage?.fileName || "Ảnh chuyển khoản"}
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng xem ảnh"
              hitSlop={10}
              onPress={() => setPreviewVisible(false)}
              style={({ pressed }) => [
                styles.previewCloseButton,
                activeEffect(pressed, "pressedScale"),
              ]}
            >
              <AppIcon icon={<X />} size={20} color={Colors.light.surface} />
            </Pressable>
          </View>

          <View style={styles.previewImageWrap}>
            {transferImage ? (
              <Image
                source={{ uri: transferImage.uri }}
                contentFit="contain"
                style={styles.previewImage}
              />
            ) : null}
          </View>

          <FloatingActionBar
            placement="screen"
            backgroundColor="transparent"
            actions={[
              {
                key: "delete",
                label: "Xóa ảnh",
                variant: "outline",
                icon: <AppIcon icon={<Trash6 />} size={18} color={Colors.light.primary} />,
                onPress: () => {
                  setPreviewVisible(false);
                  onRemoveImage();
                },
              },
              {
                key: "replace",
                label: "Thay thế ảnh",
                variant: "primary",
                onPress: () => {
                  setPreviewVisible(false);
                  onPickImage();
                },
              },
            ]}
          />
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  cleanCard: {
    borderRadius: radii.lg,
    borderCurve: "continuous",
    backgroundColor: Colors.light.surface,
    padding: 16,
    boxShadow: "0 1px 4px rgba(0, 0, 0, 0.04)",
  },
  studentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  studentInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  inlineStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
  },
  statusDotActive: {
    backgroundColor: Colors.light.success,
  },
  statusDotNeutral: {
    backgroundColor: Colors.light.textSecondary,
  },
  statusTextActive: {
    color: colorPrimitives.green[700],
    fontFamily: fontFamilies.robotoMedium,
  },
  heroAmountCard: {
    borderRadius: radii.lg,
    borderCurve: "continuous",
    overflow: "hidden",
    padding: 20,
    gap: 6,
    backgroundColor: Colors.light.primaryPressed,
  },
  heroAmountCardImage: {
    borderRadius: radii.lg,
  },
  heroLabel: {
    color: hexToRgba(Colors.light.surface, 0.9),
  },
  heroAmountValue: {
    fontFamily: fontFamilies.robotoExtraBold,
    fontWeight: "800",
    fontSize: 38,
    lineHeight: 46,
    color: Colors.light.surface,
    fontVariant: ["tabular-nums"],
  },
  heroSubtitle: {
    color: hexToRgba(Colors.light.surface, 0.92),
  },
  heroNoteRow: {
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: hexToRgba(Colors.light.surface, 0.25),
  },
  heroNoteText: {
    color: hexToRgba(Colors.light.surface, 0.92),
  },
  balanceCompareRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  balanceCol: {
    flex: 1,
    gap: 4,
  },
  balanceColRight: {
    alignItems: "flex-end",
  },
  arrowBadge: {
    width: 32,
    height: 32,
    borderRadius: radii.pill,
    backgroundColor: Colors.light.backgroundElement,
    alignItems: "center",
    justifyContent: "center",
  },
  proofRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  proofThumbWrap: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: Colors.light.backgroundElement,
  },
  proofThumb: {
    width: 48,
    height: 48,
  },
  proofPlaceholderIcon: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    borderCurve: "continuous",
    backgroundColor: Colors.light.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  proofInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  requiredMark: {
    color: Colors.light.primary,
  },
  viewImageAction: {
    paddingVertical: 6,
    paddingLeft: 8,
  },
  viewImageInlineRow: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 2,
  },
  viewImageUnderlineText: {
    ...typography.linkUnderline,
    color: Colors.light.primaryPressed,
  },
  viewImageText: {
    color: Colors.light.primaryPressed,
    fontFamily: fontFamilies.robotoMedium,
  },
  helperRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 4,
  },
  helperText: {
    flex: 1,
    color: Colors.light.textSecondary,
  },
  latestCard: {
    borderRadius: radii.lg,
    borderCurve: "continuous",
    borderWidth: 0,
    padding: 16,
  },
  latestRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  previewBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.9)",
  },
  previewHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 12,
  },
  previewTitle: {
    flex: 1,
    color: Colors.light.surface,
  },
  previewCloseButton: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  previewImageWrap: {
    flex: 1,
    paddingHorizontal: 16,
    paddingBottom: 96,
    justifyContent: "center",
  },
  previewImage: {
    width: "100%",
    height: "100%",
  },
  tabularNums: {
    fontVariant: ["tabular-nums"],
  },
  boldWeight: {
    fontFamily: fontFamilies.robotoExtraBold,
  },
  primaryText: {
    color: Colors.light.primary,
  },
  secondaryText: {
    color: Colors.light.textSecondary,
  },
  blackText: {
    color: Colors.light.text,
  },
  errorText: {
    color: Colors.light.error,
  },
});
