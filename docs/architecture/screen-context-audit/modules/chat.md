# Module M-CHAT — Chat

Feature dirs: `src/features/chat`

Sơ đồ điều hướng: [chat-navigation.svg](chat-navigation.svg)

> Trạng thái thông tin: VERIFIED = đọc source có trích dẫn file:line; INFERRED = suy ra từ phân tích tĩnh; UNKNOWN = chưa xác định. Mọi đề xuất Notification là PROPOSED.

| Screen ID | Tên | Route | Priority Notification |
|---|---|---|---|
| S-CHAT | Chat 1-1 | `/chat/[peerId]` | NOT_RECOMMENDED (26) |

## S-CHAT — Chat 1-1

- **Component**: `ChatScreen` — `src/features/chat/screens/ChatScreen.tsx`
- **Route file**: `src/app/(app)/chat/[peerId].tsx` · route `/chat/[peerId]` · params: `peerId`, `name`
- **Navigator**: Stack: (app) · loại: Stack · cha: S-HOME-SUPPORT
- **Mục đích nghiệp vụ** (INFERRED): Chat với peer (peerId)
- **Business Context**: Chat với peer (peerId). Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Chat.
- **Entity chính**: —
- **Nguồn → màn này**: S-HOME-SUPPORT · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=—; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Context Identifiers**

| Field | Kiểu | Nguồn | Có sẵn? | Nullable | Dùng xác định phạm vi thông báo? | Vị trí | Trạng thái |
|---|---|---|---|---|---|---|---|
| `peerId` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/chat/[peerId].tsx` | VERIFIED |
| `name` | string | Route/Query param | Có sẵn | Có (optional) | UNKNOWN | `src/app/(app)/chat/[peerId].tsx` | VERIFIED |

**Data & API**: vào màn: useChatSession; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: Không thấy guard ở route; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Màn khởi động.

---

