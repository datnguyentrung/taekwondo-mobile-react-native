/**
 * Auto-generated contract for all Java backend enums (63 enums).
 * Preserves exact serialized wire values, supports duplicate-safe reverse lookup,
 * and falls back gracefully on unknown server codes.
 */

export type EnumOption<T extends string = string> = {
  readonly code: T;
  readonly label: string;
};

export type EnumContract<T extends string> = {
  readonly codes: readonly T[];
  readonly options: readonly EnumOption<T>[];
  readonly codeToLabel: Record<T, string>;
  readonly labelToCodes: Record<string, readonly T[]>;
  isValidCode: (value: unknown) => value is T;
  getLabel: (code: string | null | undefined, fallback?: string) => string;
  getCodesByLabel: (label: string) => readonly T[];
};

export function createEnumContract<const T extends readonly EnumOption[]>(
  options: T,
): EnumContract<T[number]["code"]> {
  type Code = T[number]["code"];
  const codes = options.map((item) => item.code) as unknown as readonly Code[];
  const codeSet = new Set<string>(codes);
  const codeToLabel = {} as Record<Code, string>;
  const labelToCodes: Record<string, Code[]> = {};

  for (const item of options) {
    codeToLabel[item.code as Code] = item.label;
    if (!labelToCodes[item.label]) {
      labelToCodes[item.label] = [];
    }
    labelToCodes[item.label].push(item.code as Code);
  }

  return {
    codes,
    options,
    codeToLabel,
    labelToCodes,
    isValidCode: (value: unknown): value is Code =>
      typeof value === "string" && codeSet.has(value),
    getLabel: (code, fallback) => {
      if (typeof code !== "string" || code.length === 0) {
        return fallback ?? "";
      }
      return (codeToLabel as Record<string, string>)[code] ?? code;
    },
    getCodesByLabel: (label) => labelToCodes[label] ?? [],
  };
}

// Source: Catalog/AddonStatus.java
export const AddonStatusContract = createEnumContract([
  { code: "ACTIVE", label: "ACTIVE" },
  { code: "INACTIVE", label: "INACTIVE" },
] as const);
export type AddonStatus = (typeof AddonStatusContract.codes)[number];

// Source: Catalog/CourseStatus.java
export const CourseStatusContract = createEnumContract([
  { code: "OPEN", label: "OPEN" },
  { code: "ACTIVE", label: "ACTIVE" },
  { code: "CLOSED", label: "CLOSED" },
  { code: "CANCELLED", label: "CANCELLED" },
] as const);
export type CourseStatus = (typeof CourseStatusContract.codes)[number];

// Source: Catalog/SessionType.java
export const SessionTypeContract = createEnumContract([
  { code: "REQUIRED", label: "REQUIRED" },
  { code: "STANDARD", label: "STANDARD" },
] as const);
export type SessionType = (typeof SessionTypeContract.codes)[number];

// Source: Catalog/TrainingPlanStatus.java
export const TrainingPlanStatusContract = createEnumContract([
  { code: "ACTIVE", label: "ACTIVE" },
  { code: "INACTIVE", label: "INACTIVE" },
] as const);
export type TrainingPlanStatus = (typeof TrainingPlanStatusContract.codes)[number];

// Source: Core/Belt.java
export const BeltContract = createEnumContract([
  { code: "C10", label: "C10" },
  { code: "C9", label: "C9" },
  { code: "C8", label: "C8" },
  { code: "C7", label: "C7" },
  { code: "C6", label: "C6" },
  { code: "C5", label: "C5" },
  { code: "C4", label: "C4" },
  { code: "C3", label: "C3" },
  { code: "C2", label: "C2" },
  { code: "C1", label: "C1" },
  { code: "D1", label: "D1" },
  { code: "D2", label: "D2" },
  { code: "D3", label: "D3" },
  { code: "D4", label: "D4" },
  { code: "D5", label: "D5" },
  { code: "D6", label: "D6" },
  { code: "D7", label: "D7" },
  { code: "D8", label: "D8" },
  { code: "D9", label: "D9" },
  { code: "D10", label: "D10" },
] as const);
export type Belt = (typeof BeltContract.codes)[number];

// Source: Core/BranchLocation.java
export const BranchLocationContract = createEnumContract([
  { code: "INDOOR", label: "INDOOR" },
  { code: "OUTDOOR", label: "OUTDOOR" },
  { code: "ONLINE", label: "ONLINE" },
] as const);
export type BranchLocation = (typeof BranchLocationContract.codes)[number];

// Source: Core/BranchStatus.java
export const BranchStatusContract = createEnumContract([
  { code: "OPERATING", label: "OPERATING" },
  { code: "CLOSED", label: "CLOSED" },
  { code: "MAINTENANCE", label: "MAINTENANCE" },
] as const);
export type BranchStatus = (typeof BranchStatusContract.codes)[number];

// Source: Core/Gender.java
export const GenderContract = createEnumContract([
  { code: "MALE", label: "Nam" },
  { code: "FEMALE", label: "Nữ" },
  { code: "OTHER", label: "Khác" },
] as const);
export type Gender = (typeof GenderContract.codes)[number];

// Source: Core/PersonKind.java
export const PersonKindContract = createEnumContract([
  { code: "STUDENT", label: "STUDENT" },
  { code: "SYSTEM_EMPLOYEE", label: "SYSTEM_EMPLOYEE" },
] as const);
export type PersonKind = (typeof PersonKindContract.codes)[number];

// Source: Core/PersonStatus.java
export const PersonStatusContract = createEnumContract([
  { code: "ACTIVE", label: "ACTIVE" },
  { code: "INACTIVE", label: "INACTIVE" },
  { code: "SUSPENDED", label: "SUSPENDED" },
] as const);
export type PersonStatus = (typeof PersonStatusContract.codes)[number];

// Source: Core/ScheduleLevel.java
export const ScheduleLevelContract = createEnumContract([
  { code: "BASIC", label: "BASIC" },
  { code: "ADVANCED", label: "ADVANCED" },
  { code: "EXPERT", label: "EXPERT" },
] as const);
export type ScheduleLevel = (typeof ScheduleLevelContract.codes)[number];

// Source: Core/ScheduleStatus.java
export const ScheduleStatusContract = createEnumContract([
  { code: "ACTIVE", label: "ACTIVE" },
  { code: "INACTIVE", label: "INACTIVE" },
] as const);
export type ScheduleStatus = (typeof ScheduleStatusContract.codes)[number];

// Source: Core/TenantMembershipStatus.java
export const TenantMembershipStatusContract = createEnumContract([
  { code: "ACTIVE", label: "ACTIVE" },
  { code: "SUSPENDED", label: "SUSPENDED" },
  { code: "REVOKED", label: "REVOKED" },
] as const);
export type TenantMembershipStatus = (typeof TenantMembershipStatusContract.codes)[number];

// Source: Core/TenantStatus.java
export const TenantStatusContract = createEnumContract([
  { code: "ACTIVE", label: "ACTIVE" },
  { code: "INACTIVE", label: "INACTIVE" },
  { code: "SUSPENDED", label: "SUSPENDED" },
] as const);
export type TenantStatus = (typeof TenantStatusContract.codes)[number];

// Source: Core/Weekday.java
export const WeekdayContract = createEnumContract([
  { code: "SUNDAY", label: "Chủ Nhật" },
  { code: "MONDAY", label: "Thứ Hai" },
  { code: "TUESDAY", label: "Thứ Ba" },
  { code: "WEDNESDAY", label: "Thứ Tư" },
  { code: "THURSDAY", label: "Thứ Năm" },
  { code: "FRIDAY", label: "Thứ Sáu" },
  { code: "SATURDAY", label: "Thứ Bảy" },
] as const);
export type Weekday = (typeof WeekdayContract.codes)[number];

// Source: Crm/LeadAcquisitionSource.java
export const LeadAcquisitionSourceContract = createEnumContract([
  { code: "FACEBOOK", label: "Facebook" },
  { code: "TIKTOK", label: "TikTok" },
  { code: "YOUTUBE", label: "YouTube" },
  { code: "ZALO", label: "Zalo" },
  { code: "REFERRAL", label: "Giới thiệu" },
  { code: "DIRECT", label: "Trực tiếp" },
  { code: "OTHER", label: "Khác" },
  { code: "UNKNOWN", label: "Chưa rõ" },
] as const);
export type LeadAcquisitionSource = (typeof LeadAcquisitionSourceContract.codes)[number];

// Source: Crm/LeadStatus.java
export const LeadStatusContract = createEnumContract([
  { code: "NEW", label: "NEW" },
  { code: "CONTACTED", label: "CONTACTED" },
  { code: "TRIAL_BOOKED", label: "TRIAL_BOOKED" },
  { code: "TRIAL_ATTENDED", label: "TRIAL_ATTENDED" },
  { code: "CONVERTED", label: "CONVERTED" },
  { code: "LOST", label: "LOST" },
] as const);
export type LeadStatus = (typeof LeadStatusContract.codes)[number];

// Source: Crm/TrialRegistrationStatus.java
export const TrialRegistrationStatusContract = createEnumContract([
  { code: "BOOKED", label: "BOOKED" },
  { code: "ATTENDED", label: "ATTENDED" },
  { code: "NO_SHOW", label: "NO_SHOW" },
  { code: "CANCELLED", label: "CANCELLED" },
] as const);
export type TrialRegistrationStatus = (typeof TrialRegistrationStatusContract.codes)[number];

// Source: ErrorCode.java
export const ErrorCodeContract = createEnumContract([
  { code: "INVALID_IDENTIFICATION_REQUEST", label: "Identification requires a face image or person code" },
  { code: "STUDENT_ALREADY_ENROLLED", label: "Học viên đang theo học lớp này, không thể đăng ký thêm" },
  { code: "STUDENT_NOT_FOUND", label: "Không tìm thấy thông tin học viên" },
  { code: "PERSON_NOT_FOUND", label: "Không tìm thấy thông tin người dùng" },
  { code: "STUDENT_INACTIVE", label: "Học viên không ở trạng thái hoạt động" },
  { code: "STUDENT_ACTIVE_ENROLLMENT_NOT_FOUND", label: "Học viên không có đăng ký lớp đang hoạt động" },
  { code: "COACH_NOT_FOUND", label: "Không tìm thấy thông tin huấn luyện viên" },
  { code: "CLASS_NOT_FOUND", label: "Lớp học không tồn tại" },
  { code: "CLASS_ALREADY_EXISTS", label: "Mã lịch học đã tồn tại" },
  { code: "CLASS_HAS_STUDENTS", label: "Không thể xóa lớp học vì còn học viên đang theo học" },
  { code: "CLASS_HAS_COACHES", label: "Không thể xóa lớp học vì còn huấn luyện viên được phân công" },
  { code: "UNCATEGORIZED_EXCEPTION", label: "Lỗi hệ thống không xác định" },
  { code: "ENROLLMENT_NOT_FOUND", label: "Không tìm thấy thông tin đăng ký học viên" },
  { code: "COACH_ASSIGNMENT_NOT_FOUND", label: "Không tìm thấy thông tin phân công huấn luyện viên" },
  { code: "COACH_ALREADY_ASSIGNED", label: "Huấn luyện viên đã được phân công cho lớp học này" },
  { code: "PAYMENT_NOT_FOUND", label: "Không tìm thấy thông tin thanh toán" },
  { code: "TUITION_ALREADY_PAID", label: "Học phí tháng này đã được đóng cho lớp học tương ứng" },
  { code: "COACH_INACTIVE", label: "Huấn luyện viên không hoạt động" },
  { code: "CLASS_INACTIVE", label: "Lớp học không hoạt động" },
  { code: "COACH_ASSIGNMENT_INVALID", label: "Không có phân công huấn luyện viên hợp lệ" },
  { code: "COACH_ASSIGNMENT_NOT_STARTED", label: "Phân công huấn luyện viên chưa bắt đầu" },
  { code: "COACH_ASSIGNMENT_ENDED", label: "Phân công huấn luyện viên đã kết thúc" },
  { code: "COACH_ASSIGNMENT_OVERLAPPED", label: "Phân công huấn luyện viên bị trùng hoặc chồng chéo lịch" },
  { code: "COACH_TIMESHEET_NOT_FOUND", label: "Không tìm thấy bảng công huấn luyện viên" },
  { code: "COACH_TIMESHEET_ALREADY_EXISTS", label: "Huấn luyện viên đã chấm công cho ca dạy này" },
  { code: "CLASS_SESSION_NOT_FOUND", label: "Không tìm thấy buổi học" },
  { code: "MULTIPLE_ACTIVE_CLASS_SESSIONS", label: "Có nhiều buổi học ACTIVE cùng giờ, không thể tự xác định buổi điểm danh" },
  { code: "ATTENDANCE_CHECK_IN_NOT_ALLOWED", label: "Bản ghi điểm danh hiện tại không cho phép check-in tự động" },
  { code: "ATTENDANCE_ALREADY_EXISTS", label: "Học viên đã được điểm danh cho buổi học này" },
  { code: "WRONG_CLASS_DAY", label: "Ngày chấm công không khớp với lịch học" },
  { code: "WRONG_CLASS_SHIFT", label: "Ca chấm công không khớp với lịch học" },
  { code: "CHECK_IN_TOO_EARLY", label: "Chưa đến thời gian được phép chấm công" },
  { code: "CHECK_IN_TOO_LATE", label: "Đã quá thời gian được phép chấm công" },
  { code: "ACCESS_DENIED", label: "Không có quyền truy cập dữ liệu này" },
  { code: "INVALID_DATE_RANGE", label: "Khoảng ngày không hợp lệ" },
  { code: "NOTIFICATION_RECIPIENT_NOT_FOUND", label: "Notification not found" },
  { code: "FACE_IMAGE_INVALID", label: "Ảnh khuôn mặt không hợp lệ" },
  { code: "INVALID_IMAGE_FILE", label: "File upload không hợp lệ" },
  { code: "EMPTY_IMAGE_FILE", label: "File không chứa dữ liệu" },
  { code: "FILE_TOO_LARGE", label: "File vượt quá dung lượng cho phép" },
  { code: "UNSUPPORTED_IMAGE_TYPE", label: "MIME type không được hỗ trợ" },
  { code: "IMAGE_DECODE_FAILED", label: "Không thể decode dữ liệu thành ảnh" },
  { code: "FACE_NOT_DETECTED", label: "Không phát hiện được khuôn mặt trong ảnh" },
  { code: "FACE_NOT_MATCHED", label: "Khuôn mặt không khớp với dữ liệu đã đăng ký" },
  { code: "MULTIPLE_FACES_DETECTED", label: "Ảnh chỉ được chứa một khuôn mặt" },
  { code: "FACE_EMBEDDING_FAILED", label: "Không tạo được face embedding" },
  { code: "INVALID_EMBEDDING", label: "Face embedding không hợp lệ" },
  { code: "MODEL_NOT_INITIALIZED", label: "InsightFace chưa được khởi tạo" },
  { code: "INTERNAL_ERROR", label: "Lỗi hệ thống không xác định" },
  { code: "FACE_CHECK_IN_PERSON_TYPE_INVALID", label: "Người được nhận diện không thuộc loại có thể điểm danh" },
  { code: "PYTHON_BACKEND_UNAVAILABLE", label: "Dịch vụ nhận diện khuôn mặt hiện không khả dụng" },
  { code: "PYTHON_BACKEND_ERROR", label: "Dịch vụ nhận diện khuôn mặt trả về dữ liệu không hợp lệ" },
  { code: "SUPABASE_STORAGE_UPLOAD_FAILED", label: "Không thể tải ảnh khuôn mặt lên kho lưu trữ" },
  { code: "SUPABASE_STORAGE_DELETE_FAILED", label: "Không thể xóa ảnh khuôn mặt khỏi kho lưu trữ" },
  { code: "SUPABASE_STORAGE_UNAVAILABLE", label: "Kho lưu trữ ảnh khuôn mặt hiện không khả dụng" },
] as const);
export type ErrorCode = (typeof ErrorCodeContract.codes)[number];

// Source: Finance/WalletStatus.java
export const WalletStatusContract = createEnumContract([
  { code: "ACTIVE", label: "ACTIVE" },
  { code: "FROZEN", label: "FROZEN" },
  { code: "CLOSED", label: "CLOSED" },
] as const);
export type WalletStatus = (typeof WalletStatusContract.codes)[number];

// Source: Finance/WalletTopUpRequestMode.java
export const WalletTopUpRequestModeContract = createEnumContract([
  { code: "GUARDIAN_REQUEST", label: "GUARDIAN_REQUEST" },
  { code: "STAFF_DIRECT", label: "STAFF_DIRECT" },
] as const);
export type WalletTopUpRequestMode = (typeof WalletTopUpRequestModeContract.codes)[number];

// Source: Finance/WalletTopUpRequestStatus.java
export const WalletTopUpRequestStatusContract = createEnumContract([
  { code: "DRAFT", label: "DRAFT" },
  { code: "PENDING", label: "PENDING" },
  { code: "APPROVED", label: "APPROVED" },
  { code: "REJECTED", label: "REJECTED" },
] as const);
export type WalletTopUpRequestStatus = (typeof WalletTopUpRequestStatusContract.codes)[number];

// Source: Finance/WalletTransactionDirection.java
export const WalletTransactionDirectionContract = createEnumContract([
  { code: "CREDIT", label: "CREDIT" },
  { code: "DEBIT", label: "DEBIT" },
] as const);
export type WalletTransactionDirection = (typeof WalletTransactionDirectionContract.codes)[number];

// Source: Finance/WalletTransactionStatus.java
export const WalletTransactionStatusContract = createEnumContract([
  { code: "PENDING", label: "PENDING" },
  { code: "PROCESSING", label: "PROCESSING" },
  { code: "APPROVED", label: "APPROVED" },
  { code: "REJECTED", label: "REJECTED" },
] as const);
export type WalletTransactionStatus = (typeof WalletTransactionStatusContract.codes)[number];

// Source: Finance/WalletTransactionType.java
export const WalletTransactionTypeContract = createEnumContract([
  { code: "TOP_UP", label: "TOP_UP" },
  { code: "TRAINING_PLAN_PURCHASE", label: "TRAINING_PLAN_PURCHASE" },
  { code: "TRAINING_ADDON_PURCHASE", label: "TRAINING_ADDON_PURCHASE" },
  { code: "SUPPLY_PURCHASE", label: "SUPPLY_PURCHASE" },
  { code: "REFUND", label: "REFUND" },
  { code: "MANUAL_ADJUSTMENT", label: "MANUAL_ADJUSTMENT" },
] as const);
export type WalletTransactionType = (typeof WalletTransactionTypeContract.codes)[number];

// Source: Infrastructure/ProjectionType.java
export const ProjectionTypeContract = createEnumContract([
  { code: "LEADERBOARD_CONDUCT", label: "LEADERBOARD_CONDUCT" },
  { code: "LEADERBOARD_FITNESS", label: "LEADERBOARD_FITNESS" },
  { code: "LEADERBOARD_MEMBER", label: "LEADERBOARD_MEMBER" },
  { code: "FITNESS_RECORDS_CACHE", label: "FITNESS_RECORDS_CACHE" },
] as const);
export type ProjectionType = (typeof ProjectionTypeContract.codes)[number];

// Source: Marketing/MarketingContentStatus.java
export const MarketingContentStatusContract = createEnumContract([
  { code: "PUBLISHED", label: "PUBLISHED" },
  { code: "UNAVAILABLE", label: "UNAVAILABLE" },
  { code: "DELETED", label: "DELETED" },
] as const);
export type MarketingContentStatus = (typeof MarketingContentStatusContract.codes)[number];

// Source: Marketing/MarketingContentType.java
export const MarketingContentTypeContract = createEnumContract([
  { code: "VIDEO", label: "VIDEO" },
  { code: "SHORT_VIDEO", label: "SHORT_VIDEO" },
  { code: "ARTICLE", label: "ARTICLE" },
  { code: "IMAGE", label: "IMAGE" },
  { code: "OTHER", label: "Khác" },
] as const);
export type MarketingContentType = (typeof MarketingContentTypeContract.codes)[number];

// Source: Marketing/MarketingPlatform.java
export const MarketingPlatformContract = createEnumContract([
  { code: "FACEBOOK", label: "Facebook" },
  { code: "TIKTOK", label: "TikTok" },
  { code: "YOUTUBE", label: "YouTube" },
] as const);
export type MarketingPlatform = (typeof MarketingPlatformContract.codes)[number];

// Source: Marketing/MarketingReferralEventType.java
export const MarketingReferralEventTypeContract = createEnumContract([
  { code: "VISIT", label: "VISIT" },
  { code: "CHAT_STARTED", label: "CHAT_STARTED" },
  { code: "LEAD_CREATED", label: "LEAD_CREATED" },
] as const);
export type MarketingReferralEventType = (typeof MarketingReferralEventTypeContract.codes)[number];

// Source: Marketing/MarketingSyncStatus.java
export const MarketingSyncStatusContract = createEnumContract([
  { code: "PENDING", label: "PENDING" },
  { code: "SUCCESS", label: "SUCCESS" },
] as const);
export type MarketingSyncStatus = (typeof MarketingSyncStatusContract.codes)[number];

// Source: Marketing/MarketingTargetPeriod.java
export const MarketingTargetPeriodContract = createEnumContract([
  { code: "WEEKLY", label: "WEEKLY" },
  { code: "MONTHLY", label: "MONTHLY" },
  { code: "QUARTERLY", label: "QUARTERLY" },
  { code: "CUSTOM", label: "CUSTOM" },
] as const);
export type MarketingTargetPeriod = (typeof MarketingTargetPeriodContract.codes)[number];

// Source: Marketing/MarketingTargetScope.java
export const MarketingTargetScopeContract = createEnumContract([
  { code: "TENANT", label: "TENANT" },
  { code: "TEAM", label: "TEAM" },
  { code: "USER_DEFAULT", label: "USER_DEFAULT" },
] as const);
export type MarketingTargetScope = (typeof MarketingTargetScopeContract.codes)[number];

// Source: Marketing/MarketingTargetType.java
export const MarketingTargetTypeContract = createEnumContract([
  { code: "CONTENT_PUBLISHED", label: "CONTENT_PUBLISHED" },
  { code: "LEAD_GENERATED", label: "LEAD_GENERATED" },
  { code: "PAID_ENROLLMENT", label: "PAID_ENROLLMENT" },
  { code: "CONTENT_PRIMARY", label: "CONTENT_PRIMARY" },
  { code: "CONTENT_PARTICIPATED", label: "CONTENT_PARTICIPATED" },
] as const);
export type MarketingTargetType = (typeof MarketingTargetTypeContract.codes)[number];

// Source: Marketing/MarketingTeamMemberRole.java
export const MarketingTeamMemberRoleContract = createEnumContract([
  { code: "LEADER", label: "LEADER" },
  { code: "MEMBER", label: "MEMBER" },
] as const);
export type MarketingTeamMemberRole = (typeof MarketingTeamMemberRoleContract.codes)[number];

// Source: Marketing/MarketingTeamStatus.java
export const MarketingTeamStatusContract = createEnumContract([
  { code: "ACTIVE", label: "ACTIVE" },
  { code: "INACTIVE", label: "INACTIVE" },
] as const);
export type MarketingTeamStatus = (typeof MarketingTeamStatusContract.codes)[number];

// Source: Report/ExamEligibility.java
export const ExamEligibilityContract = createEnumContract([
  { code: "NONE", label: "NONE" },
  { code: "PENDING", label: "PENDING" },
  { code: "NOT_ELIGIBLE", label: "NOT_ELIGIBLE" },
  { code: "ELIGIBLE", label: "ELIGIBLE" },
  { code: "EXEMPTED", label: "EXEMPTED" },
] as const);
export type ExamEligibility = (typeof ExamEligibilityContract.codes)[number];

// Source: Security/PermissionAction.java
export const PermissionActionContract = createEnumContract([
  { code: "CREATE", label: "CREATE" },
  { code: "UPDATE", label: "UPDATE" },
  { code: "READ", label: "READ" },
  { code: "DELETE", label: "DELETE" },
  { code: "APPROVE", label: "APPROVE" },
] as const);
export type PermissionAction = (typeof PermissionActionContract.codes)[number];

// Source: Security/PermissionDefinition.java
export const PermissionDefinitionContract = createEnumContract([
  { code: "BRANCH_READ", label: "BRANCH" },
  { code: "BRANCH_CREATE", label: "BRANCH" },
  { code: "BRANCH_UPDATE", label: "BRANCH" },
  { code: "BRANCH_DELETE", label: "BRANCH" },
  { code: "PERSON_READ", label: "PERSON" },
  { code: "PERSON_CREATE", label: "PERSON" },
  { code: "PERSON_UPDATE", label: "PERSON" },
  { code: "PERSON_DELETE", label: "PERSON" },
  { code: "POSITION_READ", label: "POSITION" },
  { code: "POSITION_CREATE", label: "POSITION" },
  { code: "POSITION_UPDATE", label: "POSITION" },
  { code: "POSITION_DELETE", label: "POSITION" },
  { code: "USER_PERSON_READ", label: "USER_PERSON" },
  { code: "USER_PERSON_CREATE", label: "USER_PERSON" },
  { code: "USER_PERSON_UPDATE", label: "USER_PERSON" },
  { code: "USER_PERSON_DELETE", label: "USER_PERSON" },
  { code: "LEAD_READ", label: "LEAD" },
  { code: "LEAD_CREATE", label: "LEAD" },
  { code: "LEAD_UPDATE", label: "LEAD" },
  { code: "LEAD_DELETE", label: "LEAD" },
  { code: "TRIAL_REGISTRATION_READ", label: "TRIAL_REGISTRATION" },
  { code: "TRIAL_REGISTRATION_CREATE", label: "TRIAL_REGISTRATION" },
  { code: "TRIAL_REGISTRATION_UPDATE", label: "TRIAL_REGISTRATION" },
  { code: "TRIAL_REGISTRATION_DELETE", label: "TRIAL_REGISTRATION" },
  { code: "CLASS_SCHEDULE_READ", label: "CLASS_SCHEDULE" },
  { code: "CLASS_SCHEDULE_CREATE", label: "CLASS_SCHEDULE" },
  { code: "CLASS_SCHEDULE_UPDATE", label: "CLASS_SCHEDULE" },
  { code: "CLASS_SCHEDULE_DELETE", label: "CLASS_SCHEDULE" },
  { code: "COURSE_READ", label: "COURSE" },
  { code: "COURSE_CREATE", label: "COURSE" },
  { code: "COURSE_UPDATE", label: "COURSE" },
  { code: "COURSE_DELETE", label: "COURSE" },
  { code: "TRAINING_PLAN_READ", label: "TRAINING_PLAN" },
  { code: "TRAINING_PLAN_CREATE", label: "TRAINING_PLAN" },
  { code: "TRAINING_PLAN_UPDATE", label: "TRAINING_PLAN" },
  { code: "TRAINING_PLAN_DELETE", label: "TRAINING_PLAN" },
  { code: "TRAINING_PLAN_REQUIREMENT_READ", label: "TRAINING_PLAN_REQUIREMENT" },
  { code: "TRAINING_PLAN_REQUIREMENT_CREATE", label: "TRAINING_PLAN_REQUIREMENT" },
  { code: "TRAINING_PLAN_REQUIREMENT_UPDATE", label: "TRAINING_PLAN_REQUIREMENT" },
  { code: "TRAINING_PLAN_REQUIREMENT_DELETE", label: "TRAINING_PLAN_REQUIREMENT" },
  { code: "TRAINING_PLAN_ACCESS_RULE_READ", label: "TRAINING_PLAN_ACCESS_RULE" },
  { code: "TRAINING_PLAN_ACCESS_RULE_CREATE", label: "TRAINING_PLAN_ACCESS_RULE" },
  { code: "TRAINING_PLAN_ACCESS_RULE_UPDATE", label: "TRAINING_PLAN_ACCESS_RULE" },
  { code: "TRAINING_PLAN_ACCESS_RULE_DELETE", label: "TRAINING_PLAN_ACCESS_RULE" },
  { code: "TRAINING_PLAN_ADDON_READ", label: "TRAINING_PLAN_ADDON" },
  { code: "TRAINING_PLAN_ADDON_CREATE", label: "TRAINING_PLAN_ADDON" },
  { code: "TRAINING_PLAN_ADDON_UPDATE", label: "TRAINING_PLAN_ADDON" },
  { code: "TRAINING_PLAN_ADDON_DELETE", label: "TRAINING_PLAN_ADDON" },
  { code: "ENROLLMENT_ADDON_PURCHASE_READ", label: "ENROLLMENT_ADDON_PURCHASE" },
  { code: "WALLET_READ", label: "WALLET" },
  { code: "WALLET_CREATE", label: "WALLET" },
  { code: "WALLET_UPDATE", label: "WALLET" },
  { code: "WALLET_DELETE", label: "WALLET" },
  { code: "WALLET_TRANSACTION_READ", label: "WALLET_TRANSACTION" },
  { code: "WALLET_TRANSACTION_CREATE", label: "WALLET_TRANSACTION" },
  { code: "WALLET_TRANSACTION_UPDATE", label: "WALLET_TRANSACTION" },
  { code: "WALLET_TRANSACTION_DELETE", label: "WALLET_TRANSACTION" },
  { code: "COURSE_PURCHASE_READ", label: "COURSE_PURCHASE" },
  { code: "COURSE_PURCHASE_CREATE", label: "COURSE_PURCHASE" },
  { code: "COURSE_PURCHASE_UPDATE", label: "COURSE_PURCHASE" },
  { code: "COURSE_PURCHASE_DELETE", label: "COURSE_PURCHASE" },
  { code: "FITNESS_READ", label: "FITNESS" },
  { code: "FITNESS_CREATE", label: "FITNESS" },
  { code: "FITNESS_UPDATE", label: "FITNESS" },
  { code: "FITNESS_DELETE", label: "FITNESS" },
  { code: "FITNESS_RECORD_READ", label: "FITNESS_RECORD" },
  { code: "FITNESS_RECORD_CREATE", label: "FITNESS_RECORD" },
  { code: "FITNESS_RECORD_UPDATE", label: "FITNESS_RECORD" },
  { code: "FITNESS_RECORD_DELETE", label: "FITNESS_RECORD" },
  { code: "NOTIFICATION_READ", label: "NOTIFICATION" },
  { code: "NOTIFICATION_CREATE", label: "NOTIFICATION" },
  { code: "NOTIFICATION_UPDATE", label: "NOTIFICATION" },
  { code: "NOTIFICATION_DELETE", label: "NOTIFICATION" },
  { code: "NOTIFICATION_RECIPIENT_READ", label: "NOTIFICATION_RECIPIENT" },
  { code: "NOTIFICATION_RECIPIENT_CREATE", label: "NOTIFICATION_RECIPIENT" },
  { code: "NOTIFICATION_RECIPIENT_UPDATE", label: "NOTIFICATION_RECIPIENT" },
  { code: "NOTIFICATION_RECIPIENT_DELETE", label: "NOTIFICATION_RECIPIENT" },
  { code: "AUTH_SESSION_READ", label: "AUTH_SESSION" },
  { code: "AUTH_SESSION_CREATE", label: "AUTH_SESSION" },
  { code: "AUTH_SESSION_UPDATE", label: "AUTH_SESSION" },
  { code: "AUTH_SESSION_DELETE", label: "AUTH_SESSION" },
  { code: "PERMISSION_READ", label: "PERMISSION" },
  { code: "PERMISSION_CREATE", label: "PERMISSION" },
  { code: "PERMISSION_UPDATE", label: "PERMISSION" },
  { code: "PERMISSION_DELETE", label: "PERMISSION" },
  { code: "ROLE_PERMISSION_READ", label: "ROLE_PERMISSION" },
  { code: "ROLE_PERMISSION_CREATE", label: "ROLE_PERMISSION" },
  { code: "ROLE_PERMISSION_UPDATE", label: "ROLE_PERMISSION" },
  { code: "ROLE_PERMISSION_DELETE", label: "ROLE_PERMISSION" },
  { code: "ROLE_READ", label: "ROLE" },
  { code: "ROLE_CREATE", label: "ROLE" },
  { code: "ROLE_UPDATE", label: "ROLE" },
  { code: "ROLE_DELETE", label: "ROLE" },
  { code: "USER_ROLE_READ", label: "USER_ROLE" },
  { code: "USER_ROLE_CREATE", label: "USER_ROLE" },
  { code: "USER_ROLE_UPDATE", label: "USER_ROLE" },
  { code: "USER_ROLE_DELETE", label: "USER_ROLE" },
  { code: "USER_READ", label: "USER" },
  { code: "USER_CREATE", label: "USER" },
  { code: "USER_UPDATE", label: "USER" },
  { code: "USER_DELETE", label: "USER" },
  { code: "CLASS_SESSION_READ", label: "CLASS_SESSION" },
  { code: "CLASS_SESSION_CREATE", label: "CLASS_SESSION" },
  { code: "CLASS_SESSION_UPDATE", label: "CLASS_SESSION" },
  { code: "CLASS_SESSION_DELETE", label: "CLASS_SESSION" },
  { code: "COURSE_STAFF_ASSIGNMENT_READ", label: "COURSE_STAFF_ASSIGNMENT" },
  { code: "COURSE_STAFF_ASSIGNMENT_CREATE", label: "COURSE_STAFF_ASSIGNMENT" },
  { code: "COURSE_STAFF_ASSIGNMENT_UPDATE", label: "COURSE_STAFF_ASSIGNMENT" },
  { code: "COURSE_STAFF_ASSIGNMENT_DELETE", label: "COURSE_STAFF_ASSIGNMENT" },
  { code: "COACH_TIMESHEET_READ", label: "COACH_TIMESHEET" },
  { code: "COACH_TIMESHEET_CREATE", label: "COACH_TIMESHEET" },
  { code: "COACH_TIMESHEET_UPDATE", label: "COACH_TIMESHEET" },
  { code: "COACH_TIMESHEET_DELETE", label: "COACH_TIMESHEET" },
  { code: "BELT_EXAM_READ", label: "BELT_EXAM" },
  { code: "BELT_EXAM_CREATE", label: "BELT_EXAM" },
  { code: "BELT_EXAM_UPDATE", label: "BELT_EXAM" },
  { code: "BELT_EXAM_DELETE", label: "BELT_EXAM" },
  { code: "LEAVE_REQUEST_READ", label: "LEAVE_REQUEST" },
  { code: "LEAVE_REQUEST_CREATE", label: "LEAVE_REQUEST" },
  { code: "LEAVE_REQUEST_UPDATE", label: "LEAVE_REQUEST" },
  { code: "LEAVE_REQUEST_DELETE", label: "LEAVE_REQUEST" },
  { code: "LEAVE_REQUEST_REVIEW", label: "LEAVE_REQUEST" },
  { code: "SESSION_ATTENDANCE_READ", label: "SESSION_ATTENDANCE" },
  { code: "SESSION_ATTENDANCE_CREATE", label: "SESSION_ATTENDANCE" },
  { code: "SESSION_ATTENDANCE_UPDATE", label: "SESSION_ATTENDANCE" },
  { code: "SESSION_ATTENDANCE_DELETE", label: "SESSION_ATTENDANCE" },
  { code: "STUDENT_ENROLLMENT_READ", label: "STUDENT_ENROLLMENT" },
  { code: "STUDENT_ENROLLMENT_CREATE", label: "STUDENT_ENROLLMENT" },
  { code: "STUDENT_ENROLLMENT_UPDATE", label: "STUDENT_ENROLLMENT" },
  { code: "STUDENT_ENROLLMENT_DELETE", label: "STUDENT_ENROLLMENT" },
  { code: "WALLET_TOP_UP_CREATE", label: "WALLET" },
  { code: "WALLET_TOP_UP_REQUEST_READ", label: "WALLET_TOP_UP_REQUEST" },
  { code: "WALLET_TOP_UP_REQUEST_CREATE", label: "WALLET_TOP_UP_REQUEST" },
  { code: "WALLET_TOP_UP_REVIEW", label: "WALLET_TOP_UP_REQUEST" },
  { code: "WALLET_TOP_UP_DIRECT_CREATE", label: "WALLET_TOP_UP_REQUEST" },
  { code: "WALLET_REFUND_CREATE", label: "WALLET" },
  { code: "SPARRING_OPERATE", label: "SPARRING" },
  { code: "DEVICE_READ", label: "DEVICE" },
  { code: "DEVICE_CREATE", label: "DEVICE" },
  { code: "DEVICE_UPDATE", label: "DEVICE" },
  { code: "DEVICE_DELETE", label: "DEVICE" },
  { code: "TENANT_READ", label: "TENANT" },
  { code: "TENANT_CREATE", label: "TENANT" },
  { code: "TENANT_UPDATE", label: "TENANT" },
  { code: "KNOWLEDGE_READ", label: "KNOWLEDGE" },
  { code: "KNOWLEDGE_WRITE", label: "KNOWLEDGE" },
  { code: "KNOWLEDGE_REVIEW", label: "KNOWLEDGE" },
  { code: "KNOWLEDGE_PUBLISH", label: "KNOWLEDGE" },
  { code: "MARKETING_DASHBOARD_READ", label: "MARKETING_DASHBOARD" },
  { code: "MARKETING_PERFORMANCE_READ", label: "MARKETING_PERFORMANCE" },
  { code: "MARKETING_TEAM_READ", label: "MARKETING_TEAM" },
  { code: "MARKETING_TEAM_CREATE", label: "MARKETING_TEAM" },
  { code: "MARKETING_TEAM_UPDATE", label: "MARKETING_TEAM" },
  { code: "MARKETING_TEAM_MEMBER_READ", label: "MARKETING_TEAM_MEMBER" },
  { code: "MARKETING_TEAM_MEMBER_CREATE", label: "MARKETING_TEAM_MEMBER" },
  { code: "MARKETING_TEAM_MEMBER_UPDATE", label: "MARKETING_TEAM_MEMBER" },
  { code: "MARKETING_CONTENT_READ", label: "MARKETING_CONTENT" },
  { code: "MARKETING_CONTENT_CREATE", label: "MARKETING_CONTENT" },
  { code: "MARKETING_CONTENT_UPDATE", label: "MARKETING_CONTENT" },
  { code: "MARKETING_SOCIAL_ACCOUNT_READ", label: "MARKETING_SOCIAL_ACCOUNT" },
  { code: "MARKETING_SOCIAL_ACCOUNT_CREATE", label: "MARKETING_SOCIAL_ACCOUNT" },
  { code: "MARKETING_SOCIAL_ACCOUNT_UPDATE", label: "MARKETING_SOCIAL_ACCOUNT" },
  { code: "MARKETING_CONTENT_SYNC_UPDATE", label: "MARKETING_CONTENT_SYNC" },
  { code: "MARKETING_REFERRAL_READ", label: "MARKETING_REFERRAL" },
  { code: "MARKETING_TARGET_READ", label: "MARKETING_TARGET" },
  { code: "MARKETING_TARGET_CREATE", label: "MARKETING_TARGET" },
  { code: "MARKETING_TARGET_UPDATE", label: "MARKETING_TARGET" },
  { code: "MARKETING_TARGET_DELETE", label: "MARKETING_TARGET" },
] as const);
export type PermissionDefinition = (typeof PermissionDefinitionContract.codes)[number];

// Source: Security/RelationshipType.java
export const RelationshipTypeContract = createEnumContract([
  { code: "OWNER", label: "OWNER" },
  { code: "GUARDIAN", label: "GUARDIAN" },
  { code: "MANAGER", label: "MANAGER" },
] as const);
export type RelationshipType = (typeof RelationshipTypeContract.codes)[number];

// Source: Security/SystemRoleDefinition.java
export const SystemRoleDefinitionContract = createEnumContract([
  { code: "SUPER_ADMIN", label: "Super Administrator" },
  { code: "SYSTEM_ADMIN", label: "System Administrator" },
  { code: "GUARDIAN", label: "Guardian" },
  { code: "FINANCE_STAFF", label: "Finance Staff" },
] as const);
export type SystemRoleDefinition = (typeof SystemRoleDefinitionContract.codes)[number];

// Source: Security/UserStatus.java
export const UserStatusContract = createEnumContract([
  { code: "PENDING", label: "PENDING" },
  { code: "ACTIVE", label: "ACTIVE" },
  { code: "LOCKED", label: "LOCKED" },
  { code: "DISABLED", label: "DISABLED" },
  { code: "BANNED", label: "BANNED" },
] as const);
export type UserStatus = (typeof UserStatusContract.codes)[number];

// Source: Training/AgeGroup.java
export const AgeGroupContract = createEnumContract([
  { code: "<=5", label: "<=5" },
  { code: "6", label: "6" },
  { code: "7", label: "7" },
  { code: "8", label: "8" },
  { code: "9", label: "9" },
  { code: "10", label: "10" },
  { code: "11", label: "11" },
  { code: "12", label: "12" },
  { code: "13", label: "13" },
  { code: "14", label: "14" },
  { code: "15", label: "15" },
  { code: "16", label: "16" },
  { code: "17", label: "17" },
  { code: "18", label: "18" },
  { code: "19", label: "19" },
  { code: "20", label: "20" },
  { code: "21", label: "21" },
  { code: "22", label: "22" },
  { code: "23", label: "23" },
  { code: "24", label: "24" },
  { code: "25", label: "25" },
  { code: "26", label: "26" },
  { code: "27", label: "27" },
  { code: "28", label: "28" },
  { code: "29", label: "29" },
  { code: ">=30", label: ">=30" },
] as const);
export type AgeGroup = (typeof AgeGroupContract.codes)[number];

// Source: Training/AssignmentType.java
export const AssignmentTypeContract = createEnumContract([
  { code: "PRIMARY_COACH", label: "PRIMARY_COACH" },
  { code: "ASSISTANT_COACH", label: "ASSISTANT_COACH" },
  { code: "TEACHING_ASSISTANT", label: "TEACHING_ASSISTANT" },
  { code: "MANAGER", label: "MANAGER" },
] as const);
export type AssignmentType = (typeof AssignmentTypeContract.codes)[number];

// Source: Training/AttendanceStatus.java
export const AttendanceStatusContract = createEnumContract([
  { code: "PRESENT", label: "PRESENT" },
  { code: "ABSENT", label: "ABSENT" },
  { code: "EXCUSED", label: "EXCUSED" },
  { code: "MAKEUP", label: "MAKEUP" },
  { code: "LATE", label: "LATE" },
] as const);
export type AttendanceStatus = (typeof AttendanceStatusContract.codes)[number];

// Source: Training/BeltExamResult.java
export const BeltExamResultContract = createEnumContract([
  { code: "PASSED", label: "PASSED" },
  { code: "FAILED", label: "FAILED" },
  { code: "ABSENT", label: "ABSENT" },
  { code: "PENDING", label: "PENDING" },
] as const);
export type BeltExamResult = (typeof BeltExamResultContract.codes)[number];

// Source: Training/BeltExamType.java
export const BeltExamTypeContract = createEnumContract([
  { code: "PROMOTION", label: "PROMOTION" },
  { code: "MOCK", label: "MOCK" },
] as const);
export type BeltExamType = (typeof BeltExamTypeContract.codes)[number];

// Source: Training/BookingSource.java
export const BookingSourceContract = createEnumContract([
  { code: "RECURRING", label: "RECURRING" },
  { code: "MAKEUP", label: "MAKEUP" },
  { code: "ADMIN", label: "ADMIN" },
] as const);
export type BookingSource = (typeof BookingSourceContract.codes)[number];

// Source: Training/BookingStatus.java
export const BookingStatusContract = createEnumContract([
  { code: "RESERVED", label: "RESERVED" },
  { code: "CANCELLED", label: "CANCELLED" },
  { code: "SETTLED", label: "SETTLED" },
] as const);
export type BookingStatus = (typeof BookingStatusContract.codes)[number];

// Source: Training/CourseStaffAssignmentStatus.java
export const CourseStaffAssignmentStatusContract = createEnumContract([
  { code: "PENDING", label: "PENDING" },
  { code: "ACTIVE", label: "ACTIVE" },
  { code: "SUSPENDED", label: "SUSPENDED" },
  { code: "ENDED", label: "ENDED" },
  { code: "CANCELLED", label: "CANCELLED" },
] as const);
export type CourseStaffAssignmentStatus = (typeof CourseStaffAssignmentStatusContract.codes)[number];

// Source: Training/EnrollmentScheduleChangeRequestStatus.java
export const EnrollmentScheduleChangeRequestStatusContract = createEnumContract([
  { code: "PENDING", label: "PENDING" },
  { code: "APPROVED", label: "APPROVED" },
  { code: "REJECTED", label: "REJECTED" },
  { code: "CANCELLED", label: "CANCELLED" },
] as const);
export type EnrollmentScheduleChangeRequestStatus = (typeof EnrollmentScheduleChangeRequestStatusContract.codes)[number];

// Source: Training/EnrollmentScheduleStatus.java
export const EnrollmentScheduleStatusContract = createEnumContract([
  { code: "ACTIVE", label: "ACTIVE" },
  { code: "ENDED", label: "ENDED" },
] as const);
export type EnrollmentScheduleStatus = (typeof EnrollmentScheduleStatusContract.codes)[number];

// Source: Training/EvaluationStatus.java
export const EvaluationStatusContract = createEnumContract([
  { code: "PENDING", label: "PENDING" },
  { code: "GOOD", label: "GOOD" },
  { code: "AVERAGE", label: "AVERAGE" },
  { code: "WEAK", label: "WEAK" },
] as const);
export type EvaluationStatus = (typeof EvaluationStatusContract.codes)[number];

// Source: Training/EventStatus.java
export const EventStatusContract = createEnumContract([
  { code: "VALID", label: "VALID" },
  { code: "VOIDED", label: "VOIDED" },
] as const);
export type EventStatus = (typeof EventStatusContract.codes)[number];

// Source: Training/EventType.java
export const EventTypeContract = createEnumContract([
  { code: "NEW", label: "NEW" },
  { code: "LEAVE", label: "LEAVE" },
  { code: "REACTIVATED", label: "REACTIVATED" },
] as const);
export type EventType = (typeof EventTypeContract.codes)[number];

// Source: Training/LeaveRequestStatus.java
export const LeaveRequestStatusContract = createEnumContract([
  { code: "PENDING", label: "PENDING" },
  { code: "APPROVED", label: "APPROVED" },
  { code: "REJECTED", label: "REJECTED" },
  { code: "CANCELLED", label: "CANCELLED" },
] as const);
export type LeaveRequestStatus = (typeof LeaveRequestStatusContract.codes)[number];

// Source: Training/MovementType.java
export const MovementTypeContract = createEnumContract([
  { code: "NEW", label: "NEW" },
  { code: "REACTIVATED", label: "REACTIVATED" },
  { code: "LEAVE", label: "LEAVE" },
] as const);
export type MovementType = (typeof MovementTypeContract.codes)[number];

// Source: Training/NotificationRecipientStatus.java
export const NotificationRecipientStatusContract = createEnumContract([
  { code: "PENDING", label: "PENDING" },
  { code: "SENT", label: "SENT" },
  { code: "ARCHIVED", label: "ARCHIVED" },
  { code: "FAILED", label: "FAILED" },
] as const);
export type NotificationRecipientStatus = (typeof NotificationRecipientStatusContract.codes)[number];

// Source: Training/NotificationType.java
export const NotificationTypeContract = createEnumContract([
  { code: "SYSTEM", label: "SYSTEM" },
  { code: "ATTENDANCE", label: "ATTENDANCE" },
  { code: "TUITION", label: "TUITION" },
  { code: "CLASS_SCHEDULE", label: "CLASS_SCHEDULE" },
  { code: "COACH_TIMESHEET", label: "COACH_TIMESHEET" },
  { code: "ANNOUNCEMENT", label: "ANNOUNCEMENT" },
  { code: "CLASS_SESSION_REPORT", label: "CLASS_SESSION_REPORT" },
  { code: "DEVICE_ALERT", label: "DEVICE_ALERT" },
] as const);
export type NotificationType = (typeof NotificationTypeContract.codes)[number];

// Source: Training/RequesterType.java
export const RequesterTypeContract = createEnumContract([
  { code: "STUDENT", label: "STUDENT" },
  { code: "SYSTEM_EMPLOYEE", label: "SYSTEM_EMPLOYEE" },
] as const);
export type RequesterType = (typeof RequesterTypeContract.codes)[number];

// Source: Training/ScheduleImpactType.java
export const ScheduleImpactTypeContract = createEnumContract([
  { code: "LEAVE_SESSION", label: "LEAVE_SESSION" },
  { code: "MAKEUP_SESSION", label: "MAKEUP_SESSION" },
] as const);
export type ScheduleImpactType = (typeof ScheduleImpactTypeContract.codes)[number];

// Source: Training/SessionStatus.java
export const SessionStatusContract = createEnumContract([
  { code: "SCHEDULED", label: "SCHEDULED" },
  { code: "ACTIVE", label: "ACTIVE" },
  { code: "COMPLETED", label: "COMPLETED" },
  { code: "TERMINATED", label: "TERMINATED" },
  { code: "CANCELLED", label: "CANCELLED" },
  { code: "POSTPONED", label: "POSTPONED" },
] as const);
export type SessionStatus = (typeof SessionStatusContract.codes)[number];

// Source: Training/StudentEnrollmentStatus.java
export const StudentEnrollmentStatusContract = createEnumContract([
  { code: "PENDING_START", label: "PENDING_START" },
  { code: "ACTIVE", label: "ACTIVE" },
  { code: "COMPLETED", label: "COMPLETED" },
  { code: "EXPIRED", label: "EXPIRED" },
  { code: "CANCELLED", label: "CANCELLED" },
] as const);
export type StudentEnrollmentStatus = (typeof StudentEnrollmentStatusContract.codes)[number];

