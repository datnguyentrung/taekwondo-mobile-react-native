import { fetch as expoFetch } from "expo/fetch";

import { env } from "@/config/env";
import { streamSse, type SseEnvelope } from "@/infrastructure/sse";

import { TBOT_CATALOG_ID } from "../generative-ui/a2ui-adapter";
import {
  compiledTemplateBundleSchema,
  type CompiledTemplateBundle,
} from "../generative-ui/template-cache";
import { COMPONENT_TYPES } from "../generative-ui/types";
import type { ChatMessage, ChatPeer, TBotProcessingStatus } from "./chat.types";
import type {
  ActionDispatchResult,
  ActionResult,
  ChatTransport,
  ChatTransportCallbacks,
  SendMessagePayload,
} from "./chatTransport";
import { formatChatTime } from "./tbotResponder";

export type ClientCapabilities = {
  supportsA2ui: boolean;
  supportedProtocolVersions: string[];
  supportedCatalogIds: string[];
  supportedComponentTypes: string[];
};

// Khai báo năng lực A2UI của client (protocol version, catalogId, danh sách component hỗ trợ) gửi kèm mỗi request để backend điều chỉnh UI phù hợp.
const CLIENT_CAPABILITIES: ClientCapabilities = {
  supportsA2ui: true,
  supportedProtocolVersions: ["1.0"],
  supportedCatalogIds: [TBOT_CATALOG_ID],
  supportedComponentTypes: [...COMPONENT_TYPES],
};

export type AdkSseEvent =
  | { type: "session"; sessionId: string; userId: string }
  | {
      type: "status";
      requestId: string;
      status: TBotProcessingStatus;
      message: string;
    }
  | {
      type: "final";
      requestId: string;
      messageId: string;
      content: string;
      contentBlocks?: ChatMessage["contentBlocks"];
      templates?: Record<string, Record<string, unknown>>;
      catalogId?: string;
      catalogHash?: string;
      createdAt?: string;
    }
  | { type: "error"; requestId?: string; code?: string; error: string }
  | { type: "done"; requestId?: string; sessionId: string; userId: string };

const DEFAULT_STATUS_MESSAGES: Record<TBotProcessingStatus, string> = {
  RECEIVED: "TBot đang xử lý...",
  PROCESSING: "TBot đang suy nghĩ...",
  SEARCHING: "TBot đang tìm thông tin...",
  GENERATING: "TBot đang soạn câu trả lời...",
  COMPLETED: "",
  FAILED: "TBot chưa thể trả lời lúc này. Vui lòng thử lại.",
};

function normalizeStatus(raw: unknown): TBotProcessingStatus {
  switch (raw) {
    case "RECEIVED":
    case "PROCESSING":
    case "SEARCHING":
    case "GENERATING":
    case "COMPLETED":
    case "FAILED":
      return raw;
    default:
      return "PROCESSING";
  }
}

// Tầng chuyển đổi từ SseEnvelope thô sang union type AdkSseEvent (`session`, `status`, `final`, `error`, `done`, cùng fallback `message`/`tool_call`).
export function decodeAdkSseEnvelope(envelope: SseEnvelope): AdkSseEvent | null {
  if (!envelope.event || !envelope.data) return null;

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(envelope.data) as Record<string, unknown>;
  } catch {
    return null;
  }

  switch (envelope.event) {
    case "session":
      return {
        type: "session",
        sessionId: String(parsed.sessionId ?? ""),
        userId: String(parsed.userId ?? ""),
      };
    case "status": {
      const status = normalizeStatus(parsed.status);
      const message =
        typeof parsed.message === "string" && parsed.message.trim().length > 0
          ? parsed.message
          : DEFAULT_STATUS_MESSAGES[status];
      return {
        type: "status",
        requestId: String(parsed.requestId ?? ""),
        status,
        message,
      };
    }
    case "final":
      return {
        type: "final",
        requestId: String(parsed.requestId ?? ""),
        messageId: String(parsed.messageId ?? ""),
        content: String(parsed.content ?? ""),
        contentBlocks: Array.isArray(parsed.contentBlocks)
          ? (parsed.contentBlocks as ({ type: "markdown"; text: string } | { type: "a2ui"; messages: Record<string, unknown>[] })[])
          : undefined,
        templates:
          parsed.templates &&
          typeof parsed.templates === "object" &&
          !Array.isArray(parsed.templates)
            ? (parsed.templates as Record<string, Record<string, unknown>>)
            : undefined,
        catalogId: typeof parsed.catalogId === "string" ? parsed.catalogId : undefined,
        catalogHash: typeof parsed.catalogHash === "string" ? parsed.catalogHash : undefined,
        createdAt:
          typeof parsed.createdAt === "string" ? parsed.createdAt : undefined,
      };
    // Backward-compatible fallback while backend still emits `message`
    case "message": {
      const finalEvent = {
        type: "final" as const,
        requestId: String(parsed.requestId ?? ""),
        messageId: String(parsed.messageId ?? parsed.invocationId ?? ""),
        content: String(parsed.content ?? parsed.text ?? ""),
        contentBlocks: Array.isArray(parsed.contentBlocks)
          ? (parsed.contentBlocks as ({ type: "markdown"; text: string } | { type: "a2ui"; messages: Record<string, unknown>[] })[])
          : undefined,
        templates:
          parsed.templates &&
          typeof parsed.templates === "object" &&
          !Array.isArray(parsed.templates)
            ? (parsed.templates as Record<string, Record<string, unknown>>)
            : undefined,
        catalogId: typeof parsed.catalogId === "string" ? parsed.catalogId : undefined,
        catalogHash: typeof parsed.catalogHash === "string" ? parsed.catalogHash : undefined,
        createdAt:
          typeof parsed.createdAt === "string" ? parsed.createdAt : undefined,
      };
      return finalEvent;
    }
    case "error":
      return {
        type: "error",
        requestId:
          typeof parsed.requestId === "string" ? parsed.requestId : undefined,
        code: typeof parsed.code === "string" ? parsed.code : undefined,
        error: String(
          parsed.message ??
            parsed.error ??
            "TBot chưa thể trả lời lúc này. Vui lòng thử lại.",
        ),
      };
    case "tool_call":
    case "tool_response":
      return {
        type: "status",
        requestId: String(parsed.requestId ?? ""),
        status: "SEARCHING",
        message: DEFAULT_STATUS_MESSAGES.SEARCHING,
      };
    case "done":
      return {
        type: "done",
        requestId:
          typeof parsed.requestId === "string" ? parsed.requestId : undefined,
        sessionId: String(parsed.sessionId ?? ""),
        userId: String(parsed.userId ?? ""),
      };
    default:
      return null;
  }
}

function guessImageMimeType(uri: string): { filename: string; mimeType: string } {
  const cleanUri = uri.split("?")[0] ?? uri;
  const rawName = cleanUri.split("/").pop() || `image_${Date.now()}.jpg`;
  const lower = rawName.toLowerCase();
  if (lower.endsWith(".png")) {
    return { filename: rawName, mimeType: "image/png" };
  }
  if (lower.endsWith(".webp")) {
    return { filename: rawName, mimeType: "image/webp" };
  }
  return { filename: rawName, mimeType: "image/jpeg" };
}

export type AdkAgentTransportOptions = {
  baseUrl?: string;
  initialSequenceNo?: number;
  getAuthHeaders?: () => Record<string, string> | Promise<Record<string, string>>;
};

const AI_DISABLED_MESSAGE = "Trợ lý AI hiện không khả dụng.";

/** Last line of defence: no request leaves the app while the assistant is off. */
function assertAiAssistantEnabled() {
  if (!env.aiAssistantEnabled) throw new Error(AI_DISABLED_MESSAGE);
}

/**
 * Connects TBot chat directly to be-py SSE router:
 * - POST /api/v1/agent/chat/stream (JSON)
 * - POST /api/v1/agent/chat/upload/stream (multipart/form-data when imageUri is present)
 */
export function createAdkAgentTransport(
  options: AdkAgentTransportOptions = {},
): ChatTransport {
  const rawBase = (options.baseUrl ?? env.agentApiUrl).replace(/\/+$/, "");
  const apiRoot = rawBase.replace(/\/api\/v1$/, "");
  let nextSequenceNo = options.initialSequenceNo ?? 10;
  let sessionId: string | null = null;
  const activeControllers = new Set<AbortController>();

  const runStream = async (
    payload: SendMessagePayload,
    peer: ChatPeer,
    callbacks: ChatTransportCallbacks,
  ) => {
    const controller = new AbortController();
    activeControllers.add(controller);

    // Chọn endpoint SSE: multipart/form-data (`/chat/upload/stream`) khi có ảnh đính kèm, hoặc JSON (`/chat/stream`) khi chỉ gửi text.
    const hasImage = Boolean(payload.imageUri);
    const url = hasImage
      ? `${apiRoot}/api/v1/agent/chat/upload/stream`
      : `${apiRoot}/api/v1/agent/chat/stream`;

    let body: BodyInit;
    let extraHeaders: Record<string, string> = {};

    if (hasImage && payload.imageUri) {
      const formData = new FormData();
      formData.append("message", payload.text);
      formData.append("user_id", payload.senderId);
      if (sessionId) {
        formData.append("session_id", sessionId);
      }
      formData.append("stream_tokens", "false");
      formData.append("capabilities", JSON.stringify(CLIENT_CAPABILITIES));
      const { filename, mimeType } = guessImageMimeType(payload.imageUri);
      formData.append("files", {
        uri: payload.imageUri,
        name: filename,
        type: mimeType,
      } as unknown as Blob);
      body = formData;
    } else {
      // Đặt `stream_tokens: false` để chờ event `final` hoàn chỉnh (tránh render JSON A2UI dở dang).
      body = JSON.stringify({
        message: payload.text,
        user_id: payload.senderId,
        session_id: sessionId,
        attachments: [],
        stream_tokens: false,
        capabilities: CLIENT_CAPABILITIES,
      });
      extraHeaders = { "Content-Type": "application/json" };
    }

    nextSequenceNo += 1;
    const userSeq = nextSequenceNo;
    const requestId = payload.clientMessageId;

    let hasReceivedFinal = false;
    let streamErrored = false;
    let acknowledged = false;

    // Đẩy trạng thái tin nhắn user từ SENDING -> SENT -> DELIVERED -> READ ngay khi server nhận phiên SSE và bật typing indicator.
    const markAccepted = () => {
      if (acknowledged) return;
      acknowledged = true;
      const now = Date.now();
      callbacks.onAcknowledged({
        serverMessageId: `srv-${userSeq}-${payload.clientMessageId}`,
        clientMessageId: payload.clientMessageId,
        sequenceNo: userSeq,
        serverAcceptedAt: now,
      });
      callbacks.onDeliveryCursorUpdated(payload.conversationId, userSeq, now);
      callbacks.onReadCursorUpdated(payload.conversationId, userSeq, now);
      callbacks.onPeerTyping(true);
    };

    try {
      // Tắt `reconnect: false` vì POST chat có side-effect (tạo turn mới); tránh tự động gửi trùng khi rớt mạng.
      const stream = streamSse<AdkSseEvent>({
        url,
        method: "POST",
        body,
        signal: controller.signal,
        reconnect: false,
        headers: async () => ({
          "X-User-Id": payload.senderId,
          ...(options.getAuthHeaders ? await options.getAuthHeaders() : {}),
          ...extraHeaders,
        }),
        decode: decodeAdkSseEnvelope,
      });

      // Vòng lặp tiêu thụ từng SSE event theo thời gian thực để cập nhật trạng thái xử lý và tin nhắn trả về.
      for await (const event of stream) {
        if (controller.signal.aborted) break;

        switch (event.type) {
          case "session": {
            if (event.sessionId) {
              sessionId = event.sessionId;
            }
            markAccepted();
            break;
          }
          case "status": {
            markAccepted();
            if (hasReceivedFinal || streamErrored) break;
            callbacks.onPeerTyping(true);
            callbacks.onPeerStatus?.({
              requestId: event.requestId || requestId,
              status: event.status,
              message: event.message,
            });
            break;
          }
          case "final": {
            markAccepted();
            const hasBlocks =
              Array.isArray(event.contentBlocks) &&
              event.contentBlocks.length > 0;
            if (streamErrored || (!event.content.trim() && !hasBlocks)) break;
            hasReceivedFinal = true;
            callbacks.onPeerTyping(false);
            callbacks.onPeerStatus?.({
              requestId: event.requestId || requestId,
              status: "COMPLETED",
              message: "",
            });
            nextSequenceNo += 1;
            const replySeq = nextSequenceNo;
            const createdAtMs = event.createdAt
              ? Date.parse(event.createdAt) || Date.now()
              : Date.now();
            const messageId =
              event.messageId || `tbot-${payload.clientMessageId}`;
            callbacks.onPeerMessage({
              id: messageId,
              clientMessageId: messageId,
              conversationId: payload.conversationId,
              senderId: peer.id,
              sender: "peer",
              sequenceNo: replySeq,
              type: "text",
              text: event.content,
              contentBlocks: event.contentBlocks,
              templates: event.templates,
              catalogId: event.catalogId,
              catalogHash: event.catalogHash,
              timestamp: formatChatTime(new Date(createdAtMs)),
              createdAt: createdAtMs,
            });
            break;
          }
          case "error": {
            streamErrored = true;
            callbacks.onPeerTyping(false);
            callbacks.onPeerStatus?.({
              requestId: event.requestId || requestId,
              status: "FAILED",
              message: event.error,
            });
            if (!hasReceivedFinal) {
              callbacks.onFailed(payload.clientMessageId);
            }
            callbacks.onError?.(event.error);
            break;
          }
          case "done": {
            if (event.sessionId) {
              sessionId = event.sessionId;
            }
            callbacks.onPeerTyping(false);
            break;
          }
        }
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      callbacks.onPeerTyping(false);
      if (!hasReceivedFinal) {
        callbacks.onFailed(payload.clientMessageId);
      }
      const message =
        error instanceof Error
          ? error.message
          : "Không thể kết nối tới trợ lý TBot.";
      callbacks.onError?.(message);
    } finally {
      activeControllers.delete(controller);
    }
  };

  return {
    send(payload, peer, callbacks) {
      if (!env.aiAssistantEnabled) {
        callbacks.onFailed(payload.clientMessageId);
        callbacks.onError?.(AI_DISABLED_MESSAGE);
        return;
      }
      void runStream(payload, peer, callbacks);
    },
    // API non-SSE bổ trợ A2UI (1/2): gửi tương tác nút bấm/submit form lên `POST /api/v1/agent/actions`.
    async sendAction(event, peer, callbacks): Promise<ActionDispatchResult> {
      assertAiAssistantEnabled();
      const isBusinessSubmit =
        event.eventType === "submit" ||
        event.actionContext?.actionKind === "BUSINESS_ACTION";
      if (!event.surfaceId || (!sessionId && !isBusinessSubmit)) {
        throw new Error("Phiên A2UI chưa sẵn sàng hoặc đã hết hạn.");
      }

      const authHeaders = options.getAuthHeaders
        ? await options.getAuthHeaders()
        : {};
      const eventId = `evt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const context: Record<string, unknown> = {
        ...(event.actionContext ?? {}),
        eventType: event.eventType,
      };
      if (event.value !== undefined && event.value !== null) {
        context.value = event.value;
      }

      const controller = new AbortController();
      activeControllers.add(controller);
      let response: Response;
      try {
        response = await expoFetch(`${apiRoot}/api/v1/agent/actions`, {
          method: "POST",
          headers: {
            ...authHeaders,
            "Content-Type": "application/json",
          },
          signal: controller.signal,
          body: JSON.stringify({
            version: "1.0",
            action: {
              name: event.actionName || event.componentId,
              userMessage: event.userMessage,
              surfaceId: event.surfaceId,
              sourceComponentId: event.componentId,
              timestamp: event.submittedAt || new Date().toISOString(),
              context,
            },
            sessionId: sessionId || `conv-${peer.id}`,
            conversationId: `conv-${peer.id}`,
            eventId,
            capabilities: CLIENT_CAPABILITIES,
          }),
        });
      } finally {
        activeControllers.delete(controller);
      }

      if (!response.ok) {
        let detail = "Không thể xử lý thao tác. Vui lòng thử lại.";
        let fieldErrors: Record<string, string> | undefined;
        try {
          const errBody = (await response.json()) as {
            detail?:
              | string
              | { message?: string; fieldErrors?: Record<string, string> };
          };
          if (typeof errBody.detail === "string") detail = errBody.detail;
          else if (errBody.detail?.message) {
            detail = errBody.detail.message;
            fieldErrors = errBody.detail.fieldErrors;
          }
        } catch {
          // ignore parse failure
        }
        callbacks.onError?.(detail);
        throw Object.assign(new Error(detail), { fieldErrors });
      }

      const data = (await response.json()) as {
        messageId?: string;
        catalogId?: string;
        catalogHash?: string;
        content?: ChatMessage["contentBlocks"];
        templates?: Record<string, Record<string, unknown>>;
        actionResult?: ActionResult | null;
      };
      if (data.actionResult) {
        return {
          completed: Boolean(data.actionResult.completed),
          actionResult: data.actionResult,
        };
      }
      const blocks = Array.isArray(data.content) ? data.content : [];
      if (blocks.length > 0 || data.templates) {
        const markdownText = blocks
          .filter(
            (b): b is { type: "markdown"; text: string } =>
              b.type === "markdown" && typeof b.text === "string",
          )
          .map((b) => b.text)
          .join("\n\n");

        nextSequenceNo += 1;
        const now = Date.now();
        const messageId =
          data.messageId || `tbot-action-${Date.now()}-${eventId}`;

        callbacks.onPeerMessage({
          id: messageId,
          clientMessageId: messageId,
          conversationId: `conv-${peer.id}`,
          senderId: peer.id,
          sender: "peer",
          sequenceNo: nextSequenceNo,
          type: "text",
          text: markdownText,
          contentBlocks: blocks,
          templates: data.templates,
          catalogId: data.catalogId,
          catalogHash: data.catalogHash,
          timestamp: formatChatTime(new Date(now)),
          createdAt: now,
        });
      }
      return { completed: false };
    },
    // API non-SSE bổ trợ A2UI (2/2): tải bundle template biểu mẫu cục bộ từ `GET /api/v1/agent/a2ui/templates/{templateId}`.
    async fetchTemplate(
      templateId: string,
      version?: string,
    ): Promise<CompiledTemplateBundle> {
      assertAiAssistantEnabled();
      const authHeaders = options.getAuthHeaders
        ? await options.getAuthHeaders()
        : {};
      const query = version ? `?version=${encodeURIComponent(version)}` : "";
      const response = await expoFetch(
        `${apiRoot}/api/v1/agent/a2ui/templates/${encodeURIComponent(templateId)}${query}`,
        {
          method: "GET",
          headers: authHeaders,
        },
      );
      if (!response.ok) {
        throw new Error(`Không tải được biểu mẫu (${response.status}).`);
      }
      return compiledTemplateBundleSchema.parse(await response.json());
    },
    dispose() {
      for (const controller of activeControllers) {
        controller.abort();
      }
      activeControllers.clear();
      sessionId = null;
    },
  };
}
