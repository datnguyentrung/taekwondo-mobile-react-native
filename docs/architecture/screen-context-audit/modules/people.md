# Module M-PEOPLE — Học viên, HLV & tài khoản

Feature dirs: `src/features/student`, `src/features/coach`, `src/features/person`, `src/features/user`, `src/features/user-profile`

Sơ đồ điều hướng: [people-navigation.svg](people-navigation.svg)

> Trạng thái thông tin: VERIFIED = đọc source có trích dẫn file:line; INFERRED = suy ra từ phân tích tĩnh; UNKNOWN = chưa xác định. Mọi đề xuất Notification là PROPOSED.

| Screen ID | Tên | Route | Priority Notification |
|---|---|---|---|
| S-ACCOUNT-DRAWER | Tài khoản (ngăn kéo bên) | `/account` | P3 (51) |
| S-ACCOUNT-INFO | Thông tin cá nhân | `/account/general-info` | NOT_RECOMMENDED (26) |
| S-USER-LIST | Người dùng | `/admin/users` | NOT_RECOMMENDED (26) |
| S-USER-CREATE | Tạo người dùng | `/admin/users/create` | NOT_RECOMMENDED (26) |
| S-USER-DETAIL | Chi tiết người dùng | `/admin/users/[userId]` | P3 (46) |
| S-USER-EDIT | Sửa người dùng | `/admin/users/[userId]/edit` | NOT_RECOMMENDED (26) |
| S-USER-PROFILES | Hồ sơ liên kết của người dùng | `/admin/users/[userId]/profiles` | NOT_RECOMMENDED (26) |
| S-USER-ROLES | Vai trò của người dùng | `/admin/users/[userId]/roles` | NOT_RECOMMENDED (26) |
| S-COACH-LIST | Danh sách huấn luyện viên | `/coaches` | P3 (58) |
| S-STUDENT-LIST | Danh sách học viên | `/students` | P2 (72) |
| S-PERSON-CREATE | Thêm học viên/HLV | `/students/create` | NOT_RECOMMENDED (26) |
| S-PERSON-DETAIL | Chi tiết học viên/HLV | `/students/[studentCode]` | P2 (76) |
| S-PERSON-USERS | Tài khoản của person | `/students/[studentCode]/users` | NOT_RECOMMENDED (26) |

## S-ACCOUNT-DRAWER — Tài khoản (ngăn kéo bên)

- **Component**: `AccountScreen` — `src/features/user-profile/screens/AccountScreen.tsx`
- **Route file**: `src/app/(app)/account/index.tsx` · route `/account` · params: —
- **Navigator**: Stack: (app) · loại: Drawer · cha: NAV-ROOT
- **Mục đích nghiệp vụ** (INFERRED): Menu tài khoản, đổi hồ sơ, các mục quản trị cho SYSTEM_ADMIN
- **Business Context**: Menu tài khoản, đổi hồ sơ, các mục quản trị cho SYSTEM_ADMIN. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, HLV & tài khoản.
- **Entity chính**: Person, User
- **Nguồn → màn này**: X-PUSH-TAP · **màn này → đích**: S-ACCOUNT-INFO, S-WALLET-ME, S-ACCOUNT-PWD, S-ACCOUNT-RECOVERY, S-NOTIF-PREFS, S-NOTIF-POLICY, S-NOTIF-ANNOUNCE, S-ADMIN-BELTEXAM, S-ACCOUNT-DEVFEAT, S-HOME-DASH, S-AUTH-CONTEXT
- **Guard**: route=—; layout=—; featureFlag=—; roleString=SYSTEM_ADMIN (menu quản trị, dòng 127); permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: useAuthSession; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ACCOUNT-DRAWER-1 | Thông tin chung | UNKNOWN (auto) | `src/features/user-profile/screens/AccountScreen.tsx:84` | UNKNOWN | UNKNOWN |
| A-ACCOUNT-DRAWER-2 | Ví điện tử | UNKNOWN (auto) | `src/features/user-profile/screens/AccountScreen.tsx:89` | UNKNOWN | UNKNOWN |
| A-ACCOUNT-DRAWER-3 | Thành tích | UNKNOWN (auto) | `src/features/user-profile/screens/AccountScreen.tsx:94` | UNKNOWN | UNKNOWN |
| A-ACCOUNT-DRAWER-4 | Đổi mật khẩu | UNKNOWN (auto) | `src/features/user-profile/screens/AccountScreen.tsx:105` | UNKNOWN | UNKNOWN |
| A-ACCOUNT-DRAWER-5 | Email khôi phục | UNKNOWN (auto) | `src/features/user-profile/screens/AccountScreen.tsx:110` | UNKNOWN | UNKNOWN |
| A-ACCOUNT-DRAWER-6 | Liên hệ | UNKNOWN (auto) | `src/features/user-profile/screens/AccountScreen.tsx:115` | UNKNOWN | UNKNOWN |
| A-ACCOUNT-DRAWER-7 | Thông báo | UNKNOWN (auto) | `src/features/user-profile/screens/AccountScreen.tsx:122` | UNKNOWN | UNKNOWN |
| A-ACCOUNT-DRAWER-8 | Cấu hình thông báo | UNKNOWN (auto) | `src/features/user-profile/screens/AccountScreen.tsx:129` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P3 51/100 · REQUIRES_VERIFICATION: Entry phụ đã có; nên đổi gate từ role sang capabilities. Người tạo: SYSTEM_ADMIN (hiện tại). Người nhận: Toàn trung tâm. Target: TENANT. Entry: Mục menu hiện có (AccountScreen.tsx:130). API: BE sẵn sàng. Data gap: —. Security gap: Gate theo role string, không theo permission/capabilities. Người nhận điều hướng được: —. Rủi ro: —. Không nên tạo khi: —.

---

## S-ACCOUNT-INFO — Thông tin cá nhân

- **Component**: `GeneralInfoScreen` — `src/features/user-profile/screens/GeneralInfoScreen.tsx`
- **Route file**: `src/app/(app)/account/general-info.tsx` · route `/account/general-info` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-ACCOUNT-DRAWER
- **Mục đích nghiệp vụ** (INFERRED): Xem/sửa hồ sơ person đang hoạt động
- **Business Context**: Xem/sửa hồ sơ person đang hoạt động. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, HLV & tài khoản.
- **Entity chính**: Person, User
- **Nguồn → màn này**: S-ACCOUNT-DRAWER, X-PUSH-TAP · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: useAuthSession; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ACCOUNT-INFO-1 | Giới tính | UNKNOWN (auto) | `src/features/user-profile/screens/GeneralInfoScreen.tsx:76` | UNKNOWN | UNKNOWN |
| A-ACCOUNT-INFO-2 | Ngày sinh | UNKNOWN (auto) | `src/features/user-profile/screens/GeneralInfoScreen.tsx:81` | UNKNOWN | UNKNOWN |
| A-ACCOUNT-INFO-3 | Email | UNKNOWN (auto) | `src/features/user-profile/screens/GeneralInfoScreen.tsx:86` | UNKNOWN | UNKNOWN |
| A-ACCOUNT-INFO-4 | Số điện thoại | UNKNOWN (auto) | `src/features/user-profile/screens/GeneralInfoScreen.tsx:91` | UNKNOWN | UNKNOWN |
| A-ACCOUNT-INFO-5 | Mã định danh | UNKNOWN (auto) | `src/features/user-profile/screens/GeneralInfoScreen.tsx:96` | UNKNOWN | UNKNOWN |
| A-ACCOUNT-INFO-6 | Cấp độ đai | UNKNOWN (auto) | `src/features/user-profile/screens/GeneralInfoScreen.tsx:101` | UNKNOWN | UNKNOWN |
| A-ACCOUNT-INFO-7 | Chức vụ / Vị trí | UNKNOWN (auto) | `src/features/user-profile/screens/GeneralInfoScreen.tsx:106` | UNKNOWN | UNKNOWN |
| A-ACCOUNT-INFO-8 | Ngày bắt đầu | UNKNOWN (auto) | `src/features/user-profile/screens/GeneralInfoScreen.tsx:111` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn thiết lập tài khoản cá nhân: người nhận sẽ chính là người dùng; thông báo bảo mật do hệ thống phát (SECURITY).

---

## S-USER-LIST — Người dùng

- **Component**: `UserListScreen` — `src/features/user/screens/UserListScreen.tsx`
- **Route file**: `src/app/(app)/admin/users/index.tsx` · route `/admin/users` · params: —
- **Navigator**: Stack lồng: (app)/users [_layout guard] · loại: Stack · cha: S-HOME-ACTIVITIES
- **Mục đích nghiệp vụ** (INFERRED): Danh sách tài khoản
- **Business Context**: Danh sách tài khoản. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, HLV & tài khoản.
- **Entity chính**: Person, User
- **Nguồn → màn này**: S-HOME-ACTIVITIES, S-USER-DETAIL, S-USER-EDIT · **màn này → đích**: —
- **Guard**: route=—; layout=USER_READ; featureFlag=user-admin; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Layout guard USER_READ; FeatureFlag user-admin; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Quản trị tài khoản; không phải ngữ cảnh vận hành.

---

## S-USER-CREATE — Tạo người dùng

- **Component**: `UserCreateScreen` — `src/features/user/screens/UserCreateScreen.tsx`
- **Route file**: `src/app/(app)/admin/users/create.tsx` · route `/admin/users/create` · params: —
- **Navigator**: Stack lồng: (app)/users [_layout guard] · loại: Stack · cha: S-USER-LIST
- **Mục đích nghiệp vụ** (INFERRED): Tạo tài khoản
- **Business Context**: Tạo tài khoản. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, HLV & tài khoản.
- **Entity chính**: Person, User
- **Nguồn → màn này**: — · **màn này → đích**: S-USER-DETAIL
- **Guard**: route=—; layout=USER_READ; featureFlag=user-admin; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Layout guard USER_READ; FeatureFlag user-admin; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Quản trị tài khoản; không phải ngữ cảnh vận hành.

---

## S-USER-DETAIL — Chi tiết người dùng

- **Component**: `UserDetailScreen` — `src/features/user/screens/UserDetailScreen.tsx`
- **Route file**: `src/app/(app)/admin/users/[userId]/index.tsx` · route `/admin/users/[userId]` · params: —
- **Navigator**: Stack lồng: (app)/users [_layout guard] · loại: Stack · cha: S-USER-LIST
- **Mục đích nghiệp vụ** (INFERRED): Chi tiết tài khoản
- **Business Context**: Chi tiết tài khoản. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, HLV & tài khoản.
- **Entity chính**: Person, User
- **Nguồn → màn này**: S-USER-CREATE, S-USER-EDIT, S-USER-ROLES, S-PERSON-USERS · **màn này → đích**: S-USER-LIST
- **Guard**: route=—; layout=USER_READ; featureFlag=user-admin; roleString=—; permission hành động (file-level, INFERRED)=USER_DELETE
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-USER-DETAIL-1 | Chỉnh sửa | UNKNOWN (auto) | `src/features/user/screens/UserDetailScreen.tsx:90` | UNKNOWN | UNKNOWN |
| A-USER-DETAIL-2 | Chỉnh sửa người dùng | UNKNOWN (auto) | `src/features/user/screens/UserDetailScreen.tsx:91` | UNKNOWN | UNKNOWN |
| A-USER-DETAIL-3 | Gán vai trò | UNKNOWN (auto) | `src/features/user/screens/UserDetailScreen.tsx:96` | UNKNOWN | UNKNOWN |
| A-USER-DETAIL-4 | Gán vai trò cho người dùng | UNKNOWN (auto) | `src/features/user/screens/UserDetailScreen.tsx:97` | UNKNOWN | UNKNOWN |
| A-USER-DETAIL-5 | Xóa người dùng | UNKNOWN (auto) | `src/features/user/screens/UserDetailScreen.tsx:107` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Layout guard USER_READ; FeatureFlag user-admin; theo hành động: USER_DELETE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P3 46/100 · REQUIRES_VERIFICATION: Nhắn riêng tài khoản (nhân sự). Người tạo: SEND_TENANT. Người nhận: Một tài khoản. Target: USER. Entry: Menu ba chấm. API: USER hợp lệ (audience DIRECT nội bộ). Data gap: —. Security gap: —. Người nhận điều hướng được: . Rủi ro: —. Không nên tạo khi: —.

---

## S-USER-EDIT — Sửa người dùng

- **Component**: `UserEditScreen` — `src/features/user/screens/UserEditScreen.tsx`
- **Route file**: `src/app/(app)/admin/users/[userId]/edit.tsx` · route `/admin/users/[userId]/edit` · params: —
- **Navigator**: Stack lồng: (app)/users [_layout guard] · loại: Stack · cha: S-USER-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Sửa tài khoản
- **Business Context**: Sửa tài khoản. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, HLV & tài khoản.
- **Entity chính**: Person, User
- **Nguồn → màn này**: — · **màn này → đích**: S-USER-DETAIL, S-USER-LIST
- **Guard**: route=—; layout=USER_READ; featureFlag=user-admin; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Layout guard USER_READ; FeatureFlag user-admin; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Quản trị tài khoản; không phải ngữ cảnh vận hành.

---

## S-USER-PROFILES — Hồ sơ liên kết của người dùng

- **Component**: `UserProfilesScreen` — `src/features/user/screens/UserProfilesScreen.tsx`
- **Route file**: `src/app/(app)/admin/users/[userId]/profiles.tsx` · route `/admin/users/[userId]/profiles` · params: —
- **Navigator**: Stack lồng: (app)/users [_layout guard] · loại: Stack · cha: S-USER-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Các person liên kết (user-person)
- **Business Context**: Các person liên kết (user-person). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, HLV & tài khoản.
- **Entity chính**: Person, User
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=—; layout=USER_READ; featureFlag=user-admin; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Layout guard USER_READ; FeatureFlag user-admin; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Quản trị tài khoản; không phải ngữ cảnh vận hành.

---

## S-USER-ROLES — Vai trò của người dùng

- **Component**: `UserRolesScreen` — `src/features/user/screens/UserRolesScreen.tsx`
- **Route file**: `src/app/(app)/admin/users/[userId]/roles.tsx` · route `/admin/users/[userId]/roles` · params: —
- **Navigator**: Stack lồng: (app)/users [_layout guard] · loại: Stack · cha: S-USER-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Gán vai trò cho user
- **Business Context**: Gán vai trò cho user. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, HLV & tài khoản.
- **Entity chính**: Person, User
- **Nguồn → màn này**: — · **màn này → đích**: S-USER-DETAIL
- **Guard**: route=—; layout=USER_READ; featureFlag=user-admin; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Layout guard USER_READ; FeatureFlag user-admin; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Quản trị tài khoản; không phải ngữ cảnh vận hành.

---

## S-COACH-LIST — Danh sách huấn luyện viên

- **Component**: `CoachListScreen` — `src/features/coach/screens/CoachListScreen.tsx`
- **Route file**: `src/app/(app)/coaches/index.tsx` · route `/coaches` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-HOME-ACTIVITIES
- **Mục đích nghiệp vụ** (INFERRED): Danh sách HLV
- **Business Context**: Danh sách HLV. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, HLV & tài khoản.
- **Entity chính**: Person, User
- **Nguồn → màn này**: S-HOME-ACTIVITIES · **màn này → đích**: S-PERSON-DETAIL
- **Guard**: route=—; layout=—; featureFlag=coach-list; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-COACH-LIST-1 | Tất cả | UNKNOWN (auto) | `src/features/coach/screens/CoachListScreen.tsx:32` | UNKNOWN | UNKNOWN |
| A-COACH-LIST-2 | Đang hoạt động | UNKNOWN (auto) | `src/features/coach/screens/CoachListScreen.tsx:33` | UNKNOWN | UNKNOWN |
| A-COACH-LIST-3 | Tạm dừng | UNKNOWN (auto) | `src/features/coach/screens/CoachListScreen.tsx:34` | UNKNOWN | UNKNOWN |
| A-COACH-LIST-4 | Trạng thái | UNKNOWN (auto) | `src/features/coach/screens/CoachListScreen.tsx:112` | UNKNOWN | UNKNOWN |
| A-COACH-LIST-5 | Đình chỉ | UNKNOWN (auto) | `src/features/coach/screens/CoachListScreen.tsx:116` | UNKNOWN | UNKNOWN |
| A-COACH-LIST-6 | Giới tính | UNKNOWN (auto) | `src/features/coach/screens/CoachListScreen.tsx:136` | UNKNOWN | UNKNOWN |
| A-COACH-LIST-7 | Nam | UNKNOWN (auto) | `src/features/coach/screens/CoachListScreen.tsx:138` | UNKNOWN | UNKNOWN |
| A-COACH-LIST-8 | Nữ | UNKNOWN (auto) | `src/features/coach/screens/CoachListScreen.tsx:139` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag coach-list; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P3 58/100 · REQUIRES_VERIFICATION: Thông báo họp/đổi lịch cho HLV. Người tạo: Quản lý (SEND_TENANT). Người nhận: Nhóm HLV đã chọn. Target: PERSON (STAFF). Entry: Bulk action. API: STAFF audience chỉ SEND_TENANT. Data gap: Không có multi-select. Security gap: HLV không được gửi cho HLV (ASSIGNED chỉ STUDENT/GUARDIAN). Người nhận điều hướng được: . Rủi ro: —. Không nên tạo khi: —.

---

## S-STUDENT-LIST — Danh sách học viên

- **Component**: `StudentListScreen` — `src/features/student/screens/StudentListScreen.tsx`
- **Route file**: `src/app/(app)/students/index.tsx` · route `/students` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-HOME-ACTIVITIES
- **Mục đích nghiệp vụ** (VERIFIED): Danh sách học viên + bộ lọc
- **Business Context**: Danh sách học viên có tìm kiếm, bộ lọc trạng thái/giới tính/đai. Phạm vi: nhóm học viên.
- **Entity chính**: Person
- **Nguồn → màn này**: S-HOME-ACTIVITIES, S-PERSON-DETAIL · **màn này → đích**: S-PERSON-DETAIL
- **Guard**: route=—; layout=—; featureFlag=student-list; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `personId/studentCode từng dòng` | string | API list | Cần API (phân trang) | Không | CÓ — PERSON | `src/features/student/screens/StudentListScreen.tsx:223` | VERIFIED |

**Data & API**: vào màn: GET persons (student); hành động: —; DTO: UNKNOWN; cần truy vấn thêm: Multi-select

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-STUDENT-LIST-1 | Mở chi tiết | Card | `StudentListScreen.tsx:223` | Luôn hiện | /students/{code} |

**Authorization Context**: truy cập: Feature flag student-list; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P2 72/100 · REQUIRES_VERIFICATION: Người có quyền gửi cho nhóm học viên cụ thể. Người tạo: Quản lý. Người nhận: Nhóm học viên đã chọn. Target: PERSON (nhiều) / ROLE. Entry: Bulk action sau chọn nhiều (chưa có multi-select; có bộ lọc trạng thái/giới/đai ở sheet). API: maxTargets=50. Data gap: Chọn nhiều + chọn theo bộ lọc chưa có; BE không có target "theo bộ lọc". Security gap: —. Người nhận điều hướng được: . Rủi ro: Chọn theo bộ lọc rồi phân trang → thiếu người. Không nên tạo khi: >50 người.

---

## S-PERSON-CREATE — Thêm học viên/HLV

- **Component**: `PersonCreateScreen` — `src/features/person/screens/PersonCreateScreen.tsx`
- **Route file**: `src/app/(app)/students/create.tsx` · route `/students/create` · params: `kind`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-STUDENT-LIST
- **Mục đích nghiệp vụ** (INFERRED): PersonCreateScreen kind=student|coach
- **Business Context**: PersonCreateScreen kind=student|coach. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, HLV & tài khoản.
- **Entity chính**: Person, User
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=student-list; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `kind` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/students/create.tsx` | VERIFIED |

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-PERSON-CREATE-1 | Tạo mới | UNKNOWN (auto) | `src/features/person/screens/PersonCreateScreen.tsx:206` | UNKNOWN | UNKNOWN |
| A-PERSON-CREATE-2 | Thêm chức vụ mới | UNKNOWN (auto) | `src/features/person/screens/PersonCreateScreen.tsx:335` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag student-list; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Quản trị tài khoản liên kết; không phải ngữ cảnh gửi.

---

## S-PERSON-DETAIL — Chi tiết học viên/HLV

- **Component**: `PersonDetailScreen` — `src/features/person/screens/PersonDetailScreen.tsx`
- **Route file**: `src/app/(app)/students/[studentCode]/index.tsx` · route `/students/[studentCode]` · params: `studentCode`, `personType`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-STUDENT-LIST
- **Mục đích nghiệp vụ** (VERIFIED): Hồ sơ person; personType=student|coach
- **Business Context**: Hồ sơ person (học viên hoặc HLV theo personType): thông tin, ví, ghi danh, lịch sử điểm danh, tài khoản liên kết. Phạm vi: CÁ NHÂN.
- **Entity chính**: Person · liên quan: Wallet, StudentEnrollment, User, UserPerson
- **Nguồn → màn này**: S-COACH-LIST, S-STUDENT-LIST · **màn này → đích**: S-STUDENT-LIST, S-WALLET-TOPUP-STAFF, S-WALLET-STUDENT, S-ENROLL-STUDENT-COURSES, S-HIST-STUDENT, S-PERSON-USERS, S-WALLET-REVIEW-LIST
- **Guard**: route=—; layout=—; featureFlag=student-list; roleString=—; permission hành động (file-level, INFERRED)=PERSON_DELETE, WALLET_TOP_UP_DIRECT_CREATE, WALLET_TOP_UP_REVIEW, USER_PERSON_READ, USER_READ
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `studentCode` | string | Route param — nhưng được dùng như personId ở các route con (users/index.tsx:25-31) | Có | Không | CÓ nếu thực chất là personId UUID — UNVERIFIED — Tên "studentCode" có thể là mã hoặc UUID — cần xác minh | `src/app/(app)/students/[studentCode]/index.tsx:5-8` | UNKNOWN |
| `personType` | student\|coach | Query param | Có | Có | Xác định audience STUDENT/GUARDIAN vs STAFF | `cùng file` | VERIFIED |

**Data & API**: vào màn: GET person detail; hành động: delete person; update person (O-PERSON-EDIT); DTO: UNKNOWN; cần truy vấn thêm: Người giám hộ của học viên

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-PERSON-DETAIL-1 | Chỉnh sửa | FloatingActionBar | `PersonDetailScreen.tsx:262-267` | Luôn hiện | Mở sheet sửa |
| A-PERSON-DETAIL-2 | Nạp tiền | FloatingActionBar | `PersonDetailScreen.tsx:269-282` | WALLET_TOP_UP_DIRECT_CREATE | /students/{id}/top-up |
| A-PERSON-DETAIL-3 | Xóa học viên | FloatingActionBar (icon) | `PersonDetailScreen.tsx:283-300` | PERSON_DELETE | Dialog xác nhận |

**Authorization Context**: truy cập: Feature flag student-list/coach-list; theo hành động: Mục "Tài khoản" cần USER_PERSON_READ + USER_READ (route users/index.tsx:27); backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P2 76/100 · REQUIRES_VERIFICATION: Nhắn riêng học viên: nhắc đóng phí, báo kết quả. Người tạo: Quản lý; HLV nếu học viên thuộc lịch được phân công. Người nhận: Học viên (và phụ huynh) hoặc HLV (khi personType=coach, audience STAFF → cần SEND_TENANT). Target: PERSON. Entry: Menu ba chấm hoặc nút icon trong FloatingActionBar (PersonDetailScreen.tsx:255-300). API: PERSON hợp lệ. Data gap: Route param tên studentCode nhưng được dùng như personId ở /students/${studentCode}/users (route users/index.tsx:25-31) → cần xác minh studentCode có phải UUID personId. Security gap: ASSIGNED chỉ cho học viên thuộc lịch mình. Người nhận điều hướng được: —. Rủi ro: Gửi nhầm person khác (mã vs UUID). Không nên tạo khi: Học viên không có tài khoản (BE trả missingAccountStudentCount).

---

## S-PERSON-USERS — Tài khoản của person

- **Component**: `PersonUserAccountsScreen` — `src/features/user/screens/PersonUserAccountsScreen.tsx`
- **Route file**: `src/app/(app)/students/[studentCode]/users/index.tsx` · route `/students/[studentCode]/users` · params: `studentCode`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-PERSON-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Tài khoản user liên kết person
- **Business Context**: Tài khoản user liên kết person. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Học viên, HLV & tài khoản.
- **Entity chính**: Person, User
- **Nguồn → màn này**: S-PERSON-DETAIL · **màn này → đích**: S-USER-DETAIL
- **Guard**: route=—; layout=—; featureFlag=student-list; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `studentCode` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/students/[studentCode]/users/index.tsx` | VERIFIED |

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: FeatureFlag student-list; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Quản trị tài khoản liên kết; không phải ngữ cảnh gửi.

---

