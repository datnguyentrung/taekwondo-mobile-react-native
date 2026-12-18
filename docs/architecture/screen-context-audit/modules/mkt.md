# Module M-MKT — Marketing & CRM

Feature dirs: `src/features/marketing`, `src/features/crm`, `src/features/facebook`

Sơ đồ điều hướng: [mkt-navigation.svg](mkt-navigation.svg)

> Trạng thái thông tin: VERIFIED = đọc source có trích dẫn file:line; INFERRED = suy ra từ phân tích tĩnh; UNKNOWN = chưa xác định. Mọi đề xuất Notification là PROPOSED.

| Screen ID | Tên | Route | Priority Notification |
|---|---|---|---|
| S-MKT-OVERVIEW | Marketing: Tổng quan | `/marketing` | NOT_RECOMMENDED (26) |
| S-MKT-ENROLL | Marketing: Tuyển sinh | `/marketing/enrollment` | NOT_RECOMMENDED (26) |
| S-MKT-LEADS | Danh sách lead | `/marketing/leads` | NOT_RECOMMENDED (26) |
| S-MKT-LEAD-CREATE | Tạo lead | `/marketing/leads/create` | NOT_RECOMMENDED (26) |
| S-MKT-LEAD-DETAIL | Chi tiết lead | `/marketing/leads/[id]` | NOT_RECOMMENDED (26) |
| S-MKT-LEAD-EDIT | Sửa lead | `/marketing/leads/[id]/edit` | NOT_RECOMMENDED (26) |
| S-MKT-CONTENT | Marketing: Nội dung | `/marketing/content` | NOT_RECOMMENDED (26) |
| S-MKT-CONTENT-DETAIL | Chi tiết nội dung | `/marketing/content/[id]` | NOT_RECOMMENDED (26) |
| S-MKT-CONTENT-CREATE | Khai báo nội dung | `/marketing/content/create` | NOT_RECOMMENDED (26) |
| S-MKT-CONTENT-CREATE2 | Khai báo chi tiết nội dung | `/marketing/content/create-details` | NOT_RECOMMENDED (26) |
| S-MKT-CONTENT-PUB | Nội dung đã đăng | `/marketing/content/published` | NOT_RECOMMENDED (26) |
| S-MKT-CONTENT-GROWTH | Lịch sử tăng trưởng nội dung | `/marketing/content/growth-history` | NOT_RECOMMENDED (26) |
| S-MKT-GROUPS | Nhóm marketing | `/marketing/groups` | NOT_RECOMMENDED (26) |
| S-MKT-GROUP-DETAIL | Chi tiết nhóm marketing | `/marketing/groups/[id]` | NOT_RECOMMENDED (26) |
| S-MKT-GROUP-KPI | KPI nhóm marketing | `/marketing/groups/[id]/kpi` | NOT_RECOMMENDED (26) |
| S-MKT-TEAM | Đội ngũ marketing | `/marketing/team` | NOT_RECOMMENDED (26) |
| S-MKT-STAFF-DETAIL | Chi tiết nhân sự marketing | `/marketing/staff/[id]` | NOT_RECOMMENDED (26) |
| S-MKT-STAFF-CREATE | Thêm nhân sự marketing | `/marketing/staff/create` | NOT_RECOMMENDED (26) |
| S-MKT-SETTINGS | Thông số marketing | `/marketing/settings` | NOT_RECOMMENDED (26) |
| S-MKT-SOCIAL | Tài khoản mạng xã hội | `/marketing/social-accounts` | NOT_RECOMMENDED (26) |
| S-MKT-SOCIAL-DETAIL | Chi tiết tài khoản MXH | `/marketing/social-accounts/[id]` | NOT_RECOMMENDED (26) |
| S-MKT-SOCIAL-CREATE | Thêm tài khoản MXH | `/marketing/social-accounts/create` | NOT_RECOMMENDED (26) |
| S-MKT-SOCIAL-CONNECT | Kết nối tài khoản MXH | `/marketing/social-accounts/connect` | NOT_RECOMMENDED (26) |

## S-MKT-OVERVIEW — Marketing: Tổng quan

- **Component**: `MarketingOverviewScreen` — `src/features/marketing/screens/MarketingOverviewScreen.tsx`
- **Route file**: `src/app/(app)/marketing/index.tsx` · route `/marketing` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-HOME-ACTIVITIES
- **Mục đích nghiệp vụ** (INFERRED): Dashboard marketing
- **Business Context**: Dashboard marketing. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-HOME-ACTIVITIES · **màn này → đích**: S-MKT-SETTINGS, S-MKT-ENROLL
- **Guard**: route=—; layout=—; featureFlag=marketing-overview; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: FeatureFlag marketing-overview; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-ENROLL — Marketing: Tuyển sinh

- **Component**: `MarketingEnrollmentScreen` — `src/features/marketing/screens/MarketingEnrollmentScreen.tsx`
- **Route file**: `src/app/(app)/marketing/enrollment.tsx` · route `/marketing/enrollment` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-OVERVIEW
- **Mục đích nghiệp vụ** (INFERRED): Tab tuyển sinh
- **Business Context**: Tab tuyển sinh. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-HOME-ACTIVITIES, S-MKT-OVERVIEW · **màn này → đích**: S-MKT-SETTINGS
- **Guard**: route=—; layout=—; featureFlag=marketing-enrollment; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: FeatureFlag marketing-enrollment; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-LEADS — Danh sách lead

- **Component**: `LeadsScreen` — `src/features/crm/screens/LeadsScreen.tsx`
- **Route file**: `src/app/(app)/marketing/leads/index.tsx` · route `/marketing/leads` · params: `status`, `acquisitionSource`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-OVERVIEW
- **Mục đích nghiệp vụ** (INFERRED): Lead
- **Business Context**: Lead. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-HOME-ACTIVITIES, S-MKT-LEAD-DETAIL, S-MKT-STAFF-DETAIL · **màn này → đích**: S-MKT-LEAD-CREATE, S-MKT-LEAD-DETAIL
- **Guard**: route=LEAD_READ; layout=—; featureFlag=marketing-enrollment; roleString=—; permission hành động (file-level, INFERRED)=LEAD_CREATE
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `status` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/marketing/leads/index.tsx` | VERIFIED |
| `acquisitionSource` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/marketing/leads/index.tsx` | VERIFIED |

**Data & API**: vào màn: useLeadsQuery; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-MKT-LEADS-1 | Trạng thái | UNKNOWN (auto) | `src/features/crm/screens/LeadsScreen.tsx:97` | UNKNOWN | UNKNOWN |
| A-MKT-LEADS-2 | Nền tảng tiếp cận | UNKNOWN (auto) | `src/features/crm/screens/LeadsScreen.tsx:114` | UNKNOWN | UNKNOWN |
| A-MKT-LEADS-3 | Thêm ghi danh | UNKNOWN (auto) | `src/features/crm/screens/LeadsScreen.tsx:193` | UNKNOWN | UNKNOWN |
| A-MKT-LEADS-4 | Lọc danh sách ghi danh | UNKNOWN (auto) | `src/features/crm/screens/LeadsScreen.tsx:283` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: RequirePermission LEAD_READ; FeatureFlag marketing-enrollment; theo hành động: LEAD_CREATE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-LEAD-CREATE — Tạo lead

- **Component**: `CreateLeadScreen` — `src/features/crm/screens/CreateLeadScreen.tsx`
- **Route file**: `src/app/(app)/marketing/leads/create.tsx` · route `/marketing/leads/create` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-LEADS
- **Mục đích nghiệp vụ** (INFERRED): Tạo lead
- **Business Context**: Tạo lead. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-MKT-LEADS · **màn này → đích**: —
- **Guard**: route=LEAD_CREATE; layout=—; featureFlag=marketing-enrollment; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: useCreateLeadMutation; useUpdateLeadMutation; useLeadDetailQuery; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-MKT-LEAD-CREATE-1 | Hoàn tác | UNKNOWN (auto) | `src/features/crm/screens/CreateLeadScreen.tsx:333` | UNKNOWN | UNKNOWN |
| A-MKT-LEAD-CREATE-2 | Tháng ${i + 1} | UNKNOWN (auto) | `src/features/crm/screens/CreateLeadScreen.tsx:463` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: RequirePermission LEAD_CREATE; FeatureFlag marketing-enrollment; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-LEAD-DETAIL — Chi tiết lead

- **Component**: `LeadDetailScreen` — `src/features/crm/screens/LeadDetailScreen.tsx`
- **Route file**: `src/app/(app)/marketing/leads/[id]/index.tsx` · route `/marketing/leads/[id]` · params: `id`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-LEADS
- **Mục đích nghiệp vụ** (INFERRED): Chi tiết lead; đặt lịch học thử
- **Business Context**: Chi tiết lead; đặt lịch học thử. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-MKT-LEADS, X-PUSH-TAP · **màn này → đích**: S-MKT-LEADS, S-MKT-LEAD-EDIT, S-HIST-TRIAL, S-SESSION-SUPP-GLOBAL
- **Guard**: route=LEAD_READ; layout=—; featureFlag=marketing-enrollment; roleString=—; permission hành động (file-level, INFERRED)=LEAD_UPDATE, LEAD_DELETE, TRIAL_REGISTRATION_CREATE
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `id` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/marketing/leads/[id]/index.tsx` | VERIFIED |

**Data & API**: vào màn: useLeadDetailQuery; useDeleteLeadMutation; useUpdateLeadMutation; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-MKT-LEAD-DETAIL-1 | Chỉnh sửa | UNKNOWN (auto) | `src/features/crm/screens/LeadDetailScreen.tsx:156` | UNKNOWN | UNKNOWN |
| A-MKT-LEAD-DETAIL-2 | Chỉnh sửa ghi danh | UNKNOWN (auto) | `src/features/crm/screens/LeadDetailScreen.tsx:157` | UNKNOWN | UNKNOWN |
| A-MKT-LEAD-DETAIL-3 | Lịch sử tập thử | UNKNOWN (auto) | `src/features/crm/screens/LeadDetailScreen.tsx:165` | UNKNOWN | UNKNOWN |
| A-MKT-LEAD-DETAIL-4 | Xem lịch sử tập thử | UNKNOWN (auto) | `src/features/crm/screens/LeadDetailScreen.tsx:166` | UNKNOWN | UNKNOWN |
| A-MKT-LEAD-DETAIL-5 | Xóa ghi danh | UNKNOWN (auto) | `src/features/crm/screens/LeadDetailScreen.tsx:178` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: RequirePermission LEAD_READ; FeatureFlag marketing-enrollment; theo hành động: LEAD_UPDATE, LEAD_DELETE, TRIAL_REGISTRATION_CREATE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-LEAD-EDIT — Sửa lead

- **Component**: `CreateLeadScreen` — `src/features/crm/screens/CreateLeadScreen.tsx`
- **Route file**: `src/app/(app)/marketing/leads/[id]/edit.tsx` · route `/marketing/leads/[id]/edit` · params: `id`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-LEAD-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Sửa lead
- **Business Context**: Sửa lead. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-MKT-LEAD-DETAIL · **màn này → đích**: —
- **Guard**: route=LEAD_UPDATE; layout=—; featureFlag=marketing-enrollment; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `id` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/marketing/leads/[id]/edit.tsx` | VERIFIED |

**Data & API**: vào màn: useCreateLeadMutation; useUpdateLeadMutation; useLeadDetailQuery; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-MKT-LEAD-EDIT-1 | Hoàn tác | UNKNOWN (auto) | `src/features/crm/screens/CreateLeadScreen.tsx:333` | UNKNOWN | UNKNOWN |
| A-MKT-LEAD-EDIT-2 | Tháng ${i + 1} | UNKNOWN (auto) | `src/features/crm/screens/CreateLeadScreen.tsx:463` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: RequirePermission LEAD_UPDATE; FeatureFlag marketing-enrollment; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-CONTENT — Marketing: Nội dung

- **Component**: `MarketingContentScreen` — `src/features/marketing/screens/MarketingContentScreen.tsx`
- **Route file**: `src/app/(app)/marketing/content.tsx` · route `/marketing/content` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-OVERVIEW
- **Mục đích nghiệp vụ** (INFERRED): Danh sách nội dung
- **Business Context**: Danh sách nội dung. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-HOME-ACTIVITIES · **màn này → đích**: S-MKT-SETTINGS
- **Guard**: route=—; layout=—; featureFlag=marketing-content; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: FeatureFlag marketing-content; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-CONTENT-DETAIL — Chi tiết nội dung

- **Component**: `ContentDetailScreen` — `src/features/marketing/screens/ContentDetailScreen.tsx`
- **Route file**: `src/app/(app)/marketing/content/[id].tsx` · route `/marketing/content/[id]` · params: `id`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-CONTENT
- **Mục đích nghiệp vụ** (INFERRED): Chi tiết + đồng bộ
- **Business Context**: Chi tiết + đồng bộ. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-MKT-CONTENT-PUB, X-PUSH-TAP · **màn này → đích**: S-MKT-CONTENT-GROWTH
- **Guard**: route=—; layout=—; featureFlag=marketing-content; roleString=—; permission hành động (file-level, INFERRED)=MARKETING_CONTENT_SYNC_UPDATE
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `id` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/marketing/content/[id].tsx` | VERIFIED |

**Data & API**: vào màn: useMarketingContentDetail; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-MKT-CONTENT-DETAIL-1 | Chỉnh sửa | UNKNOWN (auto) | `src/features/marketing/screens/ContentDetailScreen.tsx:109` | UNKNOWN | UNKNOWN |
| A-MKT-CONTENT-DETAIL-2 | Xem bài đăng gốc | UNKNOWN (auto) | `src/features/marketing/screens/ContentDetailScreen.tsx:116` | UNKNOWN | UNKNOWN |
| A-MKT-CONTENT-DETAIL-3 | Xóa nội dung | UNKNOWN (auto) | `src/features/marketing/screens/ContentDetailScreen.tsx:137` | UNKNOWN | UNKNOWN |
| A-MKT-CONTENT-DETAIL-4 | Xem lịch sử tăng trưởng | UNKNOWN (auto) | `src/features/marketing/screens/ContentDetailScreen.tsx:293` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag marketing-content; theo hành động: MARKETING_CONTENT_SYNC_UPDATE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-CONTENT-CREATE — Khai báo nội dung

- **Component**: `DeclareContentScreen` — `src/features/marketing/screens/DeclareContentScreen.tsx`
- **Route file**: `src/app/(app)/marketing/content/create.tsx` · route `/marketing/content/create` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-CONTENT
- **Mục đích nghiệp vụ** (INFERRED): Khai báo nội dung bước 1
- **Business Context**: Khai báo nội dung bước 1. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-MKT-CONTENT-PUB · **màn này → đích**: S-MKT-CONTENT-CREATE2
- **Guard**: route=—; layout=—; featureFlag=marketing-content; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-MKT-CONTENT-CREATE-1 | ID bài trên nền tảng | UNKNOWN (auto) | `src/features/marketing/screens/DeclareContentScreen.tsx:241` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag marketing-content; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-CONTENT-CREATE2 — Khai báo chi tiết nội dung

- **Component**: `DeclareContentDetailsScreen` — `src/features/marketing/screens/DeclareContentDetailsScreen.tsx`
- **Route file**: `src/app/(app)/marketing/content/create-details.tsx` · route `/marketing/content/create-details` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-CONTENT
- **Mục đích nghiệp vụ** (INFERRED): Khai báo bước 2
- **Business Context**: Khai báo bước 2. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-MKT-CONTENT-CREATE · **màn này → đích**: —
- **Guard**: route=MARKETING_CONTENT_CREATE; layout=—; featureFlag=marketing-content; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-MKT-CONTENT-CREATE2-1 | Lưu nội dung | UNKNOWN (auto) | `src/features/marketing/screens/DeclareContentDetailsScreen.tsx:363` | UNKNOWN | UNKNOWN |
| A-MKT-CONTENT-CREATE2-2 | Tiêu đề nội dung | UNKNOWN (auto) | `src/features/marketing/screens/DeclareContentDetailsScreen.tsx:408` | UNKNOWN | UNKNOWN |
| A-MKT-CONTENT-CREATE2-3 | Thêm người tham gia | UNKNOWN (auto) | `src/features/marketing/screens/DeclareContentDetailsScreen.tsx:454` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: RequirePermission MARKETING_CONTENT_CREATE; FeatureFlag marketing-content; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-CONTENT-PUB — Nội dung đã đăng

- **Component**: `PublishedContentsScreen` — `src/features/marketing/screens/PublishedContentsScreen.tsx`
- **Route file**: `src/app/(app)/marketing/content/published.tsx` · route `/marketing/content/published` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-CONTENT
- **Mục đích nghiệp vụ** (INFERRED): Danh sách đã đăng
- **Business Context**: Danh sách đã đăng. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-MKT-GROUP-DETAIL, S-MKT-STAFF-DETAIL, S-MKT-SOCIAL-DETAIL · **màn này → đích**: S-MKT-CONTENT-CREATE, S-MKT-CONTENT-DETAIL
- **Guard**: route=—; layout=—; featureFlag=marketing-content; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-MKT-CONTENT-PUB-1 | Tất cả | UNKNOWN (auto) | `src/features/marketing/screens/PublishedContentsScreen.tsx:40` | UNKNOWN | UNKNOWN |
| A-MKT-CONTENT-PUB-2 | Hiệu quả cao | UNKNOWN (auto) | `src/features/marketing/screens/PublishedContentsScreen.tsx:41` | UNKNOWN | UNKNOWN |
| A-MKT-CONTENT-PUB-3 | Mới nhất | UNKNOWN (auto) | `src/features/marketing/screens/PublishedContentsScreen.tsx:42` | UNKNOWN | UNKNOWN |
| A-MKT-CONTENT-PUB-4 | Đồng bộ lỗi | UNKNOWN (auto) | `src/features/marketing/screens/PublishedContentsScreen.tsx:50` | UNKNOWN | UNKNOWN |
| A-MKT-CONTENT-PUB-5 | Chưa hỗ trợ đồng bộ | UNKNOWN (auto) | `src/features/marketing/screens/PublishedContentsScreen.tsx:53` | UNKNOWN | UNKNOWN |
| A-MKT-CONTENT-PUB-6 | Hiển thị | UNKNOWN (auto) | `src/features/marketing/screens/PublishedContentsScreen.tsx:192` | UNKNOWN | UNKNOWN |
| A-MKT-CONTENT-PUB-7 | Khoảng thời gian | UNKNOWN (auto) | `src/features/marketing/screens/PublishedContentsScreen.tsx:204` | UNKNOWN | UNKNOWN |
| A-MKT-CONTENT-PUB-8 | Nền tảng | UNKNOWN (auto) | `src/features/marketing/screens/PublishedContentsScreen.tsx:216` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag marketing-content; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-CONTENT-GROWTH — Lịch sử tăng trưởng nội dung

- **Component**: `ContentGrowthHistoryScreen` — `src/features/marketing/screens/ContentGrowthHistoryScreen.tsx`
- **Route file**: `src/app/(app)/marketing/content/growth-history.tsx` · route `/marketing/content/growth-history` · params: `id`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-CONTENT
- **Mục đích nghiệp vụ** (INFERRED): Biểu đồ tăng trưởng (param id)
- **Business Context**: Biểu đồ tăng trưởng (param id). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-MKT-CONTENT-DETAIL · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=marketing-content; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `id` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/marketing/content/growth-history.tsx` | VERIFIED |

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: FeatureFlag marketing-content; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-GROUPS — Nhóm marketing

- **Component**: `MarketingGroupsScreen` — `src/features/marketing/screens/MarketingGroupsScreen.tsx`
- **Route file**: `src/app/(app)/marketing/groups.tsx` · route `/marketing/groups` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-OVERVIEW
- **Mục đích nghiệp vụ** (INFERRED): Danh sách nhóm
- **Business Context**: Danh sách nhóm. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-MKT-SETTINGS · **màn này → đích**: S-MKT-GROUP-DETAIL
- **Guard**: route=—; layout=—; featureFlag=marketing-team; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-MKT-GROUPS-1 | Tạo nhóm | UNKNOWN (auto) | `src/features/marketing/screens/MarketingGroupsScreen.tsx:151` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag marketing-team; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-GROUP-DETAIL — Chi tiết nhóm marketing

- **Component**: `MarketingGroupDetailScreen` — `src/features/marketing/screens/MarketingGroupDetailScreen.tsx`
- **Route file**: `src/app/(app)/marketing/groups/[id]/index.tsx` · route `/marketing/groups/[id]` · params: `id`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-GROUPS
- **Mục đích nghiệp vụ** (INFERRED): Thành viên, tài khoản MXH
- **Business Context**: Thành viên, tài khoản MXH. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-MKT-GROUPS · **màn này → đích**: S-MKT-GROUP-KPI, S-MKT-CONTENT-PUB, S-MKT-SOCIAL, S-MKT-STAFF-DETAIL, S-MKT-SOCIAL-DETAIL, S-MKT-STAFF-CREATE
- **Guard**: route=—; layout=—; featureFlag=marketing-team; roleString=—; permission hành động (file-level, INFERRED)=MARKETING_TEAM_UPDATE, MARKETING_TEAM_MEMBER_CREATE, MARKETING_TEAM_MEMBER_UPDATE, MARKETING_SOCIAL_ACCOUNT_UPDATE
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `id` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/marketing/groups/[id]/index.tsx` | VERIFIED |

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-MKT-GROUP-DETAIL-1 | Tổng quan | UNKNOWN (auto) | `src/features/marketing/screens/MarketingGroupDetailScreen.tsx:62` | UNKNOWN | UNKNOWN |
| A-MKT-GROUP-DETAIL-2 | Thành viên | UNKNOWN (auto) | `src/features/marketing/screens/MarketingGroupDetailScreen.tsx:63` | UNKNOWN | UNKNOWN |
| A-MKT-GROUP-DETAIL-3 | Kênh | UNKNOWN (auto) | `src/features/marketing/screens/MarketingGroupDetailScreen.tsx:64` | UNKNOWN | UNKNOWN |
| A-MKT-GROUP-DETAIL-4 | Lưu thông tin | UNKNOWN (auto) | `src/features/marketing/screens/MarketingGroupDetailScreen.tsx:1127` | UNKNOWN | UNKNOWN |
| A-MKT-GROUP-DETAIL-5 | Chọn trưởng nhóm | UNKNOWN (auto) | `src/features/marketing/screens/MarketingGroupDetailScreen.tsx:923` | UNKNOWN | UNKNOWN |
| A-MKT-GROUP-DETAIL-6 | Hành động thành viên | UNKNOWN (auto) | `src/features/marketing/screens/MarketingGroupDetailScreen.tsx:971` | UNKNOWN | UNKNOWN |
| A-MKT-GROUP-DETAIL-7 | Tùy chọn kênh của nhóm | UNKNOWN (auto) | `src/features/marketing/screens/MarketingGroupDetailScreen.tsx:1060` | UNKNOWN | UNKNOWN |
| A-MKT-GROUP-DETAIL-8 | Chỉnh sửa thông tin nhóm | UNKNOWN (auto) | `src/features/marketing/screens/MarketingGroupDetailScreen.tsx:1116` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag marketing-team; theo hành động: MARKETING_TEAM_UPDATE, MARKETING_TEAM_MEMBER_CREATE, MARKETING_TEAM_MEMBER_UPDATE, MARKETING_SOCIAL_ACCOUNT_UPDATE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-GROUP-KPI — KPI nhóm marketing

- **Component**: `MarketingGroupKpiScreen` — `src/features/marketing/screens/MarketingGroupKpiScreen.tsx`
- **Route file**: `src/app/(app)/marketing/groups/[id]/kpi.tsx` · route `/marketing/groups/[id]/kpi` · params: `id`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-GROUP-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): KPI nhóm
- **Business Context**: KPI nhóm. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-MKT-GROUP-DETAIL, X-PUSH-TAP · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=marketing-team; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `id` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/marketing/groups/[id]/kpi.tsx` | VERIFIED |

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-MKT-GROUP-KPI-1 | Lưu chỉ tiêu nhóm | UNKNOWN (auto) | `src/features/marketing/screens/MarketingGroupKpiScreen.tsx:178` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag marketing-team; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-TEAM — Đội ngũ marketing

- **Component**: `MarketingTeamScreen` — `src/features/marketing/screens/MarketingTeamScreen.tsx`
- **Route file**: `src/app/(app)/marketing/team.tsx` · route `/marketing/team` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-OVERVIEW
- **Mục đích nghiệp vụ** (INFERRED): Danh sách đội ngũ
- **Business Context**: Danh sách đội ngũ. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-HOME-ACTIVITIES · **màn này → đích**: S-MKT-SETTINGS
- **Guard**: route=—; layout=—; featureFlag=marketing-team; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: FeatureFlag marketing-team; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-STAFF-DETAIL — Chi tiết nhân sự marketing

- **Component**: `StaffDetailScreen` — `src/features/marketing/screens/StaffDetailScreen.tsx`
- **Route file**: `src/app/(app)/marketing/staff/[id].tsx` · route `/marketing/staff/[id]` · params: `id`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-OVERVIEW
- **Mục đích nghiệp vụ** (INFERRED): Đặt/sửa mục tiêu
- **Business Context**: Đặt/sửa mục tiêu. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-MKT-GROUP-DETAIL · **màn này → đích**: S-MKT-LEADS, S-MKT-CONTENT-PUB
- **Guard**: route=—; layout=—; featureFlag=marketing-team; roleString=—; permission hành động (file-level, INFERRED)=MARKETING_TARGET_CREATE, MARKETING_TARGET_UPDATE
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `id` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/marketing/staff/[id].tsx` | VERIFIED |

**Data & API**: vào màn: useStaffDetailAnalytics; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-MKT-STAFF-DETAIL-1 | Khoảng thời gian | UNKNOWN (auto) | `src/features/marketing/screens/StaffDetailScreen.tsx:124` | UNKNOWN | UNKNOWN |
| A-MKT-STAFF-DETAIL-2 | Chỉ tiêu học viên đóng phí | UNKNOWN (auto) | `src/features/marketing/screens/StaffDetailScreen.tsx:117` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag marketing-team; theo hành động: MARKETING_TARGET_CREATE, MARKETING_TARGET_UPDATE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-STAFF-CREATE — Thêm nhân sự marketing

- **Component**: `CreateMarketingStaffScreen` — `src/features/marketing/screens/CreateMarketingStaffScreen.tsx`
- **Route file**: `src/app/(app)/marketing/staff/create.tsx` · route `/marketing/staff/create` · params: `defaultGroupId`, `lockGroup`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-OVERVIEW
- **Mục đích nghiệp vụ** (INFERRED): defaultGroupId, lockGroup
- **Business Context**: defaultGroupId, lockGroup. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-MKT-GROUP-DETAIL · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=marketing-team; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `defaultGroupId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/marketing/staff/create.tsx` | VERIFIED |
| `lockGroup` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/marketing/staff/create.tsx` | VERIFIED |

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-MKT-STAFF-CREATE-1 | Thành viên | UNKNOWN (auto) | `src/features/marketing/screens/CreateMarketingStaffScreen.tsx:26` | UNKNOWN | UNKNOWN |
| A-MKT-STAFF-CREATE-2 | Trưởng nhóm | UNKNOWN (auto) | `src/features/marketing/screens/CreateMarketingStaffScreen.tsx:27` | UNKNOWN | UNKNOWN |
| A-MKT-STAFF-CREATE-3 | Thêm nhân sự | UNKNOWN (auto) | `src/features/marketing/screens/CreateMarketingStaffScreen.tsx:257` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag marketing-team; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-SETTINGS — Thông số marketing

- **Component**: `MarketingSettingsScreen` — `src/features/marketing/screens/MarketingSettingsScreen.tsx`
- **Route file**: `src/app/(app)/marketing/settings.tsx` · route `/marketing/settings` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-OVERVIEW
- **Mục đích nghiệp vụ** (INFERRED): Cấu hình thông số
- **Business Context**: Cấu hình thông số. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-HOME-ACTIVITIES, S-MKT-OVERVIEW, S-MKT-ENROLL, S-MKT-CONTENT, S-MKT-TEAM · **màn này → đích**: S-MKT-GROUPS, S-MKT-SOCIAL
- **Guard**: route=—; layout=—; featureFlag=marketing-settings; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: FeatureFlag marketing-settings; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-SOCIAL — Tài khoản mạng xã hội

- **Component**: `MarketingSocialAccountsScreen` — `src/features/marketing/screens/MarketingSocialAccountsScreen.tsx`
- **Route file**: `src/app/(app)/marketing/social-accounts/index.tsx` · route `/marketing/social-accounts` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-OVERVIEW
- **Mục đích nghiệp vụ** (INFERRED): Danh sách tài khoản MXH
- **Business Context**: Danh sách tài khoản MXH. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-MKT-GROUP-DETAIL, S-MKT-SETTINGS, S-MKT-SOCIAL-CONNECT · **màn này → đích**: S-MKT-SOCIAL-CREATE, S-MKT-SOCIAL-DETAIL
- **Guard**: route=—; layout=—; featureFlag=marketing-content; roleString=—; permission hành động (file-level, INFERRED)=MARKETING_SOCIAL_ACCOUNT_READ, MARKETING_SOCIAL_ACCOUNT_CREATE
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-MKT-SOCIAL-1 | Nền tảng | UNKNOWN (auto) | `src/features/marketing/screens/MarketingSocialAccountsScreen.tsx:259` | UNKNOWN | UNKNOWN |
| A-MKT-SOCIAL-2 | Thêm kênh mới | UNKNOWN (auto) | `src/features/marketing/screens/MarketingSocialAccountsScreen.tsx:123` | UNKNOWN | UNKNOWN |
| A-MKT-SOCIAL-3 | Lọc kênh quản lý | UNKNOWN (auto) | `src/features/marketing/screens/MarketingSocialAccountsScreen.tsx:238` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag marketing-content; theo hành động: MARKETING_SOCIAL_ACCOUNT_READ, MARKETING_SOCIAL_ACCOUNT_CREATE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-SOCIAL-DETAIL — Chi tiết tài khoản MXH

- **Component**: `SocialAccountDetailScreen` — `src/features/marketing/screens/SocialAccountDetailScreen.tsx`
- **Route file**: `src/app/(app)/marketing/social-accounts/[id].tsx` · route `/marketing/social-accounts/[id]` · params: `id`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-SOCIAL
- **Mục đích nghiệp vụ** (INFERRED): Chi tiết tài khoản
- **Business Context**: Chi tiết tài khoản. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-MKT-GROUP-DETAIL, S-MKT-SOCIAL, X-PUSH-TAP · **màn này → đích**: S-MKT-CONTENT-PUB
- **Guard**: route=—; layout=—; featureFlag=marketing-content; roleString=—; permission hành động (file-level, INFERRED)=MARKETING_SOCIAL_ACCOUNT_READ, MARKETING_SOCIAL_ACCOUNT_UPDATE
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `id` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/marketing/social-accounts/[id].tsx` | VERIFIED |

**Data & API**: vào màn: useSocialAccountDetail; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-MKT-SOCIAL-DETAIL-1 | Hiệu suất | UNKNOWN (auto) | `src/features/marketing/screens/SocialAccountDetailScreen.tsx:68` | UNKNOWN | UNKNOWN |
| A-MKT-SOCIAL-DETAIL-2 | Nhóm quản lý | UNKNOWN (auto) | `src/features/marketing/screens/SocialAccountDetailScreen.tsx:69` | UNKNOWN | UNKNOWN |
| A-MKT-SOCIAL-DETAIL-3 | Cấu hình | UNKNOWN (auto) | `src/features/marketing/screens/SocialAccountDetailScreen.tsx:70` | UNKNOWN | UNKNOWN |
| A-MKT-SOCIAL-DETAIL-4 | Kiểm tra kết nối | UNKNOWN (auto) | `src/features/marketing/screens/SocialAccountDetailScreen.tsx:424` | UNKNOWN | UNKNOWN |
| A-MKT-SOCIAL-DETAIL-5 | Thêm nhóm | UNKNOWN (auto) | `src/features/marketing/screens/SocialAccountDetailScreen.tsx:552` | UNKNOWN | UNKNOWN |
| A-MKT-SOCIAL-DETAIL-6 | Chọn khoảng thời gian | UNKNOWN (auto) | `src/features/marketing/screens/SocialAccountDetailScreen.tsx:730` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag marketing-content; theo hành động: MARKETING_SOCIAL_ACCOUNT_READ, MARKETING_SOCIAL_ACCOUNT_UPDATE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-SOCIAL-CREATE — Thêm tài khoản MXH

- **Component**: `CreateSocialAccountInfoScreen` — `src/features/marketing/screens/CreateSocialAccountInfoScreen.tsx`
- **Route file**: `src/app/(app)/marketing/social-accounts/create.tsx` · route `/marketing/social-accounts/create` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-SOCIAL
- **Mục đích nghiệp vụ** (INFERRED): Thông tin tài khoản
- **Business Context**: Thông tin tài khoản. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-MKT-SOCIAL · **màn này → đích**: S-MKT-SOCIAL-CONNECT
- **Guard**: route=—; layout=—; featureFlag=marketing-content; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-MKT-SOCIAL-CREATE-1 | Tiếp tục | UNKNOWN (auto) | `src/features/marketing/screens/CreateSocialAccountInfoScreen.tsx:87` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag marketing-content; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

## S-MKT-SOCIAL-CONNECT — Kết nối tài khoản MXH

- **Component**: `ConnectSocialAccountTokenScreen` — `src/features/marketing/screens/ConnectSocialAccountTokenScreen.tsx`
- **Route file**: `src/app/(app)/marketing/social-accounts/connect.tsx` · route `/marketing/social-accounts/connect` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-MKT-SOCIAL
- **Mục đích nghiệp vụ** (INFERRED): Nhập token kết nối
- **Business Context**: Nhập token kết nối. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Marketing & CRM.
- **Entity chính**: Lead, MarketingContent
- **Nguồn → màn này**: S-MKT-SOCIAL-CREATE · **màn này → đích**: S-MKT-SOCIAL
- **Guard**: route=—; layout=—; featureFlag=marketing-content; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-MKT-SOCIAL-CONNECT-1 | Lưu kênh | UNKNOWN (auto) | `src/features/marketing/screens/ConnectSocialAccountTokenScreen.tsx:169` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag marketing-content; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Lead/nội dung marketing không có tài khoản nhận; BE không có target type cho lead/đội marketing.

---

