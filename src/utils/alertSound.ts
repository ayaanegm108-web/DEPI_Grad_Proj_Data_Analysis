/**
 * Lightweight zero-dependency civic safety alert chime using the browser's
 * native Web Audio API (AudioContext). Produces a clean, urgent, non-harsh
 * two-tone alert (~0.52s) without any external audio assets.
 */

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    sharedAudioContext = new AudioCtx();
  }
  return sharedAudioContext;
}

/**
 * Plays a crisp, urgent two-tone civic safety chime (~0.52 seconds):
 *   Tone 1: 784 Hz (G5) -> 0.00s..0.22s
 *   Tone 2: 1046.5 Hz (C6) -> 0.20s..0.52s
 */
export function playSafetyAlertChime(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const scheduleChime = () => {
      const now = ctx.currentTime + 0.01;

      // Soft low-pass filter to keep the chime crisp and non-harsh
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2600, now);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.18, now);
      filter.connect(masterGain);
      masterGain.connect(ctx.destination);

      const playTone = (
        freq: number,
        startTime: number,
        duration: number,
        peakGain: number
      ) => {
        // Primary warm triangle oscillator
        const oscMain = ctx.createOscillator();
        const oscHarmonic = ctx.createOscillator();
        const toneGain = ctx.createGain();
        const harmonicGain = ctx.createGain();

        oscMain.type = 'triangle';
        oscMain.frequency.setValueAtTime(freq, startTime);

        oscHarmonic.type = 'sine';
        oscHarmonic.frequency.setValueAtTime(freq * 1.5, startTime);

        harmonicGain.gain.setValueAtTime(0.18, startTime);

        // Smooth attack & exponential decay envelope (no click/pop)
        toneGain.gain.setValueAtTime(0.0001, startTime);
        toneGain.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
        toneGain.gain.exponentialRampToValueAtTime(
          0.0001,
          startTime + duration
        );

        oscMain.connect(toneGain);
        oscHarmonic.connect(harmonicGain);
        harmonicGain.connect(toneGain);
        toneGain.connect(filter);

        oscMain.start(startTime);
        oscHarmonic.start(startTime);
        oscMain.stop(startTime + duration + 0.02);
        oscHarmonic.stop(startTime + duration + 0.02);
      };

      // Urgent yet clean two-tone rising civic alert (~0.52s total)
      playTone(784.0, now, 0.21, 0.9); // G5
      playTone(1046.5, now + 0.2, 0.31, 1.0); // C6
    };

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(scheduleChime)
        .catch(() => {
          // Ignore autoplay restriction errors until user interacts
        });
    } else {
      scheduleChime();
    }
  } catch {
    // Gracefully ignore if Web Audio API is unavailable
  }
}
