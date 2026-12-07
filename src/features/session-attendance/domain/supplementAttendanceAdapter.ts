import type { TrialRegistrationStatus } from "@/contract/java-enums";
import type { CreateTrialRegistrationPayload } from "@/features/crm/api/crm.api";
import type { SessionAttendanceCreateRequest } from "../api/session-attendance.dto";
import type {
  AttendanceStatus,
  EvaluationStatus,
} from "../constants/session-attendance.constants";

export type SupplementParticipantTarget =
  | {
      kind: "student";
      personId: string;
      fullName: string;
      detail?: string | null;
    }
  | {
      kind: "lead";
      leadId: string;
      fullName: string;
      detail?: string | null;
    };

export const TrialStatusValues: readonly TrialRegistrationStatus[] = [
  "BOOKED",
  "ATTENDED",
  "NO_SHOW",
  "CANCELLED",
];

export const TrialStatusLabel: Record<TrialRegistrationStatus, string> = {
  BOOKED: "Đã đặt lịch tập thử",
  ATTENDED: "Đã tập thử",
  NO_SHOW: "Vắng mặt",
  CANCELLED: "Đã hủy",
};

export type SupplementSubmission =
  | {
      endpoint: "session-attendance";
      payload: SessionAttendanceCreateRequest;
    }
  | {
      endpoint: "trial-registration";
      payload: CreateTrialRegistrationPayload;
    };

export function buildSupplementSubmission(params: {
  classSessionId: string;
  target: SupplementParticipantTarget;
  attendanceStatus: AttendanceStatus;
  evaluationStatus: EvaluationStatus;
  trialStatus: TrialRegistrationStatus;
  coachPersonId?: string | null;
  note?: string;
  nowIso?: string;
}): SupplementSubmission {
  const nowIso = params.nowIso ?? new Date().toISOString();
  const trimmedNote = params.note?.trim() || null;

  if (params.target.kind === "lead") {
    return {
      endpoint: "trial-registration",
      payload: {
        leadId: params.target.leadId,
        classSessionId: params.classSessionId,
        coachPersonId: params.coachPersonId ?? null,
        status: params.trialStatus,
        checkedInAt: params.trialStatus === "ATTENDED" ? nowIso : null,
        coachFeedback: null,
        outcomeNote: trimmedNote,
      },
    };
  }

  return {
    endpoint: "session-attendance",
    payload: {
      classSessionId: params.classSessionId,
      personId: params.target.personId,
      attendanceStatus: params.attendanceStatus,
      evaluationStatus: params.evaluationStatus,
      checkInTime: nowIso,
      note: trimmedNote,
    },
  };
}
