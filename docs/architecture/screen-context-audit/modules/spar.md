# Module M-SPAR — Đối kháng & luyện tập

Feature dirs: `src/features/sparring`, `src/features/sparring-practice`, `src/features/fitness`, `src/features/leaderboard`

Sơ đồ điều hướng: [spar-navigation.svg](spar-navigation.svg)

> Trạng thái thông tin: VERIFIED = đọc source có trích dẫn file:line; INFERRED = suy ra từ phân tích tĩnh; UNKNOWN = chưa xác định. Mọi đề xuất Notification là PROPOSED.

| Screen ID | Tên | Route | Priority Notification |
|---|---|---|---|
| S-SPAR-LOBBY | Sảnh đối kháng | `/(sparring)/tkd` | NOT_RECOMMENDED (26) |
| S-SPAR-ROOM | Phòng đối kháng | `/(sparring)/tkd/[roomCode]` | NOT_RECOMMENDED (26) |
| S-SPAR-PRACTICE-LOBBY | Sảnh luyện tập (nhập mã 4 số) | `/(sparring)/practice` | NOT_RECOMMENDED (26) |
| S-SPAR-PRACTICE-ROOM | Phòng luyện tập | `/(sparring)/practice/[roomCode]` | NOT_RECOMMENDED (26) |
| S-SPAR-TKD-PRACTICE-LOBBY | Sảnh luyện tập (alias /tkd) | `/(sparring)/tkd/practice` | NOT_RECOMMENDED (26) |
| S-SPAR-TKD-PRACTICE-ROOM | Phòng luyện tập (alias /tkd) | `/(sparring)/tkd/practice/[roomCode]` | NOT_RECOMMENDED (26) |

## S-SPAR-LOBBY — Sảnh đối kháng

- **Component**: `SparringLobbyScreen` — `src/features/sparring/screens/SparringLobbyScreen.native.tsx`
- **Route file**: `src/app/(sparring)/tkd/index.tsx` · route `/(sparring)/tkd` · params: —
- **Navigator**: Stack: (sparring) · loại: Stack · cha: S-HOME-ACTIVITIES
- **Mục đích nghiệp vụ** (INFERRED): Sảnh phòng đối kháng
- **Business Context**: Sảnh phòng đối kháng. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Đối kháng & luyện tập.
- **Entity chính**: —
- **Nguồn → màn này**: S-HOME-ACTIVITIES · **màn này → đích**: S-SPAR-ROOM, S-SPAR-TKD-PRACTICE-LOBBY
- **Guard**: route=—; layout=—; featureFlag=sparring; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-SPAR-LOBBY-1 | Vào chế độ tập làm trọng tài | UNKNOWN (auto) | `src/features/sparring/screens/SparringLobbyScreen.native.tsx:37` | UNKNOWN | UNKNOWN |
| A-SPAR-LOBBY-2 | Mã sàn đấu | UNKNOWN (auto) | `src/features/sparring/screens/SparringLobbyScreen.native.tsx:45` | UNKNOWN | UNKNOWN |
| A-SPAR-LOBBY-3 | Vào sàn đấu | UNKNOWN (auto) | `src/features/sparring/screens/SparringLobbyScreen.native.tsx:46` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag sparring; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Đối kháng/luyện tập thời gian thực: không có đối tượng thông báo; ngoài phạm vi.

---

## S-SPAR-ROOM — Phòng đối kháng

- **Component**: `SparringRoomScreen` — `src/features/sparring/screens/SparringRoomScreen.native.tsx`
- **Route file**: `src/app/(sparring)/tkd/[roomCode].tsx` · route `/(sparring)/tkd/[roomCode]` · params: —
- **Navigator**: Stack: (sparring) · loại: Stack · cha: S-SPAR-LOBBY
- **Mục đích nghiệp vụ** (INFERRED): Phòng theo roomCode
- **Business Context**: Phòng theo roomCode. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Đối kháng & luyện tập.
- **Entity chính**: —
- **Nguồn → màn này**: S-SPAR-LOBBY · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=sparring; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-SPAR-ROOM-1 | Rời sàn đấu | UNKNOWN (auto) | `src/features/sparring/screens/SparringRoomScreen.native.tsx:210` | UNKNOWN | UNKNOWN |
| A-SPAR-ROOM-2 | Trợ giúp | UNKNOWN (auto) | `src/features/sparring/screens/SparringRoomScreen.native.tsx:225` | UNKNOWN | UNKNOWN |
| A-SPAR-ROOM-3 | Đỏ cộng 1 điểm | UNKNOWN (auto) | `src/features/sparring/screens/SparringRoomScreen.native.tsx:239` | UNKNOWN | UNKNOWN |
| A-SPAR-ROOM-4 | Xanh cộng 1 điểm | UNKNOWN (auto) | `src/features/sparring/screens/SparringRoomScreen.native.tsx:252` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag sparring; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Đối kháng/luyện tập thời gian thực: không có đối tượng thông báo; ngoài phạm vi.

---

## S-SPAR-PRACTICE-LOBBY — Sảnh luyện tập (nhập mã 4 số)

- **Component**: `StackScreenLayout` — `UNKNOWN`
- **Route file**: `src/app/(sparring)/practice/index.tsx` · route `/(sparring)/practice` · params: —
- **Navigator**: Stack: (sparring) · loại: Stack · cha: NAV-ROOT
- **Mục đích nghiệp vụ** (INFERRED): Nhập mã phòng luyện tập
- **Business Context**: Nhập mã phòng luyện tập. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Đối kháng & luyện tập.
- **Entity chính**: —
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=sparring; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: FeatureFlag sparring; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Đối kháng/luyện tập thời gian thực: không có đối tượng thông báo; ngoài phạm vi.

---

## S-SPAR-PRACTICE-ROOM — Phòng luyện tập

- **Component**: `PracticeRoomScreen` — `src/features/sparring-practice/screens/PracticeRoomScreen.native.tsx`
- **Route file**: `src/app/(sparring)/practice/[roomCode].tsx` · route `/(sparring)/practice/[roomCode]` · params: —
- **Navigator**: Stack: (sparring) · loại: Stack · cha: S-SPAR-PRACTICE-LOBBY
- **Mục đích nghiệp vụ** (INFERRED): Phòng luyện tập
- **Business Context**: Phòng luyện tập. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Đối kháng & luyện tập.
- **Entity chính**: —
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=sparring; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-SPAR-PRACTICE-ROOM-1 | Rời phòng tập | UNKNOWN (auto) | `src/features/sparring-practice/screens/PracticeRoomScreen.native.tsx:222` | UNKNOWN | UNKNOWN |
| A-SPAR-PRACTICE-ROOM-2 | Hướng dẫn chấm điểm | UNKNOWN (auto) | `src/features/sparring-practice/screens/PracticeRoomScreen.native.tsx:280` | UNKNOWN | UNKNOWN |
| A-SPAR-PRACTICE-ROOM-3 | Đóng hộp thoại sẵn sàng | UNKNOWN (auto) | `src/features/sparring-practice/screens/PracticeRoomScreen.native.tsx:342` | UNKNOWN | UNKNOWN |
| A-SPAR-PRACTICE-ROOM-4 | Mở lại hộp thoại sẵn sàng | UNKNOWN (auto) | `src/features/sparring-practice/screens/PracticeRoomScreen.native.tsx:391` | UNKNOWN | UNKNOWN |
| A-SPAR-PRACTICE-ROOM-5 | Đóng hướng dẫn | UNKNOWN (auto) | `src/features/sparring-practice/screens/PracticeRoomScreen.native.tsx:457` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag sparring; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Đối kháng/luyện tập thời gian thực: không có đối tượng thông báo; ngoài phạm vi.

---

## S-SPAR-TKD-PRACTICE-LOBBY — Sảnh luyện tập (alias /tkd)

- **Component**: `index` — `UNKNOWN`
- **Route file**: `src/app/(sparring)/tkd/practice/index.tsx` · route `/(sparring)/tkd/practice` · params: —
- **Navigator**: Stack: (sparring) · loại: Stack · cha: S-SPAR-LOBBY
- **Mục đích nghiệp vụ** (INFERRED): Re-export của practice/index
- **Business Context**: Re-export của practice/index. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Đối kháng & luyện tập.
- **Entity chính**: —
- **Nguồn → màn này**: S-SPAR-LOBBY · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=sparring; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: ALIAS (re-export)

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Authorization Context**: truy cập: FeatureFlag sparring; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Đối kháng/luyện tập thời gian thực: không có đối tượng thông báo; ngoài phạm vi.

---

## S-SPAR-TKD-PRACTICE-ROOM — Phòng luyện tập (alias /tkd)

- **Component**: `PracticeRoomScreen` — `src/features/sparring-practice/screens/PracticeRoomScreen.native.tsx`
- **Route file**: `src/app/(sparring)/tkd/practice/[roomCode].tsx` · route `/(sparring)/tkd/practice/[roomCode]` · params: —
- **Navigator**: Stack: (sparring) · loại: Stack · cha: S-SPAR-TKD-PRACTICE-LOBBY
- **Mục đích nghiệp vụ** (INFERRED): Cùng PracticeRoomScreen
- **Business Context**: Cùng PracticeRoomScreen. Hồ sơ này sinh tự động từ route + component (INFERRED); chưa phân tích sâu từng dòng. Module: Đối kháng & luyện tập.
- **Entity chính**: —
- **Nguồn → màn này**: — · **màn này → đích**: —
- **Guard**: route=—; layout=—; featureFlag=sparring; roleString=—; permission hành động (file-level, INFERRED)=—
- **Trạng thái implementation**: IMPLEMENTED

**Data & API**: vào màn: UNKNOWN; hành động: —; DTO: UNKNOWN; cần truy vấn thêm: UNKNOWN

**Action Context**

| Action ID | Tên | Vị trí UI | Evidence | Điều kiện | Kết quả |
|---|---|---|---|---|---|
| A-SPAR-TKD-PRACTICE-ROOM-1 | Rời phòng tập | UNKNOWN (auto) | `src/features/sparring-practice/screens/PracticeRoomScreen.native.tsx:222` | UNKNOWN | UNKNOWN |
| A-SPAR-TKD-PRACTICE-ROOM-2 | Hướng dẫn chấm điểm | UNKNOWN (auto) | `src/features/sparring-practice/screens/PracticeRoomScreen.native.tsx:280` | UNKNOWN | UNKNOWN |
| A-SPAR-TKD-PRACTICE-ROOM-3 | Đóng hộp thoại sẵn sàng | UNKNOWN (auto) | `src/features/sparring-practice/screens/PracticeRoomScreen.native.tsx:342` | UNKNOWN | UNKNOWN |
| A-SPAR-TKD-PRACTICE-ROOM-4 | Mở lại hộp thoại sẵn sàng | UNKNOWN (auto) | `src/features/sparring-practice/screens/PracticeRoomScreen.native.tsx:391` | UNKNOWN | UNKNOWN |
| A-SPAR-TKD-PRACTICE-ROOM-5 | Đóng hướng dẫn | UNKNOWN (auto) | `src/features/sparring-practice/screens/PracticeRoomScreen.native.tsx:457` | UNKNOWN | UNKNOWN |

**Authorization Context**: truy cập: FeatureFlag sparring; theo hành động: —; backend: BACKEND_VERIFICATION_REQUIRED

**Notification (PROPOSED)** — NOT_RECOMMENDED 26/100: Không phù hợp — Đối kháng/luyện tập thời gian thực: không có đối tượng thông báo; ngoài phạm vi.

---

