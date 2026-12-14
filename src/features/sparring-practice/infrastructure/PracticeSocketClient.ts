import { env } from "@/config/env";
import type { PracticeCommand, PracticeEvent } from "../domain/practice.types";

/**
 * Tạo URL WebSocket cho phòng luyện tập đối kháng từ `javaApiUrl`.
 * - Loại bỏ hậu tố `/api/v1` (nếu có) và chuyển giao thức `http`/`https` sang `ws`/`wss`.
 * - Đính kèm `ticket` xác thực (được encode) qua query string.
 */
const urlFor = (ticket: string) =>
  `${env.javaApiUrl.replace(/\/api\/v1\/?$/, "").replace(/^http/, "ws")}/ws/sparring-practice?ticket=${encodeURIComponent(ticket)}`;

/**
 * Client quản lý kết nối WebSocket cho phòng luyện tập đối kháng (sparring practice).
 *
 * Lưu ý thiết kế: Không xếp hàng (queue) phiếu điểm khi offline, nhằm tránh tình trạng
 * phiếu cũ bị gửi bù sau khi phòng đã tạm dừng (pause).
 */
export class PracticeSocketClient {
  /** Kết nối WebSocket hiện tại (null nếu chưa kết nối hoặc đã ngắt). */
  private socket: WebSocket | null = null;

  /** Tập các callback đang lắng nghe sự kiện từ server hoặc lỗi kết nối. */
  private handlers = new Set<(event: PracticeEvent) => void>();

  /** Timer gửi tín hiệu heartbeat định kỳ để giữ kết nối luôn sống. */
  private heartbeat: ReturnType<typeof setInterval> | null = null;

  /** Cờ phân biệt chủ động disconnect với rớt mạng ngoài ý muốn. */
  private manualClose = false;

  /**
   * Mở kết nối WebSocket mới bằng `ticket` xác thực.
   * Tự động đóng kết nối cũ (nếu có) trước khi tạo kết nối mới.
   */
  connect(ticket: string, onUnexpectedClose?: () => void) {
    // Đảm bảo dọn dẹp kết nối và timer cũ trước khi mở kết nối mới
    this.disconnect();
    this.manualClose = false;
    const socket = new WebSocket(urlFor(ticket));
    this.socket = socket;

    // Lắng nghe dữ liệu từ server, parse JSON thành PracticeEvent và phát tới các subscriber
    socket.onmessage = ({ data }) => {
      try {
        this.handlers.forEach((h) =>
          h(JSON.parse(String(data)) as PracticeEvent),
        );
      } catch {
        this.error("Dữ liệu phòng luyện tập không hợp lệ");
      }
    };

    // Báo lỗi về cho các subscriber khi kết nối gặp sự cố
    socket.onerror = () => this.error("Mất kết nối phòng luyện tập");

    socket.onclose = () => {
      if (this.heartbeat) {
        clearInterval(this.heartbeat);
        this.heartbeat = null;
      }
      if (!this.manualClose && this.socket === socket) {
        this.socket = null;
        onUnexpectedClose?.();
      }
    };

    // Khi kết nối mở thành công: gửi heartbeat ngay lập tức và lặp lại mỗi 3 giây
    socket.onopen = () => {
      this.send({ type: "heartbeat" });
      this.heartbeat = setInterval(
        () => this.send({ type: "heartbeat" }),
        3_000,
      );
    };
  }

  /**
   * Gửi lệnh (command) lên server.
   * Chỉ gửi khi socket đang ở trạng thái `WebSocket.OPEN`; bỏ qua nếu đang offline/chưa mở.
   */
  send(command: PracticeCommand) {
    if (this.socket?.readyState === WebSocket.OPEN)
      this.socket.send(JSON.stringify(command));
  }

  /**
   * Đăng ký nhận sự kiện `PracticeEvent` từ socket.
   * @returns Hàm hủy đăng ký (unsubscribe) để dọn dẹp khi component unmount.
   */
  subscribe(handler: (event: PracticeEvent) => void) {
    this.handlers.add(handler);
    return () => this.handlers.delete(handler);
  }

  /**
   * Ngắt kết nối WebSocket và dừng timer heartbeat.
   */
  disconnect() {
    this.manualClose = true;
    if (this.heartbeat) clearInterval(this.heartbeat);
    this.heartbeat = null;
    this.socket?.close();
    this.socket = null;
  }

  /**
   * Phát sự kiện lỗi nội bộ dạng `PracticeEvent` tới toàn bộ subscriber.
   */
  private error(message: string) {
    this.handlers.forEach((h) => h({ type: "error", data: { message } }));
  }
}
