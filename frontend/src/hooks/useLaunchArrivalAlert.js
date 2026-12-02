import { useCallback, useEffect, useRef, useState } from 'react';
import {
  isAudioContextRunning,
  playArrivalIntimationSound,
  primeCeremonyAudio,
} from '../utils/ceremonySounds';

/**
 * Watches the scheduled launch date & time while the ribbon is uncut.
 * As soon as the scheduled launch moment arrives, chimes herald bells and
 * plays the spoken announcement ("The First Book is going to launch by Mrs.Kirthika Shivkumar").
 * Also primes AudioContext on the first user gesture so browser autoplay never blocks timed arrival.
 */
export function useLaunchArrivalAlert({
  launchDateTime,
  ribbonCut = false,
  chiefGuestName = '',
}) {
  const [arrivalReached, setArrivalReached] = useState(false);
  const [announcing, setAnnouncing] = useState(false);

  const announcedKeyRef = useRef('');
  const chiefGuestRef = useRef(chiefGuestName);
  chiefGuestRef.current = chiefGuestName;

  const fireAnnouncement = useCallback((scheduleKey) => {
    announcedKeyRef.current = scheduleKey;
    setAnnouncing(true);
    playArrivalIntimationSound(chiefGuestRef.current);
    setTimeout(() => setAnnouncing(false), 6200);
  }, []);

  // Preload buffers + unlock AudioContext cleanly on any user interaction
  useEffect(() => {
    primeCeremonyAudio();
    const handleUnlock = () => {
      primeCeremonyAudio();
      const targetMs = new Date(launchDateTime || '').getTime();
      const scheduleKey = String(launchDateTime || '');
      if (
        !ribbonCut &&
        !Number.isNaN(targetMs) &&
        Date.now() >= targetMs &&
        announcedKeyRef.current !== scheduleKey
      ) {
        fireAnnouncement(scheduleKey);
      }
    };

    window.addEventListener('pointerdown', handleUnlock, { passive: true });
    window.addEventListener('keydown', handleUnlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
  }, [launchDateTime, ribbonCut, fireAnnouncement]);

  // Monitor exact countdown arrival moment
  useEffect(() => {
    if (ribbonCut) {
      setArrivalReached(false);
      return undefined;
    }

    const targetMs = new Date(launchDateTime || '').getTime();
    if (Number.isNaN(targetMs)) {
      setArrivalReached(false);
      return undefined;
    }

    const scheduleKey = String(launchDateTime || '');

    const checkNow = () => {
      const reached = Date.now() >= targetMs;
      setArrivalReached(reached);

      if (
        reached &&
        announcedKeyRef.current !== scheduleKey &&
        isAudioContextRunning()
      ) {
        fireAnnouncement(scheduleKey);
      }
    };

    checkNow();
    const interval = setInterval(checkNow, 1000);
    return () => clearInterval(interval);
  }, [launchDateTime, ribbonCut, fireAnnouncement]);

  const triggerManualAnnouncement = useCallback(() => {
    const scheduleKey = String(launchDateTime || 'manual');
    fireAnnouncement(scheduleKey);
  }, [launchDateTime, fireAnnouncement]);

  return {
    arrivalReached,
    announcing,
    triggerManualAnnouncement,
  };
}
