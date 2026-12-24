import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useMemo, useRef, useState } from "react";
import {
  ImageBackground,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import {
  Camera,
  CheckListNotes,
  ChevronRight,
  DocText,
  Gallery,
  People,
  Bullhorn,
  Trash6,
  UserCircle,
  Wallet,
} from "reicon-react-native";

import {
  personTarget,
  useAnnouncementAction,
} from "@/features/announcement";
import { Permission, useCan } from "@/features/authorization";
import {
  BeltLabel,
  PersonStatusLabel,
} from "@/features/person/constants/person.constants";
import {
  useDeletePerson,
  useDeletePersonAvatar,
  usePerson,
  useUpdatePersonAvatar,
} from "@/features/person/queries/personQueries";
import { SurfaceCard } from "@/features/student-commerce/components/StudentCommercePrimitives";
import type {
  StudentRouteProps,
  StudentSummaryView,
} from "@/features/student-commerce/types";
import {
  asHref,
  formatVnd,
} from "@/features/student-commerce/utils/studentCommerceUtils";
import { useWalletByPerson } from "@/features/wallet/queries/walletQueries";
import {
  cleanupTempImageFile,
  prepareAvatarImage,
} from "@/features/person/utils/prepareAvatarImage";
import { useScreenRefresh } from "@/infrastructure/query/useScreenRefresh";
import { useIsReadOnly } from "@/infrastructure/query/connectivity";
import StackScreenLayout from "@/routes/navigation/layouts/StackScreenLayout";
import {
  PersonDetailHeroCard,
  PersonDetailTrainingCard,
} from "@/features/person/components/PersonDetailSections";
import { AppIcon } from "@/shared/ui/AppIcon";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { CancellableLoadingOverlay } from "@/shared/ui/CancellableLoadingOverlay";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { FloatingActionBar } from "@/shared/ui/FloatingActionBar";
import { FloatingActionButton } from "@/shared/ui/FloatingActionButton";
import { NavigationMenu, NavigationMenuItem } from "@/shared/ui/NavigationMenu";
import { ThemedText } from "@/shared/ui/ThemedText";
import { PersonDetailSkeleton } from "../components/PersonSkeletons";
import { useToast } from "@/shared/ui/Toast";
import {
  activeEffect,
  Colors,
  effects,
  figmaColors,
  fontFamilies,
  hexToRgba,
  radii,
  typography,
} from "@/theme";
import type { AppIconElement } from "@/theme/icons";

const cardWallet2Image = require("../../../../assets/images/card_wallet_2.png");

export function PersonDetailScreen({ studentCode, personType = "student" }: StudentRouteProps) {
  const router = useRouter();
  const personQuery = usePerson(studentCode);
  const deletePerson = useDeletePerson();
  const canUpdate = useCan(Permission.PERSON_UPDATE);
  const canDelete = useCan(Permission.PERSON_DELETE);
  const canReadWallet = useCan(Permission.WALLET_READ);
  const canDirectTopUp = useCan(Permission.WALLET_TOP_UP_DIRECT_CREATE);
  const canReviewTopUp = useCan(Permission.WALLET_TOP_UP_REVIEW);
  const canReadUserPersons = useCan(Permission.USER_PERSON_READ);
  const canReadUsers = useCan(Permission.USER_READ);
  const canViewUserAccounts = canReadUserPersons && canReadUsers;
  const isReadOnly = useIsReadOnly();
  const toast = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [avatarSheetVisible, setAvatarSheetVisible] = useState(false);
  const [avatarPreviewVisible, setAvatarPreviewVisible] = useState(false);
  const [isAvatarProcessing, setIsAvatarProcessing] = useState(false);
  const [avatarProcessingStep, setAvatarProcessingStep] = useState<string | null>(null);
  const [optimisticAvatarUri, setOptimisticAvatarUri] = useState<string | null>(null);
  const deleteController = useRef<AbortController | null>(null);

  const person = personQuery.data;
  const updateAvatar = useUpdatePersonAvatar();
  const deleteAvatar = useDeletePersonAvatar();
  const walletQuery = useWalletByPerson(canReadWallet ? person?.personId : undefined);
  const { refreshing, onRefresh } = useScreenRefresh([
    personQuery,
    walletQuery,
  ]);

  const student: StudentSummaryView | null = useMemo(() => {
    if (!person) return null;
    return {
      personId: person.personId,
      personCode:
        person.personCode || person.personId.substring(0, 8).toUpperCase(),
      fullName: person.fullName,
      gender: person.gender,
      birthDate: person.birthDate,
      beltLabel:
        BeltLabel[person.currentBelt] || person.currentBelt || "Chưa có đai",
      statusLabel:
        PersonStatusLabel[person.status] || person.status || "Đang hoạt động",
    };
  }, [person]);

  const announcementTargets = useMemo(
    () =>
      person
        ? [
            personTarget({
              personId: person.personId,
              fullName: person.fullName,
              studentCode: person.personCode,
            }),
          ]
        : [],
    [person],
  );
  const announce = useAnnouncementAction({
    sourceScreen: "person-detail",
    targets: announcementTargets,
    enabled: announcementTargets.length > 0,
  });

  const resolvedKind = person?.position?.code
    ? person.position.code.toUpperCase() === "STUDENT"
      ? "student"
      : "coach"
    : personType;
  const title =
    resolvedKind === "coach" ? "Chi tiết huấn luyện viên" : "Chi tiết học viên";
  const activeStudentId = student?.personId || studentCode || "";
  const avatarUrl = optimisticAvatarUri ?? person?.faceImagePath;

  const handleUploadAvatar = async (asset: ImagePicker.ImagePickerAsset) => {
    if (!activeStudentId) return;

    let tempUri: string | undefined;
    setIsAvatarProcessing(true);
    try {
      setOptimisticAvatarUri(asset.uri);
      setAvatarProcessingStep("Đang chuẩn bị ảnh");
      const file = await prepareAvatarImage(asset);
      tempUri = file.uri !== asset.uri ? file.uri : undefined;
      setAvatarProcessingStep("Đang lưu ảnh đại diện");
      await updateAvatar.mutateAsync({
        personId: activeStudentId,
        file,
      });
      setOptimisticAvatarUri(null);
      toast.show({ message: "Đã cập nhật ảnh đại diện.", variant: "success" });
    } catch {
      setOptimisticAvatarUri(null);
      toast.show({
        message: "Không thể cập nhật ảnh đại diện.",
        variant: "error",
      });
    } finally {
      await cleanupTempImageFile(tempUri);
      setIsAvatarProcessing(false);
      setAvatarProcessingStep(null);
    }
  };

  const handleTakeAvatarPhoto = async () => {
    setAvatarSheetVisible(false);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      toast.show({
        message: "Vui lòng cấp quyền máy ảnh để chụp ảnh đại diện.",
        variant: "warning",
      });
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0])
      await handleUploadAvatar(result.assets[0]);
  };

  const handlePickAvatarImage = async () => {
    setAvatarSheetVisible(false);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0])
      await handleUploadAvatar(result.assets[0]);
  };

  const handleDeleteAvatar = async () => {
    setAvatarSheetVisible(false);
    if (!activeStudentId) return;
    setIsAvatarProcessing(true);
    try {
      await deleteAvatar.mutateAsync(activeStudentId);
      toast.show({ message: "Đã xóa ảnh đại diện.", variant: "success" });
    } catch {
      toast.show({ message: "Không thể xóa ảnh đại diện.", variant: "error" });
    } finally {
      setIsAvatarProcessing(false);
    }
  };
  const handleDelete = async () => {
    if (!activeStudentId) return;
    setConfirmDelete(false);
    setDeleting(true);
    const controller = new AbortController();
    deleteController.current = controller;
    try {
      await deletePerson.mutateAsync({
        personId: activeStudentId,
        signal: controller.signal,
      });
      toast.show({ message: "Đã xóa học viên.", variant: "success" });
      router.replace(asHref("/students"));
    } catch (error) {
      if ((error as { name?: string }).name !== "AbortError") {
        toast.show({ message: "Không thể xóa học viên.", variant: "error" });
      }
    } finally {
      deleteController.current = null;
      setDeleting(false);
    }
  };

  if (personQuery.isLoading && !student) {
    return (
      <StackScreenLayout
        title={title}
        refreshing={refreshing}
        onRefresh={onRefresh}
      >
        <View style={[styles.content, styles.center]}>
          <PersonDetailSkeleton />
        </View>
      </StackScreenLayout>
    );
  }

  if (!personQuery.isLoading && !student) {
    return (
      <StackScreenLayout
        title={title}
        refreshing={refreshing}
        onRefresh={onRefresh}
      >
        <View style={[styles.content, styles.center]}>
          <ThemedText type="bodySmall" style={styles.blackText}>
            Không tìm thấy thông tin học viên.
          </ThemedText>
        </View>
      </StackScreenLayout>
    );
  }

  return (
    <StackScreenLayout
      title={title}
      refreshing={refreshing}
      onRefresh={onRefresh}
      floatingContent={
        <>
          {announce.canSend ? (
            <FloatingActionButton requiresNetwork
              icon={<Bullhorn />}
              accessibilityLabel={
                personType === "coach"
                  ? "Gửi thông báo cho huấn luyện viên"
                  : "Gửi thông báo cho học viên"
              }
              onPress={announce.open}
              bottomOffset={108}
            />
          ) : null}
          <FloatingActionBar
            actions={[
              ...(canUpdate
                ? [
                    {
                      key: "edit",
                      label: "Chỉnh sửa",
                      accessibilityLabel: "Chỉnh sửa thông tin",
                      requiresNetwork: true,
                      disabled: isReadOnly,
                      variant: "outline" as const,
                      onPress: () =>
                        router.push(
                          asHref(`/students/${activeStudentId}/edit`),
                        ),
                    },
                  ]
                : []),
              ...(canDirectTopUp
                ? [
                    {
                      label: "Nạp tiền",
                      accessibilityLabel: "Nạp tiền cho học viên",
                      variant: "primary" as const,
                      onPress: () =>
                        router.push(
                          asHref(`/students/${activeStudentId}/top-up`),
                        ),
                    },
                  ]
                : []),
              ...(canDelete
              ? [
                  {
                    key: "delete",
                    label: "",
                    accessibilityLabel: "Xóa học viên",
                    requiresNetwork: true,
                    variant: "ghost" as const,
                    disabled: deleting,
                    onPress: () => setConfirmDelete(true),
                    flex: 0,
                    style: {
                      width: 44,
                      minWidth: 44,
                      paddingHorizontal: 0,
                      backgroundColor: "transparent",
                      borderWidth: 0,
                    },
                    icon: (
                      <AppIcon
                        icon={<Trash6 />}
                        size={30}
                        color={
                          deleting
                            ? Colors.light.textSecondary
                            : Colors.light.error
                        }
                      />
                    ),
                  },
                ]
              : []),
            ]}
          />
        </>
      }
    >
      <View style={styles.content}>
        {person ? (
          <PersonDetailHeroCard
            person={person}
            resolvedKind={resolvedKind}
            avatarUrl={avatarUrl}
            onAvatarPress={
              canUpdate && !isReadOnly
                ? () => setAvatarSheetVisible(true)
                : avatarUrl
                  ? () => setAvatarPreviewVisible(true)
                  : undefined
            }
            isAvatarUpdating={isAvatarProcessing}
            avatarUpdateStatus={avatarProcessingStep}
          />
        ) : null}

        {canReadWallet ? (
          <ImageBackground
            source={cardWallet2Image}
            resizeMode="cover"
            style={styles.walletCard}
            imageStyle={styles.walletCardImage}
            accessibilityIgnoresInvertColors
          >
            <View style={styles.row}>
              <AppIcon icon={<Wallet />} size={22} color={Colors.light.surface} />
              <ThemedText type="action" style={styles.walletHeaderTitle}>
                Số dư học phí
              </ThemedText>
            </View>
            <ThemedText selectable style={styles.walletBalanceText}>
              {walletQuery.isLoading
                ? "Đang tải..."
                : walletQuery.data
                  ? formatVnd(walletQuery.data.balance)
                  : "Không có dữ liệu"}
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Xem chi tiết số dư"
              hitSlop={8}
              onPress={() =>
                router.push(asHref(`/students/${activeStudentId}/wallet`))
              }
              style={({ pressed }) => [
                styles.walletLinkRow,
                activeEffect(pressed, "pressed"),
              ]}
            >
              <ThemedText style={styles.walletLinkText}>
                Xem chi tiết số dư
              </ThemedText>
              <AppIcon icon={<ChevronRight />} size={14} color={Colors.light.surface} />
            </Pressable>
          </ImageBackground>
        ) : null}

        {person ? (
          <PersonDetailTrainingCard person={person} />
        ) : null}

        <NavigationMenu>
          <NavigationMenuItem
            icon={<DocText />}
            title="Khóa học tham gia"
            count={0}
            onPress={() =>
              router.push(asHref(`/students/${activeStudentId}/courses?personType=${personType}`))
            }
          />
          <NavigationMenuItem
            icon={<CheckListNotes />}
            title="Lịch sử tập luyện"
            onPress={() => router.push(asHref("/history/student"))}
          />
          {canViewUserAccounts ? (
            <NavigationMenuItem
              icon={<People />}
              title="Tài khoản người dùng"
              onPress={() =>
                router.push(asHref(`/students/${activeStudentId}/users`))
              }
            />
          ) : null}
          {canReviewTopUp ? (
            <NavigationMenuItem
              icon={<Wallet />}
              title="Xem yêu cầu chờ duyệt"
              onPress={() => router.push(asHref("/wallet/top-up-requests"))}
            />
          ) : null}
        </NavigationMenu>

        <NavigationMenu>
          <NavigationMenuItem
            icon={<Camera />}
            title="Dữ liệu khuôn mặt"
            subtitle="Trạng thái đồng ý và dữ liệu điểm danh"
            onPress={() =>
              router.push(
                asHref(
                  `/account/face-biometrics?personId=${encodeURIComponent(activeStudentId)}`,
                ),
              )
            }
          />
        </NavigationMenu>
      <ConfirmationDialog requiresNetwork
          visible={confirmDelete}
          title="Xóa học viên"
          description={`Bạn có chắc muốn xóa học viên "${student?.fullName ?? "này"}" không? Thao tác này không thể hoàn tác.`}
          confirmLabel="Xóa"
          confirmVariant="danger"
          onCancel={() => setConfirmDelete(false)}
          onConfirm={handleDelete}
        />
        <CancellableLoadingOverlay
          visible={deleting}
          message="Đang xóa học viên..."
          cancelLabel="Hủy"
          onCancel={() => deleteController.current?.abort()}
        />
        <BottomSheetWindow
          visible={avatarSheetVisible}
          title="Ảnh đại diện"
          onClose={() => setAvatarSheetVisible(false)}
          scrollable={false}
        >
          <View style={styles.avatarSheetOptions}>
            <AvatarSheetOption
              icon={<UserCircle weight="Filled" />}
              label="Xem ảnh đại diện"
              onPress={() => {
                setAvatarSheetVisible(false);
                setAvatarPreviewVisible(true);
              }}
            />
            {canUpdate && !isReadOnly ? (
              <>
                <AvatarSheetOption
                  icon={<Camera />}
                  label="Chụp ảnh mới"
                  onPress={handleTakeAvatarPhoto}
                />
                <AvatarSheetOption
                  icon={<Gallery />}
                  label="Tải ảnh lên từ thư viện"
                  onPress={handlePickAvatarImage}
                />
                {avatarUrl ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Xóa ảnh đại diện"
                    onPress={handleDeleteAvatar}
                    style={({ pressed }) => [
                      styles.avatarDeleteOption,
                      activeEffect(pressed, "pressedScale"),
                    ]}
                  >
                    <ThemedText style={styles.avatarDeleteText}>
                      Xóa ảnh đại diện hiện tại
                    </ThemedText>
                  </Pressable>
                ) : null}
              </>
            ) : null}
          </View>
        </BottomSheetWindow>
        <Modal
          visible={avatarPreviewVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setAvatarPreviewVisible(false)}
        >
          <View style={styles.avatarPreviewBackdrop}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Đóng xem ảnh"
              onPress={() => setAvatarPreviewVisible(false)}
              style={({ pressed }) => [
                styles.avatarPreviewClose,
                activeEffect(pressed),
              ]}
            >
              <ThemedText style={styles.avatarPreviewCloseText}>Đóng</ThemedText>
            </Pressable>
            {avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                style={styles.avatarPreviewImage}
                contentFit="contain"
              />
            ) : (
              <View style={styles.avatarPreviewPlaceholder}>
                <AppIcon
                  icon={<UserCircle weight="Filled" />}
                  size={180}
                  color={figmaColors.color1}
                />
              </View>
            )}
          </View>
        </Modal>
      </View>
    </StackScreenLayout>
  );
}

function AvatarSheetOption({
  icon,
  label,
  onPress,
}: {
  icon: AppIconElement;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.avatarSheetOption,
        activeEffect(pressed, "pressedScale"),
      ]}
    >
      <View style={styles.avatarOptionIcon}>
        <AppIcon icon={icon} size={22} color={Colors.light.primary} />
      </View>
      <ThemedText style={styles.avatarOptionText}>{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 140,
    gap: 16,
  },
  center: {
    justifyContent: "center",
    alignItems: "center",
    minHeight: 200,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  walletCard: {
    borderRadius: radii.lg,
    borderCurve: "continuous",
    overflow: "hidden",
    backgroundColor: Colors.light.primaryPressed,
    padding: 18,
    gap: 6,
  },
  walletCardImage: {
    borderRadius: radii.lg,
  },
  walletHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  walletHeaderTitle: {
    color: Colors.light.surface,
  },
  walletLinkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  walletLinkText: {
    ...typography.linkUnderline,
    color: Colors.light.surface,
  },
  walletBalanceText: {
    fontFamily: fontFamilies.robotoExtraBold,
    fontWeight: "800",
    fontSize: 30,
    lineHeight: 38,
    color: Colors.light.surface,
    fontVariant: ["tabular-nums"],
  },
  walletSubtitle: {
    color: hexToRgba(Colors.light.surface, 0.9),
  },
  blackText: {
    color: Colors.light.text,
  },
  primaryText: {
    color: Colors.light.primary,
  },
  avatarSheetOptions: { paddingVertical: 12, gap: 10 },
  avatarSheetOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: radii.md,
    backgroundColor: Colors.light.backgroundElement,
  },
  avatarOptionIcon: {
    width: 38,
    height: 38,
    marginRight: 14,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.light.surface,
    ...effects.soft,
  },
  avatarOptionText: { ...typography.body, color: Colors.light.text },
  avatarDeleteOption: {
    alignItems: "center",
    marginTop: 4,
    paddingVertical: 14,
    borderRadius: radii.md,
  },
  avatarDeleteText: { ...typography.body, color: Colors.light.error },
  avatarPreviewBackdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: "rgba(0, 0, 0, 0.92)",
  },
  avatarPreviewClose: {
    position: "absolute",
    top: 54,
    right: 20,
    zIndex: 10,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: radii.pill,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  avatarPreviewCloseText: {
    ...typography.bodySmall,
    color: Colors.light.surface,
  },
  avatarPreviewImage: {
    width: 280,
    height: 280,
    borderRadius: 140,
    borderWidth: 3,
    borderColor: Colors.light.surface,
  },
  avatarPreviewPlaceholder: {
    width: 280,
    height: 280,
    borderRadius: 140,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.light.surface,
  },
});
