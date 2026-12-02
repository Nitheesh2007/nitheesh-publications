import { useEffect, useState } from 'react';
import { sendPresenceHeartbeat } from '../services/publicService';

function getVisitorSessionId() {
  try {
    const key = 'np_presence_sid';
    let sid = sessionStorage.getItem(key);
    if (!sid) {
      sid =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `sid_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(key, sid);
    }
    return sid;
  } catch {
    return `sid_${Date.now()}`;
  }
}

export default function useActivePresence() {
  const [activeVisitors, setActiveVisitors] = useState(null);

  useEffect(() => {
    let mounted = true;
    const sessionId = getVisitorSessionId();

    async function ping() {
      try {
        const res = await sendPresenceHeartbeat(sessionId);
        if (mounted && typeof res?.activeVisitors === 'number') {
          setActiveVisitors(res.activeVisitors);
        }
      } catch {
        // Ignore transient network failures for presence heartbeat
      }
    }

    ping();
    const interval = setInterval(ping, 45000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  return activeVisitors;
}
