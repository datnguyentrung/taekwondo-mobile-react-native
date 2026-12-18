import type { ActivitiesActionGroup } from "@/features/activities/domain/activities.types";
import { ANNOUNCEMENT_ANY_PERMISSIONS } from "@/features/announcement";
import { Permission } from "@/features/authorization";
import {
  BillCheck,
  BookOpen,
  Briefcase,
  Bullhorn,
  Building,
  CalendarTick,
  ClipboardAdd,
  Hierarchy,
  Profile,
  Ranking,
  Setting,
  ShieldUser,
  SignalStream,
  Target,
  Teacher,
  TrendUp,
  Users2,
  VideoPlay,
  Widget,
} from "reicon-react-native";

export const ACTIVITIES_GROUPS: ActivitiesActionGroup[] = [
  {
    title: "Đào tạo & hoạt động",
    actions: [
      {
        id: "attendance-history",
        label: "Lịch sử",
        icon: <CalendarTick />,
        defaultQuick: true,
      },
      {
        id: "ranking",
        label: "Bảng xếp hạng",
        icon: <Ranking />,
        defaultQuick: true,
      },
      {
        id: "sparring",
        label: "Đối kháng",
        icon: <Target />,
      },
      {
        id: "student-list",
        label: "Học viên",
        icon: <Users2 />,
        defaultQuick: true,
      },
      {
        id: "coach-list",
        label: "Huấn luyện viên",
        icon: <Teacher />,
        defaultQuick: true,
      },
      {
        id: "course-list",
        label: "Khóa học",
        icon: <BookOpen />,
      },
      {
        id: "leave-request-review",
        label: "Duyệt đơn xin nghỉ",
        icon: <BillCheck />,
        requiredPermissions: [Permission.LEAVE_REQUEST_REVIEW],
      },
    ],
  },
  {
    title: "Vận hành",
    actions: [
      {
        id: "branch-list",
        label: "Cơ sở",
        icon: <Building />,
      },
      {
        id: "announcement-management",
        label: "Quản lý thông báo",
        icon: <Bullhorn />,
        requiredPermissions: ANNOUNCEMENT_ANY_PERMISSIONS,
      },
      {
        id: "device-management",
        label: "Thiết bị & cảnh báo",
        icon: <SignalStream />,
        requiredPermissions: [Permission.DEVICE_READ],
      },
    ],
  },
  {
    title: "Marketing",
    actions: [
      {
        id: "marketing-overview",
        label: "Tổng quan",
        icon: <Widget />,
      },
      {
        id: "marketing-enrollment",
        label: "Tuyển sinh",
        icon: <TrendUp />,
      },
      {
        id: "marketing-leads",
        label: "Ghi danh",
        icon: <ClipboardAdd />,
        requiredPermissions: [Permission.LEAD_READ],
      },
      {
        id: "marketing-content",
        label: "Nội dung",
        icon: <VideoPlay />,
      },
      {
        id: "marketing-team",
        label: "Đội ngũ",
        icon: <Briefcase />,
      },
      {
        id: "marketing-settings",
        label: "Thông số",
        icon: <Setting />,
      },
    ],
  },
  {
    title: "Hệ thống & phân quyền",
    actions: [
      {
        id: "role-permission-admin",
        label: "Vai trò & quyền",
        icon: <ShieldUser />,
        requiredPermissions: [Permission.ROLE_READ, Permission.PERMISSION_READ],
      },
      {
        id: "position-admin",
        label: "Chức vụ",
        icon: <Hierarchy />,
        requiredPermissions: [Permission.POSITION_READ],
      },
      {
        id: "user-admin",
        label: "Người dùng",
        icon: <Profile />,
        requiredPermissions: [Permission.USER_READ],
      },
    ],
  },
];

// Includes features opened within another screen rather than from the activity grid.
export const DEVELOPMENT_FEATURE_GROUPS: ActivitiesActionGroup[] =
  ACTIVITIES_GROUPS.map((group) =>
    group.actions.some((action) => action.id === "attendance-history")
      ? {
          ...group,
          actions: [
            ...group.actions,
            {
              id: "training-score",
              label: "Điểm rèn luyện",
              icon: <Ranking />,
            },
          ],
        }
      : group,
  );
