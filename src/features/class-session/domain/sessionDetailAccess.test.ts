import { Permission } from '@/features/authorization/domain/permissions';
import { getSessionDetailAccess } from './sessionDetailAccess';
jest.mock('@/features/authorization', () => jest.requireActual('@/features/authorization/domain/permissions'));
test('independently resolves every permission combination', () => {
 const evaluate = [Permission.SESSION_ATTENDANCE_READ, Permission.SESSION_ATTENDANCE_UPDATE];
 expect(getSessionDetailAccess()).toEqual({canEvaluate:false,canRequestLeave:false});
 expect(getSessionDetailAccess([Permission.SESSION_ATTENDANCE_READ])).toEqual({canEvaluate:false,canRequestLeave:false});
 expect(getSessionDetailAccess(evaluate)).toEqual({canEvaluate:true,canRequestLeave:false});
 expect(getSessionDetailAccess([Permission.LEAVE_REQUEST_CREATE])).toEqual({canEvaluate:false,canRequestLeave:true});
 expect(getSessionDetailAccess([...evaluate,Permission.LEAVE_REQUEST_CREATE])).toEqual({canEvaluate:true,canRequestLeave:true});
});
