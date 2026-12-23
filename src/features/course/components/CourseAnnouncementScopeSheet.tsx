import { useRouter, type Href } from "expo-router";
import { Bullhorn } from "reicon-react-native";

import {
  COURSE_SCOPE_LABELS,
  type CourseAnnouncementScope,
} from "@/features/announcement/domain/announcementScopes";
import { courseTarget } from "@/features/announcement/domain/announcementContextTargets";
import { openAnnouncementComposer } from "@/features/announcement/navigation/openAnnouncementComposer";
import { BottomSheetWindow } from "@/shared/ui/BottomSheetWindow";
import { NavigationMenu, NavigationMenuItem } from "@/shared/ui/NavigationMenu";

type CourseAnnouncementScopeSheetProps = {
  visible: boolean;
  courseId: string;
  courseName?: string;
  /** Scopes the server allows (from `useCourseAnnouncementScopes`). */
  scopes: readonly CourseAnnouncementScope[];
  onClose: () => void;
};

const SOURCE = "admin-course-detail";

/** Lets the sender pick COURSE / COURSE_SCHEDULE / CLASS_SESSION. */
export function CourseAnnouncementScopeSheet({
  visible,
  courseId,
  courseName,
  scopes,
  onClose,
}: CourseAnnouncementScopeSheetProps) {
  const router = useRouter();

  const choose = (scope: CourseAnnouncementScope) => {
    onClose();
    if (scope === "COURSE") {
      openAnnouncementComposer({
        sourceScreen: SOURCE,
        mode: "CONTEXTUAL",
        initialTargets: [courseTarget({ courseId, courseName })],
        lockTargets: true,
      });
    } else if (scope === "COURSE_SCHEDULE") {
      router.push(`/courses/${courseId}/schedules?notify=1` as Href);
    } else {
      openAnnouncementComposer({
        sourceScreen: SOURCE,
        mode: "CONTEXTUAL",
        allowedTargetTypes: ["CLASS_SESSION"],
        pickerFilters: { courseId },
        lockTargets: false,
      });
    }
  };

  return (
    <BottomSheetWindow
      visible={visible}
      title="Gửi thông báo"
      accessibilityLabel="Chọn phạm vi gửi thông báo"
      onClose={onClose}
    >
      <NavigationMenu>
        {scopes.map((scope) => (
          <NavigationMenuItem
            key={scope}
            icon={<Bullhorn />}
            title={COURSE_SCOPE_LABELS[scope].title}
            subtitle={COURSE_SCOPE_LABELS[scope].subtitle}
            onPress={() => choose(scope)}
          />
        ))}
      </NavigationMenu>
    </BottomSheetWindow>
  );
}
