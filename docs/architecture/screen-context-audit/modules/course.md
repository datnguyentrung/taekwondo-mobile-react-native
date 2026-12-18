# Module M-COURSE — Khóa học, gói học & đăng ký

Feature dirs: `src/features/course`, `src/features/course-member-roster`, `src/features/training-plan`, `src/features/student-commerce`, `src/features/course-purchase`, `src/features/course-staff-assignment`, `src/features/enrollment-addon-purchase`, `src/features/training-plan-registration`

Sơ đồ điều hướng: [course-navigation.svg](course-navigation.svg)

> Trạng thái thông tin: VERIFIED = đọc source có trích dẫn file:line; INFERRED = suy ra từ phân tích tĩnh; UNKNOWN = chưa xác định. Mọi đề xuất Notification là PROPOSED.

| Screen ID | Tên | Route | Priority Notification |
|---|---|---|---|
| S-ENROLL-MYCOURSE-DETAIL | Chi tiết ghi danh của tôi | `/account/courses/[enrollmentId]` | NOT_RECOMMENDED (26) |
| S-COURSE-REGISTER-ME | Đăng ký gói học (tài khoản) | `/account/course-registration` | NOT_RECOMMENDED (26) |
| S-PLAN-DETAIL | Chi tiết gói học | `/admin/training-plans/[trainingPlanId]` | P2 (70) |
| S-PLAN-ADDONS | Cấu hình add-on gói học | `/admin/training-plans/[trainingPlanId]/addons` | NOT_RECOMMENDED (26) |
| S-ENROLL-STUDENT-DETAIL | Chi tiết ghi danh của học viên | `/students/[studentCode]/courses/[enrollmentId]` | P3 (55) |
| S-COURSE-REGISTER-STUDENT | Đăng ký gói cho học viên | `/students/[studentCode]/course-registration` | NOT_RECOMMENDED (26) |
| S-COURSE-LIST | Danh sách khóa học | `/courses` | P3 (44) |
| S-COURSE-DETAIL | Chi tiết khóa học (quản trị) | `/courses/[courseId]` | P1 (84) |
| S-COURSE-ROSTER | Danh sách thành viên khóa học | `/courses/[courseId]/members/[memberKind]` | P2 (70) |
| S-COURSE-PLANS | Gói học của khóa | `/courses/[courseId]/packages` | P3 (53) |
| S-COURSE-REGISTER | Đăng ký khóa học | `/courses/[courseId]/register` | NOT_RECOMMENDED (26) |
| S-COURSE-SCHEDULES | Lịch học của khóa | `/courses/[courseId]/schedules` | P2 (75) |
| S-COURSE-SCHEDULE-EDIT | Sửa lịch học của khóa | `/courses/[courseId]/schedules/[courseScheduleId]/edit` | NOT_RECOMMENDED (26) |

## S-ENROLL-MYCOURSE-DETAIL — Chi tiết ghi danh của tôi

- **Component**: `CourseDetailScreen` — `src/features/course/screens/CourseDetailScreen.tsx`
- **Route file**: `src/app/(app)/account/courses/[enrollmentId]/index.tsx` · route `/account/courses/[enrollmentId]` · params: `enrollmentId`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-ENROLL-MYCOURSES
- **Mục đích nghiệp vụ** (INFERRED): CourseDetailScreen context=account (gán cứng studentCode)
- **Business Context**: CourseDetailScreen context=account (gán cứng studentCode). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Khóa học, gói học & đăng ký.
- **Entity chính**: Course, CourseSchedule, TrainingPlan
- **Nguồn → màn này**: S-COURSE-LIST, X-PUSH-TAP · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=course-list; roleString=—; permission hành động (file-level, INFERRED)=STUDENT_ENROLLMENT_DELETE
- **Trạng thái implementation**: IMPLEMENTED (route gán cứng studentCode "VQ_00123"/enrollmentId fallback "basic-current")

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `enrollmentId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/account/courses/[enrollmentId]/index.tsx` | VERIFIED |

**Data & API**: vào màn: useCancelStudentEnrollmentMutation; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ENROLL-MYCOURSE-DETAIL-1 | Thu hồi đăng ký | UNKNOWN (auto) | `src/features/course/screens/CourseDetailScreen.tsx:120` | UNKNOWN | UNKNOWN |
| A-ENROLL-MYCOURSE-DETAIL-2 | Xác nhận thu hồi | UNKNOWN (auto) | `src/features/course/screens/CourseDetailScreen.tsx:189` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag course-list; theo hành động: STUDENT_ENROLLMENT_DELETE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Đối tượng cá nhân hóa; sự kiện hệ thống đã phủ.

---

## S-COURSE-REGISTER-ME — Đăng ký gói học (tài khoản)

- **Component**: `TrainingPlanRegistrationScreen` — `src/features/student-commerce/screens/TrainingPlanRegistrationScreen.tsx`
- **Route file**: `src/app/(app)/account/course-registration/index.tsx` · route `/account/course-registration` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-ACCOUNT-DRAWER
- **Mục đích nghiệp vụ** (INFERRED): Đăng ký gói học cho bản thân
- **Business Context**: Đăng ký gói học cho bản thân. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Khóa học, gói học & đăng ký.
- **Entity chính**: Course, CourseSchedule, TrainingPlan
- **Nguồn → màn này**: S-PLAN-DETAIL · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=course-list; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: useRegistrationStudentSearch; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-COURSE-REGISTER-ME-1 | Thanh toán gói học | UNKNOWN (auto) | `src/features/student-commerce/screens/TrainingPlanRegistrationScreen.tsx:388` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag course-list; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn đăng ký/thương mại: người nhận là chính người dùng.

---

## S-PLAN-DETAIL — Chi tiết gói học

- **Component**: `TrainingPlanDetailScreen` — `src/features/training-plan/screens/TrainingPlanDetailScreen.tsx`
- **Route file**: `src/app/(app)/admin/training-plans/[trainingPlanId]/index.tsx` · route `/admin/training-plans/[trainingPlanId]` · params: —
- **Navigator**: Stack lồng: (app)/training-plans [_layout guard] · loại: Stack · cha: NAV-ROOT
- **Mục đích nghiệp vụ** (VERIFIED): Chi tiết gói học (training plan): giá, số buổi, add-on
- **Business Context**: Chi tiết gói học (TrainingPlan): giá, thời hạn, số buổi, add-on, trạng thái. Phạm vi: GÓI.
- **Entity chính**: TrainingPlan · liên quan: Course, TrainingPlanAddon, StudentEnrollment
- **Nguồn → màn này**: — · **màn này → đích**: S-COURSE-LIST, S-PLAN-ADDONS, S-COURSE-REGISTER-ME
- **Guard**: route=—; layout=TRAINING_PLAN_READ; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `trainingPlanId` | string | Route param | Có | Không | CÓ — TRAINING_PLAN | `src/app/(app)/admin/training-plans/[trainingPlanId]/index.tsx` | VERIFIED |
| `course.courseId` | string | API | Cần API | Không | Gián tiếp | `src/features/training-plan/api/training-plan.dto.ts:15` | VERIFIED |

**Data & API**: vào màn: GET training plan; hành động: update/delete; DTO: TrainingPlanResponse; cần truy vấn thêm: —

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-PLAN-DETAIL-1 | Chỉnh sửa | FloatingActionBar | `TrainingPlanDetailScreen.tsx:95-100` | Layout guard TRAINING_PLAN_READ | Sheet sửa |
| A-PLAN-DETAIL-2 | Đăng ký | FloatingActionBar | `TrainingPlanDetailScreen.tsx:101-110` | Luôn hiện | /account/course-registration?trainingPlanId |
| A-PLAN-DETAIL-3 | Xóa gói học | FloatingActionBar (icon) | `TrainingPlanDetailScreen.tsx:111-125` | Luôn hiện | Dialog |

**Authorization Context**: truy cập: Layout admin/training-plans guard TRAINING_PLAN_READ; theo hành động: Sửa/xóa không thấy gate quyền; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P2 70/100 · REQUIRES_VERIFICATION: Báo thay đổi giá/quyền lợi của gói. Người tạo: Quản lý. Người nhận: Học viên đang theo gói (BE resolve, cần xác minh định nghĩa "đang theo"). Target: TRAINING_PLAN. Entry: Nút icon trong FloatingActionBar. API: TRAINING_PLAN có trong resolver (AnnouncementTargetResolver.java:171). Data gap: —. Security gap: SEND_TENANT. Người nhận điều hướng được: —. Rủi ro: Hiểu nhầm Gói (Package/TrainingPlan) với Khóa. Không nên tạo khi: —.

---

## S-PLAN-ADDONS — Cấu hình add-on gói học

- **Component**: `TrainingPlanConfigurationScreen` — `src/features/training-plan/screens/TrainingPlanConfigurationScreen.tsx`
- **Route file**: `src/app/(app)/admin/training-plans/[trainingPlanId]/addons.tsx` · route `/admin/training-plans/[trainingPlanId]/addons` · params: —
- **Navigator**: Stack lồng: (app)/training-plans [_layout guard] · loại: Stack · cha: S-PLAN-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Quản lý add-on
- **Business Context**: Quản lý add-on. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Khóa học, gói học & đăng ký.
- **Entity chính**: Course, CourseSchedule, TrainingPlan
- **Nguồn → màn này**: S-PLAN-DETAIL · **màn này → đích**: —
- **Guard**: route=—; layout=TRAINING_PLAN_READ; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=TRAINING_PLAN_ADDON_CREATE, TRAINING_PLAN_ADDON_UPDATE, TRAINING_PLAN_ADDON_DELETE
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-PLAN-ADDONS-1 | Xóa | UNKNOWN (auto) | `src/features/training-plan/screens/TrainingPlanConfigurationScreen.tsx:128` | UNKNOWN | UNKNOWN |
| A-PLAN-ADDONS-2 | Xóa add-on | UNKNOWN (auto) | `src/features/training-plan/screens/TrainingPlanConfigurationScreen.tsx:129` | UNKNOWN | UNKNOWN |
| A-PLAN-ADDONS-3 | Lưu add-on | UNKNOWN (auto) | `src/features/training-plan/screens/TrainingPlanConfigurationScreen.tsx:139` | UNKNOWN | UNKNOWN |
| A-PLAN-ADDONS-4 | Thêm add-on | UNKNOWN (auto) | `src/features/training-plan/screens/TrainingPlanConfigurationScreen.tsx:161` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Layout guard TRAINING_PLAN_READ; theo hành động: TRAINING_PLAN_ADDON_CREATE, TRAINING_PLAN_ADDON_UPDATE, TRAINING_PLAN_ADDON_DELETE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Cấu hình gói; ít nhu cầu gửi.

---

## S-ENROLL-STUDENT-DETAIL — Chi tiết ghi danh của học viên

- **Component**: `CourseDetailScreen` — `src/features/course/screens/CourseDetailScreen.tsx`
- **Route file**: `src/app/(app)/students/[studentCode]/courses/[enrollmentId]/index.tsx` · route `/students/[studentCode]/courses/[enrollmentId]` · params: `studentCode`, `enrollmentId`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-ENROLL-STUDENT-COURSES
- **Mục đích nghiệp vụ** (INFERRED): CourseDetailScreen context=admin-student
- **Business Context**: CourseDetailScreen context=admin-student. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Khóa học, gói học & đăng ký.
- **Entity chính**: Course, CourseSchedule, TrainingPlan
- **Nguồn → màn này**: S-ENROLL-MYCOURSES · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=student-list; roleString=—; permission hành động (file-level, INFERRED)=STUDENT_ENROLLMENT_DELETE
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `studentCode` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/students/[studentCode]/courses/[enrollmentId]/index.tsx` | VERIFIED |
| `enrollmentId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/students/[studentCode]/courses/[enrollmentId]/index.tsx` | VERIFIED |

**Data & API**: vào màn: useCancelStudentEnrollmentMutation; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ENROLL-STUDENT-DETAIL-1 | Thu hồi đăng ký | UNKNOWN (auto) | `src/features/course/screens/CourseDetailScreen.tsx:120` | UNKNOWN | UNKNOWN |
| A-ENROLL-STUDENT-DETAIL-2 | Xác nhận thu hồi | UNKNOWN (auto) | `src/features/course/screens/CourseDetailScreen.tsx:189` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag student-list; theo hành động: STUDENT_ENROLLMENT_DELETE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P3 55/100 · REQUIRES_VERIFICATION: Nhắc trong chi tiết ghi danh. Người tạo: Quản lý. Người nhận: Học viên. Target: PERSON. Entry: Menu ba chấm. API: PERSON hợp lệ. Data gap: Route fallback studentCode "VQ_00123"/enrollmentId "basic-current" (không dùng làm target). Security gap: —. Người nhận điều hướng được: . Rủi ro: —. Không nên tạo khi: —.

---

## S-COURSE-REGISTER-STUDENT — Đăng ký gói cho học viên

- **Component**: `TrainingPlanRegistrationScreen` — `src/features/student-commerce/screens/TrainingPlanRegistrationScreen.tsx`
- **Route file**: `src/app/(app)/students/[studentCode]/course-registration/index.tsx` · route `/students/[studentCode]/course-registration` · params: `studentCode`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-PERSON-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Nhân sự đăng ký gói học giúp học viên
- **Business Context**: Nhân sự đăng ký gói học giúp học viên. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Khóa học, gói học & đăng ký.
- **Entity chính**: Course, CourseSchedule, TrainingPlan
- **Nguồn → màn này**: S-ENROLL-MYCOURSES, S-COURSE-LIST · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=student-list; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `studentCode` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/students/[studentCode]/course-registration/index.tsx` | VERIFIED |

**Data & API**: vào màn: useRegistrationStudentSearch; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-COURSE-REGISTER-STUDENT-1 | Thanh toán gói học | UNKNOWN (auto) | `src/features/student-commerce/screens/TrainingPlanRegistrationScreen.tsx:388` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag student-list; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn đăng ký/thương mại: người nhận là chính người dùng.

---

## S-COURSE-LIST — Danh sách khóa học

- **Component**: `CourseCatalogScreen` — `src/features/course/screens/CourseScreen.tsx`
- **Route file**: `src/app/(app)/courses/index.tsx` · route `/courses` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-HOME-ACTIVITIES
- **Mục đích nghiệp vụ** (INFERRED): Catalog khóa học (CRUD nếu có quyền; chế độ mine/explore nếu chỉ đọc)
- **Business Context**: Catalog khóa học (CRUD nếu có quyền; chế độ mine/explore nếu chỉ đọc). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Khóa học, gói học & đăng ký.
- **Entity chính**: Course, CourseSchedule, TrainingPlan
- **Nguồn → màn này**: S-HOME-ACTIVITIES, S-PLAN-DETAIL · **màn này → đích**: S-COURSE-DETAIL, S-COURSE-REGISTER-STUDENT, S-ENROLL-MYCOURSE-DETAIL
- **Guard**: route=—; layout=—; featureFlag=course-list; roleString=—; permission hành động (file-level, INFERRED)=COURSE_CREATE, COURSE_UPDATE, COURSE_DELETE
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: useAuthSession; usePersonCoursePurchaseHistory; useShortListPrefetch; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-COURSE-LIST-1 | Khóa học của tôi | UNKNOWN (auto) | `src/features/course/screens/CourseScreen.tsx:54` | UNKNOWN | UNKNOWN |
| A-COURSE-LIST-2 | Khám phá | UNKNOWN (auto) | `src/features/course/screens/CourseScreen.tsx:55` | UNKNOWN | UNKNOWN |
| A-COURSE-LIST-3 | Trạng thái khóa học | UNKNOWN (auto) | `src/features/course/screens/CourseScreen.tsx:168` | UNKNOWN | UNKNOWN |
| A-COURSE-LIST-4 | Thử tải lại dữ liệu | UNKNOWN (auto) | `src/features/course/screens/CourseScreen.tsx:229` | UNKNOWN | UNKNOWN |
| A-COURSE-LIST-5 | Đăng ký gói học | UNKNOWN (auto) | `src/features/course/screens/CourseScreen.tsx:276` | UNKNOWN | UNKNOWN |
| A-COURSE-LIST-6 | Lọc danh sách khóa học | UNKNOWN (auto) | `src/features/course/screens/CourseScreen.tsx:471` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag course-list; theo hành động: COURSE_CREATE, COURSE_UPDATE, COURSE_DELETE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P3 44/100 · REQUIRES_VERIFICATION: Gửi chung cho nhiều khóa. Người tạo: Quản lý. Người nhận: Học viên các khóa đã chọn. Target: COURSE (nhiều). Entry: Bulk action (chưa có multi-select). API: BE sẵn sàng. Data gap: Không có multi-select. Security gap: SEND_TENANT. Người nhận điều hướng được: . Rủi ro: Học viên học nhiều khóa nhận trùng (BE khử trùng theo tài khoản). Không nên tạo khi: Ưu tiên gửi từ chi tiết khóa.

---

## S-COURSE-DETAIL — Chi tiết khóa học (quản trị)

- **Component**: `AdminCourseDetailScreen` — `src/features/course/screens/AdminCourseDetailScreen.tsx`
- **Route file**: `src/app/(app)/courses/[courseId]/index.tsx` · route `/courses/[courseId]` · params: `courseId`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-COURSE-LIST
- **Mục đích nghiệp vụ** (VERIFIED): Khóa: lịch, HLV, trợ giảng, học viên, gói; sửa/xóa
- **Business Context**: Hồ sơ khóa học dưới góc quản trị: lịch học (CourseSchedule), HLV, trợ giảng, học viên, gói học. Phạm vi: KHÓA (tập các CourseSchedule).
- **Entity chính**: Course · liên quan: CourseSchedule, ClassSchedule, Branch, TrainingPlan, CourseStaffAssignment, StudentEnrollment
- **Nguồn → màn này**: S-COURSE-LIST, X-PUSH-TAP · **màn này → đích**: S-COURSE-PLANS, S-COURSE-ROSTER, S-COURSE-SCHEDULE-EDIT
- **Guard**: route=—; layout=—; featureFlag=course-list; roleString=—; permission hành động (file-level, INFERRED)=COURSE_UPDATE, COURSE_STAFF_ASSIGNMENT_READ, COURSE_STAFF_ASSIGNMENT_CREATE, COURSE_STAFF_ASSIGNMENT_UPDATE, COURSE_STAFF_ASSIGNMENT_DELETE
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `courseId` | string (UUID) | Route param (có fallback "basic" nếu thiếu) | Có sẵn | Có (fallback) | CÓ — COURSE/COURSE_SCHEDULE | `src/app/(app)/courses/[courseId]/index.tsx:7-12; AdminCourseDetailScreen.tsx:34` | VERIFIED |
| `courseSchedules[].courseScheduleId` | string (UUID) | API CourseResponse.courseSchedules | Cần API | Không | CÓ — COURSE_SCHEDULE (target hợp lệ cho HLV phân công) | `src/features/course/api/course.dto.ts:10-22,78` | VERIFIED |
| `classSchedule.branch.branchId` | number | API (lồng trong courseSchedules) | Cần API | Không | Gián tiếp | `src/features/class-schedule/api/class-schedule.dto.ts:36-43` | VERIFIED |
| `staffAssignments[].staffPerson.personId` | string | API | Cần API | Không | Dùng để biết HLV (không đủ để bảo mật) | `src/features/course/api/course.dto.ts:24-28` | VERIFIED |
| `capacity/currentStudentCount` | number | API | Cần API | Không | Chỉ để hiển thị ước lượng (không tin cho recipientCount) | `src/features/course/api/course.dto.ts:80-82` | VERIFIED |

**Data & API**: vào màn: GET course detail (useCourseDetail → course/queries); hành động: useDeleteCourse; useUpdateCourseSchedule; useDeleteCourseSchedule; CourseEditSheet → update course; DTO: CourseResponse; cần truy vấn thêm: Học viên đang học

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-COURSE-DETAIL-1 | Chỉnh sửa | FloatingActionBar (CourseActionButtons) | `AdminCourseDetailScreen.tsx:206-209` | Không thấy gate quyền trong component (canUpdateCourse chỉ dùng cho thao tác lịch, dòng 48) | Mở CourseEditSheet |
| A-COURSE-DETAIL-2 | Gói học | FloatingActionBar | `AdminCourseDetailScreen.tsx:210-218` | Chỉ cần course đã tải | /courses/{id}/packages |
| A-COURSE-DETAIL-3 | Xóa khóa học | FloatingActionBar (icon) | `AdminCourseDetailScreen.tsx:219` | Không thấy gate quyền | ConfirmationDialog xóa |
| A-COURSE-DETAIL-4 | Mở HLV/Trợ giảng/Học viên | Card trong CourseDetailContent | `AdminCourseDetailScreen.tsx:235-243` | COURSE_STAFF_ASSIGNMENT_* (dòng 49-52) | /courses/{id}/members/{kind} |
| A-COURSE-DETAIL-5 | Mở lịch / sửa lịch / bật tắt / xóa lịch | Card lịch | `AdminCourseDetailScreen.tsx:244-265` | canOpenScheduleEditor/canUpdateCourse | edit route / mutate |

**Authorization Context**: truy cập: Route /courses/[courseId] KHÔNG bọc RequirePermission; feature flag course-list (featureRoutes.ts:6); theo hành động: Xóa/Sửa khóa học không thấy gate FE → BACKEND_VERIFICATION_REQUIRED; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P1 84/100 · REQUIRES_VERIFICATION: Quản lý báo kế hoạch kiểm tra cuối khóa; báo lịch/nội quy khóa. Người tạo: Quản lý; HLV chính (chỉ qua COURSE_SCHEDULE được phân công). Người nhận: Học viên/phụ huynh đang học khóa; HLV/trợ giảng khi audience STAFF (chỉ SEND_TENANT). Target: COURSE (cần SEND_TENANT) hoặc COURSE_SCHEDULE (ASSIGNED). Entry: Nút icon trong FloatingActionBar (cùng hàng Sửa / Gói học / Xóa, AdminCourseDetailScreen.tsx:206-222). API: BE: COURSE hợp lệ cho SEND_TENANT; ASSIGNED chỉ COURSE_SCHEDULE/CLASS_SESSION/PERSON (AnnouncementAccessPolicy.java:30-31). Data gap: Khái niệm "kiểm tra cuối khóa" không có entity (BeltExam là entity gần nhất, không gắn Course). Security gap: Route courses/[courseId] không có RequirePermission (src/app/(app)/courses/[courseId]/index.tsx); FloatingActionBar sửa/xóa không gate theo quyền ở component → BACKEND_VERIFICATION_REQUIRED. Người nhận điều hướng được: Có: /courses/{courseId} (registry case COURSE). Rủi ro: Nhầm Course với CourseSchedule: gửi cả khóa thay vì một lịch. Không nên tạo khi: Khóa INACTIVE/đã kết thúc.

---

## S-COURSE-ROSTER — Danh sách thành viên khóa học

- **Component**: `CourseMemberRosterScreen` — `src/features/course-member-roster/screens/CourseMemberRosterScreen.tsx`
- **Route file**: `src/app/(app)/courses/[courseId]/members/[memberKind]/index.tsx` · route `/courses/[courseId]/members/[memberKind]` · params: `courseId`, `memberKind`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-COURSE-DETAIL
- **Mục đích nghiệp vụ** (VERIFIED): memberKind = coaches|teaching-assistants|students
- **Business Context**: Danh sách thành viên theo loại (HLV/trợ giảng/học viên) của một khóa; cho phép thêm nhân sự (COURSE_STAFF_ASSIGNMENT_CREATE). Phạm vi: nhóm người của khóa.
- **Entity chính**: Person, CourseStaffAssignment, StudentEnrollment · liên quan: Course
- **Nguồn → màn này**: S-COURSE-DETAIL · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=course-list; roleString=—; permission hành động (file-level, INFERRED)=COURSE_STAFF_ASSIGNMENT_CREATE
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `courseId` | string | Route param | Có sẵn | Không | Có | `src/app/(app)/courses/[courseId]/members/[memberKind]/index.tsx:9-14` | VERIFIED |
| `memberKind` | coaches\|teaching-assistants\|students | Route param (isCourseMemberKind) | Có | Không | Xác định audience STAFF hay STUDENT | `cùng file` | VERIFIED |
| `personId từng dòng` | string | API roster | Cần API (phân trang) | Không | CÓ — PERSON | `src/features/course-member-roster/screens/CourseMemberRosterScreen.tsx` | VERIFIED |

**Data & API**: vào màn: roster queries (useShortListPrefetch, useCourseDetail); hành động: thêm nhân sự (staff assignment); DTO: UNKNOWN; cần truy vấn thêm: Chế độ chọn nhiều chưa có

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-COURSE-ROSTER-1 | Thêm nhân sự | Sheet | `CourseMemberRosterScreen.tsx:112,115` | COURSE_STAFF_ASSIGNMENT_CREATE | Sheet chọn nhân sự |

**Authorization Context**: truy cập: Redirect /courses nếu memberKind sai; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P2 70/100 · REQUIRES_VERIFICATION: Bulk: gửi cho nhóm học viên cụ thể của khóa. Người tạo: Quản lý/HLV. Người nhận: Thành viên đã chọn (học viên hoặc HLV/trợ giảng theo memberKind). Target: PERSON (chọn nhiều, tối đa 50 target). Entry: Bulk Action sau khi chọn nhiều (CHƯA có chế độ chọn nhiều). API: PERSON hợp lệ; maxTargets=50 (BE guide). Data gap: Chưa có multi-select; danh sách phân trang. Security gap: Với staff cần SEND_TENANT. Người nhận điều hướng được: —. Rủi ro: Chọn nhầm khi danh sách phân trang. Không nên tạo khi: Vượt 50 người → dùng target COURSE.

---

## S-COURSE-PLANS — Gói học của khóa

- **Component**: `null` — `UNKNOWN`
- **Route file**: `src/app/(app)/courses/[courseId]/packages/index.tsx` · route `/courses/[courseId]/packages` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-COURSE-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Danh sách training plan theo khóa
- **Business Context**: Danh sách training plan theo khóa. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Khóa học, gói học & đăng ký.
- **Entity chính**: Course, CourseSchedule, TrainingPlan
- **Nguồn → màn này**: S-COURSE-DETAIL · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=course-list; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: FeatureFlag course-list; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P3 53/100 · REQUIRES_VERIFICATION: Từ danh sách gói. Người tạo: Quản lý. Người nhận: Học viên theo gói. Target: TRAINING_PLAN. Entry: Menu ba chấm trên card gói. API: BE sẵn sàng. Data gap: —. Security gap: —. Người nhận điều hướng được: . Rủi ro: —. Không nên tạo khi: —.

---

## S-COURSE-REGISTER — Đăng ký khóa học

- **Component**: `TrainingPlanRegistrationScreen` — `src/features/student-commerce/screens/TrainingPlanRegistrationScreen.tsx`
- **Route file**: `src/app/(app)/courses/[courseId]/register/index.tsx` · route `/courses/[courseId]/register` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-COURSE-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Đăng ký gói thuộc khóa
- **Business Context**: Đăng ký gói thuộc khóa. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Khóa học, gói học & đăng ký.
- **Entity chính**: Course, CourseSchedule, TrainingPlan
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=course-list; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: useRegistrationStudentSearch; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-COURSE-REGISTER-1 | Thanh toán gói học | UNKNOWN (auto) | `src/features/student-commerce/screens/TrainingPlanRegistrationScreen.tsx:388` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag course-list; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn đăng ký/thương mại: người nhận là chính người dùng.

---

## S-COURSE-SCHEDULES — Lịch học của khóa

- **Component**: `CourseScheduleListScreen` — `src/features/course/screens/CourseScheduleListScreen.tsx`
- **Route file**: `src/app/(app)/courses/[courseId]/schedules/index.tsx` · route `/courses/[courseId]/schedules` · params: `courseId`, `sessionType`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-COURSE-DETAIL
- **Mục đích nghiệp vụ** (VERIFIED): Danh sách CourseSchedule (REQUIRED/STANDARD)
- **Business Context**: Danh sách CourseSchedule của một khóa, lọc theo sessionType REQUIRED/STANDARD. Phạm vi: LỊCH KHÓA (course × khung giờ).
- **Entity chính**: CourseSchedule · liên quan: Course, ClassSchedule, CourseStaffAssignment
- **Nguồn → màn này**: S-COURSE-SCHEDULE-EDIT, X-PUSH-TAP · **màn này → đích**: S-COURSE-SCHEDULE-EDIT
- **Guard**: route=—; layout=—; featureFlag=course-list; roleString=—; permission hành động (file-level, INFERRED)=COURSE_UPDATE, COURSE_STAFF_ASSIGNMENT_READ, COURSE_STAFF_ASSIGNMENT_CREATE, COURSE_STAFF_ASSIGNMENT_UPDATE, COURSE_STAFF_ASSIGNMENT_DELETE
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `courseId` | string | Route param | Có sẵn | Không | Có | `src/app/(app)/courses/[courseId]/schedules/index.tsx:6-12` | VERIFIED |
| `sessionType` | REQUIRED\|STANDARD | Query param | Có | Có | Không | `cùng file` | VERIFIED |
| `courseScheduleId` | string | API | Cần API | Không | CÓ — COURSE_SCHEDULE | `src/features/course/api/course.dto.ts:13` | VERIFIED |

**Data & API**: vào màn: GET course detail (schedules); hành động: —; DTO: CourseScheduleView; cần truy vấn thêm: —

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-COURSE-SCHEDULES-1 | Mở sửa lịch | Card | `CourseScheduleListScreen.tsx` | COURSE_UPDATE / COURSE_STAFF_ASSIGNMENT_* | /courses/{id}/schedules/{sid}/edit |

**Authorization Context**: truy cập: Feature flag course-list; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P2 75/100 · REQUIRES_VERIFICATION: Báo thay đổi riêng một lịch học (REQUIRED/STANDARD). Người tạo: HLV được phân công; quản lý. Người nhận: Học viên/phụ huynh của lịch (CourseSchedule) đã chọn. Target: COURSE_SCHEDULE. Entry: Menu ba chấm trên card lịch (CourseScheduleListScreen) hoặc bottom sheet hành động. API: BE sẵn sàng; trùng COURSE_SCHEDULE trong ASSIGNED. Data gap: —. Security gap: Chỉ lịch HLV đang phân công ACTIVE. Người nhận điều hướng được: /courses/{courseId}/schedules. Rủi ro: Gửi nhầm lịch cùng khóa. Không nên tạo khi: Lịch INACTIVE.

---

## S-COURSE-SCHEDULE-EDIT — Sửa lịch học của khóa

- **Component**: `CourseScheduleEditScreen` — `src/features/course/screens/CourseScheduleEditScreen.tsx`
- **Route file**: `src/app/(app)/courses/[courseId]/schedules/[courseScheduleId]/edit.tsx` · route `/courses/[courseId]/schedules/[courseScheduleId]/edit` · params: `courseId`, `courseScheduleId`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-COURSE-SCHEDULES
- **Mục đích nghiệp vụ** (INFERRED): Sửa CourseSchedule + phân công HLV
- **Business Context**: Sửa CourseSchedule + phân công HLV. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Khóa học, gói học & đăng ký.
- **Entity chính**: Course, CourseSchedule, TrainingPlan
- **Nguồn → màn này**: S-COURSE-DETAIL, S-COURSE-SCHEDULES · **màn này → đích**: S-COURSE-SCHEDULES
- **Guard**: route=—; layout=—; featureFlag=course-list; roleString=—; permission hành động (file-level, INFERRED)=COURSE_UPDATE, COURSE_STAFF_ASSIGNMENT_READ, COURSE_STAFF_ASSIGNMENT_CREATE, COURSE_STAFF_ASSIGNMENT_UPDATE, COURSE_STAFF_ASSIGNMENT_DELETE
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `courseId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/courses/[courseId]/schedules/[courseScheduleId]/edit.tsx` | VERIFIED |
| `courseScheduleId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/courses/[courseId]/schedules/[courseScheduleId]/edit.tsx` | VERIFIED |

**Data & API**: vào màn: useCourseDetail; useUpdateCourseSchedule; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-COURSE-SCHEDULE-EDIT-1 | Thông tin lịch | UNKNOWN (auto) | `src/features/course/screens/CourseScheduleEditScreen.tsx:144` | UNKNOWN | UNKNOWN |
| A-COURSE-SCHEDULE-EDIT-2 | Nhân sự phụ trách | UNKNOWN (auto) | `src/features/course/screens/CourseScheduleEditScreen.tsx:147` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag course-list; theo hành động: COURSE_UPDATE, COURSE_STAFF_ASSIGNMENT_READ, COURSE_STAFF_ASSIGNMENT_CREATE, COURSE_STAFF_ASSIGNMENT_UPDATE, COURSE_STAFF_ASSIGNMENT_DELETE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn đăng ký/thương mại: người nhận là chính người dùng.

---

