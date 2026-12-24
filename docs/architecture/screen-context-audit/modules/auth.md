# Module M-AUTH — Xác thực & ngữ cảnh

Feature dirs: `src/features/authentication`

Sơ đồ điều hướng: [auth-navigation.svg](auth-navigation.svg)

> Trạng thái thông tin: VERIFIED = đọc source có trích dẫn file:line; INFERRED = suy ra từ phân tích tĩnh; UNKNOWN = chưa xác định. Mọi đề xuất Notification là PROPOSED.

| Screen ID          | Tên                                                | Route                      | Priority Notification |
| ------------------ | -------------------------------------------------- | -------------------------- | --------------------- |
| S-ROOT-ENTRY       | Cổng khởi động (redirect theo trạng thái xác thực) | `/`                        | NOT_RECOMMENDED (0)   |
| S-AUTH-LOGIN       | Đăng nhập                                          | `/(auth)/login`            | NOT_RECOMMENDED (0)   |
| S-AUTH-FORGOT      | Quên mật khẩu                                      | `/(auth)/forgot-password`  | NOT_RECOMMENDED (0)   |
| S-AUTH-CONTEXT     | Chọn ngữ cảnh người dùng                           | `/(context)/select`        | NOT_RECOMMENDED (0)   |
| S-ACCOUNT-PWD      | Đổi mật khẩu                                       | `/account/change-password` | NOT_RECOMMENDED (26)  |
| S-ACCOUNT-RECOVERY | Email khôi phục                                    | `/account/recovery-email`  | NOT_RECOMMENDED (26)  |

## S-ROOT-ENTRY — Cổng khởi động (redirect theo trạng thái xác thực)

- **Component**: `BootstrapScreen` — `src/features/authentication/screens/BootstrapScreen.tsx`
- **Route file**: `src/app/index.tsx` · route `/` · params: —
- **Navigator**: Root Stack: src/app/\_layout.tsx · loại: Stack · cha: NAV-ROOT
- **Mục đích nghiệp vụ** (INFERRED): Route neo cho cold-start/deep link bị từ chối; redirect theo auth status
- **Business Context**: Route neo cho cold-start/deep link bị từ chối; redirect theo auth status. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Xác thực & ngữ cảnh.
- **Entity chính**: User, UserPerson, Tenant
- **Nguồn → màn này**: X-DEEPLINK · **màn này → đích**: S-AUTH-LOGIN, S-AUTH-CONTEXT, S-HOME-DASH
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID      | Tên      | Vị trí UI      | Evidence                                                     | Điều kiện | Kết quả |
| -------------- | -------- | -------------- | ------------------------------------------------------------ | --------- | ------- |
| A-ROOT-ENTRY-1 | TaekLink | UNKNOWN (auto) | `src/features/authentication/screens/BootstrapScreen.tsx:13` | UNKNOWN   | UNKNOWN |

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 0/100: Không phù hợp — Màn khởi động.

---

## S-AUTH-LOGIN — Đăng nhập

- **Component**: `LoginScreen` — `src/features/authentication/screens/LoginScreen.tsx`
- **Route file**: `src/app/(auth)/login.tsx` · route `/(auth)/login` · params: —
- **Navigator**: Stack: (auth) · loại: Stack · cha: S-ROOT-ENTRY
- **Mục đích nghiệp vụ** (INFERRED): Đăng nhập tài khoản
- **Business Context**: Đăng nhập tài khoản. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Xác thực & ngữ cảnh.
- **Entity chính**: User, UserPerson, Tenant
- **Nguồn → màn này**: S-ROOT-ENTRY · **màn này → đích**: S-AUTH-FORGOT, S-AUTH-CONTEXT
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID      | Tên           | Vị trí UI      | Evidence                                                  | Điều kiện | Kết quả |
| -------------- | ------------- | -------------- | --------------------------------------------------------- | --------- | ------- |
| A-AUTH-LOGIN-1 | Số điện thoại | UNKNOWN (auto) | `src/features/authentication/screens/LoginScreen.tsx:89`  | UNKNOWN   | UNKNOWN |
| A-AUTH-LOGIN-2 | Mật khẩu      | UNKNOWN (auto) | `src/features/authentication/screens/LoginScreen.tsx:119` | UNKNOWN   | UNKNOWN |

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 0/100: Không phù hợp — Màn xác thực/khởi động: không có đối tượng nghiệp vụ để làm phạm vi người nhận.

---

## S-AUTH-FORGOT — Quên mật khẩu

- **Component**: `ForgotPasswordScreen` — `src/features/authentication/screens/ForgotPasswordScreen.tsx`
- **Route file**: `src/app/(auth)/forgot-password.tsx` · route `/(auth)/forgot-password` · params: —
- **Navigator**: Stack: (auth) · loại: Stack · cha: S-AUTH-LOGIN
- **Mục đích nghiệp vụ** (INFERRED): Khôi phục mật khẩu (OTP)
- **Business Context**: Khôi phục mật khẩu (OTP). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Xác thực & ngữ cảnh.
- **Entity chính**: User, UserPerson, Tenant
- **Nguồn → màn này**: S-AUTH-LOGIN · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID       | Tên         | Vị trí UI      | Evidence                                                          | Điều kiện | Kết quả |
| --------------- | ----------- | -------------- | ----------------------------------------------------------------- | --------- | ------- |
| A-AUTH-FORGOT-1 | Mã OTP 6 số | UNKNOWN (auto) | `src/features/authentication/screens/ForgotPasswordScreen.tsx:78` | UNKNOWN   | UNKNOWN |

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 0/100: Không phù hợp — Màn xác thực/khởi động: không có đối tượng nghiệp vụ để làm phạm vi người nhận.

---

## S-AUTH-CONTEXT — Chọn ngữ cảnh người dùng

- **Component**: `ContextSelectionScreen` — `src/features/authentication/screens/ContextSelectionScreen.tsx`
- **Route file**: `src/app/(context)/select.tsx` · route `/(context)/select` · params: —
- **Navigator**: Stack: (context) · loại: Stack · cha: S-ROOT-ENTRY
- **Mục đích nghiệp vụ** (INFERRED): Chọn person đang hoạt động (học viên/HLV/phụ huynh/quản lý); mode=switch để đổi
- **Business Context**: Chọn person đang hoạt động (học viên/HLV/phụ huynh/quản lý); mode=switch để đổi. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Xác thực & ngữ cảnh.
- **Entity chính**: User, UserPerson, Tenant
- **Nguồn → màn này**: S-ROOT-ENTRY, S-AUTH-LOGIN, S-ACCOUNT-DRAWER · **màn này → đích**: S-HOME-DASH
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 0/100: Không phù hợp — Màn xác thực/khởi động: không có đối tượng nghiệp vụ để làm phạm vi người nhận.

---

## S-ACCOUNT-PWD — Đổi mật khẩu

- **Component**: `ChangePasswordScreen` — `src/features/authentication/screens/ChangePasswordScreen.tsx`
- **Route file**: `src/app/(app)/account/change-password.tsx` · route `/account/change-password` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-ACCOUNT-DRAWER
- **Mục đích nghiệp vụ** (INFERRED): Đổi mật khẩu
- **Business Context**: Đổi mật khẩu. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Xác thực & ngữ cảnh.
- **Entity chính**: User, UserPerson, Tenant
- **Nguồn → màn này**: S-ACCOUNT-DRAWER · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn thiết lập tài khoản cá nhân: người nhận sẽ chính là người dùng; thông báo bảo mật do hệ thống phát (SECURITY).

---

## S-ACCOUNT-RECOVERY — Email khôi phục

- **Component**: `RecoveryEmailScreen` — `src/features/authentication/screens/RecoveryEmailScreen.tsx`
- **Route file**: `src/app/(app)/account/recovery-email.tsx` · route `/account/recovery-email` · params: —
- **Navigator**: Stack: (app) · loại: Stack · cha: S-ACCOUNT-DRAWER
- **Mục đích nghiệp vụ** (INFERRED): Thiết lập email khôi phục
- **Business Context**: Thiết lập email khôi phục. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Xác thực & ngữ cảnh.
- **Entity chính**: User, UserPerson, Tenant
- **Nguồn → màn này**: S-ACCOUNT-DRAWER · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn thiết lập tài khoản cá nhân: người nhận sẽ chính là người dùng; thông báo bảo mật do hệ thống phát (SECURITY).

---
