# Module M-ENROLL — Ghi danh học viên

Feature dirs: `src/features/student-enrollment`, `src/features/student-enrollment-schedule`, `src/features/enrollment-schedule-change-request`

Sơ đồ điều hướng: [enroll-navigation.svg](enroll-navigation.svg)

> Trạng thái thông tin: VERIFIED = đọc source có trích dẫn file:line; INFERRED = suy ra từ phân tích tĩnh; UNKNOWN = chưa xác định. Mọi đề xuất Notification là PROPOSED.

| Screen ID | Tên | Route | Priority Notification |
|---|---|---|---|
| S-ENROLL-MYCOURSES | Khóa học của tôi (ghi danh) | `/account/courses` | NOT_RECOMMENDED (26) |
| S-ENROLL-SCHEDULE | Lịch của ghi danh (admin) | `/admin/student-enrollment-schedules/[enrollmentId]` | NOT_RECOMMENDED (26) |
| S-ENROLL-STUDENT-COURSES | Ghi danh của học viên | `/students/[studentCode]/courses` | P3 (55) |

## S-ENROLL-MYCOURSES — Khóa học của tôi (ghi danh)

- **Component**: `StudentCoursesScreen` — `src/features/student-enrollment/screens/StudentCoursesScreen.tsx`
- **Route file**: `src/app/(app)/account/courses/index.tsx` · route `/account/courses` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-ACCOUNT-DRAWER
- **Mục đích nghiệp vụ** (INFERRED): Danh sách ghi danh của người dùng (route gán cứng studentCode="VQ_00123")
- **Business Context**: Danh sách ghi danh của người dùng (route gán cứng studentCode="VQ_00123"). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ghi danh học viên.
- **Entity chính**: StudentEnrollment, Person
- **Nguồn → màn này**: — · **màn này → đích**: S-ENROLL-STUDENT-DETAIL, S-COURSE-REGISTER-STUDENT
- **Guard**: route=—; layout=—; featureFlag=course-list; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED (route gán cứng studentCode "VQ_00123"/enrollmentId fallback "basic-current")

**Data & API**: vào màn: useShortListPrefetch; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ENROLL-MYCOURSES-1 | Chờ bắt đầu | UNKNOWN (auto) | `src/features/student-enrollment/screens/StudentCoursesScreen.tsx:77` | UNKNOWN | UNKNOWN |
| A-ENROLL-MYCOURSES-2 | Đang học | UNKNOWN (auto) | `src/features/student-enrollment/screens/StudentCoursesScreen.tsx:78` | UNKNOWN | UNKNOWN |
| A-ENROLL-MYCOURSES-3 | Đã hoàn thành | UNKNOWN (auto) | `src/features/student-enrollment/screens/StudentCoursesScreen.tsx:79` | UNKNOWN | UNKNOWN |
| A-ENROLL-MYCOURSES-4 | Hết hạn | UNKNOWN (auto) | `src/features/student-enrollment/screens/StudentCoursesScreen.tsx:80` | UNKNOWN | UNKNOWN |
| A-ENROLL-MYCOURSES-5 | Đã thu hồi | UNKNOWN (auto) | `src/features/student-enrollment/screens/StudentCoursesScreen.tsx:81` | UNKNOWN | UNKNOWN |
| A-ENROLL-MYCOURSES-6 | Thứ trong tuần | UNKNOWN (auto) | `src/features/student-enrollment/screens/StudentCoursesScreen.tsx:291` | UNKNOWN | UNKNOWN |
| A-ENROLL-MYCOURSES-7 | Loại lớp / Khóa học | UNKNOWN (auto) | `src/features/student-enrollment/screens/StudentCoursesScreen.tsx:312` | UNKNOWN | UNKNOWN |
| A-ENROLL-MYCOURSES-8 | Trạng thái | UNKNOWN (auto) | `src/features/student-enrollment/screens/StudentCoursesScreen.tsx:333` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag course-list; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Đối tượng cá nhân hóa; sự kiện hệ thống đã phủ.

---

## S-ENROLL-SCHEDULE — Lịch của ghi danh (admin)

- **Component**: `StudentEnrollmentScheduleScreen` — `src/features/student-enrollment-schedule/screens/StudentEnrollmentScheduleScreen.tsx`
- **Route file**: `src/app/(app)/admin/student-enrollment-schedules/[enrollmentId].tsx` · route `/admin/student-enrollment-schedules/[enrollmentId]` · params: `enrollmentId`
- **Navigator**: Stack lồng: (app)/admin · loại: Stack · cha: NAV-ROOT
- **Mục đích nghiệp vụ** (INFERRED): Xem/sửa lịch học theo ghi danh
- **Business Context**: Xem/sửa lịch học theo ghi danh. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ghi danh học viên.
- **Entity chính**: StudentEnrollment, Person
- **Nguồn → màn này**: X-PUSH-TAP · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `enrollmentId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/admin/student-enrollment-schedules/[enrollmentId].tsx` | VERIFIED |

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Đối tượng cá nhân hóa; sự kiện hệ thống đã phủ.

---

## S-ENROLL-STUDENT-COURSES — Ghi danh của học viên

- **Component**: `StudentCoursesScreen` — `src/features/student-enrollment/screens/StudentCoursesScreen.tsx`
- **Route file**: `src/app/(app)/students/[studentCode]/courses/index.tsx` · route `/students/[studentCode]/courses` · params: `studentCode`, `personType`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-PERSON-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Danh sách ghi danh của một person
- **Business Context**: Danh sách ghi danh của một person. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ghi danh học viên.
- **Entity chính**: StudentEnrollment, Person
- **Nguồn → màn này**: S-PERSON-DETAIL · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=student-list; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `studentCode` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/students/[studentCode]/courses/index.tsx` | VERIFIED |
| `personType` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/students/[studentCode]/courses/index.tsx` | VERIFIED |

**Data & API**: vào màn: useShortListPrefetch; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ENROLL-STUDENT-COURSES-1 | Chờ bắt đầu | UNKNOWN (auto) | `src/features/student-enrollment/screens/StudentCoursesScreen.tsx:77` | UNKNOWN | UNKNOWN |
| A-ENROLL-STUDENT-COURSES-2 | Đang học | UNKNOWN (auto) | `src/features/student-enrollment/screens/StudentCoursesScreen.tsx:78` | UNKNOWN | UNKNOWN |
| A-ENROLL-STUDENT-COURSES-3 | Đã hoàn thành | UNKNOWN (auto) | `src/features/student-enrollment/screens/StudentCoursesScreen.tsx:79` | UNKNOWN | UNKNOWN |
| A-ENROLL-STUDENT-COURSES-4 | Hết hạn | UNKNOWN (auto) | `src/features/student-enrollment/screens/StudentCoursesScreen.tsx:80` | UNKNOWN | UNKNOWN |
| A-ENROLL-STUDENT-COURSES-5 | Đã thu hồi | UNKNOWN (auto) | `src/features/student-enrollment/screens/StudentCoursesScreen.tsx:81` | UNKNOWN | UNKNOWN |
| A-ENROLL-STUDENT-COURSES-6 | Thứ trong tuần | UNKNOWN (auto) | `src/features/student-enrollment/screens/StudentCoursesScreen.tsx:291` | UNKNOWN | UNKNOWN |
| A-ENROLL-STUDENT-COURSES-7 | Loại lớp / Khóa học | UNKNOWN (auto) | `src/features/student-enrollment/screens/StudentCoursesScreen.tsx:312` | UNKNOWN | UNKNOWN |
| A-ENROLL-STUDENT-COURSES-8 | Trạng thái | UNKNOWN (auto) | `src/features/student-enrollment/screens/StudentCoursesScreen.tsx:333` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag student-list; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P3 55/100 · REQUIRES_VERIFICATION: Nhắc gia hạn gói thủ công. Người tạo: Quản lý. Người nhận: Học viên. Target: PERSON. Entry: Menu ba chấm. API: PERSON hợp lệ. Data gap: —. Security gap: Trùng RENEWAL_REMINDER của hệ thống. Người nhận điều hướng được: . Rủi ro: Gửi trùng với thông báo hệ thống. Không nên tạo khi: —.

---

