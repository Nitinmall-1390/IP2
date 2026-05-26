import { create } from 'zustand';

export interface SensorData {
  attention: number;
  blinkRate: number;
  alertLevel: 'NONE' | 'WARNING' | 'CRITICAL';
  sensorRaw: number;
  wifiRSSI: number;
  uptime: number;
  freeHeap: number;
  isMock?: boolean;
}

interface AppState {
  // Connection status
  isWsConnected: boolean;
  isDeviceOnline: boolean;
  
  // Real-time telemetry
  telemetry: SensorData;
  
  // Actions
  setWsConnected: (connected: boolean) => void;
  setDeviceOnline: (online: boolean) => void;
  updateTelemetry: (data: Partial<SensorData>) => void;
}

export const useStore = create<AppState>((set) => ({
  isWsConnected: false,
  isDeviceOnline: false,
  telemetry: {
    attention: 100,
    blinkRate: 15,
    alertLevel: 'NONE',
    sensorRaw: 1,
    wifiRSSI: -50,
    uptime: 0,
    freeHeap: 32000,
  },
  setWsConnected: (connected) => set({ isWsConnected: connected }),
  setDeviceOnline: (online) => set({ isDeviceOnline: online }),
  updateTelemetry: (data) => set((state) => ({ 
    telemetry: { ...state.telemetry, ...data } 
  })),
}));
