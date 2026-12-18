# Module M-WALLET — Ví & thanh toán

Feature dirs: `src/features/wallet`, `src/features/wallet-transaction`, `src/features/tuition-payment`

Sơ đồ điều hướng: [wallet-navigation.svg](wallet-navigation.svg)

> Trạng thái thông tin: VERIFIED = đọc source có trích dẫn file:line; INFERRED = suy ra từ phân tích tĩnh; UNKNOWN = chưa xác định. Mọi đề xuất Notification là PROPOSED.

| Screen ID | Tên | Route | Priority Notification |
|---|---|---|---|
| S-WALLET-TOPUP-ME | Nạp ví (yêu cầu) | `/account/top-up` | NOT_RECOMMENDED (26) |
| S-WALLET-ME | Ví của tôi | `/account/wallet` | NOT_RECOMMENDED (26) |
| S-WALLET-PENDING-ME | Yêu cầu nạp chờ duyệt (của tôi) | `/account/wallet/pending-requests` | NOT_RECOMMENDED (26) |
| S-WALLET-GUIDE | Hướng dẫn nạp tiền | `/account/wallet/top-up-guide` | NOT_RECOMMENDED (26) |
| S-WALLET-TXN-ME | Giao dịch ví của tôi | `/account/wallet/transactions` | NOT_RECOMMENDED (26) |
| S-WALLET-REVIEW-LIST | Duyệt yêu cầu nạp tiền | `/wallet/top-up-requests` | NOT_RECOMMENDED (26) |
| S-WALLET-REVIEW-DETAIL | Chi tiết yêu cầu nạp tiền | `/wallet/top-up-requests/[requestId]` | NOT_RECOMMENDED (26) |
| S-WALLET-TOPUP-STAFF | Nạp tiền trực tiếp cho học viên | `/students/[studentCode]/top-up` | NOT_RECOMMENDED (26) |
| S-WALLET-STUDENT | Ví của học viên | `/students/[studentCode]/wallet` | NOT_RECOMMENDED (26) |
| S-WALLET-PENDING-STUDENT | Yêu cầu nạp chờ của học viên | `/students/[studentCode]/wallet/pending-requests` | NOT_RECOMMENDED (26) |
| S-WALLET-TXN-STUDENT | Giao dịch ví học viên | `/students/[studentCode]/wallet/transactions` | NOT_RECOMMENDED (26) |

## S-WALLET-TOPUP-ME — Nạp ví (yêu cầu)

- **Component**: `TopUpScreen` — `src/features/wallet/screens/TopUpScreen.tsx`
- **Route file**: `src/app/(app)/account/top-up/index.tsx` · route `/account/top-up` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-ACCOUNT-DRAWER
- **Mục đích nghiệp vụ** (INFERRED): TopUpScreen mode=GUARDIAN_REQUEST
- **Business Context**: TopUpScreen mode=GUARDIAN_REQUEST. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán.
- **Entity chính**: Wallet, WalletTransaction
- **Nguồn → màn này**: — · **màn này → đích**: S-HOME-DASH
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=WALLET_TOP_UP_DIRECT_CREATE, WALLET_TOP_UP_REQUEST_CREATE
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-WALLET-TOPUP-ME-1 | Tiếp tục | UNKNOWN (auto) | `src/features/wallet/screens/TopUpScreen.tsx:253` | UNKNOWN | UNKNOWN |
| A-WALLET-TOPUP-ME-2 | Tải lại thông tin ví | UNKNOWN (auto) | `src/features/wallet/screens/TopUpScreen.tsx:204` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: WALLET_TOP_UP_DIRECT_CREATE, WALLET_TOP_UP_REQUEST_CREATE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.

---

## S-WALLET-ME — Ví của tôi

- **Component**: `WalletScreen` — `src/features/wallet/screens/WalletScreen.tsx`
- **Route file**: `src/app/(app)/account/wallet/index.tsx` · route `/account/wallet` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-ACCOUNT-DRAWER
- **Mục đích nghiệp vụ** (INFERRED): Số dư ví
- **Business Context**: Số dư ví. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán.
- **Entity chính**: Wallet, WalletTransaction
- **Nguồn → màn này**: S-ACCOUNT-DRAWER, X-PUSH-TAP · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.

---

## S-WALLET-PENDING-ME — Yêu cầu nạp chờ duyệt (của tôi)

- **Component**: `PendingTopUpRequestsScreen` — `src/features/wallet/screens/PendingTopUpRequestsScreen.tsx`
- **Route file**: `src/app/(app)/account/wallet/pending-requests/index.tsx` · route `/account/wallet/pending-requests` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-WALLET-ME
- **Mục đích nghiệp vụ** (INFERRED): Danh sách yêu cầu nạp chờ
- **Business Context**: Danh sách yêu cầu nạp chờ. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán.
- **Entity chính**: Wallet, WalletTransaction
- **Nguồn → màn này**: X-PUSH-TAP · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.

---

## S-WALLET-GUIDE — Hướng dẫn nạp tiền

- **Component**: `TopUpGuideScreen` — `src/features/wallet/screens/TopUpGuideScreen.tsx`
- **Route file**: `src/app/(app)/account/wallet/top-up-guide/index.tsx` · route `/account/wallet/top-up-guide` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-WALLET-ME
- **Mục đích nghiệp vụ** (INFERRED): Hướng dẫn tĩnh
- **Business Context**: Hướng dẫn tĩnh. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán.
- **Entity chính**: Wallet, WalletTransaction
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.

---

## S-WALLET-TXN-ME — Giao dịch ví của tôi

- **Component**: `WalletTransactionsScreen` — `src/features/wallet-transaction/screens/WalletTransactionsScreen.tsx`
- **Route file**: `src/app/(app)/account/wallet/transactions/index.tsx` · route `/account/wallet/transactions` · params: `transactionFilter`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-WALLET-ME
- **Mục đích nghiệp vụ** (INFERRED): Lịch sử giao dịch
- **Business Context**: Lịch sử giao dịch. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán.
- **Entity chính**: Wallet, WalletTransaction
- **Nguồn → màn này**: X-PUSH-TAP · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `transactionFilter` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/account/wallet/transactions/index.tsx` | VERIFIED |

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-WALLET-TXN-ME-1 | Tất cả | UNKNOWN (auto) | `src/features/wallet-transaction/screens/WalletTransactionsScreen.tsx:43` | UNKNOWN | UNKNOWN |
| A-WALLET-TXN-ME-2 | Tiền vào | UNKNOWN (auto) | `src/features/wallet-transaction/screens/WalletTransactionsScreen.tsx:43` | UNKNOWN | UNKNOWN |
| A-WALLET-TXN-ME-3 | Tiền ra | UNKNOWN (auto) | `src/features/wallet-transaction/screens/WalletTransactionsScreen.tsx:43` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.

---

## S-WALLET-REVIEW-LIST — Duyệt yêu cầu nạp tiền

- **Component**: `null` — `UNKNOWN`
- **Route file**: `src/app/(app)/wallet/top-up-requests/index.tsx` · route `/wallet/top-up-requests` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-PERSON-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): Danh sách yêu cầu nạp cho nhân sự duyệt
- **Business Context**: Danh sách yêu cầu nạp cho nhân sự duyệt. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán.
- **Entity chính**: Wallet, WalletTransaction
- **Nguồn → màn này**: S-PERSON-DETAIL · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.

---

## S-WALLET-REVIEW-DETAIL — Chi tiết yêu cầu nạp tiền

- **Component**: `TopUpRequestReviewDetailScreen` — `src/features/wallet/screens/TopUpRequestReviewDetailScreen.tsx`
- **Route file**: `src/app/(app)/wallet/top-up-requests/[requestId].tsx` · route `/wallet/top-up-requests/[requestId]` · params: `requestId`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-WALLET-REVIEW-LIST
- **Mục đích nghiệp vụ** (INFERRED): Duyệt/từ chối yêu cầu
- **Business Context**: Duyệt/từ chối yêu cầu. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán.
- **Entity chính**: Wallet, WalletTransaction
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=WALLET_TOP_UP_REVIEW
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `requestId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/wallet/top-up-requests/[requestId].tsx` | VERIFIED |

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-WALLET-REVIEW-DETAIL-1 | Ảnh chứng từ chuyển khoản | UNKNOWN (auto) | `src/features/wallet/screens/TopUpRequestReviewDetailScreen.tsx:117` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: WALLET_TOP_UP_REVIEW; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.

---

## S-WALLET-TOPUP-STAFF — Nạp tiền trực tiếp cho học viên

- **Component**: `TopUpScreen` — `src/features/wallet/screens/TopUpScreen.tsx`
- **Route file**: `src/app/(app)/students/[studentCode]/top-up/index.tsx` · route `/students/[studentCode]/top-up` · params: `studentCode`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-PERSON-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): TopUpScreen mode=STAFF_DIRECT
- **Business Context**: TopUpScreen mode=STAFF_DIRECT. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán.
- **Entity chính**: Wallet, WalletTransaction
- **Nguồn → màn này**: S-PERSON-DETAIL · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=student-list; roleString=—; permission hành động (file-level, INFERRED)=WALLET_TOP_UP_DIRECT_CREATE, WALLET_TOP_UP_REQUEST_CREATE
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `studentCode` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/students/[studentCode]/top-up/index.tsx` | VERIFIED |

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-WALLET-TOPUP-STAFF-1 | Tiếp tục | UNKNOWN (auto) | `src/features/wallet/screens/TopUpScreen.tsx:253` | UNKNOWN | UNKNOWN |
| A-WALLET-TOPUP-STAFF-2 | Tải lại thông tin ví | UNKNOWN (auto) | `src/features/wallet/screens/TopUpScreen.tsx:204` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag student-list; theo hành động: WALLET_TOP_UP_DIRECT_CREATE, WALLET_TOP_UP_REQUEST_CREATE; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.

---

## S-WALLET-STUDENT — Ví của học viên

- **Component**: `WalletScreen` — `src/features/wallet/screens/WalletScreen.tsx`
- **Route file**: `src/app/(app)/students/[studentCode]/wallet/index.tsx` · route `/students/[studentCode]/wallet` · params: `studentCode`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-PERSON-DETAIL
- **Mục đích nghiệp vụ** (INFERRED): WalletScreen context=admin-student
- **Business Context**: WalletScreen context=admin-student. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán.
- **Entity chính**: Wallet, WalletTransaction
- **Nguồn → màn này**: S-PERSON-DETAIL · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=student-list; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `studentCode` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/students/[studentCode]/wallet/index.tsx` | VERIFIED |

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: FeatureFlag student-list; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.

---

## S-WALLET-PENDING-STUDENT — Yêu cầu nạp chờ của học viên

- **Component**: `PendingTopUpRequestsScreen` — `src/features/wallet/screens/PendingTopUpRequestsScreen.tsx`
- **Route file**: `src/app/(app)/students/[studentCode]/wallet/pending-requests/index.tsx` · route `/students/[studentCode]/wallet/pending-requests` · params: `studentCode`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-WALLET-STUDENT
- **Mục đích nghiệp vụ** (INFERRED): Yêu cầu chờ theo học viên
- **Business Context**: Yêu cầu chờ theo học viên. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán.
- **Entity chính**: Wallet, WalletTransaction
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=student-list; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `studentCode` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/students/[studentCode]/wallet/pending-requests/index.tsx` | VERIFIED |

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: FeatureFlag student-list; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.

---

## S-WALLET-TXN-STUDENT — Giao dịch ví học viên

- **Component**: `WalletTransactionsScreen` — `src/features/wallet-transaction/screens/WalletTransactionsScreen.tsx`
- **Route file**: `src/app/(app)/students/[studentCode]/wallet/transactions/index.tsx` · route `/students/[studentCode]/wallet/transactions` · params: `studentCode`, `transactionFilter`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-WALLET-STUDENT
- **Mục đích nghiệp vụ** (INFERRED): Giao dịch theo học viên
- **Business Context**: Giao dịch theo học viên. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Ví & thanh toán.
- **Entity chính**: Wallet, WalletTransaction
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=student-list; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `studentCode` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/students/[studentCode]/wallet/transactions/index.tsx` | VERIFIED |
| `transactionFilter` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/students/[studentCode]/wallet/transactions/index.tsx` | VERIFIED |

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-WALLET-TXN-STUDENT-1 | Tất cả | UNKNOWN (auto) | `src/features/wallet-transaction/screens/WalletTransactionsScreen.tsx:43` | UNKNOWN | UNKNOWN |
| A-WALLET-TXN-STUDENT-2 | Tiền vào | UNKNOWN (auto) | `src/features/wallet-transaction/screens/WalletTransactionsScreen.tsx:43` | UNKNOWN | UNKNOWN |
| A-WALLET-TXN-STUDENT-3 | Tiền ra | UNKNOWN (auto) | `src/features/wallet-transaction/screens/WalletTransactionsScreen.tsx:43` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag student-list; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Thông báo ví/giao dịch do hệ thống sinh theo sự kiện (WALLET_*); gửi thủ công làm lộ thông tin tài chính và gửi trùng.

---

