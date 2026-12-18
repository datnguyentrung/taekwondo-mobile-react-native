import { router, type Href } from "expo-router";
import { useMemo } from "react";
import { Bullhorn } from "reicon-react-native";

import { NavigationMenu, NavigationMenuItem } from "@/shared/ui/NavigationMenu";

import type { AnnouncementTargetType } from "../api/announcement.dto";
import { useAnnouncementHistoryAccess } from "../hooks/useAnnouncementHistoryAccess";

type AnnouncementHistoryMenuItemProps = {
  targetType: AnnouncementTargetType;
  targetId: string | number | null | undefined;
  /** e.g. "Thông báo của buổi tập". */
  title: string;
  /** Header of the history screen. */
  screenTitle?: string;
  showDivider?: boolean;
  /** Wrap the row in its own menu card (renders nothing when hidden). */
  standalone?: boolean;
};

export function announcementTargetHistoryHref(
  targetType: AnnouncementTargetType,
  targetId: string,
  title?: string,
): Href {
  const query = new URLSearchParams({ targetType, targetId });
  if (title) query.set("title", title);
  return `/announcements/history?${query.toString()}` as unknown as Href;
}

/**
 * Navigation row opening the history filtered by one target. Renders nothing
 * unless the user may read history for that exact target.
 */
export function AnnouncementHistoryMenuItem({
  targetType,
  targetId,
  title,
  screenTitle,
  showDivider,
  standalone = false,
}: AnnouncementHistoryMenuItemProps) {
  const id = targetId === null || targetId === undefined ? null : String(targetId);
  const ref = useMemo(
    () => (id ? { type: targetType, id } : null),
    [id, targetType],
  );
  const allowed = useAnnouncementHistoryAccess(ref);
  if (!allowed || !id) return null;
  const item = (
    <NavigationMenuItem
      icon={<Bullhorn />}
      iconBox
      title={title}
      showDivider={showDivider}
      onPress={() =>
        router.push(
          announcementTargetHistoryHref(targetType, id, screenTitle ?? title),
        )
      }
    />
  );
  return standalone ? <NavigationMenu>{item}</NavigationMenu> : item;
}
