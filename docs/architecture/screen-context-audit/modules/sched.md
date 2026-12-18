# Module M-SCHED — Lịch học, buổi tập & điểm danh

Feature dirs: `src/features/class-session`, `src/features/class-schedule`, `src/features/session-attendance`, `src/features/attendance-history`, `src/features/check-in`, `src/features/coach-timesheet`

Sơ đồ điều hướng: [sched-navigation.svg](sched-navigation.svg)

> Trạng thái thông tin: VERIFIED = đọc source có trích dẫn file:line; INFERRED = suy ra từ phân tích tĩnh; UNKNOWN = chưa xác định. Mọi đề xuất Notification là PROPOSED.

| Screen ID | Tên | Route | Priority Notification |
|---|---|---|---|
| S-SCHED-TIMETABLE | Thời khóa biểu | `/schedule` | P1 (98) |
| S-SCHED-CHECKIN | Quét mã / điểm danh khuôn mặt | `/check-in` | NOT_RECOMMENDED (26) |
| S-SESSION-DETAIL | Chi tiết buổi tập | `/class-sessions/[classSessionId]` | P1 (95) |
| S-SESSION-ATTEND | Điểm danh & đánh giá buổi tập | `/class-sessions/[classSessionId]/attendance` | P3 (56) |
| S-SESSION-SUPP | Điểm danh bổ sung (theo buổi) | `/class-sessions/[classSessionId]/supplement-attendance` | NOT_RECOMMENDED (26) |
| S-SESSION-SUPP-GLOBAL | Điểm danh bổ sung (không gắn buổi) | `/class-sessions/supplement-attendance` | NOT_RECOMMENDED (26) |
| S-SESSION-TRIAL | Học viên học thử của buổi | `/class-sessions/[classSessionId]/trial-students` | NOT_RECOMMENDED (26) |
| S-HIST-STUDENT | Lịch sử điểm danh học viên | `/history/student` | NOT_RECOMMENDED (26) |
| S-HIST-COACH | Lịch sử chấm công HLV | `/history/coach` | NOT_RECOMMENDED (26) |
| S-HIST-TRIAL | Lịch sử học thử | `/history/trial` | NOT_RECOMMENDED (26) |

## S-SCHED-TIMETABLE — Thời khóa biểu

- **Component**: `SessionScheduleScreen` — `src/features/class-session/screens/SessionScheduleScreen/SessionScheduleScreen.tsx`
- **Route file**: `src/app/(app)/(tabs)/schedule.tsx` · route `/schedule` · params: —
- **Navigator**: Tabs: (app)/(tabs) [AppTabsLayout] · loại: Tab · cha: NAV-TABS
- **Mục đích nghiệp vụ** (VERIFIED): Lịch buổi tập (cá nhân hoặc vận hành tùy quyền) + sheet chi tiết lịch
- **Business Context**: Thời khóa biểu theo ngày/tuần. Quản lý/HLV (có một trong OPERATIONAL_CALENDAR_PERMISSIONS) xem lịch vận hành; còn lại và phụ huynh xem lịch cá nhân /me/timetable (useClassSessionCalendarQuery.ts:22-50). Phạm vi: BUỔI trong khoảng ngày.
- **Entity chính**: ClassSession · liên quan: Course, Person(coach), LeaveRequest
- **Nguồn → màn này**: S-HOME-DASH, X-PUSH-TAP · **màn này → đích**: S-LEAVE-NEW, S-SESSION-ATTEND, S-SESSION-DETAIL, O-SESSION-SHEET
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `classSessionId` | string | ClassSessionCalendarResponse | Có sẵn trong danh sách | Không | CÓ — CLASS_SESSION | `src/features/class-session/api/class-session.dto.ts:62` | VERIFIED |
| `courseId / courseName` | string | ClassSessionCalendarResponse | Có sẵn | Không | Gián tiếp | `src/features/class-session/api/class-session.dto.ts:63-64` | VERIFIED |
| `primaryCoach` | PersonSimpleResponse | ClassSessionCalendarResponse | Có sẵn | Có | Không | `src/features/class-session/api/class-session.dto.ts:70` | VERIFIED |
| `participationStatus/leaveRequestId` | enum/string | ClassSessionCalendarResponse (lịch cá nhân) | Có sẵn | Có | Không | `src/features/class-session/api/class-session.dto.ts:58-61` | VERIFIED |
| `personId (viewer)` | string | Auth store | Có sẵn | Có | Không | `SessionScheduleScreen.tsx:41` | VERIFIED |

**Data & API**: vào màn: GET /class-sessions/calendar?fromDate&toDate (quản lý/HLV) hoặc GET /me/timetable (cá nhân) — classSessionApi.getCalendar; hành động: —; DTO: ClassSessionCalendarParams; cần truy vấn thêm: Học viên của buổi

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-SCHED-TIMETABLE-1 | Chạm thẻ buổi → mở SessionDetailSheet | SessionCalendarCard.onPress | `SessionScheduleScreen.tsx:121` | Mọi người dùng | Mở Bottom Sheet "Chi tiết lịch" |
| A-SCHED-TIMETABLE-2 | Xem chi tiết | Sheet footer FloatingActionBar | `SessionDetailSheet.tsx:70-80; SessionScheduleScreen.tsx:164-166` | Luôn hiện | Điều hướng /class-sessions/{id} |
| A-SCHED-TIMETABLE-3 | Đánh giá | Sheet footer | `SessionDetailSheet.tsx:82-96` | canEvaluate | Điều hướng attendance |
| A-SCHED-TIMETABLE-4 | Xin nghỉ phép | Sheet footer | `SessionDetailSheet.tsx:97-120` | canRequestLeave; chặn nếu EXCUSED/CANCELLED/MAKEUP (SessionScheduleScreen.tsx:141) | Điều hướng leave-requests/new |
| A-SCHED-TIMETABLE-5 | Gửi thông báo (Bullhorn) — STUB | Sheet footer (icon) | `SessionDetailSheet.tsx:122-137; SessionScheduleScreen.tsx:285-287` | Hiện cho MỌI vai trò (không gate); handler rỗng | Chưa làm gì |

**Authorization Context**: truy cập: Tab; APP_TABS.requiredPermissions=[] (appTabs.config.tsx); theo hành động: Nút notify không gate theo quyền hay capabilities; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P1 98/100 · REQUIRES_VERIFICATION: HLV báo học viên mang giày thể thao/dụng cụ; báo đổi giờ/địa điểm. Người tạo: HLV được phân công; quản lý (SEND_TENANT). Người nhận: Học viên (và phụ huynh) của buổi đã chọn. Target: CLASS_SESSION. Entry: Bottom Sheet SessionDetailSheet: nút Bullhorn "Gửi thông báo" ĐÃ CÓ (SessionDetailSheet.tsx:123-136) nhưng onNotify là stub rỗng (SessionScheduleScreen.tsx:285-287) và chưa gate quyền. API: BE: CLASS_SESSION là target hợp lệ cho ASSIGNED (AnnouncementAccessPolicy.java:30-31,112). Data gap: Sheet không có courseScheduleId/danh sách học viên; BE tự resolve. Security gap: Nút hiện cho mọi vai trò kể cả học viên/phụ huynh (không gate); cần gate theo capabilities + tính phân công ở BE. Người nhận điều hướng được: Người nhận mở /class-sessions/{id}: registry CLASS_SESSION đã hỗ trợ cho referenceType CLASS_SESSION (registry:35-39) nhưng ANNOUNCEMENT thì không. Rủi ro: Gửi nhầm buổi cùng khóa khác giờ; buổi bị hủy/đã qua. Không nên tạo khi: Buổi đã kết thúc/hủy (status) — BE phải quyết, FE chỉ cảnh báo.

---

## S-SCHED-CHECKIN — Quét mã / điểm danh khuôn mặt

- **Component**: `CheckInScreen` — `src/features/check-in/screens/CheckInScreen.tsx`
- **Route file**: `src/app/(app)/(tabs)/check-in.tsx` · route `/check-in` · params: —
- **Navigator**: Tabs: (app)/(tabs) [AppTabsLayout] · loại: Tab · cha: NAV-TABS
- **Mục đích nghiệp vụ** (INFERRED): Tab trung tâm: check-in khuôn mặt/QR
- **Business Context**: Tab trung tâm: check-in khuôn mặt/QR. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Lịch học, buổi tập & điểm danh.
- **Entity chính**: ClassSession, SessionAttendance
- **Nguồn → màn này**: S-SESSION-ATTEND, S-HOME-DASH · **màn này → đích**: S-HOME-DASH
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: useFaceCheckInSession; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-SCHED-CHECKIN-1 | Bật camera điểm danh | UNKNOWN (auto) | `src/features/check-in/screens/CheckInScreen.tsx:366` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn check-in: ngữ cảnh thao tác tức thời.

---

## S-SESSION-DETAIL — Chi tiết buổi tập

- **Component**: `ClassSessionDetailScreen` — `src/features/class-session/screens/ClassSessionDetailScreen.tsx`
- **Route file**: `src/app/(app)/class-sessions/[classSessionId].tsx` · route `/class-sessions/[classSessionId]` · params: `classSessionId`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-SCHED-TIMETABLE
- **Mục đích nghiệp vụ** (VERIFIED): Chi tiết buổi: khóa, giờ, HLV, tiến độ, sức chứa; đánh giá/xin nghỉ/xóa
- **Business Context**: Chi tiết một buổi tập cụ thể (ClassSession) của một khóa. Đối tượng chính: buổi tập; phụ: khóa học, HLV chính, tiến độ học, sức chứa. Phạm vi: BUỔI.
- **Entity chính**: ClassSession · liên quan: Course, CourseSchedule, Person(coach), SessionAttendance, LeaveRequest
- **Nguồn → màn này**: S-SCHED-TIMETABLE, O-SESSION-SHEET, X-PUSH-TAP · **màn này → đích**: S-SESSION-ATTEND, S-LEAVE-NEW
- **Guard**: route=CLASS_SESSION_READ; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=CLASS_SESSION_DELETE
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `classSessionId` | string (UUID) | Route param | Có sẵn | Có (optional) — màn hiển thị lỗi nếu thiếu | CÓ — target CLASS_SESSION | `src/app/(app)/class-sessions/[classSessionId].tsx:277-280; ClassSessionDetailScreen.tsx:61` | VERIFIED |
| `courseId` | string (UUID) | API GET /class-sessions/{id} → SessionResponse.course.courseId | Cần gọi API (đã gọi để hiển thị) | Không | Gián tiếp (target COURSE cần SEND_TENANT) | `src/features/class-session/api/class-session.dto.ts:21-23; course.dto.ts:76-77` | VERIFIED |
| `courseScheduleId` | string (UUID) | Không có trực tiếp: chỉ có course.courseSchedules[] (nhiều phần tử) | KHÔNG xác định được buổi thuộc lịch nào | N/A | CHƯA — thiếu liên kết buổi→courseSchedule — GAP: cần BE trả courseScheduleId trong SessionResponse hoặc để BE resolve từ classSessionId | `src/features/course/api/course.dto.ts:10-22,76-87` | INFERRED |
| `branchId` | number (Long) | Suy ra: course.courseSchedules[].classSchedule.branch.branchId | Cần suy ra; mơ hồ nếu khóa có nhiều lịch/cơ sở | Có thể | Có điều kiện | `src/features/class-schedule/api/class-schedule.dto.ts:36-43 (ClassScheduleResponse.branch)` | INFERRED |
| `primaryCoach.personId` | string (UUID) | API SessionResponse.primaryCoach (PersonSimpleResponse) | Cần API | Có (optional) | Không (chỉ để kiểm tra "là HLV của buổi" ở FE — không đủ cho bảo mật) | `src/features/class-session/api/class-session.dto.ts:32` | VERIFIED |
| `viewer personId` | string | Auth store selectCurrentPersonId | Có sẵn | Có | Không | `src/features/authentication/store/auth.store.ts:126-127; ClassSessionDetailScreen.tsx:65` | VERIFIED |
| `tenantId` | string | Auth store selectCurrentTenantId | Có sẵn | Có | KHÔNG gửi lên — BE suy ra qua RLS/tenant context | `src/features/authentication/store/auth.store.ts:125` | VERIFIED |
| `recipient student ids` | — | KHÔNG có trong SessionResponse (chỉ learningProgress đếm) | KHÔNG | N/A | Không — BE resolve | `src/features/class-session/api/class-session.dto.ts:33-41` | VERIFIED |

**Data & API**: vào màn: GET /class-sessions/{classSessionId} (classSessionApi.getDetail, class-session/api/classSessionApi.ts); hành động: DELETE /class-sessions/{id} (remove); POST /class-sessions/{id}/attendance-reopen (reopenAttendance — chưa thấy nút gọi ở màn này); DTO: SessionResponse; cần truy vấn thêm: Danh sách học viên của buổi, courseScheduleId

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-SESSION-DETAIL-1 | Đánh giá | FloatingActionBar | `ClassSessionDetailScreen.tsx:78-85` | access.canEvaluate = SESSION_ATTENDANCE_READ && SESSION_ATTENDANCE_UPDATE (domain/sessionDetailAccess.ts:3) | Điều hướng /class-sessions/{id}/attendance |
| A-SESSION-DETAIL-2 | Xin nghỉ phép | FloatingActionBar | `ClassSessionDetailScreen.tsx:86-114` | access.canRequestLeave = LEAVE_REQUEST_CREATE; disabled-style khi quá hạn | Điều hướng /account/leave-requests/new?... |
| A-SESSION-DETAIL-3 | Xóa buổi tập | FloatingActionBar (icon Trash) | `ClassSessionDetailScreen.tsx:115-127` | CLASS_SESSION_DELETE | DELETE rồi router.back() |

**Authorization Context**: truy cập: Route bọc RequirePermission CLASS_SESSION_READ ([classSessionId].tsx:281); theo hành động: Không có kiểm tra "HLV có được phân công buổi này" ở FE; backend: BACKEND_VERIFICATION_REQUIRED: quyền sửa/xóa/gửi theo phân công và tenant/branch isolation

**Notification (PROPOSED)** — P1 95/100 · REQUIRES_VERIFICATION: HLV báo mang giày thể thao; báo thay đổi nội dung buổi. Người tạo: HLV được phân công (primaryCoach) hoặc quản lý. Người nhận: Học viên + phụ huynh của buổi (BE resolve). Target: CLASS_SESSION. Entry: Nút trong FloatingActionBar của chi tiết buổi (icon Bullhorn, kiểu nút icon 44px như nút xóa ClassSessionDetailScreen.tsx:115-127). API: BE sẵn sàng với CLASS_SESSION. Data gap: SessionResponse không có courseScheduleId, danh sách học viên, trạng thái học viên; FE không đếm được người nhận. Security gap: Quyền xem (CLASS_SESSION_READ route guard) ≠ quyền gửi; cần capabilities + BE kiểm tra phân công. Người nhận điều hướng được: Có: /class-sessions/{id}. Rủi ro: Buổi hủy/hoãn: nên chặn hoặc cảnh báo. Không nên tạo khi: Khi capabilities không cho CLASS_SESSION; buổi đã xóa.

---

## S-SESSION-ATTEND — Điểm danh & đánh giá buổi tập

- **Component**: `SessionAttendanceScreen` — `src/features/session-attendance/screens/SessionAttendanceScreen.tsx`
- **Route file**: `src/app/(app)/class-sessions/[classSessionId]/attendance.tsx` · route `/class-sessions/[classSessionId]/attendance` · params: `classSessionId`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-SESSION-DETAIL
- **Mục đích nghiệp vụ** (VERIFIED): HLV điểm danh/đánh giá học viên trong buổi
- **Business Context**: HLV điểm danh và đánh giá từng học viên trong một buổi; mở quét khuôn mặt; thêm điểm danh bổ sung/học thử. Phạm vi: học viên TRONG buổi.
- **Entity chính**: SessionAttendance · liên quan: ClassSession, Person, TrialRegistration
- **Nguồn → màn này**: S-SCHED-TIMETABLE, S-SESSION-DETAIL, O-SESSION-SHEET · **màn này → đích**: S-SESSION-SUPP, S-SCHED-CHECKIN, S-SESSION-TRIAL
- **Guard**: route=SESSION_ATTENDANCE_READ; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=SESSION_ATTENDANCE_CREATE, SESSION_ATTENDANCE_UPDATE, TRIAL_REGISTRATION_READ
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `classSessionId` | string | Route param | Có | Có | Có | `src/app/(app)/class-sessions/[classSessionId]/attendance.tsx` | VERIFIED |
| `personId từng học viên` | string | API attendance list | Cần API | Không | CÓ — PERSON | `src/features/session-attendance/screens/SessionAttendanceScreen.tsx` | VERIFIED |

**Data & API**: vào màn: attendance list queries; useTrialRegistrationsQuery (có TRIAL_REGISTRATION_READ); hành động: upsert attendance; DTO: UNKNOWN; cần truy vấn thêm: —

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-SESSION-ATTEND-1 | Quét khuôn mặt | Header Action | `SessionAttendanceScreen.tsx:169-182` | Luôn hiện | /check-in?returnToClassSessionId |
| A-SESSION-ATTEND-2 | Điểm danh bổ sung | Nút | `SessionAttendanceScreen.tsx:161-166` | SESSION_ATTENDANCE_CREATE | /class-sessions/{id}/supplement-attendance |

**Authorization Context**: truy cập: RequirePermission SESSION_ATTENDANCE_READ; theo hành động: CREATE/UPDATE theo dòng 50-52; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P3 56/100 · REQUIRES_VERIFICATION: Nhắc học viên vắng/đến muộn (bulk sau khi chọn). Người tạo: HLV. Người nhận: Học viên đã chọn trong danh sách điểm danh. Target: PERSON (nhiều) hoặc CLASS_SESSION. Entry: Bulk action sau chọn nhiều học viên (CHƯA có chế độ chọn nhiều ở màn này). API: PERSON là target hợp lệ cho ASSIGNED nếu học viên thuộc lịch phân công (AnnouncementAccessPolicy.java:115). Data gap: Không có multi-select. Security gap: Trùng sự kiện hệ thống ATTENDANCE_* / STUDENT_CONSECUTIVE_ABSENCE. Người nhận điều hướng được: —. Rủi ro: Gửi trùng với thông báo hệ thống. Không nên tạo khi: Khi thông báo hệ thống đã phủ.

---

## S-SESSION-SUPP — Điểm danh bổ sung (theo buổi)

- **Component**: `SupplementSessionAttendanceScreen` — `src/features/session-attendance/screens/SupplementSessionAttendanceScreen.tsx`
- **Route file**: `src/app/(app)/class-sessions/[classSessionId]/supplement-attendance.tsx` · route `/class-sessions/[classSessionId]/supplement-attendance` · params: `classSessionId`, `leadId`, `leadName`, `participantKind`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-SESSION-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Thêm học viên/lead vào buổi
- **Business Context**: Thêm học viên/lead vào buổi. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Lịch học, buổi tập & điểm danh.
- **Entity chính**: ClassSession, SessionAttendance
- **Nguồn → màn này**: S-SESSION-ATTEND, S-SESSION-TRIAL · **màn này → đích**: —
- **Guard**: route=TRIAL_REGISTRATION_CREATE; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=TRIAL_REGISTRATION_CREATE
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `classSessionId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/class-sessions/[classSessionId]/supplement-attendance.tsx` | VERIFIED |
| `leadId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/class-sessions/[classSessionId]/supplement-attendance.tsx` | VERIFIED |
| `leadName` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/class-sessions/[classSessionId]/supplement-attendance.tsx` | VERIFIED |
| `participantKind` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/class-sessions/[classSessionId]/supplement-attendance.tsx` | VERIFIED |

**Data & API**: vào màn: useClassSessionCalendarQuery; useClassSessionDetail; useLeadDetailQuery; useLeadsQuery; useCreateSessionAttendance; useCreateTrialRegistrationMutation; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-SESSION-SUPP-1 | Lưu bổ sung điểm danh | UNKNOWN (auto) | `src/features/session-attendance/screens/SupplementSessionAttendanceScreen.tsx:290` | UNKNOWN | UNKNOWN |
| A-SESSION-SUPP-2 | Võ sinh | UNKNOWN (auto) | `src/features/session-attendance/screens/SupplementSessionAttendanceScreen.tsx:347` | UNKNOWN | UNKNOWN |
| A-SESSION-SUPP-3 | Ghi danh (Tập thử) | UNKNOWN (auto) | `src/features/session-attendance/screens/SupplementSessionAttendanceScreen.tsx:348` | UNKNOWN | UNKNOWN |
| A-SESSION-SUPP-4 | Ghi chú điểm danh | UNKNOWN (auto) | `src/features/session-attendance/screens/SupplementSessionAttendanceScreen.tsx:415` | UNKNOWN | UNKNOWN |
| A-SESSION-SUPP-5 | Chọn buổi học | UNKNOWN (auto) | `src/features/session-attendance/screens/SupplementSessionAttendanceScreen.tsx:429` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: RequirePermission TRIAL_REGISTRATION_CREATE; theo hành động: TRIAL_REGISTRATION_CREATE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn phụ của buổi tập (bổ sung/học thử): đối tượng là lead/thủ tục, không phải nhóm người nhận.

---

## S-SESSION-SUPP-GLOBAL — Điểm danh bổ sung (không gắn buổi)

- **Component**: `SupplementSessionAttendanceScreen` — `src/features/session-attendance/screens/SupplementSessionAttendanceScreen.tsx`
- **Route file**: `src/app/(app)/class-sessions/supplement-attendance.tsx` · route `/class-sessions/supplement-attendance` · params: `classSessionId`, `leadId`, `leadName`, `participantKind`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-LEAD-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Cùng component, classSessionId tùy chọn
- **Business Context**: Cùng component, classSessionId tùy chọn. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Lịch học, buổi tập & điểm danh.
- **Entity chính**: ClassSession, SessionAttendance
- **Nguồn → màn này**: S-MKT-LEAD-DETAIL · **màn này → đích**: —
- **Guard**: route=TRIAL_REGISTRATION_CREATE; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=TRIAL_REGISTRATION_CREATE
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `classSessionId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/class-sessions/supplement-attendance.tsx` | VERIFIED |
| `leadId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/class-sessions/supplement-attendance.tsx` | VERIFIED |
| `leadName` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/class-sessions/supplement-attendance.tsx` | VERIFIED |
| `participantKind` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/class-sessions/supplement-attendance.tsx` | VERIFIED |

**Data & API**: vào màn: useClassSessionCalendarQuery; useClassSessionDetail; useLeadDetailQuery; useLeadsQuery; useCreateSessionAttendance; useCreateTrialRegistrationMutation; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-SESSION-SUPP-GLOBAL-1 | Lưu bổ sung điểm danh | UNKNOWN (auto) | `src/features/session-attendance/screens/SupplementSessionAttendanceScreen.tsx:290` | UNKNOWN | UNKNOWN |
| A-SESSION-SUPP-GLOBAL-2 | Võ sinh | UNKNOWN (auto) | `src/features/session-attendance/screens/SupplementSessionAttendanceScreen.tsx:347` | UNKNOWN | UNKNOWN |
| A-SESSION-SUPP-GLOBAL-3 | Ghi danh (Tập thử) | UNKNOWN (auto) | `src/features/session-attendance/screens/SupplementSessionAttendanceScreen.tsx:348` | UNKNOWN | UNKNOWN |
| A-SESSION-SUPP-GLOBAL-4 | Ghi chú điểm danh | UNKNOWN (auto) | `src/features/session-attendance/screens/SupplementSessionAttendanceScreen.tsx:415` | UNKNOWN | UNKNOWN |
| A-SESSION-SUPP-GLOBAL-5 | Chọn buổi học | UNKNOWN (auto) | `src/features/session-attendance/screens/SupplementSessionAttendanceScreen.tsx:429` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: RequirePermission TRIAL_REGISTRATION_CREATE; theo hành động: TRIAL_REGISTRATION_CREATE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn phụ của buổi tập (bổ sung/học thử): đối tượng là lead/thủ tục, không phải nhóm người nhận.

---

## S-SESSION-TRIAL — Học viên học thử của buổi

- **Component**: `SessionTrialStudentsScreen` — `src/features/session-attendance/screens/SessionTrialStudentsScreen.tsx`
- **Route file**: `src/app/(app)/class-sessions/[classSessionId]/trial-students.tsx` · route `/class-sessions/[classSessionId]/trial-students` · params: `classSessionId`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-SESSION-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Danh sách đăng ký học thử trong buổi
- **Business Context**: Danh sách đăng ký học thử trong buổi. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Lịch học, buổi tập & điểm danh.
- **Entity chính**: ClassSession, SessionAttendance
- **Nguồn → màn này**: S-SESSION-ATTEND, X-PUSH-TAP · **màn này → đích**: S-SESSION-SUPP
- **Guard**: route=TRIAL_REGISTRATION_READ; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=TRIAL_REGISTRATION_CREATE, TRIAL_REGISTRATION_UPDATE
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `classSessionId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/class-sessions/[classSessionId]/trial-students.tsx` | VERIFIED |

**Data & API**: vào màn: useClassSessionDetail; useTrialRegistrationsQuery; useUpdateTrialRegistrationMutation; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-SESSION-TRIAL-1 | Thêm học viên tập thử | UNKNOWN (auto) | `src/features/session-attendance/screens/SessionTrialStudentsScreen.tsx:168` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: RequirePermission TRIAL_REGISTRATION_READ; theo hành động: TRIAL_REGISTRATION_CREATE, TRIAL_REGISTRATION_UPDATE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn phụ của buổi tập (bổ sung/học thử): đối tượng là lead/thủ tục, không phải nhóm người nhận.

---

## S-HIST-STUDENT — Lịch sử điểm danh học viên

- **Component**: `AttendanceHistoryScreen` — `src/features/attendance-history/screens/AttendanceHistoryScreen.tsx`
- **Route file**: `src/app/(app)/history/student.tsx` · route `/history/student` · params: `courseId`, `courseName`, `from`, `to`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-PERSON-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Lịch sử chuyên cần học viên
- **Business Context**: Lịch sử chuyên cần học viên. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Lịch học, buổi tập & điểm danh.
- **Entity chính**: ClassSession, SessionAttendance
- **Nguồn → màn này**: S-PERSON-DETAIL, X-PUSH-TAP · **màn này → đích**: —
- **Guard**: route=SESSION_ATTENDANCE_READ; layout=—; featureFlag=attendance-history; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `courseId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/history/student.tsx` | VERIFIED |
| `courseName` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/history/student.tsx` | VERIFIED |
| `from` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/history/student.tsx` | VERIFIED |
| `to` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/history/student.tsx` | VERIFIED |

**Data & API**: vào màn: useAttendanceHistoryQuery; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-HIST-STUDENT-1 | Xem tất cả khóa học | UNKNOWN (auto) | `src/features/attendance-history/screens/AttendanceHistoryScreen.tsx:96` | UNKNOWN | UNKNOWN |
| A-HIST-STUDENT-2 | Xem tất cả lịch sử tập thử | UNKNOWN (auto) | `src/features/attendance-history/screens/AttendanceHistoryScreen.tsx:383` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: RequirePermission SESSION_ATTENDANCE_READ; FeatureFlag attendance-history; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn lịch sử chỉ đọc; thông báo chuyên cần do hệ thống sinh.

---

## S-HIST-COACH — Lịch sử chấm công HLV

- **Component**: `AttendanceHistoryScreen` — `src/features/attendance-history/screens/AttendanceHistoryScreen.tsx`
- **Route file**: `src/app/(app)/history/coach.tsx` · route `/history/coach` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: NAV-ROOT
- **Mục đích nghiệp vụ** (INFERRED): Lịch sử timesheet HLV
- **Business Context**: Lịch sử timesheet HLV. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Lịch học, buổi tập & điểm danh.
- **Entity chính**: ClassSession, SessionAttendance
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=COACH_TIMESHEET_READ; layout=—; featureFlag=attendance-history; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: useAttendanceHistoryQuery; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-HIST-COACH-1 | Xem tất cả khóa học | UNKNOWN (auto) | `src/features/attendance-history/screens/AttendanceHistoryScreen.tsx:96` | UNKNOWN | UNKNOWN |
| A-HIST-COACH-2 | Xem tất cả lịch sử tập thử | UNKNOWN (auto) | `src/features/attendance-history/screens/AttendanceHistoryScreen.tsx:383` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: RequirePermission COACH_TIMESHEET_READ; FeatureFlag attendance-history; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn lịch sử chỉ đọc; thông báo chuyên cần do hệ thống sinh.

---

## S-HIST-TRIAL — Lịch sử học thử

- **Component**: `AttendanceHistoryScreen` — `src/features/attendance-history/screens/AttendanceHistoryScreen.tsx`
- **Route file**: `src/app/(app)/history/trial.tsx` · route `/history/trial` · params: `leadId`, `leadName`, `trialRegistrationId`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-LEAD-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Lịch sử học thử theo lead
- **Business Context**: Lịch sử học thử theo lead. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Lịch học, buổi tập & điểm danh.
- **Entity chính**: ClassSession, SessionAttendance
- **Nguồn → màn này**: S-MKT-LEAD-DETAIL · **màn này → đích**: —
- **Guard**: route=TRIAL_REGISTRATION_READ; layout=—; featureFlag=attendance-history; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `leadId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/history/trial.tsx` | VERIFIED |
| `leadName` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/history/trial.tsx` | VERIFIED |
| `trialRegistrationId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/history/trial.tsx` | VERIFIED |

**Data & API**: vào màn: useAttendanceHistoryQuery; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-HIST-TRIAL-1 | Xem tất cả khóa học | UNKNOWN (auto) | `src/features/attendance-history/screens/AttendanceHistoryScreen.tsx:96` | UNKNOWN | UNKNOWN |
| A-HIST-TRIAL-2 | Xem tất cả lịch sử tập thử | UNKNOWN (auto) | `src/features/attendance-history/screens/AttendanceHistoryScreen.tsx:383` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: RequirePermission TRIAL_REGISTRATION_READ; FeatureFlag attendance-history; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn lịch sử chỉ đọc; thông báo chuyên cần do hệ thống sinh.

---

