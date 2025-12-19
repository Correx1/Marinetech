'use client';

import { useEffect, useState, useCallback } from 'react';
import { VesselData, OperatingMode, ParameterOverride } from '@/types/vessel';

export function useRealtimeData() {
  const [data, setData] = useState<VesselData | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const eventSource = new EventSource('/api/stream');

    eventSource.onopen = () => {
      setConnected(true);
    };

    eventSource.onmessage = (event) => {
      try {
        const vesselData: VesselData = JSON.parse(event.data);
        setData(vesselData);
      } catch (error) {
        console.error('Failed to parse vessel data:', error);
      }
    };

    eventSource.onerror = () => {
      setConnected(false);
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, []);

  const setMode = useCallback(async (mode: OperatingMode) => {
    try {
      await fetch('/api/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
      });
    } catch (error) {
      console.error('Failed to set mode:', error);
    }
  }, []);

  const setOverride = useCallback(async (override: ParameterOverride) => {
    try {
      await fetch('/api/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ override }),
      });
    } catch (error) {
      console.error('Failed to set override:', error);
    }
  }, []);

  const clearOverrides = useCallback(async () => {
    try {
      await fetch('/api/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clearOverrides: true }),
      });
    } catch (error) {
      console.error('Failed to clear overrides:', error);
    }
  }, []);

  return { data, connected, setMode, setOverride, clearOverrides };
}
