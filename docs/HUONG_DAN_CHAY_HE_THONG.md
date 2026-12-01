# Hướng dẫn chạy Backend, Frontend Web và App Mobile (Expo)

Tài liệu này tổng hợp các lệnh chuẩn (dùng **PowerShell trên Windows**) để khởi chạy toàn bộ hệ thống gồm:

1. **Java Backend (`ai-receptionist-web-be-java`)** — cổng `8080`
2. **Python Backend (`ai-receptionist-be-py`)** — cổng `8000` (kèm MQTT TCP `1883`, WebSocket `9001`)
3. **Frontend Web (`taekwondo-mobile-react-native`)** — cổng `8082`
4. **App Mobile (Expo Go / Development Build)** — cổng `8081`

---

## 0. Chuẩn bị mạng LAN & Firewall (khi test bằng điện thoại thật)

### Lấy IP Wi-Fi của máy tính
Mở PowerShell và chạy:

```powershell
Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -eq "Wi-Fi" } | Select-Object InterfaceAlias, IPAddress
```

Giả sử IP Wi-Fi hiện tại là `192.168.10.2` (thay bằng IP thực tế nếu đổi mạng Wi-Fi).

### Mở Windows Firewall cho cổng 8080 và 8000 (chỉ cần làm 1 lần)
Mở **PowerShell quyền Administrator** và chạy:

```powershell
netsh advfirewall firewall add rule name="Spring Boot 8080 LAN" dir=in action=allow protocol=TCP localport=8080 profile=any
netsh advfirewall firewall add rule name="Python FastAPI 8000 LAN" dir=in action=allow protocol=TCP localport=8000 profile=any
```

### Cấu hình file `.env` ở `taekwondo-mobile-react-native/.env`
Đảm bảo các dòng sau trỏ đúng về IP Wi-Fi máy tính:

```env
EXPO_PUBLIC_API_URL_JAVA=http://192.168.10.2:8080/api/v1
EXPO_PUBLIC_API_URL_FOG=http://192.168.10.2:8000
EXPO_PUBLIC_API_URL_AGENT=http://192.168.10.2:8000
EXPO_PUBLIC_API_URL_PYTHON=http://192.168.10.2:8000/api/v1
EXPO_PUBLIC_MQTT_BROKER_URL=ws://192.168.10.2:9001/mqtt
```

> **Lưu ý:** Không để `localhost` trong `.env` nếu muốn điện thoại thật kết nối tới máy tính, vì trên điện thoại `localhost` là chính chiếc điện thoại đó.

---

## 1. Chạy Java Backend (`port 8080`)

Mở Terminal mới tại thư mục gốc workspace (`DEmo 2511`):

```powershell
cd ai-receptionist-web-be-java
```

### Trường hợp A: Đã có file JAR (`target\AI_Receptionist_Web-1.0.0.jar`) — Chạy nhanh

```powershell
Get-Content .env | ForEach-Object {
    if ($_ -match '^\s*([^#][^=]*)\s*=\s*(.*)$') {
        [Environment]::SetEnvironmentVariable(
            $matches[1].Trim(),
            $matches[2].Trim().Trim('"').Trim("'"),
            "Process"
        )
    }
}
& "$env:JAVA_HOME\bin\java.exe" -jar target\AI_Receptionist_Web-1.0.0.jar
```

### Trường hợp B: Có pull code mới / sửa code Java — Build lại JAR rồi chạy

```powershell
Remove-Item target\*.jar* -Force -ErrorAction SilentlyContinue
.\mvnw.cmd package "-Dmaven.test.skip=true"
```

Sau khi thấy `BUILD SUCCESS`, chạy lại khối lệnh nạp `.env` và `java.exe -jar` ở **Trường hợp A**.

> **Lưu ý trên Windows:**
> - Cần nạp `.env` trước khi chạy `java -jar` (nếu không sẽ báo thiếu `JWT_BASE64_SECRET`).
> - Chạy bằng đường dẫn tương đối `target\AI_Receptionist_Web-1.0.0.jar` và dùng `$env:JAVA_HOME\bin\java.exe` (Java 21+) để tránh lỗi encoding đường dẫn tiếng Việt và lỗi phiên bản Java 8 mặc định trong `PATH`.
> - Khi chạy thành công sẽ thấy: `Tomcat started on port 8080 (http)` và `Started AIReceptionistWebApplication`.

---

## 2. Chạy Python Backend (`port 8000` + MQTT `1883` / `9001`)

Mở Terminal mới tại thư mục `ai-receptionist-be-py`:

```powershell
cd ai-receptionist-be-py

$env:MQTT_TCP_HOST="0.0.0.0"
$env:MQTT_TCP_PORT="1883"
$env:MQTT_WS_HOST="0.0.0.0"
$env:MQTT_WS_PORT="9001"
$env:MQTT_INTERNAL_HOST="127.0.0.1"
$env:MQTT_INTERNAL_PORT="1883"
$env:ESP32_INPUT_TOPIC="esp32/+/sensor"
$env:MOBILE_OUTPUT_TOPIC="taekwondo/events"
$env:MQTT_QOS="1"

.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Khi chạy thành công sẽ thấy:
- `[Relay] Connected to broker`
- `Uvicorn running on http://0.0.0.0:8000`

---

## 3. Chạy Frontend Web (`http://localhost:8082`)

Mở Terminal mới tại thư mục `taekwondo-mobile-react-native`:

```powershell
cd taekwondo-mobile-react-native
npx expo start --web --port 8082 -c
```

- Mở trình duyệt tại: **http://localhost:8082**
- Sau khi đăng nhập trên Web, hệ thống sẽ tự chuyển sang màn hình **Đối kháng / Tập làm trọng tài** tại **http://localhost:8082/tkd**.
- Nếu chỉ sửa code giao diện (`.tsx`/`.ts`) thì trình duyệt tự cập nhật (hoặc nhấn `F5`), **không cần tắt đi chạy lại**.
- Nếu có sửa file `.env`, nhấn `Ctrl + C` và chạy lại lệnh có `-c`.

---

## 4. Chạy App Mobile trên điện thoại (Expo)

Mở Terminal mới tại thư mục `taekwondo-mobile-react-native`:

```powershell
cd taekwondo-mobile-react-native
npx expo start -c
```

*(Nếu Expo hỏi đăng nhập tài khoản Expo thì chọn **Proceed anonymously**).*

### Chọn đúng chế độ theo ứng dụng bạn mở trên điện thoại

- **Cách 1 — Dùng Development Build (`Taek Link` đã cài trên điện thoại)** *(khuyên dùng để dùng đủ Camera/Firebase)*:
  - Giữ nguyên **mã QR thứ 1** (`Using development build`, **không** nhấn `s`).
  - Quét mã QR hoặc mở app `Taek Link` → chọn server `http://<IP-máy-tính>:8081`.
- **Cách 2 — Dùng ứng dụng `Expo Go`**:
  - Nhấn phím **`s`** trong Terminal để chuyển sang `Using Expo Go` (hiện **mã QR thứ 2**).
  - Mở trực tiếp app **Expo Go** trên điện thoại → chọn **Scan QR code** (hoặc nhập trực tiếp `exp://<IP-máy-tính>:8081`).

> Khi điện thoại kết nối đúng, Terminal sẽ hiện dòng `Android Bundled ...` hoặc `iOS Bundled ...`.
> Nếu muốn tải lại app trên điện thoại sau khi sửa code, nhấn phím **`r`** ngay trong Terminal Expo.

---

## 5. Kiểm tra nhanh các cổng đang chạy

```powershell
Get-NetTCPConnection -LocalPort 8080,8000,8081,8082,1883,9001 -State Listen -ErrorAction SilentlyContinue |
  Select-Object LocalPort, OwningProcess, @{N='ProcessName';E={(Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).ProcessName}} |
  Sort-Object LocalPort -Unique
```

| Service | Cổng | Địa chỉ |
| --- | --- | --- |
| Java Backend | `8080` | `http://localhost:8080` / `http://<IP-LAN>:8080` |
| Python Backend | `8000` | `http://localhost:8000` / `http://<IP-LAN>:8000` |
| MQTT Broker (TCP / WS) | `1883` / `9001` | `ws://<IP-LAN>:9001/mqtt` |
| Frontend Web | `8082` | `http://localhost:8082` |
| Expo Mobile Metro | `8081` | `exp://<IP-LAN>:8081` |

---

## 6. Lỗi thường gặp & cách xử lý

1. **`Port 8080 was already in use`**: Đã có một phiên Java (từ IntelliJ hoặc Terminal khác) đang chạy cổng `8080`. Kiểm tra bằng lệnh kiểm tra cổng ở mục 5 hoặc tắt tiến trình cũ trước khi chạy lại.
2. **`[redirect middleware]: Unable to determine redirect location for runtime 'custom'`**: Do Terminal đang ở chế độ `Expo Go` (`--go`) nhưng điện thoại lại mở bằng `Development Build` (hoặc ngược lại). Hãy để đúng chế độ khớp với app trên điện thoại (nhấn `s` để chuyển đổi).
3. **Điện thoại không đăng nhập được hoặc không thấy phòng tạo trên Web**:
   - Kiểm tra điện thoại và máy tính có **chung Wi-Fi** không.
   - Kiểm tra IP trong `taekwondo-mobile-react-native/.env` đã khớp IP Wi-Fi mới nhất chưa, sau đó chạy lại Expo với cờ `-c`.
   - Kiểm tra đã chạy lệnh mở Windows Firewall cổng `8080` chưa.
4. **`mvn package` lỗi `Unable to rename ...jar to ...jar.original`**: Đóng tiến trình Java đang chạy file `.jar` cũ, sau đó chạy `Remove-Item target\*.jar* -Force` rồi `.\mvnw.cmd package "-Dmaven.test.skip=true"`.

