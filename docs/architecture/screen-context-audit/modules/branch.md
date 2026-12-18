# Module M-BRANCH — Cơ sở

Feature dirs: `src/features/branch`

Sơ đồ điều hướng: [branch-navigation.svg](branch-navigation.svg)

> Trạng thái thông tin: VERIFIED = đọc source có trích dẫn file:line; INFERRED = suy ra từ phân tích tĩnh; UNKNOWN = chưa xác định. Mọi đề xuất Notification là PROPOSED.

| Screen ID | Tên | Route | Priority Notification |
|---|---|---|---|
| S-BRANCH-LIST | Danh sách cơ sở | `/branches` | P3 (52) |
| S-BRANCH-DETAIL | Chi tiết cơ sở | `/branches/[branchId]` | P1 (90) |
| S-BRANCH-SCHEDULES | Khung giờ học của cơ sở | `/branches/[branchId]/class-schedules` | P2 (75) |

## S-BRANCH-LIST — Danh sách cơ sở

- **Component**: `BranchListScreen` — `src/features/branch/screens/BranchListScreen.tsx`
- **Route file**: `src/app/(app)/branches/index.tsx` · route `/branches` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-HOME-ACTIVITIES
- **Mục đích nghiệp vụ** (INFERRED): Danh sách cơ sở + thêm cơ sở
- **Business Context**: Danh sách cơ sở + thêm cơ sở. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Cơ sở.
- **Entity chính**: Branch, ClassSchedule
- **Nguồn → màn này**: S-HOME-ACTIVITIES, S-BRANCH-DETAIL · **màn này → đích**: S-BRANCH-DETAIL
- **Guard**: route=—; layout=—; featureFlag=branch-list; roleString=—; permission hành động (file-level, INFERRED)=BRANCH_CREATE
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-BRANCH-LIST-1 | Thêm cơ sở | UNKNOWN (auto) | `src/features/branch/screens/BranchListScreen.tsx:115` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag branch-list; theo hành động: BRANCH_CREATE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P3 52/100 · REQUIRES_VERIFICATION: Gửi chung nhiều cơ sở. Người tạo: Quản lý. Người nhận: Các cơ sở đã chọn. Target: BRANCH (nhiều). Entry: Bulk action (chưa có multi-select). API: BE sẵn sàng. Data gap: Không có multi-select. Security gap: —. Người nhận điều hướng được: . Rủi ro: —. Không nên tạo khi: Dùng entry ở chi tiết cơ sở.

---

## S-BRANCH-DETAIL — Chi tiết cơ sở

- **Component**: `BranchDetailScreen` — `src/features/branch/screens/BranchDetailScreen.tsx`
- **Route file**: `src/app/(app)/branches/[branchId]/index.tsx` · route `/branches/[branchId]` · params: `branchId`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-BRANCH-LIST
- **Mục đích nghiệp vụ** (VERIFIED): Thông tin cơ sở, trạng thái OPERATING/MAINTENANCE/CLOSED, đi tới khung giờ
- **Business Context**: Hồ sơ cơ sở/phòng tập: địa chỉ, hotline, trạng thái vận hành (Đang hoạt động/Đang bảo trì/Đã đóng cửa), khung giờ học, thiết bị (coming soon). Phạm vi: CƠ SỞ.
- **Entity chính**: Branch · liên quan: ClassSchedule, Course, Device
- **Nguồn → màn này**: S-BRANCH-LIST · **màn này → đích**: S-BRANCH-LIST, S-BRANCH-SCHEDULES
- **Guard**: route=—; layout=—; featureFlag=branch-list; roleString=—; permission hành động (file-level, INFERRED)=BRANCH_UPDATE, BRANCH_DELETE
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `branchId` | number (Long) | Route param, ép Number; redirect /branches nếu không phải số nguyên dương | Có sẵn | Không | CÓ — BRANCH (id số theo BE) | `src/app/(app)/branches/[branchId]/index.tsx:6-12; BranchDetailScreen.tsx:43-51` | VERIFIED |
| `branch.status` | OPERATING\|MAINTENANCE\|CLOSED | API BranchResponse.status | Cần API | Không | Dùng để gợi ý thông báo "tạm đóng" | `src/features/branch/constants/branch.constants.ts:21-29; branch.dto.ts:17-23` | VERIFIED |
| `branch.name` | string | API | Cần API | Không | Hiển thị tên (BE tự lấy tên từ DB) | `src/features/branch/api/branch.dto.ts:15-23` | VERIFIED |

**Data & API**: vào màn: GET branch (useBranch); GET class schedules by branch (useBranchClassSchedules); hành động: useUpdateBranch; useDeleteBranch; DTO: BranchResponse; cần truy vấn thêm: Số học viên/lớp thuộc cơ sở

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-BRANCH-DETAIL-1 | Chỉnh sửa | FloatingActionBar | `BranchDetailScreen.tsx:131-140` | BRANCH_UPDATE | Mở sheet sửa |
| A-BRANCH-DETAIL-2 | Xóa cơ sở | FloatingActionBar (icon) | `BranchDetailScreen.tsx:141-160` | BRANCH_DELETE | Dialog xác nhận |
| A-BRANCH-DETAIL-3 | Khung giờ học | Card dòng điều hướng | `BranchDetailScreen.tsx:264-270` | Luôn hiện | /branches/{id}/class-schedules?branchName= |
| A-BRANCH-DETAIL-4 | Thiết bị | Card dòng | `BranchDetailScreen.tsx:275` | Luôn hiện | showComingSoon |

**Authorization Context**: truy cập: Feature flag branch-list; không RequirePermission ở route; theo hành động: Sửa/Xóa gate theo BRANCH_UPDATE/BRANCH_DELETE; backend: BACKEND_VERIFICATION_REQUIRED (quyền gửi theo BRANCH: chỉ SEND_TENANT)

**Notification (PROPOSED)** — P1 90/100 · REQUIRES_VERIFICATION: Quản lý báo tạm đóng phòng tập (status MAINTENANCE/CLOSED). Người tạo: Quản lý (SEND_TENANT). Người nhận: Học viên/phụ huynh của các lớp tại cơ sở (BE resolve — cần xác minh), STAFF nếu cần. Target: BRANCH (id kiểu số/Long). Entry: Nút icon trong FloatingActionBar cạnh Chỉnh sửa/Xóa (BranchDetailScreen.tsx:130-150); gợi ý nhắc gửi thông báo ngay sau khi đổi trạng thái sang MAINTENANCE/CLOSED trong sheet sửa. API: BE: BRANCH hợp lệ, id kiểu số (BE guide §4.1). Data gap: FE dùng branchId:number (BranchResponse), khớp BE; chưa có số học viên theo cơ sở. Security gap: Chỉ SEND_TENANT; BRANCH không nằm trong ASSIGNED. Người nhận điều hướng được: Registry chưa có referenceType BRANCH. Rủi ro: Gửi cả tenant thay vì một cơ sở. Không nên tạo khi: —.

---

## S-BRANCH-SCHEDULES — Khung giờ học của cơ sở

- **Component**: `BranchClassScheduleListScreen` — `src/features/class-schedule/screens/BranchClassScheduleListScreen.tsx`
- **Route file**: `src/app/(app)/branches/[branchId]/class-schedules/index.tsx` · route `/branches/[branchId]/class-schedules` · params: `branchId`, `branchName`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-BRANCH-DETAIL
- **Mục đích nghiệp vụ** (VERIFIED): CRUD ClassSchedule (khung giờ định kỳ) theo cơ sở
- **Business Context**: Danh sách khung giờ học định kỳ (ClassSchedule: thứ, giờ, địa điểm, trạng thái) của một cơ sở. Phạm vi: KHUNG GIỜ.
- **Entity chính**: ClassSchedule · liên quan: Branch, CourseSchedule
- **Nguồn → màn này**: S-BRANCH-DETAIL · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=branch-list; roleString=—; permission hành động (file-level, INFERRED)=CLASS_SCHEDULE_CREATE, CLASS_SCHEDULE_UPDATE, CLASS_SCHEDULE_DELETE
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `branchId` | number | Route param | Có sẵn | Không | Có | `src/app/(app)/branches/[branchId]/class-schedules/index.tsx:5-13` | VERIFIED |
| `scheduleId` | string (UUID) | API ClassScheduleResponse.scheduleId | Cần API | Không | CÓ — CLASS_SCHEDULE | `src/features/class-schedule/api/class-schedule.dto.ts:37` | VERIFIED |

**Data & API**: vào màn: GET class schedules by branch; hành động: create/update/delete ClassSchedule; DTO: ClassScheduleResponse; cần truy vấn thêm: —

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-BRANCH-SCHEDULES-1 | Thêm khung giờ học | Header/Empty state + sheet | `BranchClassScheduleListScreen.tsx:184,212` | CLASS_SCHEDULE_CREATE | Sheet tạo |
| A-BRANCH-SCHEDULES-2 | Sửa khung giờ | Chạm card | `BranchClassScheduleListScreen.tsx:141` | CLASS_SCHEDULE_UPDATE | Sheet sửa |
| A-BRANCH-SCHEDULES-3 | Xóa khung giờ | Dialog | `BranchClassScheduleListScreen.tsx:253` | CLASS_SCHEDULE_DELETE | Xác nhận |

**Authorization Context**: truy cập: Feature flag branch-list; theo hành động: CLASS_SCHEDULE_*; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P2 75/100 · REQUIRES_VERIFICATION: Báo đổi/hủy khung giờ định kỳ. Người tạo: Quản lý. Người nhận: Học viên thuộc khung giờ (BE resolve). Target: CLASS_SCHEDULE. Entry: Menu ba chấm/Context menu trên card khung giờ. API: CLASS_SCHEDULE có trong resolver (AnnouncementTargetResolver.java:171). Data gap: —. Security gap: SEND_TENANT. Người nhận điều hướng được: . Rủi ro: Nhầm ClassSchedule (khung giờ) với CourseSchedule (lịch khóa). Không nên tạo khi: —.

---

