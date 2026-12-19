/**
 * Lightweight Web Audio API sound effects for StudySprint.
 * Strictly opt-in (disabled by default via profile.soundEffectsEnabled).
 * Never autoplays music and safely ignores environments where audio is blocked.
 */

export type StudySoundEffect =
  | 'sessionStart'
  | 'taskComplete'
  | 'achievementUnlock'
  | 'timerComplete';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedCtx || sharedCtx.state === 'closed') {
      sharedCtx = new AudioCtx();
    }
    if (sharedCtx.state === 'suspended') {
      sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine'
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t0 = ctx.currentTime + startOffset;

  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);

  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

/**
 * Plays a gentle educational UI chime only when `enabled` is true.
 */
export function playStudySound(effect: StudySoundEffect, enabled: boolean | undefined): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    switch (effect) {
      case 'sessionStart':
        // Soft rising two-note interval (D5 -> A5)
        playTone(ctx, 587.33, 0, 0.22, 0.045, 'sine');
        playTone(ctx, 880, 0.09, 0.32, 0.04, 'triangle');
        break;
      case 'taskComplete':
        // Crisp warm fifth chime (E5 -> B5)
        playTone(ctx, 659.25, 0, 0.16, 0.045, 'sine');
        playTone(ctx, 987.77, 0.08, 0.24, 0.038, 'sine');
        break;
      case 'achievementUnlock':
        // Gentle three-note major triad arpeggio (C5 -> E5 -> G5)
        playTone(ctx, 523.25, 0, 0.22, 0.045, 'triangle');
        playTone(ctx, 659.25, 0.1, 0.24, 0.045, 'triangle');
        playTone(ctx, 783.99, 0.2, 0.42, 0.05, 'sine');
        break;
      case 'timerComplete':
        // Calm dual bell tone
        playTone(ctx, 660, 0, 0.48, 0.06, 'sine');
        playTone(ctx, 990, 0.16, 0.56, 0.04, 'sine');
        break;
    }
  } catch {
    // ignore Web Audio playback errors
  }
}
