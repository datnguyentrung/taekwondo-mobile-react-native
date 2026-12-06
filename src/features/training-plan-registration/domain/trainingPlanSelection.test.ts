import { buildRecurringSchedules, isScheduleSelectionValid } from './trainingPlanSelection';
import type { TrainingPlanScheduleGroup } from '../api/trainingPlanRegistration.dto';
const groups = [{sessionType:'REQUIRED',sessionsPerWeek:1,options:[{courseScheduleId:'r1'}]}, {sessionType:'STANDARD',sessionsPerWeek:1,options:[{courseScheduleId:'s1'}]}] as TrainingPlanScheduleGroup[];
it('builds the new purchase payload from both quota groups',()=>{
 expect(buildRecurringSchedules(groups,{REQUIRED:['r1'],STANDARD:['s1']})).toEqual([{courseScheduleId:'r1'},{courseScheduleId:'s1'}]);
});
it('rejects missing quota, stale schedule IDs and schedules selected for the wrong type',()=>{
 expect(isScheduleSelectionValid(groups,{REQUIRED:[],STANDARD:['s1']})).toBe(false);
 expect(isScheduleSelectionValid(groups,{REQUIRED:['old'],STANDARD:['s1']})).toBe(false);
 expect(isScheduleSelectionValid(groups,{REQUIRED:['s1'],STANDARD:['r1']})).toBe(false);
});
it('does not send stale groups after switching plans',()=>{
 expect(()=>buildRecurringSchedules(groups.slice(1),{REQUIRED:['r1'],STANDARD:['s1']})).toThrow();
});
