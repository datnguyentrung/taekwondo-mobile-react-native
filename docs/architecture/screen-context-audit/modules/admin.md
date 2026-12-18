# Module M-ADMIN — Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi)

Feature dirs: `src/features/roles`, `src/features/permissions`, `src/features/position`, `src/features/device-management`, `src/features/knowledge`, `src/features/belt-exam`, `src/features/sensor`

Sơ đồ điều hướng: [admin-navigation.svg](admin-navigation.svg)

> Trạng thái thông tin: VERIFIED = đọc source có trích dẫn file:line; INFERRED = suy ra từ phân tích tĩnh; UNKNOWN = chưa xác định. Mọi đề xuất Notification là PROPOSED.

| Screen ID | Tên | Route | Priority Notification |
|---|---|---|---|
| S-ACCOUNT-DEVFEAT | Tính năng phát triển (feature flags) | `/account/development-features` | NOT_RECOMMENDED (26) |
| S-ACCOUNT-DEVFEAT-ID | Tính năng phát triển (theo id) | `/account/development-features/[id]` | NOT_RECOMMENDED (26) |
| S-ADMIN-BELTEXAM | Công bố kết quả thi đai | `/admin/belt-exams` | P3 (48) |
| S-ADMIN-DEVICES | Thiết bị & cảnh báo | `/admin/devices` | NOT_RECOMMENDED (26) |
| S-ADMIN-DEVICE-EDIT | Sửa thiết bị | `/admin/devices/[deviceId]/edit` | NOT_RECOMMENDED (26) |
| S-ADMIN-KNOW | Kho tri thức (catalog) | `/admin/knowledge` | NOT_RECOMMENDED (26) |
| S-ADMIN-KNOW-FORM | Biểu mẫu tri thức | `/admin/knowledge/[formType]` | NOT_RECOMMENDED (26) |
| S-ADMIN-ROLES | Vai trò | `/admin/roles` | NOT_RECOMMENDED (26) |
| S-ADMIN-ROLE-CREATE | Tạo vai trò | `/admin/roles/create` | NOT_RECOMMENDED (26) |
| S-ADMIN-ROLE-DETAIL | Chi tiết vai trò | `/admin/roles/[roleCode]` | P3 (59) |
| S-ADMIN-ROLE-EDIT | Sửa vai trò | `/admin/roles/[roleCode]/edit` | NOT_RECOMMENDED (26) |
| S-ADMIN-ROLE-PERMS | Quyền của vai trò | `/admin/roles/[roleCode]/permissions` | NOT_RECOMMENDED (26) |
| S-ADMIN-PERMS | Danh mục quyền | `/admin/permissions` | NOT_RECOMMENDED (26) |
| S-ADMIN-PERM-EDIT | Sửa quyền | `/admin/permissions/[permissionId]/edit` | NOT_RECOMMENDED (26) |
| S-ADMIN-POSITIONS | Chức vụ | `/admin/positions` | NOT_RECOMMENDED (26) |
| S-ADMIN-POSITION-CREATE | Tạo chức vụ | `/admin/positions/create` | NOT_RECOMMENDED (26) |
| S-ADMIN-POSITION-DETAIL | Chi tiết chức vụ | `/admin/positions/[positionId]` | NOT_RECOMMENDED (26) |
| S-ADMIN-POSITION-EDIT | Sửa chức vụ | `/admin/positions/[positionId]/edit` | NOT_RECOMMENDED (26) |
| S-ADMIN-POSITION-STAFF | Nhân sự theo chức vụ | `/admin/positions/[positionId]/staff` | P3 (54) |
| S-ADMIN-SENSOR | Luồng cảm biến MQTT | `/mqtt-sensor` | NOT_RECOMMENDED (26) |

## S-ACCOUNT-DEVFEAT — Tính năng phát triển (feature flags)

- **Component**: `DevelopmentFeaturesScreen` — `src/features/activities/screens/DevelopmentFeaturesScreen.tsx`
- **Route file**: `src/app/(app)/account/development-features/index.tsx` · route `/account/development-features` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-ACCOUNT-DRAWER
- **Mục đích nghiệp vụ** (INFERRED): Danh mục tính năng đang phát triển, chỉ SYSTEM_ADMIN
- **Business Context**: Danh mục tính năng đang phát triển, chỉ SYSTEM_ADMIN. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: S-ACCOUNT-DRAWER · **màn này → đích**: S-ACCOUNT-DEVFEAT-ID
- **Guard**: route=—; layout=—; featureFlag=—; roleString=SYSTEM_ADMIN (dòng 44); permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: useAuthSession; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn thiết lập tài khoản cá nhân: người nhận sẽ chính là người dùng; thông báo bảo mật do hệ thống phát (SECURITY).

---

## S-ACCOUNT-DEVFEAT-ID — Tính năng phát triển (theo id)

- **Component**: `DevelopmentFeaturesScreen` — `src/features/activities/screens/DevelopmentFeaturesScreen.tsx`
- **Route file**: `src/app/(app)/account/development-features/[id].tsx` · route `/account/development-features/[id]` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-ACCOUNT-DEVFEAT
- **Mục đích nghiệp vụ** (INFERRED): Cùng DevelopmentFeaturesScreen với tham số id
- **Business Context**: Cùng DevelopmentFeaturesScreen với tham số id. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: S-ACCOUNT-DEVFEAT · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=SYSTEM_ADMIN (dòng 44); permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: useAuthSession; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn thiết lập tài khoản cá nhân: người nhận sẽ chính là người dùng; thông báo bảo mật do hệ thống phát (SECURITY).

---

## S-ADMIN-BELTEXAM — Công bố kết quả thi đai

- **Component**: `BeltExamPublishScreen` — `src/features/belt-exam/screens/BeltExamPublishScreen.tsx`
- **Route file**: `src/app/(app)/admin/belt-exams.tsx` · route `/admin/belt-exams` · params: —
- **Navigator**: Stack lồng: (app)/admin · loại: Stack · cha: S-ACCOUNT-DRAWER
- **Mục đích nghiệp vụ** (INFERRED): Công bố kết quả kỳ thi đai (đơn lẻ/hàng loạt); mục menu chỉ SYSTEM_ADMIN
- **Business Context**: Công bố kết quả kỳ thi đai (đơn lẻ/hàng loạt); mục menu chỉ SYSTEM_ADMIN. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: S-ACCOUNT-DRAWER · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P3 48/100 · BLOCKED: Báo lịch kiểm tra/thi đai. Người tạo: Quản lý. Người nhận: Thí sinh. Target: KHÔNG CÓ target BELT_EXAM. Entry: —. API: BE không có AnnouncementTargetType cho BELT_EXAM; công bố kết quả đã phát BELT_EXAM_RESULT_PUBLISHED. Data gap: Thiếu target type. Security gap: —. Người nhận điều hướng được: —. Rủi ro: —. Không nên tạo khi: Đến khi BE có target phù hợp.

---

## S-ADMIN-DEVICES — Thiết bị & cảnh báo

- **Component**: `DeviceManagementScreen` — `src/features/device-management/screens/DeviceManagementScreen.tsx`
- **Route file**: `src/app/(app)/admin/devices.tsx` · route `/admin/devices` · params: —
- **Navigator**: Stack lồng: (app)/admin · loại: Stack · cha: S-HOME-ACTIVITIES
- **Mục đích nghiệp vụ** (INFERRED): Quản lý thiết bị IoT/kiosk
- **Business Context**: Quản lý thiết bị IoT/kiosk. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: S-HOME-ACTIVITIES, X-PUSH-TAP · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=device-management; roleString=—; permission hành động (file-level, INFERRED)=DEVICE_CREATE, DEVICE_DELETE
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ADMIN-DEVICES-1 | Đăng ký thiết bị | UNKNOWN (auto) | `src/features/device-management/screens/DeviceManagementScreen.tsx:80` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag device-management; theo hành động: DEVICE_CREATE, DEVICE_DELETE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.

---

## S-ADMIN-DEVICE-EDIT — Sửa thiết bị

- **Component**: `DeviceEditScreen` — `src/features/device-management/screens/DeviceEditScreen.tsx`
- **Route file**: `src/app/(app)/admin/devices/[deviceId]/edit.tsx` · route `/admin/devices/[deviceId]/edit` · params: —
- **Navigator**: Stack lồng: (app)/admin · loại: Stack · cha: S-ADMIN-DEVICES
- **Mục đích nghiệp vụ** (INFERRED): Sửa thông tin thiết bị
- **Business Context**: Sửa thông tin thiết bị. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=device-management; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ADMIN-DEVICE-EDIT-1 | Lưu thay đổi | UNKNOWN (auto) | `src/features/device-management/screens/DeviceEditScreen.tsx:37` | UNKNOWN | UNKNOWN |
| A-ADMIN-DEVICE-EDIT-2 | ${item.displayName} · ${item.deviceCode} | UNKNOWN (auto) | `src/features/device-management/screens/DeviceEditScreen.tsx:42` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag device-management; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.

---

## S-ADMIN-KNOW — Kho tri thức (catalog)

- **Component**: `KnowledgeCatalogScreen` — `src/features/knowledge/screens/KnowledgeCatalogScreen.tsx`
- **Route file**: `src/app/(app)/admin/knowledge/index.tsx` · route `/admin/knowledge` · params: —
- **Navigator**: Stack lồng: (app)/admin · loại: Stack · cha: NAV-ROOT
- **Mục đích nghiệp vụ** (INFERRED): Danh mục form tri thức
- **Business Context**: Danh mục form tri thức. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: — · **màn này → đích**: S-ADMIN-KNOW-FORM
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.

---

## S-ADMIN-KNOW-FORM — Biểu mẫu tri thức

- **Component**: `KnowledgeFormScreen` — `src/features/knowledge/screens/KnowledgeFormScreen.tsx`
- **Route file**: `src/app/(app)/admin/knowledge/[formType].tsx` · route `/admin/knowledge/[formType]` · params: `formType`
- **Navigator**: Stack lồng: (app)/admin · loại: Stack · cha: S-ADMIN-KNOW
- **Mục đích nghiệp vụ** (INFERRED): Form theo formType
- **Business Context**: Form theo formType. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: S-ADMIN-KNOW · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `formType` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/admin/knowledge/[formType].tsx` | VERIFIED |

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.

---

## S-ADMIN-ROLES — Vai trò

- **Component**: `RoleListScreen` — `src/features/roles/screens/RoleAdministrationScreens.tsx`
- **Route file**: `src/app/(app)/admin/roles/index.tsx` · route `/admin/roles` · params: —
- **Navigator**: Stack lồng: (app)/roles [_layout guard] · loại: Stack · cha: S-HOME-ACTIVITIES
- **Mục đích nghiệp vụ** (INFERRED): Danh sách vai trò
- **Business Context**: Danh sách vai trò. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: S-HOME-ACTIVITIES · **màn này → đích**: S-ADMIN-ROLE-PERMS, S-ADMIN-ROLE-DETAIL
- **Guard**: route=—; layout=ROLE_READ; featureFlag=role-permission-admin; roleString=—; permission hành động (file-level, INFERRED)=ROLE_DELETE
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ADMIN-ROLES-1 | Vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:48` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLES-2 | Quyền | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:49` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLES-3 | Chỉnh sửa | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:181` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLES-4 | Chỉnh sửa vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:182` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLES-5 | Phân quyền | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:187` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLES-6 | Phân quyền cho vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:188` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLES-7 | Xóa vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:199` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Layout guard ROLE_READ; FeatureFlag role-permission-admin; theo hành động: ROLE_DELETE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.

---

## S-ADMIN-ROLE-CREATE — Tạo vai trò

- **Component**: `RoleCreateScreen` — `src/features/roles/screens/RoleAdministrationScreens.tsx`
- **Route file**: `src/app/(app)/admin/roles/create.tsx` · route `/admin/roles/create` · params: —
- **Navigator**: Stack lồng: (app)/roles [_layout guard] · loại: Stack · cha: S-ADMIN-ROLES
- **Mục đích nghiệp vụ** (INFERRED): Tạo vai trò
- **Business Context**: Tạo vai trò. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=—; layout=ROLE_READ; featureFlag=role-permission-admin; roleString=—; permission hành động (file-level, INFERRED)=ROLE_DELETE
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ADMIN-ROLE-CREATE-1 | Vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:48` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-CREATE-2 | Quyền | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:49` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-CREATE-3 | Chỉnh sửa | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:181` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-CREATE-4 | Chỉnh sửa vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:182` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-CREATE-5 | Phân quyền | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:187` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-CREATE-6 | Phân quyền cho vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:188` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-CREATE-7 | Xóa vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:199` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Layout guard ROLE_READ; FeatureFlag role-permission-admin; theo hành động: ROLE_DELETE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.

---

## S-ADMIN-ROLE-DETAIL — Chi tiết vai trò

- **Component**: `RoleDetailScreen` — `src/features/roles/screens/RoleAdministrationScreens.tsx`
- **Route file**: `src/app/(app)/admin/roles/[roleCode]/index.tsx` · route `/admin/roles/[roleCode]` · params: —
- **Navigator**: Stack lồng: (app)/roles [_layout guard] · loại: Stack · cha: S-ADMIN-ROLES
- **Mục đích nghiệp vụ** (INFERRED): Chi tiết vai trò theo roleCode
- **Business Context**: Chi tiết vai trò theo roleCode. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: S-ADMIN-ROLES · **màn này → đích**: —
- **Guard**: route=—; layout=ROLE_READ; featureFlag=role-permission-admin; roleString=—; permission hành động (file-level, INFERRED)=ROLE_DELETE
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ADMIN-ROLE-DETAIL-1 | Vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:48` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-DETAIL-2 | Quyền | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:49` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-DETAIL-3 | Chỉnh sửa | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:181` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-DETAIL-4 | Chỉnh sửa vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:182` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-DETAIL-5 | Phân quyền | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:187` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-DETAIL-6 | Phân quyền cho vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:188` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-DETAIL-7 | Xóa vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:199` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Layout guard ROLE_READ; FeatureFlag role-permission-admin; theo hành động: ROLE_DELETE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P3 59/100 · REQUIRES_VERIFICATION: Nhóm theo vai trò. Người tạo: SEND_TENANT. Người nhận: Mọi user có vai trò. Target: ROLE (role code). Entry: Menu ba chấm ở chi tiết vai trò. API: ROLE dùng role code (BE guide §4.1). Data gap: —. Security gap: Màn cấu hình RBAC không phải ngữ cảnh vận hành. Người nhận điều hướng được: . Rủi ro: Gửi cho vai trò quản trị nhầm. Không nên tạo khi: Ưu tiên picker trong Composer.

---

## S-ADMIN-ROLE-EDIT — Sửa vai trò

- **Component**: `RoleEditScreen` — `src/features/roles/screens/RoleAdministrationScreens.tsx`
- **Route file**: `src/app/(app)/admin/roles/[roleCode]/edit.tsx` · route `/admin/roles/[roleCode]/edit` · params: —
- **Navigator**: Stack lồng: (app)/roles [_layout guard] · loại: Stack · cha: S-ADMIN-ROLE-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Sửa vai trò
- **Business Context**: Sửa vai trò. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=—; layout=ROLE_READ; featureFlag=role-permission-admin; roleString=—; permission hành động (file-level, INFERRED)=ROLE_DELETE
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ADMIN-ROLE-EDIT-1 | Vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:48` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-EDIT-2 | Quyền | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:49` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-EDIT-3 | Chỉnh sửa | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:181` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-EDIT-4 | Chỉnh sửa vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:182` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-EDIT-5 | Phân quyền | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:187` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-EDIT-6 | Phân quyền cho vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:188` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-EDIT-7 | Xóa vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:199` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Layout guard ROLE_READ; FeatureFlag role-permission-admin; theo hành động: ROLE_DELETE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.

---

## S-ADMIN-ROLE-PERMS — Quyền của vai trò

- **Component**: `RolePermissionsScreen` — `src/features/roles/screens/RoleAdministrationScreens.tsx`
- **Route file**: `src/app/(app)/admin/roles/[roleCode]/permissions.tsx` · route `/admin/roles/[roleCode]/permissions` · params: —
- **Navigator**: Stack lồng: (app)/roles [_layout guard] · loại: Stack · cha: S-ADMIN-ROLE-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Gán permission cho vai trò
- **Business Context**: Gán permission cho vai trò. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: S-ADMIN-ROLES · **màn này → đích**: —
- **Guard**: route=—; layout=ROLE_READ; featureFlag=role-permission-admin; roleString=—; permission hành động (file-level, INFERRED)=ROLE_DELETE
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ADMIN-ROLE-PERMS-1 | Vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:48` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-PERMS-2 | Quyền | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:49` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-PERMS-3 | Chỉnh sửa | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:181` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-PERMS-4 | Chỉnh sửa vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:182` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-PERMS-5 | Phân quyền | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:187` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-PERMS-6 | Phân quyền cho vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:188` | UNKNOWN | UNKNOWN |
| A-ADMIN-ROLE-PERMS-7 | Xóa vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:199` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Layout guard ROLE_READ; FeatureFlag role-permission-admin; theo hành động: ROLE_DELETE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.

---

## S-ADMIN-PERMS — Danh mục quyền

- **Component**: `RoleListScreen` — `src/features/roles/screens/RoleAdministrationScreens.tsx`
- **Route file**: `src/app/(app)/admin/permissions/index.tsx` · route `/admin/permissions` · params: —
- **Navigator**: Stack lồng: (app)/permissions [_layout guard] · loại: Stack · cha: S-ADMIN-PERM-EDIT
- **Mục đích nghiệp vụ** (INFERRED): RoleListScreen initialTab=permissions
- **Business Context**: RoleListScreen initialTab=permissions. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: S-ADMIN-PERM-EDIT · **màn này → đích**: —
- **Guard**: route=—; layout=PERMISSION_READ; featureFlag=role-permission-admin; roleString=—; permission hành động (file-level, INFERRED)=ROLE_DELETE
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ADMIN-PERMS-1 | Vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:48` | UNKNOWN | UNKNOWN |
| A-ADMIN-PERMS-2 | Quyền | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:49` | UNKNOWN | UNKNOWN |
| A-ADMIN-PERMS-3 | Chỉnh sửa | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:181` | UNKNOWN | UNKNOWN |
| A-ADMIN-PERMS-4 | Chỉnh sửa vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:182` | UNKNOWN | UNKNOWN |
| A-ADMIN-PERMS-5 | Phân quyền | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:187` | UNKNOWN | UNKNOWN |
| A-ADMIN-PERMS-6 | Phân quyền cho vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:188` | UNKNOWN | UNKNOWN |
| A-ADMIN-PERMS-7 | Xóa vai trò | UNKNOWN (auto) | `src/features/roles/screens/RoleAdministrationScreens.tsx:199` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Layout guard PERMISSION_READ; FeatureFlag role-permission-admin; theo hành động: ROLE_DELETE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.

---

## S-ADMIN-PERM-EDIT — Sửa quyền

- **Component**: `PermissionEditScreen` — `src/features/permissions/screens/PermissionAdministrationScreens.tsx`
- **Route file**: `src/app/(app)/admin/permissions/[permissionId]/edit.tsx` · route `/admin/permissions/[permissionId]/edit` · params: —
- **Navigator**: Stack lồng: (app)/permissions [_layout guard] · loại: Stack · cha: S-ADMIN-PERMS
- **Mục đích nghiệp vụ** (INFERRED): Sửa permission
- **Business Context**: Sửa permission. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: — · **màn này → đích**: S-ADMIN-PERMS
- **Guard**: route=—; layout=PERMISSION_READ; featureFlag=role-permission-admin; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Layout guard PERMISSION_READ; FeatureFlag role-permission-admin; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.

---

## S-ADMIN-POSITIONS — Chức vụ

- **Component**: `PositionListScreen` — `src/features/position/screens/PositionAdministrationScreens.tsx`
- **Route file**: `src/app/(app)/admin/positions/index.tsx` · route `/admin/positions` · params: —
- **Navigator**: Stack lồng: (app)/positions [_layout guard] · loại: Stack · cha: S-HOME-ACTIVITIES
- **Mục đích nghiệp vụ** (INFERRED): Danh sách chức vụ
- **Business Context**: Danh sách chức vụ. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: S-HOME-ACTIVITIES · **màn này → đích**: S-ADMIN-POSITION-DETAIL
- **Guard**: route=—; layout=POSITION_READ; featureFlag=position-admin; roleString=—; permission hành động (file-level, INFERRED)=POSITION_DELETE, PERSON_UPDATE
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ADMIN-POSITIONS-1 | Chỉnh sửa | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:128` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITIONS-2 | Chỉnh sửa chức vụ | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:128` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITIONS-3 | Xem nhân sự | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:129` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITIONS-4 | Xem nhân sự theo chức vụ | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:129` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITIONS-5 | Xóa chức vụ | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:130` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITIONS-6 | Lưu${selectedPersonIds.size ?  | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:210` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITIONS-7 | Thêm nhân sự | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:200` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Layout guard POSITION_READ; FeatureFlag position-admin; theo hành động: POSITION_DELETE, PERSON_UPDATE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.

---

## S-ADMIN-POSITION-CREATE — Tạo chức vụ

- **Component**: `PositionCreateScreen` — `src/features/position/screens/PositionAdministrationScreens.tsx`
- **Route file**: `src/app/(app)/admin/positions/create.tsx` · route `/admin/positions/create` · params: —
- **Navigator**: Stack lồng: (app)/positions [_layout guard] · loại: Stack · cha: S-ADMIN-POSITIONS
- **Mục đích nghiệp vụ** (INFERRED): Tạo chức vụ
- **Business Context**: Tạo chức vụ. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=—; layout=POSITION_READ; featureFlag=position-admin; roleString=—; permission hành động (file-level, INFERRED)=POSITION_DELETE, PERSON_UPDATE
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ADMIN-POSITION-CREATE-1 | Chỉnh sửa | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:128` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-CREATE-2 | Chỉnh sửa chức vụ | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:128` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-CREATE-3 | Xem nhân sự | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:129` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-CREATE-4 | Xem nhân sự theo chức vụ | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:129` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-CREATE-5 | Xóa chức vụ | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:130` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-CREATE-6 | Lưu${selectedPersonIds.size ?  | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:210` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-CREATE-7 | Thêm nhân sự | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:200` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Layout guard POSITION_READ; FeatureFlag position-admin; theo hành động: POSITION_DELETE, PERSON_UPDATE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.

---

## S-ADMIN-POSITION-DETAIL — Chi tiết chức vụ

- **Component**: `PositionDetailScreen` — `src/features/position/screens/PositionAdministrationScreens.tsx`
- **Route file**: `src/app/(app)/admin/positions/[positionId]/index.tsx` · route `/admin/positions/[positionId]` · params: —
- **Navigator**: Stack lồng: (app)/positions [_layout guard] · loại: Stack · cha: S-ADMIN-POSITIONS
- **Mục đích nghiệp vụ** (INFERRED): Chi tiết chức vụ
- **Business Context**: Chi tiết chức vụ. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: S-ADMIN-POSITIONS · **màn này → đích**: —
- **Guard**: route=—; layout=POSITION_READ; featureFlag=position-admin; roleString=—; permission hành động (file-level, INFERRED)=POSITION_DELETE, PERSON_UPDATE
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ADMIN-POSITION-DETAIL-1 | Chỉnh sửa | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:128` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-DETAIL-2 | Chỉnh sửa chức vụ | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:128` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-DETAIL-3 | Xem nhân sự | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:129` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-DETAIL-4 | Xem nhân sự theo chức vụ | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:129` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-DETAIL-5 | Xóa chức vụ | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:130` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-DETAIL-6 | Lưu${selectedPersonIds.size ?  | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:210` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-DETAIL-7 | Thêm nhân sự | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:200` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Layout guard POSITION_READ; FeatureFlag position-admin; theo hành động: POSITION_DELETE, PERSON_UPDATE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.

---

## S-ADMIN-POSITION-EDIT — Sửa chức vụ

- **Component**: `PositionEditScreen` — `src/features/position/screens/PositionAdministrationScreens.tsx`
- **Route file**: `src/app/(app)/admin/positions/[positionId]/edit.tsx` · route `/admin/positions/[positionId]/edit` · params: —
- **Navigator**: Stack lồng: (app)/positions [_layout guard] · loại: Stack · cha: S-ADMIN-POSITION-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Sửa chức vụ
- **Business Context**: Sửa chức vụ. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=—; layout=POSITION_READ; featureFlag=position-admin; roleString=—; permission hành động (file-level, INFERRED)=POSITION_DELETE, PERSON_UPDATE
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ADMIN-POSITION-EDIT-1 | Chỉnh sửa | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:128` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-EDIT-2 | Chỉnh sửa chức vụ | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:128` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-EDIT-3 | Xem nhân sự | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:129` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-EDIT-4 | Xem nhân sự theo chức vụ | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:129` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-EDIT-5 | Xóa chức vụ | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:130` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-EDIT-6 | Lưu${selectedPersonIds.size ?  | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:210` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-EDIT-7 | Thêm nhân sự | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:200` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Layout guard POSITION_READ; FeatureFlag position-admin; theo hành động: POSITION_DELETE, PERSON_UPDATE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.

---

## S-ADMIN-POSITION-STAFF — Nhân sự theo chức vụ

- **Component**: `PositionStaffScreen` — `src/features/position/screens/PositionAdministrationScreens.tsx`
- **Route file**: `src/app/(app)/admin/positions/[positionId]/staff.tsx` · route `/admin/positions/[positionId]/staff` · params: —
- **Navigator**: Stack lồng: (app)/positions [_layout guard] · loại: Stack · cha: S-ADMIN-POSITION-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Danh sách nhân sự thuộc chức vụ
- **Business Context**: Danh sách nhân sự thuộc chức vụ. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=—; layout=POSITION_READ; featureFlag=position-admin; roleString=—; permission hành động (file-level, INFERRED)=POSITION_DELETE, PERSON_UPDATE
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-ADMIN-POSITION-STAFF-1 | Chỉnh sửa | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:128` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-STAFF-2 | Chỉnh sửa chức vụ | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:128` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-STAFF-3 | Xem nhân sự | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:129` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-STAFF-4 | Xem nhân sự theo chức vụ | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:129` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-STAFF-5 | Xóa chức vụ | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:130` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-STAFF-6 | Lưu${selectedPersonIds.size ?  | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:210` | UNKNOWN | UNKNOWN |
| A-ADMIN-POSITION-STAFF-7 | Thêm nhân sự | UNKNOWN (auto) | `src/features/position/screens/PositionAdministrationScreens.tsx:200` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Layout guard POSITION_READ; FeatureFlag position-admin; theo hành động: POSITION_DELETE, PERSON_UPDATE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P3 54/100 · REQUIRES_VERIFICATION: Nhóm theo chức vụ (BE không có target POSITION). Người tạo: SEND_TENANT. Người nhận: Nhân sự theo chức vụ. Target: PERSON (nhiều, STAFF). Entry: Bulk action. API: KHÔNG có target type POSITION. Data gap: Phải chọn PERSON thủ công. Security gap: —. Người nhận điều hướng được: . Rủi ro: —. Không nên tạo khi: —.

---

## S-ADMIN-SENSOR — Luồng cảm biến MQTT

- **Component**: `SensorStreamScreen` — `src/features/sensor/screens/SensorStreamScreen.tsx`
- **Route file**: `src/app/(app)/mqtt-sensor.tsx` · route `/mqtt-sensor` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: NAV-ROOT
- **Mục đích nghiệp vụ** (INFERRED): Màn debug cảm biến
- **Business Context**: Màn debug cảm biến. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Quản trị hệ thống (RBAC, thiết bị, tri thức, kỳ thi).
- **Entity chính**: Role, Permission
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn cấu hình hệ thống (RBAC/thiết bị/tri thức): không phải ngữ cảnh vận hành gửi cho người học.

---

