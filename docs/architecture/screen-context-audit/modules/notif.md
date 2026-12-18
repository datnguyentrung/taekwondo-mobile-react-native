# Module M-NOTIF — Thông báo

Feature dirs: `src/features/notification`

Sơ đồ điều hướng: [notif-navigation.svg](notif-navigation.svg)

> Trạng thái thông tin: VERIFIED = đọc source có trích dẫn file:line; INFERRED = suy ra từ phân tích tĩnh; UNKNOWN = chưa xác định. Mọi đề xuất Notification là PROPOSED.

| Screen ID | Tên | Route | Priority Notification |
|---|---|---|---|
| S-NOTIF-INBOX | Hộp thư thông báo | `/notifications` | P1 (89) |
| S-NOTIF-PREFS | Cài đặt thông báo cá nhân | `/account/notification-preferences` | NOT_RECOMMENDED (26) |
| S-NOTIF-POLICY | Cấu hình chính sách thông báo (tenant) | `/admin/notification-policies` | NOT_RECOMMENDED (26) |
| S-NOTIF-ANNOUNCE | Gửi thông báo thủ công (hiện có) | `/admin/announcements` | P1 (87) |
| S-NOTIF-DETAIL | Chi tiết thông báo | `/notifications/[notificationRecipientId]` | NOT_RECOMMENDED (26) |

## S-NOTIF-INBOX — Hộp thư thông báo

- **Component**: `NotificationScreen` — `src/features/notification/screens/NotificationScreen.tsx`
- **Route file**: `src/app/(app)/(tabs)/notifications.tsx` · route `/notifications` · params: —
- **Navigator**: Tabs: (app)/(tabs) [AppTabsLayout] · loại: Tab · cha: NAV-TABS
- **Mục đích nghiệp vụ** (VERIFIED): Inbox thông báo của người dùng (đọc/lọc/đánh dấu đã đọc)
- **Business Context**: Hộp thư thông báo của chính người dùng: danh sách, lọc theo loại, đánh dấu đã đọc, badge chưa đọc. Phạm vi: CÁ NHÂN (người nhận).
- **Entity chính**: NotificationRecipient, Notification
- **Nguồn → màn này**: S-HOME-DASH · **màn này → đích**: S-NOTIF-DETAIL
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `notificationRecipientId` | string | API /notification-recipients/mine | Có | Không | Không (là phía người nhận) | `src/features/notification/api/notification.dto.ts:284-299` | VERIFIED |
| `contextPersonId` | string\|null | API | Có | Có | Không | `src/features/notification/api/notification.dto.ts:287` | VERIFIED |

**Data & API**: vào màn: GET /notification-recipients/mine; GET /notification-recipients/mine/unread-count; hành động: PATCH read; mark all read; DTO: MineListParams; cần truy vấn thêm: GET /notifications/announcements/capabilities (chưa có client)

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-NOTIF-INBOX-1 | Lọc | Header Action | `NotificationScreen.tsx:167-173` | Luôn hiện | Mở O-NOTIF-FILTER |
| A-NOTIF-INBOX-2 | Đánh dấu tất cả đã đọc | Header Action | `NotificationScreen.tsx:174-181` | unreadCount>0 | mutation |

**Authorization Context**: truy cập: Tab; hiển thị theo canOpenNotifications ở AccountScreen cho mục cài đặt; theo hành động: —; backend: BE yêu cầu đăng nhập cho capabilities

**Notification (PROPOSED)** — P1 89/100 · REQUIRES_VERIFICATION: Admin tạo thông báo toàn trung tâm; điểm vào chung cho mọi loại target. Người tạo: Người có capabilities.canSend (ANNOUNCEMENT_SEND_TENANT/ASSIGNED). Người nhận: Toàn trung tâm hoặc nhóm do người gửi chọn (STUDENT/GUARDIAN/STAFF). Target: TENANT + mọi loại (qua picker /targets). Entry: Header Action (HeaderActionButton cạnh nút Lọc, NotificationScreen.tsx:167) chỉ hiện khi capabilities.canSend. API: BE sẵn sàng (capabilities/targets/preview/send); FE chưa có client. Data gap: Chưa có client capabilities/targets; chưa có màn lịch sử/retry. Security gap: FE hiện không đọc capabilities; gate đang theo role SYSTEM_ADMIN (AccountScreen.tsx:127). Người nhận điều hướng được: Người nhận mở chi tiết, nhưng resolveNotificationHref trả null cho ANNOUNCEMENT (notificationNavigationRegistry.ts:518-520) → không có deep link. Rủi ro: Gửi nhầm toàn tenant; gửi trùng (đã có clientRequestId idempotency). Không nên tạo khi: Khi capabilities.canSend=false hoặc target type không được phép.

---

## S-NOTIF-PREFS — Cài đặt thông báo cá nhân

- **Component**: `NotificationPreferencesScreen` — `src/features/notification/screens/NotificationPreferencesScreen.tsx`
- **Route file**: `src/app/(app)/account/notification-preferences.tsx` · route `/account/notification-preferences` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-ACCOUNT-DRAWER
- **Mục đích nghiệp vụ** (INFERRED): Bật/tắt nhóm thông báo + push (GET/PUT /notifications/preferences/mine)
- **Business Context**: Bật/tắt nhóm thông báo + push (GET/PUT /notifications/preferences/mine). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Thông báo.
- **Entity chính**: Notification, NotificationRecipient
- **Nguồn → màn này**: S-ACCOUNT-DRAWER · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn cấu hình/chi tiết thông báo, không phải điểm tạo nội dung.

---

## S-NOTIF-POLICY — Cấu hình chính sách thông báo (tenant)

- **Component**: `TenantNotificationPolicyScreen` — `src/features/notification/screens/TenantNotificationPolicyScreen.tsx`
- **Route file**: `src/app/(app)/admin/notification-policies.tsx` · route `/admin/notification-policies` · params: —
- **Navigator**: Stack lồng: (app)/admin · loại: Stack · cha: S-ACCOUNT-DRAWER
- **Mục đích nghiệp vụ** (INFERRED): Bật/tắt/ghi đè chính sách thông báo theo tenant
- **Business Context**: Bật/tắt/ghi đè chính sách thông báo theo tenant. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Thông báo.
- **Entity chính**: Notification, NotificationRecipient
- **Nguồn → màn này**: S-ACCOUNT-DRAWER · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn cấu hình/chi tiết thông báo, không phải điểm tạo nội dung.

---

## S-NOTIF-ANNOUNCE — Gửi thông báo thủ công (hiện có)

- **Component**: `ManualAnnouncementScreen` — `src/features/notification/screens/ManualAnnouncementScreen.tsx`
- **Route file**: `src/app/(app)/admin/announcements.tsx` · route `/admin/announcements` · params: —
- **Navigator**: Stack lồng: (app)/admin · loại: Stack · cha: S-ACCOUNT-DRAWER
- **Mục đích nghiệp vụ** (VERIFIED): Màn gửi announcement toàn cục đã tồn tại; menu chỉ hiện với role SYSTEM_ADMIN
- **Business Context**: Form gửi thông báo thủ công hiện có: tiêu đề, nội dung, khẩn, ô vai trò dạng text, Xem trước (số người nhận), Gửi ngay. Phạm vi: TENANT hoặc ROLE nhập tay.
- **Entity chính**: Announcement · liên quan: Role
- **Nguồn → màn này**: S-ACCOUNT-DRAWER · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `roleCodes` | string[] từ CSV | Người dùng nhập tay | Có | Có | Có nhưng dễ sai chính tả | `src/features/notification/screens/ManualAnnouncementScreen.tsx:31-43` | VERIFIED |
| `clientRequestId` | string | Sinh trong state: "ann-<Date.now()>-<rand>" | Có | Không | BE yêu cầu UUID | `src/features/notification/screens/ManualAnnouncementScreen.tsx:27-29` | VERIFIED |

**Data & API**: vào màn: UNKNOWN; hành động: POST /notifications/announcements/preview; POST /notifications/announcements/send; DTO: AnnouncementRequest {title,body,urgent,clientRequestId?,userIds?,roleCodes?}; cần truy vấn thêm: targets, audiences, capabilities, lịch sử, retry

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-NOTIF-ANNOUNCE-1 | Xem trước | Nút | `ManualAnnouncementScreen.tsx:119-125` | title&&body | preview → recipientCount |
| A-NOTIF-ANNOUNCE-2 | Gửi ngay | Nút | `ManualAnnouncementScreen.tsx:126-136` | title&&body | send → toast; không điều hướng; không xác nhận trước khi gửi |

**Authorization Context**: truy cập: Route không guard; menu chỉ hiện với roles gồm SYSTEM_ADMIN (AccountScreen.tsx:127-131); theo hành động: Không có kiểm tra ANNOUNCEMENT_* ở FE (permissions.ts không có hằng số này); backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — P1 87/100 · REQUIRES_VERIFICATION: Màn gửi thủ công hiện có — nền tảng để nâng cấp thành Composer. Người tạo: SYSTEM_ADMIN (gate ở menu). Người nhận: Role code nhập tay hoặc toàn trung tâm khi để trống. Target: ROLE (roleCodes) — màn hiện chỉ hỗ trợ roleCodes tự nhập. Entry: Đã có: menu "Gửi thông báo thủ công" trong AccountScreen drawer (AccountScreen.tsx:130). API: FE gọi /notifications/announcements/{preview,send} với body {title, body, urgent, clientRequestId, roleCodes} — dùng trường roleCodes mà BE guide ghi deprecated; chưa dùng targets/audiences. Data gap: Không có picker target; roleCsv là ô nhập tay (ManualAnnouncementScreen.tsx:96-101); clientRequestId dạng "ann-<time>-<rand>" (dòng 27-29) KHÔNG phải UUID trong khi BE bắt buộc UUID. Security gap: Gate chỉ ở menu theo role SYSTEM_ADMIN; route /admin/announcements không có RequirePermission. Người nhận điều hướng được: Không có deep link cho ANNOUNCEMENT. Rủi ro: Body deprecated + clientRequestId sai định dạng có thể bị BE từ chối (UNVERIFIED chạy thực tế). Không nên tạo khi: —.

---

## S-NOTIF-DETAIL — Chi tiết thông báo

- **Component**: `NotificationDetailScreen` — `src/features/notification/screens/NotificationDetailScreen.tsx`
- **Route file**: `src/app/(app)/notifications/[notificationRecipientId].tsx` · route `/notifications/[notificationRecipientId]` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-NOTIF-INBOX
- **Mục đích nghiệp vụ** (INFERRED): Xem nội dung + điều hướng tới đối tượng liên quan (registry)
- **Business Context**: Xem nội dung + điều hướng tới đối tượng liên quan (registry). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Thông báo.
- **Entity chính**: Notification, NotificationRecipient
- **Nguồn → màn này**: S-NOTIF-INBOX · **màn này → đích**: X-PUSH-TAP
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: useNotificationDetail; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn cấu hình/chi tiết thông báo, không phải điểm tạo nội dung.

---

