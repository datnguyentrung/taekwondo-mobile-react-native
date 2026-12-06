import { fireEvent,render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TrainingPlanFormSheet } from './TrainingPlanFormSheet';

const initialMetrics = { frame: { x: 0, y: 0, width: 393, height: 852 }, insets: { top: 0, right: 0, bottom: 0, left: 0 } };
jest.mock('@tanstack/react-query',()=>({useQuery:()=>({data:[{courseId:'course-1',name:'Đẳng'}],isPending:false,isError:false})}));
jest.mock('@/shared/ui/BottomSheetWindow',()=>({BottomSheetWindow:({visible,children,footer}:any)=>visible?<>{children}{footer}</>:null}));
jest.mock('@/shared/ui/admin/AdministrationPrimitives',()=>{
 const actual=jest.requireActual('@/shared/ui/admin/AdministrationPrimitives');return {...actual,AdminPickerSheet:()=>null};
});
it('submits course ID and integer weekly quotas without a level or old resource ID',async()=>{
 const submit=jest.fn();const screen=await render(<SafeAreaProvider initialMetrics={initialMetrics}><TrainingPlanFormSheet visible courseId="course-1" submitting={false} onClose={jest.fn()} onSubmit={submit}/></SafeAreaProvider>);
 await fireEvent.changeText(screen.getByLabelText('Buổi bắt buộc/tuần'),'1');
 await fireEvent.changeText(screen.getByLabelText('Buổi tiêu chuẩn/tuần'),'2');
 await fireEvent.press(screen.getByLabelText('Tạo gói học'));
 expect(submit).toHaveBeenCalledWith({courseId:'course-1',requiredSessionsPerWeek:1,standardSessionsPerWeek:2,durationMonths:1,includedSessionCount:8,basePrice:0,finalPrice:0,status:'ACTIVE'});
});
it('prevents saving zero total quota',async()=>{
 const submit=jest.fn();const screen=await render(<SafeAreaProvider initialMetrics={initialMetrics}><TrainingPlanFormSheet visible courseId="course-1" submitting={false} onClose={jest.fn()} onSubmit={submit}/></SafeAreaProvider>);
 await fireEvent.changeText(screen.getByLabelText('Buổi tiêu chuẩn/tuần'),'0');await fireEvent.press(screen.getByLabelText('Tạo gói học'));expect(submit).not.toHaveBeenCalled();
});
