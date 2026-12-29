/**
 * Zero-dependency Web Audio API procedural sound engine:
 * - Multi-oscillator roaring V10 supercar engine tracking RPM, gear load & slow-mo timeScale
 * - Bandpass-filtered tire screech during drifts
 * - Turbo/Nitro jet roar
 * - Metallic crash & crunch SFX (pitch-warped in slow motion!)
 * - Countdown beeps, lap chime & optional driving Synthwave/Touge bassline!
 */
export function createAudioEngine() {
  let ctx = null;
  let masterGain = null;
  let engineGain = null;
  let osc1 = null;
  let osc2 = null;
  let subOsc = null;
  let engineFilter = null;

  let screechGain = null;
  let screechFilter = null;
  let nitroGain = null;
  let nitroFilter = null;

  let initialized = false;
  let sfxEnabled = true;
  let musicEnabled = true;
  let beatTimer = 0;
  let beatStep = 0;

  function init() {
    if (initialized) {
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.42;
    masterGain.connect(ctx.destination);

    // --- V10 Engine Synth ---
    engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 420;
    engineFilter.Q.value = 3.2;

    engineGain = ctx.createGain();
    engineGain.gain.value = 0.0;

    osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 65;

    osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 130;

    subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.value = 32.5;

    const subGain = ctx.createGain();
    subGain.gain.value = 0.65;
    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.45;

    osc1.connect(engineFilter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(engineFilter);
    subOsc.connect(subGain);
    subGain.connect(engineFilter);

    engineFilter.connect(engineGain);
    engineGain.connect(masterGain);

    osc1.start();
    osc2.start();
    subOsc.start();

    // --- Shared White Noise Buffer for Tire Screech, Nitro & Crash ---
    const bufSize = ctx.sampleRate * 2;
    const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

    // Tire Screech
    const screechSrc = ctx.createBufferSource();
    screechSrc.buffer = noiseBuf;
    screechSrc.loop = true;

    screechFilter = ctx.createBiquadFilter();
    screechFilter.type = 'bandpass';
    screechFilter.frequency.value = 1450;
    screechFilter.Q.value = 7.5;

    screechGain = ctx.createGain();
    screechGain.gain.value = 0;

    screechSrc.connect(screechFilter);
    screechFilter.connect(screechGain);
    screechGain.connect(masterGain);
    screechSrc.start();

    // Nitro Jet Whoosh
    const nitroSrc = ctx.createBufferSource();
    nitroSrc.buffer = noiseBuf;
    nitroSrc.loop = true;

    nitroFilter = ctx.createBiquadFilter();
    nitroFilter.type = 'bandpass';
    nitroFilter.frequency.value = 620;
    nitroFilter.Q.value = 1.6;

    nitroGain = ctx.createGain();
    nitroGain.gain.value = 0;

    nitroSrc.connect(nitroFilter);
    nitroFilter.connect(nitroGain);
    nitroGain.connect(masterGain);
    nitroSrc.start();

    initialized = true;
  }

  function update({ rpm, speed, throttle, drifting, driftAngle, nitroActive, timeScale, racing, dt }) {
    if (!initialized || !ctx) return;
    const now = ctx.currentTime;

    if (!sfxEnabled) {
      engineGain.gain.setTargetAtTime(0, now, 0.05);
      screechGain.gain.setTargetAtTime(0, now, 0.05);
      nitroGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    // Engine frequency tracks RPM, gear harmonics & slow-mo time pitch shift!
    const pitchScale = 0.45 + 0.55 * timeScale;
    const baseFreq = (52 + rpm * 185 + (nitroActive ? 28 : 0)) * pitchScale;
    osc1.frequency.setTargetAtTime(baseFreq, now, 0.03);
    osc2.frequency.setTargetAtTime(baseFreq * 1.995, now, 0.03);
    subOsc.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.03);

    const filterCutoff = (260 + rpm * 1350 + throttle * 450) * pitchScale;
    engineFilter.frequency.setTargetAtTime(filterCutoff, now, 0.04);

    const targetEngVol = racing ? 0.14 + throttle * 0.1 + rpm * 0.08 : 0.035;
    engineGain.gain.setTargetAtTime(targetEngVol, now, 0.05);

    // Drift tire screech
    const screechAmt = racing && drifting && speed > 14 ? Math.min(1, Math.abs(driftAngle) * 2.4) : 0;
    screechGain.gain.setTargetAtTime(screechAmt * 0.14, now, 0.04);
    screechFilter.frequency.setTargetAtTime((1250 + Math.min(600, speed * 9)) * pitchScale, now, 0.05);

    // Nitro roar
    nitroGain.gain.setTargetAtTime(racing && nitroActive ? 0.22 : 0, now, 0.06);
    nitroFilter.frequency.setTargetAtTime((580 + rpm * 750) * pitchScale, now, 0.05);

    // Subtle driving Synthwave Touge bassline pulse when racing & musicEnabled
    if (racing && musicEnabled) {
      beatTimer += dt * timeScale;
      const stepDur = 0.145; // ~103 BPM 16th-note synthwave drive
      if (beatTimer >= stepDur) {
        beatTimer -= stepDur;
        playSynthStep(beatStep, timeScale);
        beatStep = (beatStep + 1) % 32;
      }
    }
  }

  // Dark Hakone Synthwave bass progression (D minor -> Bb -> C -> A)
  const BASS_NOTES = [
    73.42, 73.42, 146.83, 73.42, 73.42, 73.42, 146.83, 73.42,
    58.27, 58.27, 116.54, 58.27, 58.27, 58.27, 116.54, 58.27,
    65.41, 65.41, 130.81, 65.41, 65.41, 65.41, 130.81, 65.41,
    55.0,  55.0,  110.0,  55.0,  65.41, 65.41, 82.41,  55.0
  ];

  function playSynthStep(step, timeScale) {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;
    const freq = BASS_NOTES[step % BASS_NOTES.length] * (0.5 + 0.5 * timeScale);

    // Plucky analog bass
    const o = ctx.createOscillator();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(freq, now);
    f.type = 'lowpass';
    f.frequency.setValueAtTime(520, now);
    f.frequency.exponentialRampToValueAtTime(140, now + 0.11);
    g.gain.setValueAtTime(0.085, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    o.connect(f);
    f.connect(g);
    g.connect(masterGain);
    o.start(now);
    o.stop(now + 0.135);

    // Punchy kick on quarter beats
    if (step % 4 === 0) {
      const k = ctx.createOscillator();
      const kg = ctx.createGain();
      k.type = 'sine';
      k.frequency.setValueAtTime(135, now);
      k.frequency.exponentialRampToValueAtTime(38, now + 0.11);
      kg.gain.setValueAtTime(0.16, now);
      kg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      k.connect(kg);
      kg.connect(masterGain);
      k.start(now);
      k.stop(now + 0.14);
    }
  }

  function playBeep(isGo = false) {
    if (!initialized || !ctx || !sfxEnabled) return;
    const now = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(isGo ? 880 : 440, now);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.42 : 0.18));
    o.connect(g);
    g.connect(masterGain);
    o.start(now);
    o.stop(now + (isGo ? 0.45 : 0.2));
  }

  function playCrash(intensity = 0.8, slowMo = false) {
    if (!initialized || !ctx || !sfxEnabled) return;
    const now = ctx.currentTime;
    const dur = slowMo ? 0.65 : 0.3;

    // Heavy low impact thump
    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(slowMo ? 95 : 140, now);
    thump.frequency.exponentialRampToValueAtTime(24, now + dur);
    tg.gain.setValueAtTime(0.45 * intensity, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + dur);
    thump.connect(tg);
    tg.connect(masterGain);
    thump.start(now);
    thump.stop(now + dur + 0.02);

    // Metallic crunch burst
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(slowMo ? 520 : 1050, now);
    flt.Q.value = 1.4;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.42 * intensity, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(flt);
    flt.connect(cg);
    cg.connect(masterGain);
    src.start(now);
  }

  function toggleSfx() {
    sfxEnabled = !sfxEnabled;
    return sfxEnabled;
  }

  function toggleMusic() {
    musicEnabled = !musicEnabled;
    return musicEnabled;
  }

  return {
    init,
    update,
    playBeep,
    playCrash,
    toggleSfx,
    toggleMusic,
    isSfxEnabled: () => sfxEnabled,
    isMusicEnabled: () => musicEnabled
  };
}
