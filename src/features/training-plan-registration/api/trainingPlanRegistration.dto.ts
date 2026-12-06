import type { Weekday } from "@/features/class-schedule/constants/class-schedule.constants";
import type { SessionType } from "@/features/training-plan/constants/training-plan.constants";

export type { SessionType };

export interface TrainingPlanQuota {
  /** Session type of the course schedule, grouped against the plan weekly quota. */
  sessionType: SessionType;
  sessionsPerWeek: number;
}
export interface TrainingPlanCatalogItem {
  trainingPlanId: string;
  name: string;
  level: string;
  durationMonths: number;
  includedSessionCount: number;
  basePrice: number;
  finalPrice: number;
  course: { courseId: string; name: string };
  requiredSessionsPerWeek: number;
  standardSessionsPerWeek: number;
}
export interface TrainingPlanScheduleOption {
  courseScheduleId: string;
  courseId: string;
  courseName: string;
  branchName: string;
  dayOfWeek: Weekday;
  startTime: string;
  endTime: string;
  /** Session type of the course schedule, grouped against the plan weekly quota. */
  sessionType: SessionType;
}
export interface TrainingPlanScheduleGroup extends TrainingPlanQuota {
  label: string;
  options: TrainingPlanScheduleOption[];
}
export interface TrainingPlanRegistrationOptions {
  trainingPlanId: string;
  startDate: string;
  endDate: string;
  scheduleGroups: TrainingPlanScheduleGroup[];
}
