import type { TrainingPlanScheduleGroup } from '../api/trainingPlanRegistration.dto';
export type ScheduleSelection = Readonly<Record<string, readonly string[]>>;
export function isScheduleSelectionValid(groups: readonly TrainingPlanScheduleGroup[], selected: ScheduleSelection): boolean {
 const used = new Set<string>();
 if (!groups.length) return false;
 return groups.every(group => {
  const ids = selected[group.sessionType] ?? [];
  return ids.length === group.sessionsPerWeek && ids.every(id => {
   if (used.has(id) || !group.options.some(option => option.courseScheduleId === id)) return false;
   used.add(id); return true;
  });
 }) && Object.entries(selected).every(([type,ids]) => !ids.length || groups.some(group => group.sessionType === type));
}
export function buildRecurringSchedules(groups: readonly TrainingPlanScheduleGroup[], selected: ScheduleSelection) {
 if (!isScheduleSelectionValid(groups, selected)) throw new Error('Lịch đã chọn chưa đáp ứng số buổi của gói.');
 return groups.flatMap(group => (selected[group.sessionType] ?? []).map(courseScheduleId => ({courseScheduleId})));
}
