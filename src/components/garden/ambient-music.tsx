'use client';

import { useCallback, useEffect, useRef } from 'react';

/**
 * Procedurally generated soft ambient pad using the Web Audio API.
 * - A slow evolving chord drone (Cmaj9-ish) with gentle LFO on the filter.
 * - Random soft "wind chime" bell notes from a pentatonic scale.
 * - No external assets — generated entirely in-browser.
 *
 * The component is invisible; it just toggles audio on/off based on the
 * `active` prop.
 *
 * Lifecycle safety: a single `stateRef` tracks 'stopped' | 'running' |
 * 'stopping' so we never call close() on an already-closed AudioContext
 * (which throws InvalidStateError) and never start twice.
 */
interface AmbientMusicProps {
  active: boolean;
}

type AudioState = 'stopped' | 'running' | 'stopping';

export default function AmbientMusic({ active }: AmbientMusicProps) {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const chordNodesRef = useRef<Array<OscillatorNode | GainNode>>([]);
  const bellTimerRef = useRef<number | null>(null);
  const stopTimeoutRef = useRef<number | null>(null);
  const stateRef = useRef<AudioState>('stopped');

  const clearBellTimer = useCallback(() => {
    if (bellTimerRef.current !== null) {
      clearTimeout(bellTimerRef.current);
      bellTimerRef.current = null;
    }
  }, []);

  const clearStopTimeout = useCallback(() => {
    if (stopTimeoutRef.current !== null) {
      clearTimeout(stopTimeoutRef.current);
      stopTimeoutRef.current = null;
    }
  }, []);

  const startAudio = useCallback(() => {
    // If already running or in the middle of starting, bail.
    if (stateRef.current === 'running') return;
    // If we're mid-stop, cancel the pending stop so the ctx stays alive.
    if (stateRef.current === 'stopping') {
      clearStopTimeout();
      stateRef.current = 'stopped';
      // The ctx may still be alive (close() hasn't fired yet) — reuse it.
      if (ctxRef.current && masterRef.current) {
        try {
          const ctx = ctxRef.current;
          masterRef.current.gain.cancelScheduledValues(ctx.currentTime);
          masterRef.current.gain.setValueAtTime(
            masterRef.current.gain.value,
            ctx.currentTime,
          );
          masterRef.current.gain.linearRampToValueAtTime(
            0.18,
            ctx.currentTime + 1.5,
          );
        } catch {
          // fall through to recreate below
        }
        if (ctxRef.current.state === 'suspended') {
          ctxRef.current.resume().catch(() => {});
        }
        stateRef.current = 'running';
        return;
      }
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    ctxRef.current = ctx;
    stateRef.current = 'running';

    // Master gain — fade in gently
    const master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 2.5);
    master.connect(ctx.destination);
    masterRef.current = master;

    // Low-pass filter for warmth
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, ctx.currentTime);
    filter.Q.setValueAtTime(0.7, ctx.currentTime);
    filter.connect(master);

    // Slow LFO on the filter cutoff for movement
    const lfo = ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.07, ctx.currentTime);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(300, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    // Drone chord — Cmaj9: C2, G2, C3, E3, B3 (frequencies)
    const chordFreqs = [65.41, 98.0, 130.81, 164.81, 246.94];
    const gains = [0.35, 0.25, 0.3, 0.22, 0.18];
    const oscs: Array<OscillatorNode | GainNode> = [lfo];
    chordFreqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.detune.setValueAtTime((i - 2) * 4, ctx.currentTime);

      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(0, ctx.currentTime);
      voiceGain.gain.linearRampToValueAtTime(
        gains[i] * 0.3,
        ctx.currentTime + 3,
      );

      const ampLfo = ctx.createOscillator();
      ampLfo.frequency.setValueAtTime(0.05 + i * 0.013, ctx.currentTime);
      const ampLfoGain = ctx.createGain();
      ampLfoGain.gain.setValueAtTime(gains[i] * 0.15, ctx.currentTime);
      ampLfo.connect(ampLfoGain);
      ampLfoGain.connect(voiceGain.gain);
      ampLfo.start();

      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.start();

      oscs.push(osc, ampLfo);
    });
    chordNodesRef.current = oscs;

    // Schedule random bell notes from a C major pentatonic
    const bellNotes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const scheduleBell = () => {
      if (stateRef.current !== 'running') return;
      if (!ctxRef.current || !masterRef.current) return;
      const c = ctxRef.current;
      // Guard: context may have been closed underneath us.
      if (c.state === 'closed') return;
      const t = c.currentTime;
      const freq = bellNotes[Math.floor(Math.random() * bellNotes.length)];

      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const g = c.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 4.5);

      const delay = c.createDelay();
      delay.delayTime.setValueAtTime(0.28, t);
      const delayGain = c.createGain();
      delayGain.gain.setValueAtTime(0.25, t);
      const feedback = c.createGain();
      feedback.gain.setValueAtTime(0.32, t);

      osc.connect(g);
      g.connect(masterRef.current);
      g.connect(delay);
      delay.connect(delayGain);
      delayGain.connect(masterRef.current);
      delay.connect(feedback);
      feedback.connect(delay);

      osc.start(t);
      osc.stop(t + 5);

      const nextDelay = 3500 + Math.random() * 4500;
      bellTimerRef.current = window.setTimeout(scheduleBell, nextDelay);
    };
    bellTimerRef.current = window.setTimeout(scheduleBell, 1800);
  }, [clearStopTimeout]);

  const stopAudio = useCallback(() => {
    // If already stopped or already stopping, nothing to do.
    if (stateRef.current === 'stopped') return;
    // If we're stopping already, don't schedule another stop.
    if (stateRef.current === 'stopping') return;

    clearBellTimer();
    clearStopTimeout();

    const ctx = ctxRef.current;
    const master = masterRef.current;
    if (!ctx || !master) {
      stateRef.current = 'stopped';
      ctxRef.current = null;
      masterRef.current = null;
      chordNodesRef.current = [];
      return;
    }

    stateRef.current = 'stopping';

    // Fade out master gain over 0.6s, then stop everything.
    try {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
    } catch {
      // ignore — gain ramp failures are non-fatal
    }

    stopTimeoutRef.current = window.setTimeout(() => {
      const c = ctxRef.current;
      // Stop all oscillators.
      for (const node of chordNodesRef.current) {
        try {
          if ('stop' in node && typeof node.stop === 'function') {
            node.stop();
          }
        } catch {
          // already stopped
        }
      }
      chordNodesRef.current = [];

      // Close the context ONLY if it's still open. This is the fix for
      // "Cannot close a closed AudioContext".
      if (c && c.state !== 'closed') {
        try {
          c.close();
        } catch {
          // already closed — ignore
        }
      }
      ctxRef.current = null;
      masterRef.current = null;
      stopTimeoutRef.current = null;
      stateRef.current = 'stopped';
    }, 700);
  }, [clearBellTimer, clearStopTimeout]);

  // Start / stop audio based on `active`
  useEffect(() => {
    if (active) {
      startAudio();
    } else {
      stopAudio();
    }
  }, [active, startAudio, stopAudio]);

  // Cleanup on unmount — synchronous teardown, no double-close.
  useEffect(() => {
    return () => {
      clearBellTimer();
      clearStopTimeout();
      const c = ctxRef.current;
      for (const node of chordNodesRef.current) {
        try {
          if ('stop' in node && typeof node.stop === 'function') {
            node.stop();
          }
        } catch {
          // already stopped
        }
      }
      chordNodesRef.current = [];
      if (c && c.state !== 'closed') {
        try {
          c.close();
        } catch {
          // already closed
        }
      }
      ctxRef.current = null;
      masterRef.current = null;
      stateRef.current = 'stopped';
    };
  }, [clearBellTimer, clearStopTimeout]);

  return null;
}
