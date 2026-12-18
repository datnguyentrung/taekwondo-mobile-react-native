# 07 — Role & Permission Matrix

**Giới hạn quan trọng**: FE không chứa mapping vai trò→permission (nằm ở seed/DB backend) → mọi ô "vai trò nào có permission X" là **BACKEND_VERIFICATION_REQUIRED / UNKNOWN**. Dưới đây là những gì FE thực sự kiểm tra.

## Vai trò & ngữ cảnh trong FE

- `SystemRole`: SUPER_ADMIN, SYSTEM_ADMIN, ROLE_STUDENT, ROLE_PARENT, ROLE_ASSISTANT, ROLE_COACH, ROLE_MANAGER_SENIOR, ROLE_HEAD_COACH, ROLE_DEVELOPER (authentication/domain/auth.types.ts:11-21)
- `RelationshipType` của ngữ cảnh: OWNER | GUARDIAN | MANAGER (auth.types.ts:34-38); `AuthContextType`: STUDENT | COACH | GUARDIAN | MANAGER
- Lịch cá nhân vs vận hành: GUARDIAN→cá nhân, MANAGER→vận hành, SUPER_ADMIN/SYSTEM_ADMIN→vận hành, hoặc có một trong OPERATIONAL_CALENDAR_PERMISSIONS (COACH_TIMESHEET_READ, SESSION_ATTENDANCE_UPDATE, CLASS_SESSION_CREATE/UPDATE, COURSE_STAFF_ASSIGNMENT_READ, LEAVE_REQUEST_REVIEW) (useClassSessionCalendarQuery.ts:22-50)

## Kiểm tra theo chuỗi vai trò (không phải permission) trong FE

| Nơi | Điều kiện | Ảnh hưởng |
|---|---|---|
| AccountScreen.tsx:127 | user.roles gồm SYSTEM_ADMIN | Hiện menu: Cấu hình thông báo, Gửi thông báo thủ công, Công bố kết quả thi đai, Tính năng phát triển |
| DevelopmentFeaturesScreen.tsx:44 | SYSTEM_ADMIN | Chặn màn |
| AdminLeaveRequestsScreen.tsx:45 | SUPER_ADMIN|SYSTEM_ADMIN | Quyền xem tất cả (INFERRED) |
| marketing ContentTab/SocialAccounts | SUPER_ADMIN|SYSTEM_ADMIN | Chế độ admin |
| TrainingPlanRegistrationScreen.tsx:144 | SYSTEM_ADMIN... | Cho phép đăng ký thay |

## Guard theo permission ở route/layout

| Màn | Guard | Evidence |
|---|---|---|
| S-ADMIN-ROLES Vai trò | Layout useCan(ROLE_READ) else Redirect /activities | `src/app/(app)/admin/roles/index.tsx` |
| S-ADMIN-ROLE-CREATE Tạo vai trò | Layout useCan(ROLE_READ) else Redirect /activities | `src/app/(app)/admin/roles/create.tsx` |
| S-ADMIN-ROLE-DETAIL Chi tiết vai trò | Layout useCan(ROLE_READ) else Redirect /activities | `src/app/(app)/admin/roles/[roleCode]/index.tsx` |
| S-ADMIN-ROLE-EDIT Sửa vai trò | Layout useCan(ROLE_READ) else Redirect /activities | `src/app/(app)/admin/roles/[roleCode]/edit.tsx` |
| S-ADMIN-ROLE-PERMS Quyền của vai trò | Layout useCan(ROLE_READ) else Redirect /activities | `src/app/(app)/admin/roles/[roleCode]/permissions.tsx` |
| S-ADMIN-PERMS Danh mục quyền | Layout useCan(PERMISSION_READ) else Redirect /activities | `src/app/(app)/admin/permissions/index.tsx` |
| S-ADMIN-PERM-EDIT Sửa quyền | Layout useCan(PERMISSION_READ) else Redirect /activities | `src/app/(app)/admin/permissions/[permissionId]/edit.tsx` |
| S-ADMIN-POSITIONS Chức vụ | Layout useCan(POSITION_READ) else Redirect /activities | `src/app/(app)/admin/positions/index.tsx` |
| S-ADMIN-POSITION-CREATE Tạo chức vụ | Layout useCan(POSITION_READ) else Redirect /activities | `src/app/(app)/admin/positions/create.tsx` |
| S-ADMIN-POSITION-DETAIL Chi tiết chức vụ | Layout useCan(POSITION_READ) else Redirect /activities | `src/app/(app)/admin/positions/[positionId]/index.tsx` |
| S-ADMIN-POSITION-EDIT Sửa chức vụ | Layout useCan(POSITION_READ) else Redirect /activities | `src/app/(app)/admin/positions/[positionId]/edit.tsx` |
| S-ADMIN-POSITION-STAFF Nhân sự theo chức vụ | Layout useCan(POSITION_READ) else Redirect /activities | `src/app/(app)/admin/positions/[positionId]/staff.tsx` |
| S-USER-LIST Người dùng | Layout useCan(USER_READ) else Redirect /activities | `src/app/(app)/admin/users/index.tsx` |
| S-USER-CREATE Tạo người dùng | Layout useCan(USER_READ) else Redirect /activities | `src/app/(app)/admin/users/create.tsx` |
| S-USER-DETAIL Chi tiết người dùng | Layout useCan(USER_READ) else Redirect /activities | `src/app/(app)/admin/users/[userId]/index.tsx` |
| S-USER-EDIT Sửa người dùng | Layout useCan(USER_READ) else Redirect /activities | `src/app/(app)/admin/users/[userId]/edit.tsx` |
| S-USER-PROFILES Hồ sơ liên kết của người dùng | Layout useCan(USER_READ) else Redirect /activities | `src/app/(app)/admin/users/[userId]/profiles.tsx` |
| S-USER-ROLES Vai trò của người dùng | Layout useCan(USER_READ) else Redirect /activities | `src/app/(app)/admin/users/[userId]/roles.tsx` |
| S-PLAN-DETAIL Chi tiết gói học | Layout useCan(TRAINING_PLAN_READ) else Redirect /activities | `src/app/(app)/admin/training-plans/[trainingPlanId]/index.tsx` |
| S-PLAN-ADDONS Cấu hình add-on gói học | Layout useCan(TRAINING_PLAN_READ) else Redirect /activities | `src/app/(app)/admin/training-plans/[trainingPlanId]/addons.tsx` |
| S-SESSION-DETAIL Chi tiết buổi tập | RequirePermission CLASS_SESSION_READ | `src/app/(app)/class-sessions/[classSessionId].tsx` |
| S-SESSION-ATTEND Điểm danh & đánh giá buổi tập | RequirePermission SESSION_ATTENDANCE_READ | `src/app/(app)/class-sessions/[classSessionId]/attendance.tsx` |
| S-SESSION-SUPP Điểm danh bổ sung (theo buổi) | RequirePermission TRIAL_REGISTRATION_CREATE | `src/app/(app)/class-sessions/[classSessionId]/supplement-attendance.tsx` |
| S-SESSION-SUPP-GLOBAL Điểm danh bổ sung (không gắn buổi) | RequirePermission TRIAL_REGISTRATION_CREATE | `src/app/(app)/class-sessions/supplement-attendance.tsx` |
| S-SESSION-TRIAL Học viên học thử của buổi | RequirePermission TRIAL_REGISTRATION_READ | `src/app/(app)/class-sessions/[classSessionId]/trial-students.tsx` |
| S-HIST-STUDENT Lịch sử điểm danh học viên | RequirePermission SESSION_ATTENDANCE_READ | `src/app/(app)/history/student.tsx` |
| S-HIST-COACH Lịch sử chấm công HLV | RequirePermission COACH_TIMESHEET_READ | `src/app/(app)/history/coach.tsx` |
| S-HIST-TRIAL Lịch sử học thử | RequirePermission TRIAL_REGISTRATION_READ | `src/app/(app)/history/trial.tsx` |
| S-MKT-LEADS Danh sách lead | RequirePermission LEAD_READ | `src/app/(app)/marketing/leads/index.tsx` |
| S-MKT-LEAD-CREATE Tạo lead | RequirePermission LEAD_CREATE | `src/app/(app)/marketing/leads/create.tsx` |
| S-MKT-LEAD-DETAIL Chi tiết lead | RequirePermission LEAD_READ | `src/app/(app)/marketing/leads/[id]/index.tsx` |
| S-MKT-LEAD-EDIT Sửa lead | RequirePermission LEAD_UPDATE | `src/app/(app)/marketing/leads/[id]/edit.tsx` |
| S-MKT-CONTENT-CREATE2 Khai báo chi tiết nội dung | RequirePermission MARKETING_CONTENT_CREATE | `src/app/(app)/marketing/content/create-details.tsx` |

## Permission dùng bên trong màn (mức file — INFERRED cho file dùng chung)

| Màn | Permission trong component |
|---|---|
| S-ENROLL-MYCOURSE-DETAIL | STUDENT_ENROLLMENT_DELETE |
| S-WALLET-TOPUP-ME | WALLET_TOP_UP_DIRECT_CREATE, WALLET_TOP_UP_REQUEST_CREATE |
| S-WALLET-REVIEW-DETAIL | WALLET_TOP_UP_REVIEW |
| S-ADMIN-DEVICES | DEVICE_CREATE, DEVICE_DELETE |
| S-LEAVE-REVIEW | LEAVE_REQUEST_REVIEW |
| S-ADMIN-ROLES | ROLE_DELETE |
| S-ADMIN-ROLE-CREATE | ROLE_DELETE |
| S-ADMIN-ROLE-DETAIL | ROLE_DELETE |
| S-ADMIN-ROLE-EDIT | ROLE_DELETE |
| S-ADMIN-ROLE-PERMS | ROLE_DELETE |
| S-ADMIN-PERMS | ROLE_DELETE |
| S-ADMIN-POSITIONS | POSITION_DELETE, PERSON_UPDATE |
| S-ADMIN-POSITION-CREATE | POSITION_DELETE, PERSON_UPDATE |
| S-ADMIN-POSITION-DETAIL | POSITION_DELETE, PERSON_UPDATE |
| S-ADMIN-POSITION-EDIT | POSITION_DELETE, PERSON_UPDATE |
| S-ADMIN-POSITION-STAFF | POSITION_DELETE, PERSON_UPDATE |
| S-USER-DETAIL | USER_DELETE |
| S-PLAN-ADDONS | TRAINING_PLAN_ADDON_CREATE, TRAINING_PLAN_ADDON_UPDATE, TRAINING_PLAN_ADDON_DELETE |
| S-BRANCH-LIST | BRANCH_CREATE |
| S-BRANCH-DETAIL | BRANCH_UPDATE, BRANCH_DELETE |
| S-BRANCH-SCHEDULES | CLASS_SCHEDULE_CREATE, CLASS_SCHEDULE_UPDATE, CLASS_SCHEDULE_DELETE |
| S-SESSION-DETAIL | CLASS_SESSION_DELETE |
| S-SESSION-ATTEND | SESSION_ATTENDANCE_CREATE, SESSION_ATTENDANCE_UPDATE, TRIAL_REGISTRATION_READ |
| S-SESSION-SUPP | TRIAL_REGISTRATION_CREATE |
| S-SESSION-SUPP-GLOBAL | TRIAL_REGISTRATION_CREATE |
| S-SESSION-TRIAL | TRIAL_REGISTRATION_CREATE, TRIAL_REGISTRATION_UPDATE |
| S-PERSON-DETAIL | PERSON_DELETE, WALLET_TOP_UP_DIRECT_CREATE, WALLET_TOP_UP_REVIEW, USER_PERSON_READ, USER_READ |
| S-ENROLL-STUDENT-DETAIL | STUDENT_ENROLLMENT_DELETE |
| S-WALLET-TOPUP-STAFF | WALLET_TOP_UP_DIRECT_CREATE, WALLET_TOP_UP_REQUEST_CREATE |
| S-COURSE-LIST | COURSE_CREATE, COURSE_UPDATE, COURSE_DELETE |
| S-COURSE-DETAIL | COURSE_UPDATE, COURSE_STAFF_ASSIGNMENT_READ, COURSE_STAFF_ASSIGNMENT_CREATE, COURSE_STAFF_ASSIGNMENT_UPDATE, COURSE_STAFF_ASSIGNMENT_DELETE |
| S-COURSE-ROSTER | COURSE_STAFF_ASSIGNMENT_CREATE |
| S-COURSE-SCHEDULES | COURSE_UPDATE, COURSE_STAFF_ASSIGNMENT_READ, COURSE_STAFF_ASSIGNMENT_CREATE, COURSE_STAFF_ASSIGNMENT_UPDATE, COURSE_STAFF_ASSIGNMENT_DELETE |
| S-COURSE-SCHEDULE-EDIT | COURSE_UPDATE, COURSE_STAFF_ASSIGNMENT_READ, COURSE_STAFF_ASSIGNMENT_CREATE, COURSE_STAFF_ASSIGNMENT_UPDATE, COURSE_STAFF_ASSIGNMENT_DELETE |
| S-MKT-LEADS | LEAD_CREATE |
| S-MKT-LEAD-DETAIL | LEAD_UPDATE, LEAD_DELETE, TRIAL_REGISTRATION_CREATE |
| S-MKT-CONTENT-DETAIL | MARKETING_CONTENT_SYNC_UPDATE |
| S-MKT-GROUP-DETAIL | MARKETING_TEAM_UPDATE, MARKETING_TEAM_MEMBER_CREATE, MARKETING_TEAM_MEMBER_UPDATE, MARKETING_SOCIAL_ACCOUNT_UPDATE |
| S-MKT-STAFF-DETAIL | MARKETING_TARGET_CREATE, MARKETING_TARGET_UPDATE |
| S-MKT-SOCIAL | MARKETING_SOCIAL_ACCOUNT_READ, MARKETING_SOCIAL_ACCOUNT_CREATE |
| S-MKT-SOCIAL-DETAIL | MARKETING_SOCIAL_ACCOUNT_READ, MARKETING_SOCIAL_ACCOUNT_UPDATE |

## Feature flag (FeatureAccessGate)

| Màn | Feature | Evidence |
|---|---|---|
| S-ENROLL-MYCOURSES | course-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-ENROLL-MYCOURSE-DETAIL | course-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-COURSE-REGISTER-ME | course-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-ADMIN-DEVICES | device-management | featureRoutes.ts + FeatureAccessGate.tsx |
| S-ADMIN-DEVICE-EDIT | device-management | featureRoutes.ts + FeatureAccessGate.tsx |
| S-LEAVE-REVIEW | leave-request-review | featureRoutes.ts + FeatureAccessGate.tsx |
| S-ADMIN-ROLES | role-permission-admin | featureRoutes.ts + FeatureAccessGate.tsx |
| S-ADMIN-ROLE-CREATE | role-permission-admin | featureRoutes.ts + FeatureAccessGate.tsx |
| S-ADMIN-ROLE-DETAIL | role-permission-admin | featureRoutes.ts + FeatureAccessGate.tsx |
| S-ADMIN-ROLE-EDIT | role-permission-admin | featureRoutes.ts + FeatureAccessGate.tsx |
| S-ADMIN-ROLE-PERMS | role-permission-admin | featureRoutes.ts + FeatureAccessGate.tsx |
| S-ADMIN-PERMS | role-permission-admin | featureRoutes.ts + FeatureAccessGate.tsx |
| S-ADMIN-PERM-EDIT | role-permission-admin | featureRoutes.ts + FeatureAccessGate.tsx |
| S-ADMIN-POSITIONS | position-admin | featureRoutes.ts + FeatureAccessGate.tsx |
| S-ADMIN-POSITION-CREATE | position-admin | featureRoutes.ts + FeatureAccessGate.tsx |
| S-ADMIN-POSITION-DETAIL | position-admin | featureRoutes.ts + FeatureAccessGate.tsx |
| S-ADMIN-POSITION-EDIT | position-admin | featureRoutes.ts + FeatureAccessGate.tsx |
| S-ADMIN-POSITION-STAFF | position-admin | featureRoutes.ts + FeatureAccessGate.tsx |
| S-USER-LIST | user-admin | featureRoutes.ts + FeatureAccessGate.tsx |
| S-USER-CREATE | user-admin | featureRoutes.ts + FeatureAccessGate.tsx |
| S-USER-DETAIL | user-admin | featureRoutes.ts + FeatureAccessGate.tsx |
| S-USER-EDIT | user-admin | featureRoutes.ts + FeatureAccessGate.tsx |
| S-USER-PROFILES | user-admin | featureRoutes.ts + FeatureAccessGate.tsx |
| S-USER-ROLES | user-admin | featureRoutes.ts + FeatureAccessGate.tsx |
| S-BRANCH-LIST | branch-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-BRANCH-DETAIL | branch-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-BRANCH-SCHEDULES | branch-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-HIST-STUDENT | attendance-history | featureRoutes.ts + FeatureAccessGate.tsx |
| S-HIST-COACH | attendance-history | featureRoutes.ts + FeatureAccessGate.tsx |
| S-HIST-TRIAL | attendance-history | featureRoutes.ts + FeatureAccessGate.tsx |
| S-COACH-LIST | coach-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-STUDENT-LIST | student-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-PERSON-CREATE | student-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-PERSON-DETAIL | student-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-PERSON-USERS | student-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-ENROLL-STUDENT-COURSES | student-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-ENROLL-STUDENT-DETAIL | student-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-COURSE-REGISTER-STUDENT | student-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-WALLET-TOPUP-STAFF | student-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-WALLET-STUDENT | student-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-WALLET-PENDING-STUDENT | student-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-WALLET-TXN-STUDENT | student-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-COURSE-LIST | course-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-COURSE-DETAIL | course-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-COURSE-ROSTER | course-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-COURSE-PLANS | course-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-COURSE-REGISTER | course-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-COURSE-SCHEDULES | course-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-COURSE-SCHEDULE-EDIT | course-list | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-OVERVIEW | marketing-overview | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-ENROLL | marketing-enrollment | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-LEADS | marketing-enrollment | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-LEAD-CREATE | marketing-enrollment | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-LEAD-DETAIL | marketing-enrollment | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-LEAD-EDIT | marketing-enrollment | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-CONTENT | marketing-content | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-CONTENT-DETAIL | marketing-content | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-CONTENT-CREATE | marketing-content | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-CONTENT-CREATE2 | marketing-content | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-CONTENT-PUB | marketing-content | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-CONTENT-GROWTH | marketing-content | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-GROUPS | marketing-team | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-GROUP-DETAIL | marketing-team | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-GROUP-KPI | marketing-team | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-TEAM | marketing-team | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-STAFF-DETAIL | marketing-team | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-STAFF-CREATE | marketing-team | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-SETTINGS | marketing-settings | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-SOCIAL | marketing-content | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-SOCIAL-DETAIL | marketing-content | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-SOCIAL-CREATE | marketing-content | featureRoutes.ts + FeatureAccessGate.tsx |
| S-MKT-SOCIAL-CONNECT | marketing-content | featureRoutes.ts + FeatureAccessGate.tsx |
| S-SPAR-LOBBY | sparring | featureRoutes.ts + FeatureAccessGate.tsx |
| S-SPAR-ROOM | sparring | featureRoutes.ts + FeatureAccessGate.tsx |
| S-SPAR-PRACTICE-LOBBY | sparring | featureRoutes.ts + FeatureAccessGate.tsx |
| S-SPAR-PRACTICE-ROOM | sparring | featureRoutes.ts + FeatureAccessGate.tsx |
| S-SPAR-TKD-PRACTICE-LOBBY | sparring | featureRoutes.ts + FeatureAccessGate.tsx |
| S-SPAR-TKD-PRACTICE-ROOM | sparring | featureRoutes.ts + FeatureAccessGate.tsx |

## Permission liên quan Notification

| Permission | Có trong FE permissions.ts? | Nguồn |
|---|---|---|
| NOTIFICATION_READ/CREATE/UPDATE/DELETE, NOTIFICATION_RECIPIENT_* | Có | permissions.ts:80-88 |
| ANNOUNCEMENT_SEND_TENANT / SEND_ASSIGNED / SEND_URGENT / READ_ALL / READ_ASSIGNED / RETRY | **KHÔNG** | BE PermissionDefinition.java:78-83 |

Phạm vi gửi theo BE (AnnouncementAccessPolicy.java:20-31,66-82): SEND_TENANT → mọi target type + audience STUDENT/GUARDIAN/STAFF; SEND_ASSIGNED → chỉ COURSE_SCHEDULE/CLASS_SESSION/PERSON thuộc lịch HLV được phân công ACTIVE + audience STUDENT/GUARDIAN. BE tự trả `capabilities` để FE ẩn/hiện.
