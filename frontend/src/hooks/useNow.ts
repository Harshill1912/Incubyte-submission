import { useEffect, useState } from 'react';

/** The current time, refreshed regularly so buttons disable themselves when an event starts. */
export function useNow(refreshEveryMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), refreshEveryMs);
    return () => clearInterval(timer);
  }, [refreshEveryMs]);

  return now;
}
