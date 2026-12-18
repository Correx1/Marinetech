'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';

export function useClock(): string {
  const [time, setTime] = useState<string>('--:--:--');

  useEffect(() => {
    const update = () => setTime(format(new Date(), 'HH:mm:ss'));
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  return time;
}
