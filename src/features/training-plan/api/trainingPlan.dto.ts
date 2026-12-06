import type { CourseBriefResponse } from "../../course/api/course.dto";
import type {
  AddonStatus,
  ScheduleLevel,
  SessionType,
  TrainingPlanStatus,
} from "../constants/training-plan.constants";

export type {
  AddonStatus,
  ScheduleLevel,
  SessionType,
  TrainingPlanStatus,
};
export interface TrainingPlanBriefResponse { trainingPlanId: string; course: CourseBriefResponse; requiredSessionsPerWeek: number; standardSessionsPerWeek: number; level: ScheduleLevel; status: TrainingPlanStatus }
export interface TrainingPlanSimpleResponse extends TrainingPlanBriefResponse { durationMonths: number; includedSessionCount: number; basePrice: number; finalPrice: number }
export interface TrainingPlanAddonSimpleResponse { trainingPlanAddonId: string; trainingPlanId: string; name: string; extraSessionsPerWeek: number; price: number; status: AddonStatus }
export interface TrainingPlanResponse extends TrainingPlanSimpleResponse { createdAt: string; updatedAt: string; addons: TrainingPlanAddonSimpleResponse[] }
export interface TrainingPlanCreateRequest { courseId: string; requiredSessionsPerWeek: number; standardSessionsPerWeek: number; durationMonths: number; includedSessionCount: number; basePrice: number; finalPrice: number; status: TrainingPlanStatus }
export type TrainingPlanUpdateRequest = TrainingPlanCreateRequest;
export interface TrainingPlanAddonResponse extends Omit<TrainingPlanAddonSimpleResponse, 'trainingPlanId'> { trainingPlan: TrainingPlanBriefResponse }
export interface TrainingPlanAddonCreateRequest { trainingPlanId: string; name: string; extraSessionsPerWeek: number; price: number; status: AddonStatus }
export type TrainingPlanAddonUpdateRequest = Omit<TrainingPlanAddonCreateRequest, 'trainingPlanId'>;
export interface TrainingPlanListParams { page?: number; size?: number; sort?: string | string[]; status?: TrainingPlanStatus; level?: ScheduleLevel; courseId?: string }
export interface TrainingPlanChildListParams { page?: number; size?: number; sort?: string | string[]; trainingPlanId?: string }
export interface TrainingPlanAddonListParams extends TrainingPlanChildListParams { status?: AddonStatus }
