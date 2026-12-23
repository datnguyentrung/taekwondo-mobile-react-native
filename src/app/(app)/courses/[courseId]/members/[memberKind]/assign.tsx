import { Redirect, useLocalSearchParams } from "expo-router";

import { Permission } from "@/features/authorization";
import {
  isCourseMemberKind,
  StaffAssignmentScreen,
} from "@/features/course-member-roster";
import { RequirePermission } from "@/routes/navigation/RequirePermission";

export default function CourseStaffAssignmentRoute() {
  const params = useLocalSearchParams<{
    courseId?: string;
    memberKind?: string;
    staffPersonId?: string;
    staffFullName?: string;
    staffPersonCode?: string;
    staffGender?: string;
    step?: string;
  }>();
  const courseId = Array.isArray(params.courseId)
    ? params.courseId[0]
    : params.courseId;
  const memberKind = Array.isArray(params.memberKind)
    ? params.memberKind[0]
    : params.memberKind;
  const staffPersonId = Array.isArray(params.staffPersonId)
    ? params.staffPersonId[0]
    : params.staffPersonId;
  const staffFullName = Array.isArray(params.staffFullName)
    ? params.staffFullName[0]
    : params.staffFullName;
  const staffPersonCode = Array.isArray(params.staffPersonCode)
    ? params.staffPersonCode[0]
    : params.staffPersonCode;
  const rawGender = Array.isArray(params.staffGender)
    ? params.staffGender[0]
    : params.staffGender;
  const staffGender =
    rawGender === "true" ? true : rawGender === "false" ? false : null;
  const rawStep = Array.isArray(params.step) ? params.step[0] : params.step;
  const initialStep: 1 | 2 = rawStep === "2" && staffPersonId ? 2 : 1;

  if (
    !courseId ||
    !memberKind ||
    !isCourseMemberKind(memberKind) ||
    memberKind === "students"
  ) {
    return <Redirect href="/courses" />;
  }

  return (
    <RequirePermission permission={Permission.COURSE_STAFF_ASSIGNMENT_CREATE}>
      <StaffAssignmentScreen
        courseId={courseId}
        memberKind={memberKind}
        initialStep={initialStep}
        initialStaffPerson={
          staffPersonId
            ? {
                personId: staffPersonId,
                fullName: staffFullName ?? "",
                personCode: staffPersonCode ?? null,
                gender: staffGender,
              }
            : undefined
        }
      />
    </RequirePermission>
  );
}
