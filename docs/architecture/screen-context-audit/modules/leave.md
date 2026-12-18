# Module M-LEAVE — Đơn xin nghỉ

Feature dirs: `src/features/leave-request`

Sơ đồ điều hướng: [leave-navigation.svg](leave-navigation.svg)

> Trạng thái thông tin: VERIFIED = đọc source có trích dẫn file:line; INFERRED = suy ra từ phân tích tĩnh; UNKNOWN = chưa xác định. Mọi đề xuất Notification là PROPOSED.

| Screen ID | Tên | Route | Priority Notification |
|---|---|---|---|
| S-LEAVE-NEW | Tạo đơn xin nghỉ | `/account/leave-requests/new` | NOT_RECOMMENDED (26) |
| S-LEAVE-DETAIL | Chi tiết đơn xin nghỉ | `/account/leave-requests/[leaveRequestId]` | NOT_RECOMMENDED (26) |
| S-LEAVE-REVIEW | Duyệt đơn xin nghỉ | `/admin/leave-requests` | NOT_RECOMMENDED (26) |

## S-LEAVE-NEW — Tạo đơn xin nghỉ

- **Component**: `StudentLeaveRequestScreen` — `src/features/leave-request/screens/StudentLeaveRequestScreen.tsx`
- **Route file**: `src/app/(app)/account/leave-requests/new.tsx` · route `/account/leave-requests/new` · params: `personId`, `classSessionId`, `courseName`, `sessionDate`, `startTime`, `endTime`, `locationName`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-ACCOUNT-DRAWER
- **Mục đích nghiệp vụ** (INFERRED): Học viên/phụ huynh xin nghỉ một buổi
- **Business Context**: Học viên/phụ huynh xin nghỉ một buổi. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Đơn xin nghỉ.
- **Entity chính**: LeaveRequest, ClassSession
- **Nguồn → màn này**: S-SCHED-TIMETABLE, S-SESSION-DETAIL, O-SESSION-SHEET · **màn này → đích**: S-LEAVE-DETAIL
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `personId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/account/leave-requests/new.tsx` | VERIFIED |
| `classSessionId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/account/leave-requests/new.tsx` | VERIFIED |
| `courseName` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/account/leave-requests/new.tsx` | VERIFIED |
| `sessionDate` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/account/leave-requests/new.tsx` | VERIFIED |
| `startTime` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/account/leave-requests/new.tsx` | VERIFIED |
| `endTime` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/account/leave-requests/new.tsx` | VERIFIED |
| `locationName` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/account/leave-requests/new.tsx` | VERIFIED |

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-LEAVE-NEW-1 | Gửi đơn xin nghỉ | UNKNOWN (auto) | `src/features/leave-request/screens/StudentLeaveRequestScreen.tsx:258` | UNKNOWN | UNKNOWN |
| A-LEAVE-NEW-2 | Chọn lịch tập bù | UNKNOWN (auto) | `src/features/leave-request/screens/StudentLeaveRequestScreen.tsx:346` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Đơn nghỉ đã có sự kiện hệ thống LEAVE_REQUEST_*; thông báo thủ công không phù hợp ngữ cảnh duyệt.

---

## S-LEAVE-DETAIL — Chi tiết đơn xin nghỉ

- **Component**: `LeaveRequestDetailScreen` — `src/features/leave-request/screens/LeaveRequestDetailScreen.tsx`
- **Route file**: `src/app/(app)/account/leave-requests/[leaveRequestId].tsx` · route `/account/leave-requests/[leaveRequestId]` · params: `leaveRequestId`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-ACCOUNT-DRAWER
- **Mục đích nghiệp vụ** (INFERRED): Xem/hủy/duyệt đơn
- **Business Context**: Xem/hủy/duyệt đơn. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Đơn xin nghỉ.
- **Entity chính**: LeaveRequest, ClassSession
- **Nguồn → màn này**: S-LEAVE-NEW, X-PUSH-TAP · **màn này → đích**: S-HOME-DASH
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `leaveRequestId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/account/leave-requests/[leaveRequestId].tsx` | VERIFIED |

**Data & API**: vào màn: useLeaveRequestDetail; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-LEAVE-DETAIL-1 | Đã được phê duyệt | UNKNOWN (auto) | `src/features/leave-request/screens/LeaveRequestDetailScreen.tsx:92` | UNKNOWN | UNKNOWN |
| A-LEAVE-DETAIL-2 | Lịch tập đã được cập nhật | UNKNOWN (auto) | `src/features/leave-request/screens/LeaveRequestDetailScreen.tsx:94` | UNKNOWN | UNKNOWN |
| A-LEAVE-DETAIL-3 | Không được phê duyệt | UNKNOWN (auto) | `src/features/leave-request/screens/LeaveRequestDetailScreen.tsx:101` | UNKNOWN | UNKNOWN |
| A-LEAVE-DETAIL-4 | Lịch tập ban đầu vẫn giữ nguyên | UNKNOWN (auto) | `src/features/leave-request/screens/LeaveRequestDetailScreen.tsx:103` | UNKNOWN | UNKNOWN |
| A-LEAVE-DETAIL-5 | Đang chờ duyệt | UNKNOWN (auto) | `src/features/leave-request/screens/LeaveRequestDetailScreen.tsx:110` | UNKNOWN | UNKNOWN |
| A-LEAVE-DETAIL-6 | Quản lý sẽ tiếp nhận và xử lý | UNKNOWN (auto) | `src/features/leave-request/screens/LeaveRequestDetailScreen.tsx:112` | UNKNOWN | UNKNOWN |
| A-LEAVE-DETAIL-7 | Đã hủy | UNKNOWN (auto) | `src/features/leave-request/screens/LeaveRequestDetailScreen.tsx:118` | UNKNOWN | UNKNOWN |
| A-LEAVE-DETAIL-8 | Đơn xin nghỉ đã được hủy | UNKNOWN (auto) | `src/features/leave-request/screens/LeaveRequestDetailScreen.tsx:120` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Đơn nghỉ đã có sự kiện hệ thống LEAVE_REQUEST_*; thông báo thủ công không phù hợp ngữ cảnh duyệt.

---

## S-LEAVE-REVIEW — Duyệt đơn xin nghỉ

- **Component**: `AdminLeaveRequestsScreen` — `src/features/leave-request/screens/AdminLeaveRequestsScreen.tsx`
- **Route file**: `src/app/(app)/admin/leave-requests/index.tsx` · route `/admin/leave-requests` · params: —
- **Navigator**: Stack lồng: (app)/admin · loại: Stack · cha: S-HOME-ACTIVITIES
- **Mục đích nghiệp vụ** (INFERRED): Danh sách đơn cần duyệt
- **Business Context**: Danh sách đơn cần duyệt. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Đơn xin nghỉ.
- **Entity chính**: LeaveRequest, ClassSession
- **Nguồn → màn này**: S-HOME-ACTIVITIES · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=leave-request-review; roleString=SUPER_ADMIN|SYSTEM_ADMIN (dòng 45); permission hành động (file-level, INFERRED)=LEAVE_REQUEST_REVIEW
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: FeatureFlag leave-request-review; theo hành động: LEAVE_REQUEST_REVIEW; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Đơn nghỉ đã có sự kiện hệ thống LEAVE_REQUEST_*; thông báo thủ công không phù hợp ngữ cảnh duyệt.

---

