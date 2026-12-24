# Kế hoạch xử lý Finding C4: Công bố thông tin và cơ chế đồng ý dữ liệu sinh trắc học khuôn mặt

> **Trạng thái:** Draft — Chờ phê duyệt trước khi sửa code.  
> **Phạm vi:** Chỉ xử lý **C4** (Critical) trong [app-store-compliance-audit.md](../app-store-compliance-audit.md). Không mở rộng sang C2, C3, H2 hoặc các finding khác.  
> **Ngày lập:** 2026-12-24  
> **Đối chiếu Apple Guidelines:** [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) — `5.1.1(i)(ii)`, `5.1.2(i)`, `5.1.2(vi)`, `2.5.14` (kèm `2.3.1` đối với nhãn tab "Quét mã").

---

## 1. Audit hiện trạng từ codebase (4 repos)

### 1.1. Mobile App (`taekwondo-mobile-react-native`)

| Vùng | Bằng chứng trực tiếp | Vấn đề xác nhận |
| --- | --- | --- |
| Đăng ký khuôn mặt dưới tên "Ảnh đại diện" (tự quản lý) | `src/features/user-profile/screens/GeneralInfoScreen.tsx:62,121-153,200-219` gọi `useUpdatePersonFaceEmbedding()` → `PATCH /persons/{id}/face-embedding` và `useDeletePersonFaceEmbedding()` → `DELETE /persons/{id}/face-embedding` (`src/features/person/api/personApi.ts:66-79`). | Chỉ có chữ `"Đang xác thực khuôn mặt"` khi đang xử lý. Không tách ảnh đại diện và dữ liệu khuôn mặt. Xóa ảnh đại diện thực chất xóa luôn `face_embedding`. |
| Nhân viên cập nhật ảnh/khuôn mặt cho học viên (kể cả trẻ em) | `src/features/person/screens/PersonDetailScreen.tsx:157-238` gọi cùng `updateFaceEmbedding` / `deleteFaceEmbedding`. | Nhân viên có thể ghi đè hoặc xóa dữ liệu sinh trắc học của học viên/trẻ em mà không có trạng thái/kiểm tra đồng ý của phụ huynh/người giám hộ. |
| Điểm danh bằng khuôn mặt | `src/features/check-in/services/faceCheckInApi.ts:292-312` gửi ảnh lên `POST /face-check-in`; `src/features/check-in/hooks/useFaceCheckInSession.ts:86-150` xử lý phản hồi. | Chưa có trạng thái/lỗi riêng khi thiếu consent (`BIOMETRIC_CONSENT_REQUIRED`). |
| Kiosk tự mở camera qua MQTT | `src/features/sensor/hooks/useKioskCheckInCommand.ts:15-66` lắng nghe `bootstrap.runtime.commandTopic`, khi nhận `CHECK_IN_OPEN` gọi `kioskCameraStore.setCameraEnabled(true)` và `router.navigate('/(app)/(tabs)/check-in')`. | Không có thông báo/disclosure tại kiosk trước khi thu thập khuôn mặt. |
| Nhãn tab gây hiểu nhầm | `src/routes/navigation/appTabs.config.tsx:64-75`: `label: "Quét mã"`, `icon: <Qr />`, dẫn tới `/check-in` (điểm danh khuôn mặt, không quét QR). | Vi phạm `2.3.1` (mô tả/nhãn không phản ánh đúng chức năng). |
| Xử lý ảnh tạm | `src/features/person/utils/prepareAvatarImage.ts:30-104` gọi `ImageManipulator.manipulateAsync(...)` tạo file JPEG tạm trên thiết bị và trả về `result.uri`. | Chưa có cleanup file tạm sau khi gửi thành công, thất bại hoặc hủy. |
| Xin quyền camera / thư viện ảnh | `app.config.ts:98-100` (cấu hình `expo-camera`); `GeneralInfoScreen.tsx:157,179` và `PersonDetailScreen.tsx:189,208` gọi xin quyền toàn bộ thư viện ảnh dù picker hệ thống không cần (liên quan H8/L1, không sửa tràn phạm vi ở C4). | Purpose string trong Info.plist chưa phản ánh rõ việc thu thập khuôn mặt. |

### 1.2. Backend Java (`ai-receptionist-web-be-java`)

| Vùng | Bằng chứng trực tiếp | Vấn đề xác nhận |
| --- | --- | --- |
| Lưu trữ gộp chung ảnh đại diện & embedding | `src/main/java/com/dat/ai_receptionist_web/domain/Core/Person.java:78-86`: hai cột `face_embedding vector(512)` và `face_image_path varchar(500)` nằm chung trên bảng `core.person`. | Không có cột/trạng thái phân biệt ảnh đại diện hiển thị với ảnh đăng ký khuôn mặt; không có bảng/trường lưu consent sinh trắc học. |
| Đăng ký / xóa embedding | `src/main/java/com/dat/ai_receptionist_web/service/Core/PersonService.java:332-396`; `src/main/java/com/dat/ai_receptionist_web/controller/Core/PersonController.java:144-167`. | Cả `PATCH /persons/{personId}/face-embedding` và `DELETE /persons/{personId}/face-embedding` chỉ kiểm tra `PERSON_UPDATE`. **Chưa enforce consent**, chưa phân biệt quyền giám hộ/chủ sở hữu (`UserPerson.relationshipType`). Khi `deleteFaceEmbedding` chạy sẽ set cả `faceEmbedding = null` và `faceImagePath = null`, rồi xóa file Supabase sau commit + `avatarUrlCacheService.remove(personId)`. |
| Nhận diện khuôn mặt (`findNearestFaceMatch`) | `src/main/java/com/dat/ai_receptionist_web/repository/Core/PersonRepository.java:32-45` | **Rất nghiêm trọng:** SQL chỉ lọc `where p.face_embedding is not null and p.status = 'ACTIVE'` — **chưa lọc consent còn hiệu lực** và **không có điều kiện `p.tenant_id = :tenantId` trong câu query native**. Cần kiểm chứng RLS/interceptor; dù có RLS vẫn bắt buộc bổ sung `tenant_id` tường minh để bảo đảm tenant isolation. |
| Điểm danh khuôn mặt | `src/main/java/com/dat/ai_receptionist_web/controller/Training/FaceCheckInController.java:100-112` (`POST /api/v1/face-check-in`) yêu cầu `SESSION_ATTENDANCE_CREATE` hoặc `COACH_TIMESHEET_CREATE`. | Không kiểm tra consent của `Person` trước/trong quá trình nhận diện. |
| Mô hình quan hệ User–Person | `src/main/java/com/dat/ai_receptionist_web/domain/Core/UserPerson.java:45-60` và `src/main/java/com/dat/ai_receptionist_web/enums/Security/RelationshipType.java:3-7` có đúng 3 giá trị: `OWNER`, `GUARDIAN`, `MANAGER`. | Đã có sẵn enum để phân biệt chủ sở hữu (`OWNER`), phụ huynh/giám hộ (`GUARDIAN`), và người quản lý (`MANAGER`). **Không được** mặc định `MANAGER` có quyền đồng ý sinh trắc học thay mặt trẻ. |
| Storage & Cache | `src/main/java/com/dat/ai_receptionist_web/service/Core/SupabaseStorageService.java:104-160,196-224` upload vào `tenantPrefix() + "persons/{personId}/{uuid}.{ext}"` trong `faceImageBucket`. `PersonService.java:359-360,391-393` dùng `avatarUrlCacheService`. | Upload đang dùng chung bucket/prefix `persons/` và log `objectPath` khi upload/lỗi. `deleteFaceEmbedding` đã có `afterSuccessfulCommit` xóa object cũ và cache URL, nhưng chưa có bước đảm bảo dọn bản sao/cache phụ nếu có. |
| Flyway migration mới nhất | `src/main/resources/db/migration/V95__create_account_deletion_requests.sql` (thuộc C3). | Migration tiếp theo cho C4 sẽ là **`V96__...`**. |

### 1.3. Backend Python (`ai-receptionist-be-py`)

| Vùng | Bằng chứng trực tiếp | Vấn đề xác nhận |
| --- | --- | --- |
| API tạo embedding | `app/api/face_embedding_api.py:26-59` (`POST /face-embeddings`) gọi `FaceEmbeddingService.generate_face_embedding`. | Đọc ảnh in-memory (`await file.read()`), decode numpy, gọi InsightFace `detect_faces`, trả về vector `embedding` — **không lưu file ảnh xuống đĩa, không lưu DB embedding tại Python**. |
| Logging | `app/services/face_embedding_service.py:36-41,65-72,176-193` | Log `filename`, `mimeType`, `sizeBytes`, `imageShape`, `faceCount`, `dimension`, `timing`. Không log dữ liệu vector `embedding`, nhưng cần rà soát `filename` không chứa tên thật/mã học viên nhạy cảm. |

### 1.4. Web (`TaekLink-web`)

| Vùng | Bằng chứng trực tiếp | Vấn đề xác nhận |
| --- | --- | --- |
| Luồng khuôn mặt & kiosk | Tìm kiếm toàn bộ `TaekLink-web/src` với `face-embedding\|face-check-in\|kiosk\|faceImage\|face_embedding\|FaceCheckIn` chỉ thấy `faceImagePath` ở `src/features/auth/services/auth.service.ts:43,52,61` và `src/features/auth/types/auth.types.ts:56`. | Web hiện **không có** màn hình đăng ký/xóa khuôn mặt hay điểm danh kiosk. Không cần sửa component Web trong phạm vi C4 trừ khi phát sinh màn hình quản trị mới sau này. |

---

## 2. Đối chiếu với Apple App Review Guidelines

| Quy định Apple | Yêu cầu cốt lõi | Khoảng trống hiện tại của TaekLink (C4) | Cách khắc phục trong kế hoạch |
| --- | --- | --- | --- |
| **5.1.1(i)** Privacy Policy | Công bố rõ dữ liệu thu thập, mục đích, cách xử lý, lưu trữ, thời hạn, cách xóa/rút lại đồng ý. | Luồng khuôn mặt không công bố thông tin trên UI trước khi thu thập; thiếu link Privacy Policy tại điểm thu thập (phối hợp C2). | Hiển thị đầy đủ 7 mục công bố ngay trong màn/sheet consent và link tới Privacy Policy (từ cấu hình C2). |
| **5.1.1(ii)** Permission & Consent | Phải xin phép rõ ràng, minh bạch mục đích khi thu thập dữ liệu nhạy cảm. | Thu thập khuôn mặt dưới nhãn "Ảnh đại diện"; không có bước đồng ý chủ động riêng cho sinh trắc học. | Tách luồng Ảnh đại diện và luồng Dữ liệu khuôn mặt; thêm checkbox/xác nhận chủ động (không chọn sẵn, không gộp Privacy Policy). |
| **5.1.2(i)** Data Use & Sharing | Không sử dụng, truyền tải hoặc chia sẻ dữ liệu cá nhân/sinh trắc học khi chưa có đồng ý rõ ràng từ người dùng (bao gồm truyền lên server/AI service xử lý). | Ảnh gửi lên Java BE → Python InsightFace server mà chưa có consent trước đó; `findNearestFaceMatch` quét cả người chưa có consent. | Backend enforce consent ở cả đăng ký (`PATCH`) và nhận diện (`POST /face-check-in`, `/persons/identify`). |
| **5.1.2(vi)** Restrictions on Facial Data | Không dùng dữ liệu khuôn mặt cho marketing, quảng cáo, profiling hoặc mục đích ngoài phạm vi đã đồng ý. | Chưa có cam kết/giới hạn rõ ràng trong luồng consent và kiểm soát phạm vi sử dụng backend. | Khai rõ mục đích duy nhất (điểm danh nội bộ CLB), không dùng cho marketing/quảng cáo; giữ tách biệt khỏi các module CRM/marketing. |
| **2.5.14** Recording / Camera Indication | Xin đồng ý rõ ràng và hiển thị chỉ báo trực quan/âm thanh rõ ràng khi camera đang hoạt động/ghi nhận. | Camera kiosk tự bật theo lệnh MQTT; thiếu thông báo rõ ràng tại kiosk trước khi thu thập khuôn mặt. | Thêm banner/overlay thông báo trực quan tại `CheckInScreen` khi camera đang mở và thông báo rõ tại chế độ kiosk (kèm nút/hướng dẫn điểm danh thay thế). |
| **2.3.1** Accurate Metadata/UI *(phụ liên đới)* | Không dùng nhãn/icon gây hiểu nhầm chức năng thật. | Tab điểm danh khuôn mặt ghi `"Quét mã"` với icon `<Qr />`. | Đổi nhãn tab thành `"Điểm danh"` (hoặc `"Khuôn mặt"`) với icon camera/face phù hợp. |

---

## 3. Phương án triển khai tối thiểu nhưng đầy đủ

Nguyên tắc: **tận dụng kiến trúc hiện có, tránh overengineering**, không xây consent framework tổng quát hay hệ thống ticket/phê duyệt phức tạp.

### 3.1. Tách biệt ảnh đại diện và dữ liệu khuôn mặt

1. **Giữ nguyên cột hiện có để tránh breaking change lớn**, bổ sung tối thiểu trên `core.person`:
   - Giữ `face_image_path` (ảnh đăng ký khuôn mặt / legacy fallback hiển thị tạm nếu chưa có `avatar_image_path`) và `face_embedding` (vector 512 chiều).
   - Bổ sung `avatar_image_path VARCHAR(500)` (nullable) — ảnh đại diện thuần hiển thị, **không gọi Python InsightFace, không tạo embedding, không yêu cầu consent sinh trắc học**.
   - Quy tắc resolve URL ảnh đại diện hiển thị: ưu tiên `avatar_image_path`, fallback sang `face_image_path` (nếu chưa có ảnh đại diện riêng) để không làm hỏng UI danh sách/hồ sơ hiện tại.
   - **Không mặc nhiên** cập nhật `face_embedding` khi người dùng đổi ảnh đại diện.
2. **Xóa dữ liệu khuôn mặt** chỉ xóa `face_embedding`, `face_image_path`, object Supabase của ảnh đăng ký khuôn mặt và cache liên quan; **không ảnh hưởng** `avatar_image_path`, `Person`, gói học, ví, lịch sử điểm danh hay hồ sơ đào tạo.
3. **Phân biệt rõ với C3 (Xóa tài khoản):** Xóa dữ liệu khuôn mặt chỉ gỡ sinh trắc học của `Person` đó và rút consent; tài khoản vẫn đăng nhập và điểm danh bằng cách thay thế bình thường.

### 3.2. Mô hình dữ liệu consent tối thiểu (`V96__add_face_biometric_consent.sql`)

Tạo bảng chuyên biệt nhỏ gọn thay vì framework chung, kế thừa mô hình `TenantScopedEntity` hiện có:

- Bảng `core.person_biometric_consent` (hoặc `core.face_biometric_consent`):
  - `consent_id UUID PRIMARY KEY`
  - `tenant_id UUID NOT NULL`
  - `person_id UUID NOT NULL REFERENCES core.person(person_id)`
  - `status VARCHAR(30) NOT NULL` (`GRANTED`, `WITHDRAWN`)
  - `policy_version VARCHAR(32) NOT NULL` (vd: `face-v1.0`)
  - `granted_by_user_id UUID REFERENCES security.users(user_id)` (người thực hiện đồng ý)
  - `granted_by_relationship VARCHAR(30)` (`OWNER`, `GUARDIAN` — lưu bằng chứng thẩm quyền tại thời điểm ký)
  - `granted_at TIMESTAMP NOT NULL`
  - `withdrawn_by_user_id UUID REFERENCES security.users(user_id)`
  - `withdrawn_at TIMESTAMP`
  - `source VARCHAR(30) NOT NULL` (`MOBILE`, `WEB`, `ADMIN_IMPORT`)
  - `created_at TIMESTAMP NOT NULL`, `updated_at TIMESTAMP NOT NULL`
  - Index: `(tenant_id, person_id, status)` để join nhanh trong `findNearestFaceMatch`.

- Trên `core.person`:
  - `avatar_image_path VARCHAR(500)` (mới)
  - `face_consent_status VARCHAR(30) NOT NULL DEFAULT 'NOT_GRANTED'` (`NOT_GRANTED`, `LEGACY_PENDING`, `GRANTED`, `WITHDRAWN`) — denormalized status để query vector (`findNearestFaceMatch`) lọc cực nhanh bằng index mà không tốn join nặng.
  - Backfill trong migration `V96`:
    ```sql
    UPDATE core.person
    SET face_consent_status = 'LEGACY_PENDING'
    WHERE face_embedding IS NOT NULL;
    ```
    **Không xóa hàng loạt dữ liệu cũ**, nhưng trạng thái `LEGACY_PENDING` sẽ chặn nhận diện tự động cho đến khi phụ huynh/chủ sở hữu bổ sung consent.

### 3.3. Quy tắc thẩm quyền đồng ý (đặc biệt với trẻ em)

Dựa trên `RelationshipType` hiện có (`OWNER`, `GUARDIAN`, `MANAGER`):
- **Người tự quản lý (`OWNER`)**: được tự cấp/rút consent và xóa dữ liệu khuôn mặt cho chính `Person` mình (nếu đủ tuổi theo chính sách CLB).
- **Phụ huynh / người giám hộ (`GUARDIAN`)**: được cấp/rút consent và xóa dữ liệu khuôn mặt thay mặt trẻ (`Person` liên kết qua `UserPerson` có `active = true` và `relationship_type = 'GUARDIAN'`).
- **Nhân viên / người quản lý (`MANAGER` hoặc staff có `PERSON_UPDATE`)**:
  - **Không** tự cấp consent thay mặt trẻ/học viên từ thao tác cập nhật ảnh đại diện.
  - Được xem trạng thái consent (`NOT_GRANTED` / `LEGACY_PENDING` / `GRANTED` / `WITHDRAWN`).
  - Được hỗ trợ xóa dữ liệu khuôn mặt nếu có quyền `PERSON_UPDATE` (ví dụ khi phụ huynh yêu cầu trực tiếp tại quầy).
  - Việc đăng ký học hoặc đóng học phí **không** được coi là bằng chứng đồng ý sinh trắc học.

### 3.4. Backend API & Enforcement

| Endpoint | Thay đổi | Quyền / Rule |
| --- | --- | --- |
| `PUT /api/v1/persons/{personId}/avatar` *(mới)* | Chỉ validate + upload `avatar_image_path` (không gọi Python InsightFace). | `OWNER` / `GUARDIAN` / `PERSON_UPDATE`. Không cần consent sinh trắc học. |
| `DELETE /api/v1/persons/{personId}/avatar` *(mới)* | Xóa `avatar_image_path` và object tương ứng. | `OWNER` / `GUARDIAN` / `PERSON_UPDATE`. Không động tới `face_embedding`. |
| `GET /api/v1/persons/{personId}/face-consent` *(mới)* | Trả về `{ status, hasFaceData, policyVersion, grantedAt, withdrawnAt, grantedByRelationship, canGrantConsent, canWithdrawOrDelete }`. | `OWNER` / `GUARDIAN` / `PERSON_READ`. |
| `POST /api/v1/persons/{personId}/face-consent` *(mới)* | Ghi nhận consent chủ động (`policyVersion`, `accepted: true` bắt buộc), set `face_consent_status = 'GRANTED'`, lưu audit record. | **Chỉ `OWNER` hoặc `GUARDIAN` hợp lệ của `personId` trong cùng `tenantId`.** Từ chối `MANAGER` / staff không có quan hệ hợp lệ (`403`). |
| `POST /api/v1/persons/{personId}/face-consent/withdraw` *(mới)* | Đổi status sang `WITHDRAWN`, ngừng ngay việc nhận diện. Tùy chọn `deleteFaceData: true` (mặc định `true` để người dùng không bị giữ embedding thừa). | `OWNER` / `GUARDIAN` / `PERSON_UPDATE` (khi có yêu cầu). |
| `PATCH /api/v1/persons/{personId}/face-embedding` *(sửa)* | **Enforce:** kiểm tra `person.faceConsentStatus == GRANTED` trước khi gọi Python InsightFace và lưu embedding. Nếu chưa granted → trả lỗi `FACE_CONSENT_REQUIRED` (`403`/`422`). | `OWNER` / `GUARDIAN` hoặc staff `PERSON_UPDATE` **chỉ khi** đã có consent hợp lệ. |
| `DELETE /api/v1/persons/{personId}/face-embedding` *(sửa)* | Xóa `face_embedding`, `face_image_path`, object Supabase, `avatarUrlCacheService`, cập nhật `face_consent_status` (nếu đang `GRANTED` hoặc `LEGACY_PENDING`). Không xóa `avatar_image_path`. | `OWNER` / `GUARDIAN` / `PERSON_UPDATE`. |
| `PersonRepository.findNearestFaceMatch` *(sửa)* | Bổ sung `and p.tenant_id = :tenantId and p.face_consent_status = 'GRANTED'` vào câu native query. | Đảm bảo **tenant isolation** và **ngừng nhận diện ngay sau khi rút consent**. |
| `POST /api/v1/face-check-in` & `POST /api/v1/persons/identify` *(sửa)* | Truyền `tenantId` từ `TenantContext` vào `findNearestFaceMatch`. Không lưu ảnh tạm sau khi request kết thúc. Nếu không match (bao gồm bị loại do chưa consent), trả thông báo hướng dẫn điểm danh thay thế (thủ công). | `SESSION_ATTENDANCE_CREATE` / `COACH_TIMESHEET_CREATE` / `PERSON_READ`. |

### 3.5. Phương thức điểm danh thay thế

Tái sử dụng hoàn toàn nghiệp vụ hiện có:
- **Điểm danh thủ công** theo buổi học (`class-sessions/[id]/attendance`) đã có sẵn trên Mobile/Web.
- Không xây thêm phương thức QR mới nếu nghiệp vụ hiện tại chưa cần; thay vào đó, hiển thị rõ nút chuyển sang **Điểm danh thủ công** khi học viên chưa đăng ký/đã rút consent khuôn mặt.

### 3.6. Dọn file tạm & bảo mật logging

- **Mobile (`prepareAvatarImage.ts` & `useFaceCheckInSession.ts`):**
  - Bổ sung helper xóa file tạm (`expo-file-system`) trong khối `finally` sau khi upload ảnh (cả thành công, thất bại và hủy/abort request).
- **Java (`SupabaseStorageService.java`, `PersonService.java`):**
  - Không log dữ liệu vector `embedding` hoặc thông tin nhạy cảm; rút gọn log `objectPath` trong production nếu chứa mã định danh không cần thiết.
  - Dọn object cũ sau commit (`TransactionAfterCommitExecutor.afterSuccessfulCommit`) và xóa cache `avatarUrlCacheService` khi xóa ảnh khuôn mặt.
- **Python (`face_embedding_service.py`):**
  - Xác nhận xử lý hoàn toàn in-memory (không ghi file tạm xuống disk). Rà soát bỏ log `filename` gốc nếu có nguy cơ chứa tên thật.

---

## 4. Thiết kế UI/UX Mobile (`/expo-native-ui`, `/expo-design-system`, Reuse First)

Tuân thủ [REACT_NATIVE_PROJECT_STRUCTURE_V2.md](../architecture/REACT_NATIVE_PROJECT_STRUCTURE_V2.md) và `src/theme/`:
- **Chỉ tái sử dụng component sẵn có:** `StackScreenLayout`, `BottomSheetWindow`, `ConfirmationDialog`, `ThemedText`, `StatusBadge`, `NavigationMenu` / `NavigationMenuItem`, `FloatingActionBar`, `AppIcon` (`reicon-react-native`), `useToast`, token `Colors`, `radii`, `typography`, `Spacing`, `effects`.
- **Không** tạo design system song song, không hard-code hex/fontSize lặp lại.

### 4.1. Luồng & Màn hình cần thay đổi

1. **`GeneralInfoScreen.tsx` (Tách Ảnh đại diện & Dữ liệu khuôn mặt)**
   - Nút/sheet **"Ảnh đại diện"**: đổi sang gọi API `PUT/DELETE /persons/{id}/avatar` (chỉ hiển thị, không quét/trích xuất khuôn mặt).
   - Bổ sung 1 hàng `NavigationMenuItem` (tái sử dụng `NavigationMenu`) tên **"Dữ liệu khuôn mặt (Điểm danh)"** kèm `StatusBadge`:
     - `Đã đồng ý & đăng ký` (xanh lá)
     - `Cần bổ sung đồng ý` (vàng — `LEGACY_PENDING`)
     - `Chưa đăng ký` / `Đã rút đồng ý` (xám/đỏ nhạt)
   - Nhấn vào sẽ mở màn `/account/face-biometrics` (dùng `StackScreenLayout`).

2. **`PersonDetailScreen.tsx` (Màn chi tiết học viên/HLV cho nhân viên)**
   - Đổi sheet **"Ảnh đại diện"** sang gọi API avatar thuần (`PUT/DELETE /persons/{id}/avatar`).
   - Thêm hàng **"Dữ liệu khuôn mặt"** hiển thị trạng thái consent từ backend.
   - Nếu `faceConsentStatus !== 'GRANTED'`, vô hiệu hóa nút đăng ký/cập nhật khuôn mặt của nhân viên và hiện ghi chú ngắn gọn: *"Cần phụ huynh/chủ sở hữu đồng ý trên ứng dụng trước khi đăng ký."*
   - Giữ nút xóa dữ liệu khuôn mặt (mở `ConfirmationDialog` xác nhận rõ sẽ xóa dữ liệu nhận diện, không xóa hồ sơ hay ảnh đại diện).

3. **Màn hình mới: `FaceBiometricsScreen.tsx` (`src/app/(app)/account/face-biometrics.tsx`)**
   - Dùng `StackScreenLayout` (`paddingHorizontal: 16`, `gap: 16`, `onRefresh`/`refreshing` cô lập).
   - **Thẻ trạng thái hiện tại:** `StatusBadge`, thông tin có/chưa có dữ liệu khuôn mặt, phiên bản chính sách, ngày đồng ý và vai trò người đồng ý (`Chủ sở hữu` / `Phụ huynh - Người giám hộ`).
   - **Khối công bố minh bạch (7 nội dung bắt buộc, ngắn gọn, dễ đọc):**
     1. Dữ liệu thu thập (ảnh khuôn mặt và đặc trưng vector 512 chiều).
     2. Mục đích duy nhất (điểm danh tự động tại CLB, **không** dùng cho marketing/quảng cáo).
     3. Cách xử lý & nơi lưu trữ (máy chủ nội bộ TaekLink & bộ nhớ lưu trữ bảo mật).
     4. Thời hạn lưu giữ (trong thời gian tham gia CLB hoặc đến khi rút đồng ý/xóa dữ liệu).
     5. Ai được phép truy cập (chỉ hệ thống điểm danh và quản trị viên được phân quyền theo cơ sở).
     6. Quyền rút lại đồng ý & xóa dữ liệu (thực hiện ngay tại màn này; không ảnh hưởng ảnh đại diện, gói học, số dư hay lịch sử điểm danh).
     7. Phương thức điểm danh thay thế (điểm danh thủ công bởi HLV/nhân viên).
   - **Liên kết Privacy Policy:** dùng `ExternalLink` (hoặc route C2 khi sẵn sàng).
   - **Checkbox đồng ý chủ động (không chọn sẵn, không gộp Privacy Policy):**
     - Chỉ hiển thị cho `OWNER` / `GUARDIAN`.
     - Nội dung rõ ràng phân biệt *"Tôi đồng ý cho bản thân..."* vs *"Tôi là phụ huynh/người giám hộ hợp pháp của [Tên học viên] và đồng ý..."*.
   - **Nút hành động (`FloatingActionBar`):**
     - Chưa có consent / `LEGACY_PENDING`: nút `primary` **"Đồng ý & đăng ký khuôn mặt"** (hoặc chỉ **"Xác nhận đồng ý"** nếu `LEGACY_PENDING`).
     - Đã có consent: nút `outline` **"Cập nhật khuôn mặt"** và nút `ghost` đỏ **"Xóa dữ liệu khuôn mặt"** → mở `ConfirmationDialog` xác nhận tách biệt rõ: rút đồng ý + xóa ảnh/vector khuôn mặt, giữ nguyên ảnh đại diện & tài khoản.

4. **Tab bar: `src/routes/navigation/appTabs.config.tsx`**
   - Đổi `label: "Quét mã"` → **`"Điểm danh"`** (hoặc `"Khuôn mặt"`), đổi icon `<Qr />` sang icon camera/nhận diện khuôn mặt phù hợp trong `reicon-react-native`.

5. **`CheckInScreen.tsx` (Chỉ báo camera & Thông báo kiosk)**
   - **Chỉ báo camera hoạt động (Guideline 2.5.14):** khi `isCameraReady && isFocused`, hiển thị pill/badge nhỏ rõ ràng trên viewfinder (vd: chấm đỏ + `"Camera đang hoạt động"`).
   - **Thông báo tại kiosk:** khi `isKioskMode` (từ `useKioskCheckInCommand`), hiển thị dải thông báo rõ ràng phía trên/dưới khung quét:
     - *"Khu vực điểm danh tự động bằng khuôn mặt. Chỉ áp dụng cho học viên đã có sự đồng ý của chủ sở hữu/phụ huynh. Không muốn dùng khuôn mặt? Vui lòng liên hệ HLV để điểm danh thủ công."*
   - Xử lý lỗi `FACE_NOT_MATCHED` / chưa consent với thông báo ngắn gọn + gợi ý điểm danh thủ công.

---

## 5. Danh sách file dự kiến thay đổi (khi được duyệt)

### Backend Java (`ai-receptionist-web-be-java`)
- `src/main/resources/db/migration/V96__add_face_biometric_consent.sql` *(mới)*
- `src/main/java/com/dat/ai_receptionist_web/domain/Core/Person.java` *(thêm `avatarImagePath`, `faceConsentStatus`)*
- `src/main/java/com/dat/ai_receptionist_web/domain/Core/FaceBiometricConsent.java` *(mới)*
- `src/main/java/com/dat/ai_receptionist_web/repository/Core/FaceBiometricConsentRepository.java` *(mới)*
- `src/main/java/com/dat/ai_receptionist_web/repository/Core/PersonRepository.java` *(sửa `findNearestFaceMatch` thêm `tenant_id` & `face_consent_status = 'GRANTED'`)*
- `src/main/java/com/dat/ai_receptionist_web/dto/Core/PersonDTO.java` *(thêm field/DTO consent & avatar)*
- `src/main/java/com/dat/ai_receptionist_web/service/Core/PersonService.java` *(tách avatar vs face embedding, enforce consent)*
- `src/main/java/com/dat/ai_receptionist_web/service/Core/FaceBiometricConsentService.java` *(mới)*
- `src/main/java/com/dat/ai_receptionist_web/controller/Core/PersonController.java` *(thêm endpoint avatar & consent)*
- `src/main/java/com/dat/ai_receptionist_web/service/Training/FaceCheckInService.java` & `FaceIdentificationService.java` *(truyền `tenantId` vào vector search)*
- `src/main/java/com/dat/ai_receptionist_web/service/Core/SupabaseStorageService.java` *(thêm helper avatar prefix/cleanup, tối giản log)*
- Error code mới: `FACE_CONSENT_REQUIRED`, `FACE_CONSENT_FORBIDDEN`

### Backend Python (`ai-receptionist-be-py`)
- `app/services/face_embedding_service.py` *(rà soát/rút gọn log filename, xác nhận không tạo temp file)*

### Mobile (`taekwondo-mobile-react-native`)
- `src/features/person/api/personApi.ts` & `person.dto.ts` *(thêm API avatar & consent)*
- `src/features/person/queries/personQueries.ts` *(thêm hook query/mutation avatar & consent)*
- `src/features/person/utils/prepareAvatarImage.ts` *(thêm cleanup file tạm)*
- `src/features/user-profile/screens/GeneralInfoScreen.tsx` *(tách avatar vs khuôn mặt)*
- `src/features/person/screens/PersonDetailScreen.tsx` *(tách avatar vs khuôn mặt, hiện trạng thái consent)*
- `src/features/user-profile/screens/FaceBiometricsScreen.tsx` *(mới)*
- `src/app/(app)/account/face-biometrics.tsx` *(mới)*
- `src/routes/navigation/appTabs.config.tsx` *(đổi nhãn "Quét mã" và icon)*
- `src/features/check-in/screens/CheckInScreen.tsx` *(chỉ báo camera hoạt động & thông báo kiosk)*
- `src/features/check-in/hooks/useFaceCheckInSession.ts` *(dọn file tạm sau submit/abort)*

---

## 6. Phương án xử lý dữ liệu khuôn mặt cũ (`LEGACY_PENDING`)

1. Khi chạy migration `V96`, mọi bản ghi `core.person` đang có `face_embedding IS NOT NULL` được đánh dấu `face_consent_status = 'LEGACY_PENDING'`.
2. **Không xóa hàng loạt dữ liệu cũ** — vẫn giữ `face_embedding` và `face_image_path` cho tới khi người dùng quyết định.
3. Trong thời gian `LEGACY_PENDING`:
   - `findNearestFaceMatch` **loại trừ** bản ghi này → không dùng để điểm danh khuôn mặt khi chưa có consent.
   - Khi mở màn **Thông tin chung** / **Dữ liệu khuôn mặt**, phụ huynh/chủ sở hữu thấy badge vàng **"Cần bổ sung đồng ý"** kèm 2 lựa chọn rõ ràng:
     - **Xác nhận đồng ý** (chuyển sang `GRANTED` và tiếp tục dùng ngay mà không cần chụp lại ảnh).
     - **Xóa dữ liệu khuôn mặt** (xóa vĩnh viễn ảnh đăng ký & embedding, tiếp tục điểm danh thủ công).

---

## 7. Phụ thuộc với C2 và C3

- **C2 (Privacy Policy):** Màn `FaceBiometricsScreen` cần một URL Privacy Policy thật để mở bằng `ExternalLink`. Nếu C2 chưa chốt URL chính thức, có thể đọc từ `env`/config trung tâm để không phải sửa lại UI.
- **C3 (Xóa tài khoản):** Java backend đã có `V95__create_account_deletion_requests.sql`. Khi bước xóa dữ liệu cá nhân trong C3 chạy, cần đảm bảo gọi chung logic xóa `face_embedding`, `face_image_path`, `avatar_image_path` và cập nhật `core.person_biometric_consent` để không sót dữ liệu sinh trắc học.

---

## 8. Test case & tiêu chí nghiệm thu

1. **Tách biệt avatar và khuôn mặt:**
   - Cập nhật/xóa ảnh đại diện (`PUT/DELETE /avatar`) không gọi Python InsightFace, không thay đổi `face_embedding`, không yêu cầu consent.
   - Xóa dữ liệu khuôn mặt (`DELETE /face-embedding`) không xóa `avatar_image_path`, `Person`, gói học, ví hay lịch sử điểm danh.
2. **Enforce consent & phân quyền trẻ em:**
   - `PATCH /persons/{id}/face-embedding` bị từ chối khi `face_consent_status != 'GRANTED'`.
   - `POST /persons/{id}/face-consent` bị từ chối (`403`) nếu caller là `MANAGER` hoặc staff không có quan hệ `OWNER`/`GUARDIAN` hợp lệ.
   - `POST /persons/{id}/face-consent` thành công khi caller là `OWNER` hoặc `GUARDIAN` hợp lệ, và yêu cầu `accepted = true` (không default true).
3. **Ngừng sử dụng & tenant isolation:**
   - Sau khi rút consent, `POST /face-check-in` không còn nhận diện ra người đó.
   - `findNearestFaceMatch` không bao giờ trả về `Person` thuộc `tenant_id` khác.
4. **Dữ liệu cũ (`LEGACY_PENDING`):**
   - Bản ghi cũ không bị xóa tự động, không được nhận diện cho tới khi bổ sung consent.
   - Xác nhận đồng ý trên Mobile chuyển sang `GRANTED` và hoạt động lại bình thường.
5. **UI/UX Mobile & Kiosk:**
   - Tab điểm danh không còn nhãn `"Quét mã"` hay icon QR.
   - `CheckInScreen` hiện rõ chỉ báo khi camera hoạt động và thông báo tại chế độ kiosk.
   - Mọi file ảnh tạm trên thiết bị được dọn sạch trong `finally` (cả success/error/abort).

---

## 9. Các quyết định nghiệp vụ cần xác nhận trước khi triển khai

1. **Nhãn tab điểm danh mới:** chọn `"Điểm danh"` hay `"Khuôn mặt"` để thay cho `"Quét mã"`?
2. **Độ tuổi tự đồng ý (`OWNER`):** ngưỡng tuổi nào (vd: 18 tuổi hay 16 tuổi theo quy định VN) bắt buộc phải có `GUARDIAN` đồng ý thay mặt thay vì tự `OWNER` đồng ý?
3. **URL Privacy Policy (liên kết C2):** đã có URL public để gắn vào màn `FaceBiometricsScreen` chưa?
4. **Thời hạn lưu giữ cụ thể:** công bố *"trong thời gian học viên/nhân sự còn hoạt động tại CLB và xóa trong vòng 7 ngày sau khi yêu cầu rút đồng ý/xóa"* hay một mốc cố định khác?
