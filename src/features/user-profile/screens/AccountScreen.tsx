import { useRouter, type Href } from "expo-router";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import {
  Bell,
  Bullhorn,
  Headphones,
  InfoCircle,
  LockOpen,
  Logout,
  SecuritySafe,
  Setting,
  Trash6,
  User,
  Verified,
  Wallet,
} from "reicon-react-native";

import { useAuthSession, useLogout } from "@/features/authentication";
import { useAnnouncementAccess } from "@/features/announcement";
import {
  Permission,
  useCan,
  useIsPlatformOwner,
} from "@/features/authorization";
import SideDrawerWindow from "@/routes/navigation/layouts/SideDrawerWindow";
import { AppIcon } from "@/shared/ui/AppIcon";
import { ConfirmationDialog } from "@/shared/ui/ConfirmationDialog";
import { ThemedText } from "@/shared/ui/ThemedText";
import { useToast } from "@/shared/ui/Toast";
import { openPrivacyPolicy } from "@/shared/utils/openPrivacyPolicy";
import { Colors, activeEffect, effects, radii } from "@/theme";

import {
  AccountMenuSection,
  type AccountMenuItem,
} from "../components/AccountMenuSection";
import { AccountProfileCard } from "../components/AccountProfileCard";
import { AccountRatingCard } from "../components/AccountRatingCard";

function contextRoleLabel(personCode?: string | null) {
  if (personCode?.startsWith("VQ_")) return "Học viên";
  if (personCode?.startsWith("VQT_")) return "Nhân viên";
  return "Học viên";
}

export type AccountDrawerProps = {
  visible: boolean;
  onClose: () => void;
  onRouteChangeClose?: () => void;
};

export function AccountDrawer({
  visible,
  onClose,
  onRouteChangeClose,
}: AccountDrawerProps) {
  const router = useRouter();
  const toast = useToast();
  const { activeContext, user, isAuthenticated } = useAuthSession();
  const canOpenNotifications = isAuthenticated;
  const announcementAccess = useAnnouncementAccess();
  const canOpenAnnouncements = isAuthenticated && announcementAccess.canAccess;
  const canSendAnnouncements = announcementAccess.canSend;
  const canReadNotificationPolicies = useCan(Permission.NOTIFICATION_READ);
  const canReadBeltExams = useCan(Permission.BELT_EXAM_READ);
  const canReadKnowledge = useCan(Permission.KNOWLEDGE_READ);
  const isPlatformOwner = useIsPlatformOwner();
  const logout = useLogout();
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const displayName = (
    activeContext?.displayName ??
    user?.phoneNumber ??
    "Thành viên"
  ).toLocaleUpperCase("vi-VN");
  const profileLabel = contextRoleLabel(activeContext?.personCode);

  const profileItems = useMemo<AccountMenuItem[]>(
    () => [
      {
        label: "Thông tin chung",
        icon: <User />,
        onPress: () => router.push("/account/general-info"),
      },
      {
        label: "Số dư học phí",
        icon: <Wallet />,
        onPress: () => router.push("/account/wallet" as Href),
      },
    ],
    [router],
  );

  const settingItems = useMemo<AccountMenuItem[]>(() => {
    const items: AccountMenuItem[] = [
      {
        label: "Đổi mật khẩu",
        icon: <LockOpen />,
        onPress: () => router.push("/account/change-password" as Href),
      },
      {
        label: "Liên hệ",
        icon: <Headphones />,
        onPress: () => router.push("/support" as Href),
      },
    ];
    if (canOpenNotifications) {
      items.splice(1, 0, {
        label: "Thông báo",
        icon: <Bell />,
        onPress: () => router.push("/account/notification-preferences" as Href),
      });
    }
    if (canOpenAnnouncements) {
      items.push({
        label: canSendAnnouncements ? "Gửi thông báo" : "Thông báo đã gửi",
        icon: <Bullhorn />,
        onPress: () =>
          router.push(canSendAnnouncements ? ("/announcements/create" as Href) : ("/notifications" as Href)),
      });
    }
    if (canReadNotificationPolicies) {
      items.push({
        label: "Cấu hình thông báo",
        icon: <Bell />,
        onPress: () => router.push("/admin/notification-policies" as Href),
      });
    }
    if (canReadBeltExams) {
      items.push({
        label: "Công bố kết quả thi đai",
        icon: <Verified />,
        onPress: () => router.push("/admin/belt-exams" as Href),
      });
    }
    if (canReadKnowledge) {
      items.push({
        label: "Thông tin trung tâm",
        icon: <InfoCircle />,
        onPress: () => router.push("/admin/knowledge" as Href),
      });
    }
    if (isPlatformOwner) {
      items.push({
        label: "Quản lý tính năng",
        icon: <Setting />,
        onPress: () => router.push("/account/development-features" as Href),
      });
    }
    items.push({
      label: "Chính sách quyền riêng tư",
      icon: <SecuritySafe />,
      onPress: () => void openPrivacyPolicy(toast),
    });
    items.push({
      label: "Xóa tài khoản",
      icon: <Trash6 />,
      variant: "danger",
      onPress: () => router.push("/account/delete-account" as Href),
    });
    return items;
  }, [
    canOpenAnnouncements,
    canOpenNotifications,
    canReadBeltExams,
    canReadKnowledge,
    canReadNotificationPolicies,
    canSendAnnouncements,
    isPlatformOwner,
    router,
    toast,
  ]);

  const switchAccount = () => {
    router.push({ pathname: "/(context)/select", params: { mode: "switch" } });
  };

  const confirmLogout = () => {
    logout.mutate(undefined, {
      onSettled: () => setConfirmingLogout(false),
    });
  };

  return (
    <SideDrawerWindow
      visible={visible}
      title="Tài khoản"
      onClose={onClose}
      onRouteChangeClose={onRouteChangeClose}
    >
      <View style={styles.drawerContent}>
        <AccountProfileCard
          displayName={displayName}
          profileLabel={profileLabel}
          imageUrl={activeContext?.faceImagePath}
          gender={activeContext?.gender}
          canSwitchAccount={true}
          onSwitchAccount={switchAccount}
        />

        <AccountMenuSection title="Hồ sơ cá nhân" items={profileItems} />
        <AccountMenuSection title="Cài đặt" items={settingItems} />
        <AccountRatingCard />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đăng xuất"
          accessibilityState={{ busy: logout.isPending }}
          disabled={logout.isPending}
          onPress={() => setConfirmingLogout(true)}
          style={({ pressed }) => [
            styles.logoutButton,
            activeEffect(pressed, "pressedScale"),
            logout.isPending ? styles.disabled : null,
          ]}
        >
          {logout.isPending ? (
            <ActivityIndicator color={Colors.light.surface} />
          ) : (
            <>
              <AppIcon
                icon={<Logout />}
                size={29}
                color={Colors.light.surface}
              />
              <ThemedText type="body" style={styles.logoutText}>
                Đăng xuất
              </ThemedText>
            </>
          )}
        </Pressable>

        <ConfirmationDialog
          visible={confirmingLogout}
          title="Bạn có chắc muốn đăng xuất?"
          description="Phiên hiện tại trên thiết bị này sẽ kết thúc."
          confirmLabel="Đăng xuất"
          pending={logout.isPending}
          confirmVariant="danger"
          onCancel={() => setConfirmingLogout(false)}
          onConfirm={confirmLogout}
        />
      </View>
    </SideDrawerWindow>
  );
}

export default function AccountScreen() {
  const router = useRouter();

  return (
    <AccountDrawer
      visible
      onClose={() =>
        router.canGoBack() ? router.back() : router.replace("/" as Href)
      }
      onRouteChangeClose={() => undefined}
    />
  );
}

const styles = StyleSheet.create({
  drawerContent: {
    marginBottom: 10,
  },
  logoutButton: {
    marginTop: 10,
    height: 60,
    borderRadius: radii.xl,
    backgroundColor: Colors.light.primary,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 15,
    paddingRight: 25,
    gap: 10,
    ...effects.card,
  },
  logoutText: {
    flex: 1,
    color: Colors.light.surface,
  },
  disabled: {
    opacity: 0.5,
  },
  deleteIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(215, 17, 19, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 4,
  },
  deleteBody: {
    gap: 10,
  },
  deleteDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.light.divider,
    marginVertical: 2,
  },
  deleteSectionTitle: {
    color: Colors.light.text,
  },
  deleteList: {
    gap: 8,
  },
  deleteListItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  deleteCheck: {
    color: Colors.light.textSecondary,
  },
  deleteItemText: {
    color: Colors.light.text,
    flex: 1,
  },
  deleteLegalNote: {
    color: Colors.light.text,
    textAlign: "center",
    marginTop: 4,
  },
  deleteEstimate: {
    color: Colors.light.textSecondary,
    textAlign: "center",
  },
});
