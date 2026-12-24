# Module M-HOME — Điều hướng chính (Home/Tính năng/Khám phá/Hỗ trợ)

Feature dirs: `src/features/home`, `src/features/activities`, `src/features/explore`, `src/features/support`

Sơ đồ điều hướng: [home-navigation.svg](home-navigation.svg)

> Trạng thái thông tin: VERIFIED = đọc source có trích dẫn file:line; INFERRED = suy ra từ phân tích tĩnh; UNKNOWN = chưa xác định. Mọi đề xuất Notification là PROPOSED.

| Screen ID         | Tên                        | Route         | Priority Notification |
| ----------------- | -------------------------- | ------------- | --------------------- |
| S-HOME-DASH       | Trang chủ                  | `/`           | P3 (50)               |
| S-HOME-ACTIVITIES | Tính năng (lưới chức năng) | `/activities` | P2 (69)               |
| S-HOME-EXPLORE    | Khám phá                   | `/explore`    | NOT_RECOMMENDED (26)  |
| S-HOME-SUPPORT    | Hỗ trợ khách hàng          | `/support`    | NOT_RECOMMENDED (26)  |

## S-HOME-DASH — Trang chủ

- **Component**: `HomeScreen` — `src/features/home/screens/HomeScreen.tsx`
- **Route file**: `src/app/(app)/(tabs)/index.tsx` · route `/` · params: —
- **Navigator**: Tabs: (app)/(tabs) [AppTabsLayout] · loại: Tab · cha: NAV-TABS
- **Mục đích nghiệp vụ** (INFERRED): Dashboard theo ngữ cảnh người dùng
- **Business Context**: Dashboard theo ngữ cảnh người dùng. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Điều hướng chính (Home/Tính năng/Khám phá/Hỗ trợ).
- **Entity chính**: —
- **Nguồn → màn này**: S-AUTH-CONTEXT, S-SCHED-CHECKIN, S-ACCOUNT-DRAWER, S-LEAVE-DETAIL, S-WALLET-TOPUP-ME, S-ROOT-ENTRY · **màn này → đích**: S-SCHED-TIMETABLE, S-SCHED-CHECKIN, S-NOTIF-INBOX, S-HOME-ACTIVITIES
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: useAuthSession; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID     | Tên      | Vị trí UI      | Evidence                                      | Điều kiện | Kết quả |
| ------------- | -------- | -------------- | --------------------------------------------- | --------- | ------- |
| A-HOME-DASH-1 | TaekLink | UNKNOWN (auto) | `src/features/home/screens/HomeScreen.tsx:24` | UNKNOWN   | UNKNOWN |

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P3 50/100: Quick action phụ. Người tạo: Quản lý. Người nhận: Toàn trung tâm. Target: TENANT. Entry: Link tới Composer (không nhúng). API: . Data gap: —. Security gap: —. Người nhận điều hướng được: . Rủi ro: —. Không nên tạo khi: Trùng với tab Thông báo.

---

## S-HOME-ACTIVITIES — Tính năng (lưới chức năng)

- **Component**: `ActivitiesScreen` — `src/features/activities/screens/ActivitiesScreen.tsx`
- **Route file**: `src/app/(app)/(tabs)/activities.tsx` · route `/activities` · params: —
- **Navigator**: Tabs: (app)/(tabs) [AppTabsLayout] · loại: Tab · cha: NAV-TABS
- **Mục đích nghiệp vụ** (INFERRED): Hub dẫn tới các chức năng theo quyền/feature flag; có quick actions
- **Business Context**: Hub dẫn tới các chức năng theo quyền/feature flag; có quick actions. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Điều hướng chính (Home/Tính năng/Khám phá/Hỗ trợ).
- **Entity chính**: —
- **Nguồn → màn này**: S-HOME-DASH · **màn này → đích**: S-MKT-LEADS, S-COURSE-LIST, S-LEAVE-REVIEW, S-STUDENT-LIST, S-COACH-LIST, S-ADMIN-ROLES, S-ADMIN-POSITIONS, S-USER-LIST, S-ADMIN-DEVICES, S-BRANCH-LIST, S-SPAR-LOBBY, S-MKT-OVERVIEW, S-MKT-ENROLL, S-MKT-CONTENT, S-MKT-TEAM, S-MKT-SETTINGS
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P2 69/100 · REQUIRES*VERIFICATION: Thẻ "Gửi thông báo" trong nhóm Vận hành cho người có quyền. Người tạo: Người có capabilities.canSend. Người nhận: Tùy picker. Target: TENANT/mọi loại. Entry: Thẻ trong lưới ACTIVITIES_GROUPS (activities.constants.tsx) có requiredPermissions. API: BE sẵn sàng. Data gap: ACTIVITIES_GROUPS dùng requiredPermissions kiểu Permission; permission ANNOUNCEMENT*_ chưa có trong permissions.ts. Security gap: Cần đồng bộ permission mới (permissions.ts:14-204 không có ANNOUNCEMENT\__). Người nhận điều hướng được: —. Rủi ro: Trùng với entry khác. Không nên tạo khi: —.

---

## S-HOME-EXPLORE — Khám phá

- **Component**: `ExploreScreen` — `src/features/explore/screens/ExploreScreen.tsx`
- **Route file**: `src/app/(app)/(tabs)/explore.tsx` · route `/explore` · params: —
- **Navigator**: Tabs: (app)/(tabs) [AppTabsLayout] · loại: Tab · cha: NAV-TABS
- **Mục đích nghiệp vụ** (INFERRED): Tab ẩn (display:false trong APP_TABS)
- **Business Context**: Tab ẩn (display:false trong APP_TABS). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Điều hướng chính (Home/Tính năng/Khám phá/Hỗ trợ).
- **Entity chính**: —
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED (tab ẩn display:false)

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn điều hướng chung/hỗ trợ.

---

## S-HOME-SUPPORT — Hỗ trợ khách hàng

- **Component**: `CustomerSupportScreen` — `src/features/support/screens/CustomerSupportScreen.tsx`
- **Route file**: `src/app/(app)/support.tsx` · route `/support` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: NAV-ROOT
- **Mục đích nghiệp vụ** (INFERRED): Màn hỗ trợ
- **Business Context**: Màn hỗ trợ. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Điều hướng chính (Home/Tính năng/Khám phá/Hỗ trợ).
- **Entity chính**: —
- **Nguồn → màn này**: — · **màn này → đích**: S-CHAT
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: useAuthSession; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn điều hướng chung/hỗ trợ.

---
