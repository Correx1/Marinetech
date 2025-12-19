'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { SystemState } from '@/types/equipment';
import { VesselData } from '@/types/vessel';
import { INITIAL_SYSTEM_STATE } from '@/lib/equipmentManager';
import toast from 'react-hot-toast';
import useSound from 'use-sound';

interface GlobalSystemContextType {
  // Equipment state
  systemState: SystemState;
  setSystemState: (state: SystemState) => void;
  
  // Vessel data
  vesselData: VesselData | null;
  setVesselData: (data: VesselData) => void;
  
  // Connection status
  connected: boolean;
  setConnected: (status: boolean) => void;
  
  // Sound controls
  soundEnabled: boolean;
  toggleSound: () => void;
  volume: number;
  setVolume: (vol: number) => void;
  
  // Actions
  startEquipment: (equipmentId: string) => Promise<void>;
  stopEquipment: (equipmentId: string) => Promise<void>;
  
  // Notifications
  showNotification: (type: 'success' | 'error' | 'warning' | 'info', message: string) => void;
}

const GlobalSystemContext = createContext<GlobalSystemContextType | undefined>(undefined);

export function GlobalSystemProvider({ children }: { children: ReactNode }) {
  const [systemState, setSystemState] = useState<SystemState>(INITIAL_SYSTEM_STATE);
  const [vesselData, setVesselData] = useState<VesselData | null>(null);
  const [connected, setConnected] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [volume, setVolume] = useState(0.7);
  const [previousAlarmCount, setPreviousAlarmCount] = useState(0);

  // Sound effects
  const [playCriticalAlarm] = useSound('/sounds/alarm-critical.mp3', { volume, soundEnabled });
  const [playWarningAlarm] = useSound('/sounds/alarm-warning.mp3', { volume, soundEnabled });
  const [playEquipmentStart] = useSound('/sounds/equipment-start.mp3', { volume, soundEnabled });
  const [playEquipmentStop] = useSound('/sounds/equipment-stop.mp3', { volume, soundEnabled });
  const [playSuccess] = useSound('/sounds/success.mp3', { volume, soundEnabled });

  // Monitor alarms and play sounds
  useEffect(() => {
    if (!vesselData) return;

    const currentCriticalCount = vesselData.alarms.filter(
      a => a.severity === 'critical' && !a.acknowledged
    ).length;
    const currentWarningCount = vesselData.alarms.filter(
      a => a.severity === 'warning' && !a.acknowledged
    ).length;

    const totalCurrent = currentCriticalCount + currentWarningCount;

    // New alarm detected
    if (totalCurrent > previousAlarmCount) {
      if (currentCriticalCount > 0) {
        playCriticalAlarm();
      } else if (currentWarningCount > 0) {
        playWarningAlarm();
      }
    }

    setPreviousAlarmCount(totalCurrent);
  }, [vesselData?.alarms, previousAlarmCount, playCriticalAlarm, playWarningAlarm]);

  // Fetch system state periodically
  useEffect(() => {
    const fetchState = async () => {
      try {
        const response = await fetch('/api/equipment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'getState' }),
        });
        const result = await response.json();
        if (result.systemState) {
          setSystemState(result.systemState);
        }
      } catch (error) {
        console.error('Failed to fetch system state:', error);
      }
    };

    fetchState();
    const interval = setInterval(fetchState, 1000);
    return () => clearInterval(interval);
  }, []);

  const startEquipment = async (equipmentId: string) => {
    try {
      const response = await fetch('/api/equipment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'start',
          equipmentId,
          // Use equipment state pressure, not vessel data!
          lubeOilPressure: systemState.lubeOilPump.pressure || 0,
          startingAirPressure: systemState.startingAirCompressor.pressure || 0,
        }),
      });
      const result = await response.json();

      if (result.success) {
        playEquipmentStart();
        toast.success(result.message, {
          icon: '✅',
          duration: 3000,
        });
      } else {
        toast.error(result.message, {
          icon: '🚫',
          duration: 5000,
        });
        
        // Show interlock warnings
        if (result.interlocks) {
          result.interlocks.forEach((interlock: any) => {
            toast.error(interlock.reason, {
              icon: '⚠️',
              duration: 7000,
            });
          });
        }
      }
    } catch (error) {
      toast.error('Failed to start equipment');
    }
  };

  const stopEquipment = async (equipmentId: string) => {
    try {
      const response = await fetch('/api/equipment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'stop', equipmentId }),
      });
      const result = await response.json();

      if (result.success) {
        playEquipmentStop();
        toast.success(result.message, {
          icon: '⏹️',
          duration: 3000,
        });
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('Failed to stop equipment');
    }
  };

  const showNotification = (
    type: 'success' | 'error' | 'warning' | 'info',
    message: string
  ) => {
    const options = { duration: 4000 };
    
    switch (type) {
      case 'success':
        toast.success(message, { ...options, icon: '✅' });
        playSuccess();
        break;
      case 'error':
        toast.error(message, { ...options, icon: '🚨' });
        playCriticalAlarm();
        break;
      case 'warning':
        toast(message, { ...options, icon: '⚠️', style: { background: '#f59e0b', color: '#fff' } });
        playWarningAlarm();
        break;
      case 'info':
        toast(message, { ...options, icon: 'ℹ️', style: { background: '#3b82f6', color: '#fff' } });
        break;
    }
  };

  const toggleSound = () => {
    setSoundEnabled(!soundEnabled);
    toast(soundEnabled ? 'Sound disabled' : 'Sound enabled', {
      icon: soundEnabled ? '🔇' : '🔊',
      duration: 2000,
    });
  };

  const value: GlobalSystemContextType = {
    systemState,
    setSystemState,
    vesselData,
    setVesselData,
    connected,
    setConnected,
    soundEnabled,
    toggleSound,
    volume,
    setVolume,
    startEquipment,
    stopEquipment,
    showNotification,
  };

  return (
    <GlobalSystemContext.Provider value={value}>
      {children}
    </GlobalSystemContext.Provider>
  );
}

export function useGlobalSystem() {
  const context = useContext(GlobalSystemContext);
  if (context === undefined) {
    throw new Error('useGlobalSystem must be used within a GlobalSystemProvider');
  }
  return context;
}
