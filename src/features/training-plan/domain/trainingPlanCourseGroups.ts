import type { TrainingPlanAccessRuleSimpleResponse, TrainingPlanSimpleResponse } from '../api/trainingPlan.dto';
import { levelLabel } from './trainingPlanLabels';

export type PlanFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';
export type CoursePlanGroup = {
  key: string;
  name: string;
  variants: TrainingPlanSimpleResponse[];
};

export function groupTrainingPlansByCourse(
  rules: readonly TrainingPlanAccessRuleSimpleResponse[],
  filter: PlanFilter = 'ALL',
  search = '',
): CoursePlanGroup[] {
  const groups = new Map<string, CoursePlanGroup>();
  const term = search.trim().toLocaleLowerCase('vi-VN');
  for (const rule of rules) {
    const plan = rule.trainingPlan;
    const course = rule.targetCourse;
    if (filter !== 'ALL' && plan.status !== filter) continue;
    if (!`${course.name} ${plan.name} ${levelLabel(plan.level)}`.toLocaleLowerCase('vi-VN').includes(term)) continue;
    const group = groups.get(course.courseId) ?? { key: course.courseId, name: course.name, variants: [] };
    if (!group.variants.some((item) => item.trainingPlanId === plan.trainingPlanId)) {
      group.variants.push(plan);
    }
    groups.set(course.courseId, group);
  }
  return [...groups.values()]
    .sort((a, b) => a.name.localeCompare(b.name, 'vi-VN') || a.key.localeCompare(b.key))
    .map((group) => ({ ...group, variants: group.variants.sort((a, b) =>
      a.durationMonths - b.durationMonths || a.includedSessionCount - b.includedSessionCount || a.name.localeCompare(b.name, 'vi-VN'),
    ) }));
}
