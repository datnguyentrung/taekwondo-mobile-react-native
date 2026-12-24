import { create } from 'zustand';

type CheckInCameraState = {
  isCameraEnabled: boolean;
  setCameraEnabled: (isCameraEnabled: boolean) => void;
};

export const useCheckInCameraStore = create<CheckInCameraState>()((set) => ({
  isCameraEnabled: false,
  setCameraEnabled: (isCameraEnabled) => set({ isCameraEnabled }),
}));
