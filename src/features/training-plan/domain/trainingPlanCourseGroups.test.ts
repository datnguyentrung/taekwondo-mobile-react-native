import { groupTrainingPlansByCourse } from './trainingPlanCourseGroups';
import type { TrainingPlanAccessRuleSimpleResponse, TrainingPlanSimpleResponse } from '../api/trainingPlan.dto';

const plan: TrainingPlanSimpleResponse = {
  trainingPlanId: 'plan-1', name: 'Gói cơ bản', level: 'BASIC', status: 'ACTIVE',
  durationMonths: 3, includedSessionCount: 24, basePrice: 1800000, finalPrice: 1650000,
};
export function rule(id: string, courseId: string, courseName: string, trainingPlan = plan): TrainingPlanAccessRuleSimpleResponse {
  return {
    trainingPlanAccessRuleId: id, trainingPlanId: trainingPlan.trainingPlanId,
    targetCourseId: courseId, targetCourseName: courseName, sessionType: 'STANDARD',
    trainingPlan, targetCourse: { courseId, name: courseName },
  };
}

it('groups by course ID, deduplicates multiple session rules and keeps cross-course plans', () => {
  const rules = [rule('1', 'course-1', 'Cùng tên'), rule('2', 'course-1', 'Cùng tên'), rule('3', 'course-2', 'Cùng tên')];
  const groups = groupTrainingPlansByCourse(rules);
  expect(groups).toHaveLength(2);
  expect(groups.map((group) => group.variants.map((item) => item.trainingPlanId))).toEqual([['plan-1'], ['plan-1']]);
  expect(rules).toHaveLength(3);
});

it('filters each plan by sale status and searches both course and plan names', () => {
  const paused = { ...plan, trainingPlanId: 'paused', name: 'Gói nâng cao', status: 'INACTIVE' as const };
  const rules = [rule('1', 'course-1', 'Văn Quán'), rule('2', 'course-1', 'Văn Quán', paused)];
  expect(groupTrainingPlansByCourse(rules, 'INACTIVE')[0].variants.map((item) => item.trainingPlanId)).toEqual(['paused']);
  expect(groupTrainingPlansByCourse(rules, 'ALL', '  VĂN QUÁN ')).toHaveLength(1);
  expect(groupTrainingPlansByCourse(rules, 'ALL', 'nâng cao')[0].variants).toEqual([paused]);
  expect(groupTrainingPlansByCourse(rules, 'ACTIVE', 'nâng cao')).toEqual([]);
});

it('sorts durations without mutating the original rules', () => {
  const shorter = { ...plan, trainingPlanId: 'short', durationMonths: 1 };
  const rules = [rule('1', 'course-1', 'Văn Quán'), rule('2', 'course-1', 'Văn Quán', shorter)];
  expect(groupTrainingPlansByCourse(rules)[0].variants.map((item) => item.durationMonths)).toEqual([1, 3]);
  expect(rules[0].trainingPlan.durationMonths).toBe(3);
});
