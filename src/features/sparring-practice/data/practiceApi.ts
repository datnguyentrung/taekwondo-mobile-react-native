import { javaApi } from "@/infrastructure/http/httpClient";
import type {
  PracticeEnvelope,
  PracticeTicket,
} from "../domain/practice.types";

export function resolvePracticeVideoUrl(
  videoUrl: string | null | undefined,
): string | null {
  if (!videoUrl) return null;
  if (/^(https?:|file:|content:)/i.test(videoUrl)) return videoUrl;
  const baseUrl = javaApi.defaults.baseURL ?? "";
  const match = /^(https?:\/\/[^/]+)/i.exec(baseUrl);
  if (!match) return videoUrl;
  return `${match[1]}${videoUrl.startsWith("/") ? "" : "/"}${videoUrl}`;
}

export const practiceApi = {
  create: async (
    maximumJudges: number,
    consensusJudges: number,
  ): Promise<PracticeEnvelope> =>
    (
      await javaApi.post("/sparring/practice-rooms", {
        maximumJudges,
        consensusJudges,
      })
    ).data,
  get: async (roomCode: string): Promise<PracticeEnvelope> =>
    (await javaApi.get(`/sparring/practice-rooms/${roomCode}`)).data,
  ticket: async (
    roomCode: string,
    role: "judge" | "operator" = "judge",
  ): Promise<PracticeTicket> =>
    (
      await javaApi.post(
        `/sparring/practice-rooms/${roomCode}/socket-ticket`,
        undefined,
        { params: { role } },
      )
    ).data,
  uploadUrl: async (
    roomCode: string,
  ): Promise<{ uploadUrl: string; objectPath: string; maxBytes: number }> =>
    (await javaApi.post(`/sparring/practice-rooms/${roomCode}/video-upload`))
      .data,
  uploadComplete: async (
    roomCode: string,
    objectPath: string,
  ): Promise<PracticeEnvelope> =>
    (
      await javaApi.post(
        `/sparring/practice-rooms/${roomCode}/video-upload-complete`,
        { objectPath },
      )
    ).data,
};
