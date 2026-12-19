// A tiny WebAudio engine: two detuned sawtooth oscillators whose pitch follows the props, a
// filtered noise bed for the wind and the rain, and short one-shot cues for the radio, the ring
// chime and the touchdown. Everything is built on first use (a browser will not start audio
// before a gesture) and fails silently when there is no audio device.

export function createSoundEngine() {
  let context = null;
  let engineGain = null;
  let engineFilter = null;
  let oscillators = [];
  let windGain = null;
  let windFilter = null;
  let rainGain = null;
  let muted = false;

  function noiseBuffer(ctx) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.86 + white * 0.14;
      data[i] = last;
    }
    return buffer;
  }

  function start() {
    if (context || muted) return;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    try {
      context = new Ctor();
    } catch {
      return;
    }
    const ctx = context;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 520;
    engineGain.connect(engineFilter).connect(ctx.destination);
    oscillators = [0, 1].map((index) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 70 + index * 0.6;
      const gain = ctx.createGain();
      gain.gain.value = 0.35;
      osc.connect(gain).connect(engineGain);
      osc.start();
      return osc;
    });

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer(ctx);
    noise.loop = true;
    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 700;
    windFilter.Q.value = 0.6;
    windGain = ctx.createGain();
    windGain.gain.value = 0;
    noise.connect(windFilter).connect(windGain).connect(ctx.destination);
    rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'highpass';
    rainFilter.frequency.value = 3200;
    noise.connect(rainFilter).connect(rainGain).connect(ctx.destination);
    noise.start();
  }

  function cue(frequency, seconds, type, volume) {
    if (!context || muted) return;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + seconds);
    osc.connect(gain).connect(context.destination);
    osc.start();
    osc.stop(context.currentTime + seconds + 0.02);
  }

  return {
    start,
    toggleMute() {
      muted = !muted;
      if (context) context.suspend();
    },
    /** Called every frame with the engine state, so the bed follows the props. */
    update(state) {
      if (!context) return;
      const level = (state.engine ?? 100) / 100;
      const rain = state.rain ?? 0;
      const speedKt = Number.isFinite(state.speedKt) ? state.speedKt : 0;
      const throttle = Number.isFinite(state.throttle) ? state.throttle : 0;
      engineGain.gain.value = throttle * 0.16 * level;
      engineFilter.frequency.value = 380 + throttle * 900 + speedKt * 3;
      const pitch = 62 + throttle * 46 + speedKt * 0.4;
      oscillators[0].frequency.value = pitch;
      oscillators[1].frequency.value = pitch * 1.004 + 2;
      windGain.gain.value = Math.min(0.22, speedKt / 900);
      windFilter.frequency.value = 500 + speedKt * 6;
      rainGain.gain.value = rain * 0.11;
    },
    radio() {
      cue(1180, 0.07, 'square', 0.05);
      cue(760, 0.09, 'square', 0.04);
    },
    ring() {
      cue(1320, 0.16, 'sine', 0.08);
      cue(1760, 0.22, 'sine', 0.05);
    },
    warn() {
      cue(320, 0.3, 'triangle', 0.09);
    },
    touchdown() {
      cue(96, 0.4, 'sine', 0.12);
    },
  };
}
