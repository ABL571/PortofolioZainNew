export type KeySoundType = 'key' | 'enter' | 'tab' | 'err';

let audioCtx: AudioContext | null = null;

export function playTerminalSound(type: KeySoundType, enabled: boolean): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtx) audioCtx = new AudioCtor();
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }

    const t = audioCtx.currentTime;
    const gain = audioCtx.createGain();
    gain.connect(audioCtx.destination);

    if (type === 'key') {
      const len = 0.014;
      const buf = audioCtx.createBuffer(1, Math.max(1, (audioCtx.sampleRate * len) | 0), audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      }
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1500 + Math.random() * 1600;
      filter.Q.value = 0.8;
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + len);
      src.connect(filter);
      filter.connect(gain);
      src.start(t);
    } else if (type === 'enter') {
      const osc = audioCtx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(60, t + 0.06);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + 0.09);
    } else if (type === 'tab') {
      const osc = audioCtx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = 1280;
      gain.gain.setValueAtTime(0.045, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + 0.04);
    } else if (type === 'err') {
      const osc = audioCtx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 110;
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + 0.12);
    }
  } catch {
    // Ignore audio errors in headless/restricted browsers
  }
}
