import { useCallback, useEffect, useRef, useState } from 'react';

const MUTE_KEY = 'draw_guess_muted';

export const useSound = () => {
  const ctxRef = useRef(null);
  const [muted, setMuted] = useState(() => {
    try {
      return localStorage.getItem(MUTE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(MUTE_KEY, String(muted));
    } catch {
      // ignore storage errors
    }
  }, [muted]);

  const getContext = useCallback(() => {
    if (muted) return null;
    if (!ctxRef.current) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume().catch(() => {});
    }
    return ctxRef.current;
  }, [muted]);

  const playTone = useCallback(
    (freq, duration = 0.12, type = 'sine', volume = 0.08, delay = 0) => {
      const ctx = getContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },
    [getContext]
  );

  const playCorrect = useCallback(() => {
    playTone(523.25, 0.12, 'triangle', 0.09, 0);
    playTone(659.25, 0.12, 'triangle', 0.09, 0.09);
    playTone(783.99, 0.22, 'triangle', 0.1, 0.18);
  }, [playTone]);

  const playTick = useCallback(() => {
    playTone(880, 0.05, 'sine', 0.04, 0);
  }, [playTone]);

  const playRoundStart = useCallback(() => {
    playTone(440, 0.12, 'triangle', 0.07, 0);
    playTone(554.37, 0.16, 'triangle', 0.07, 0.1);
  }, [playTone]);

  const playGameOver = useCallback(() => {
    playTone(523.25, 0.16, 'triangle', 0.09, 0);
    playTone(659.25, 0.16, 'triangle', 0.09, 0.13);
    playTone(783.99, 0.16, 'triangle', 0.09, 0.26);
    playTone(1046.5, 0.35, 'triangle', 0.1, 0.39);
  }, [playTone]);

  const playJoin = useCallback(() => {
    playTone(600, 0.08, 'sine', 0.05, 0);
    playTone(750, 0.1, 'sine', 0.05, 0.07);
  }, [playTone]);

  const toggleMute = useCallback(() => setMuted((prev) => !prev), []);

  return {
    muted,
    toggleMute,
    playCorrect,
    playTick,
    playRoundStart,
    playGameOver,
    playJoin,
  };
};
