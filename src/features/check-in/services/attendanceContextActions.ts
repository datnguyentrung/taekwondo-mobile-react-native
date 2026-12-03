import { javaApi } from "@/infrastructure/http/httpClient";

import type { BackendFaceCheckInContext, BackendFaceCheckInResponse } from "../types/faceScanner.types";

type ActionResponse = { message?: string };

function assertSession(context: BackendFaceCheckInContext) {
  if (!context.classSessionId) throw new Error("Buổi tập chưa được thiết lập.");
  return context.classSessionId;
}

export const attendanceContextActions = {
  async checkIn(response: BackendFaceCheckInResponse, context: BackendFaceCheckInContext) {
    const classSessionId = assertSession(context);
    if (context.contextType === "STUDENT") {
      await javaApi.post("/session-attendances", {
        classSessionId,
        personId: response.person.personId,
        studentEnrollmentId: context.participationId,
        attendanceStatus: "PRESENT",
      });
      return;
    }
    await javaApi.post("/coach-timesheets/check-in", {
      classSessionId,
      courseStaffAssignmentId: context.participationId,
    });
  },

  async checkOut(context: BackendFaceCheckInContext, reason?: string) {
    if (!context.existingRecordId) throw new Error("Không tìm thấy bản ghi điểm danh hiện tại.");
    if (context.contextType === "STUDENT") {
      await javaApi.post(`/session-attendances/${context.existingRecordId}/check-out`, { reason });
      return;
    }
    await javaApi.post(`/coach-timesheets/${context.existingRecordId}/check-out`, { reason });
  },

  async earlyLeave(response: BackendFaceCheckInResponse, context: BackendFaceCheckInContext, reason: string) {
    const classSessionId = assertSession(context);
    await this.checkOut(context, reason);
    await javaApi.post<ActionResponse>("/leave-requests", {
      personId: response.person.personId,
      classSessionId,
      purpose: "EARLY_LEAVE",
      reason,
    });
  },
};
