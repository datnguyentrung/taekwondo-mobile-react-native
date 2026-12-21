import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Check, Star } from "reicon-react-native";

import { ACTIVITIES_GROUPS } from "@/features/activities/components/activities.constants";
import { ActivitiesGridSection } from "@/features/activities/components/ActivitiesGridSection";
import { activitiesQuickStorageService } from "@/features/activities/data/activitiesQuickStorageService";
import type { ActivitiesAction } from "@/features/activities/domain/activities.types";
import {
  addQuickActionId,
  getAvailableCatalogGroups,
  getDefaultQuickActionIds,
  getQuickActions,
  getValidQuickActionIds,
  removeQuickActionId,
} from "@/features/activities/domain/quickActions";
import {
  getAttendanceHistoryNavigationDecision,
  HistoryModePickerSheet,
  type AttendanceHistoryMode,
} from "@/features/attendance-history";
import { useAnnouncementAccess } from "@/features/announcement";
import { usePermissions } from "@/features/authorization";
import { getFeatureFlag } from "@/features/activities/featureFlags";
import { useToast } from "@/shared/ui/Toast";
import { showComingSoon } from "@/shared/utils/comingSoon";
import { HeaderActionButton } from "@/routes/navigation/components/HeaderActionButton";
import BottomTabScreenLayout from "@/routes/navigation/layouts/BottomTabScreenLayout";
import { Colors, Spacing } from "@/theme";
import type { Href } from "expo-router";
import { useRouter } from "expo-router";

const HISTORY_PICKER_CLOSE_DELAY_MS = 180;
const ALL_ACTIVITIES = ACTIVITIES_GROUPS.flatMap((group) => group.actions);
const DEFAULT_QUICK_IDS = getDefaultQuickActionIds(ALL_ACTIVITIES);

export default function ActivitiesScreen() {
  const router = useRouter();
  const permissions = usePermissions();
  const announcementAccess = useAnnouncementAccess();
  const toast = useToast();
  const [changeListQuickFeatures, setChangeListQuickFeatures] =
    useState<boolean>(false);
  const [isQuickHydrated, setIsQuickHydrated] = useState(false);
  const [quickActionIds, setQuickActionIds] =
    useState<string[]>(DEFAULT_QUICK_IDS);
  const [historyModePickerVisible, setHistoryModePickerVisible] =
    useState(false);
  const historyPickerCloseTimerRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);

  const allowedGroups = useMemo(
    () =>
      ACTIVITIES_GROUPS.map((group) => ({
        ...group,
        actions: group.actions.filter(
          (action) =>
            (!action.requiredPermissions?.length ||
              action.requiredPermissions.some((permission) =>
                permissions?.includes(permission),
              )) &&
            // Announcement tile also needs the server capability.
            (action.id !== "announcement-management" ||
              announcementAccess.canAccess),
        ),
      })),
    [permissions, announcementAccess.canAccess],
  );
  const allowedActivities = useMemo(
    () => allowedGroups.flatMap((group) => group.actions),
    [allowedGroups],
  );

  const quickActions = useMemo(
    () => getQuickActions(quickActionIds, allowedActivities),
    [allowedActivities, quickActionIds],
  );

  const catalogGroups = useMemo(
    () => getAvailableCatalogGroups(allowedGroups, quickActionIds),
    [allowedGroups, quickActionIds],
  );

  useEffect(() => {
    let isMounted = true;

    activitiesQuickStorageService
      .read()
      .then((storedIds) => {
        if (!isMounted) return;
        if (storedIds) {
          setQuickActionIds(getValidQuickActionIds(storedIds, ALL_ACTIVITIES));
        }
      })
      .finally(() => {
        if (isMounted) setIsQuickHydrated(true);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isQuickHydrated) return;
    void activitiesQuickStorageService.write(quickActionIds);
  }, [isQuickHydrated, quickActionIds]);

  useEffect(
    () => () => {
      if (historyPickerCloseTimerRef.current) {
        clearTimeout(historyPickerCloseTimerRef.current);
      }
    },
    [],
  );

  const addQuickAction = useCallback((action: ActivitiesAction) => {
    setQuickActionIds((currentIds) => addQuickActionId(currentIds, action.id));
  }, []);

  const removeQuickAction = useCallback((action: ActivitiesAction) => {
    setQuickActionIds((currentIds) =>
      removeQuickActionId(currentIds, action.id),
    );
  }, []);

  const navigateToHistoryMode = useCallback(
    (mode: AttendanceHistoryMode) => {
      if (historyPickerCloseTimerRef.current) {
        clearTimeout(historyPickerCloseTimerRef.current);
      }

      router.navigate(`/history/${mode}`);
      historyPickerCloseTimerRef.current = setTimeout(() => {
        setHistoryModePickerVisible(false);
      }, HISTORY_PICKER_CLOSE_DELAY_MS);
    },
    [router],
  );

  const handleActionPress = useCallback(
    async (action: ActivitiesAction) => {
      const enabled = getFeatureFlag(action.id);
      if (enabled === false) { showComingSoon(toast); return; }
      if (enabled === undefined) {
        toast.show({ message: "Chưa thể xác nhận trạng thái tính năng. Vui lòng kiểm tra kết nối và thử lại.", variant: "error" });
        return;
      }
      if (action.id === "marketing-leads") {
        router.push("/marketing/leads" as Href);
        return;
      }

      if (action.id === "course-list") {
        router.push("/courses" as Href);
        return;
      }

      if (action.id === "leave-request-review") {
        router.push("/admin/leave-requests" as Href);
        return;
      }

      if (action.id === "student-list") {
        router.push("/students" as Href);
        return;
      }

      if (action.id === "coach-list") {
        router.push("/coaches" as Href);
        return;
      }

      if (action.id === "role-permission-admin") {
        router.push("/admin/roles" as Href);
        return;
      }

      if (action.id === "position-admin") {
        router.push("/admin/positions" as Href);
        return;
      }

      if (action.id === "user-admin") {
        router.push("/admin/users" as Href);
        return;
      }

      if (action.id === "announcement-management") {
        router.push(
          (announcementAccess.canAccess
            ? "/announcements/manage"
            : "/notifications") as Href,
        );
        return;
      }

      if (action.id === "device-management") {
        router.push("/admin/devices" as Href);
        return;
      }

      if (action.id === "branch-list") {
        router.push("/branches" as Href);
        return;
      }

      if (action.id === "sparring") {
        router.push("/tkd" as Href);
        return;
      }

      if (action.id === "marketing-overview") {
        router.push("/marketing" as Href);
        return;
      }

      if (action.id === "marketing-enrollment") {
        router.push("/marketing/enrollment" as Href);
        return;
      }

      if (action.id === "marketing-content") {
        router.push("/marketing/content" as Href);
        return;
      }

      if (action.id === "marketing-team") {
        router.push("/marketing/team" as Href);
        return;
      }

      if (action.id === "marketing-settings") {
        router.push("/marketing/settings" as Href);
        return;
      }

      if (action.id !== "attendance-history") return;

      const decision = getAttendanceHistoryNavigationDecision(permissions);
      if (decision.type === "picker") {
        setHistoryModePickerVisible(true);
        return;
      }
      if (decision.type === "route") {
        navigateToHistoryMode(decision.mode);
      }
    },
    [announcementAccess.canSend, navigateToHistoryMode, permissions, router, toast],
  );

  return (
    <>
      <BottomTabScreenLayout
        title="Tính năng"
        activeTab="activities"
        rightActions={
          <HeaderActionButton
            icon={changeListQuickFeatures ? <Check /> : <Star />}
            label="Lựa chọn nhanh"
            color={Colors.light.surface}
            onPress={() => setChangeListQuickFeatures((current) => !current)}
          />
        }
      >
        <ActivitiesGridSection
          actions={quickActions}
          variant="quick"
          isEditingQuick={changeListQuickFeatures}
          onRemoveQuickAction={removeQuickAction}
          onActionPress={handleActionPress}
        />

        {catalogGroups.map((group, index) => (
          <View key={group.title ?? index}>
            {index > 0 ? <View style={styles.divider} /> : null}
            <ActivitiesGridSection
              title={group.title}
              actions={group.actions}
              isEditingQuick={changeListQuickFeatures}
              onAddQuickAction={addQuickAction}
              onActionPress={handleActionPress}
              style={
                index === 0 ? styles.catalogSection : styles.utilitySection
              }
            />
          </View>
        ))}
      </BottomTabScreenLayout>

      <HistoryModePickerSheet
        visible={historyModePickerVisible}
        onClose={() => setHistoryModePickerVisible(false)}
        onSelectMode={navigateToHistoryMode}
      />
    </>
  );
}

const styles = StyleSheet.create({
  catalogSection: {
    marginTop: Spacing.four,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginTop: Spacing.three,
    backgroundColor: Colors.light.divider,
  },
  utilitySection: {
    marginTop: Spacing.three,
  },
});
