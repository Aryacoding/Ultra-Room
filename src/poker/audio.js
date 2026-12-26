const STORAGE_KEY = 'kos_poker_audio_v1';

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bgm: true, sfx: true, volume: 0.55 };
    const p = JSON.parse(raw);
    return {
      bgm: typeof p.bgm === 'boolean' ? p.bgm : true,
      sfx: typeof p.sfx === 'boolean' ? p.sfx : true,
      volume: typeof p.volume === 'number' ? Math.max(0, Math.min(1, p.volume)) : 0.55,
    };
  } catch {
    return { bgm: true, sfx: true, volume: 0.55 };
  }
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

// Progresi chord lo-fi santai (Fmaj7 -> Em7 -> Dm7 -> Cmaj7)
const LOFI_CHORDS = [
  { bass: 87.31, notes: [174.61, 220.0, 261.63, 329.63] },   // Fmaj7
  { bass: 82.41, notes: [164.81, 196.0, 246.94, 293.66] },   // Em7
  { bass: 73.42, notes: [146.83, 174.61, 220.0, 261.63] },   // Dm7
  { bass: 65.41, notes: [130.81, 164.81, 196.0, 246.94] },   // Cmaj7
];

export function createPokerAudio() {
  const prefs = loadPrefs();
  let ctx = null;
  let masterGain = null;
  let bgmGain = null;
  let sfxGain = null;
  let noiseBuffer = null;
  let bgmTimer = null;
  let chordStep = 0;
  let seatedDuck = 0.4; // volume backsound lebih pelan saat berdiri jalan-jalan, penuh saat duduk main

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = prefs.volume;
      masterGain.connect(ctx.destination);

      bgmGain = ctx.createGain();
      bgmGain.gain.value = prefs.bgm ? 0.34 * seatedDuck : 0;
      bgmGain.connect(masterGain);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = prefs.sfx ? 0.85 : 0;
      sfxGain.connect(masterGain);

      // Buffer noise pendek untuk gesekan kartu & soft hat
      const len = ctx.sampleRate * 1.2;
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function applyGains() {
    if (!ctx) return;
    const now = ctx.currentTime;
    masterGain.gain.setTargetAtTime(prefs.volume, now, 0.05);
    bgmGain.gain.setTargetAtTime(prefs.bgm ? 0.34 * seatedDuck : 0, now, 0.25);
    sfxGain.gain.setTargetAtTime(prefs.sfx ? 0.85 : 0, now, 0.05);
  }

  function playChordPad(chord) {
    if (!ctx || !prefs.bgm || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const dur = 3.6;

    // Electric piano pad hangat
    chord.notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      // Detune tipis untuk karakter lo-fi hangat
      osc.detune.setValueAtTime((idx - 1.5) * 4, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(680, now);
      filter.frequency.exponentialRampToValueAtTime(360, now + dur);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.22 + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(bgmGain);

      osc.start(now + idx * 0.03);
      osc.stop(now + dur + 0.1);
    });

    // Sub bass lembut
    const bass = ctx.createOscillator();
    const bGain = ctx.createGain();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(chord.bass, now);
    bGain.gain.setValueAtTime(0.0001, now);
    bGain.gain.linearRampToValueAtTime(0.22, now + 0.15);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + dur - 0.15);
    bass.connect(bGain);
    bGain.connect(bgmGain);
    bass.start(now);
    bass.stop(now + dur + 0.1);

    // Soft rhythmic brush tiap 2 ketuk
    [0.9, 1.8, 2.7].forEach((offset) => {
      const n = ctx.createBufferSource();
      n.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2200, now + offset);
      bp.Q.setValueAtTime(1.5, now + offset);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.0001, now + offset);
      ng.gain.linearRampToValueAtTime(0.035, now + offset + 0.02);
      ng.gain.exponentialRampToValueAtTime(0.0005, now + offset + 0.14);
      n.connect(bp);
      bp.connect(ng);
      ng.connect(bgmGain);
      n.start(now + offset);
      n.stop(now + offset + 0.18);
    });
  }

  function startBgmLoop() {
    if (bgmTimer) return;
    const tick = () => {
      const c = LOFI_CHORDS[chordStep % LOFI_CHORDS.length];
      chordStep += 1;
      playChordPad(c);
    };
    tick();
    bgmTimer = setInterval(tick, 3600);
  }

  function unlock() {
    if (!ensureContext()) return;
    applyGains();
    startBgmLoop();
  }

  function setSeatedMode(seated) {
    seatedDuck = seated ? 1.0 : 0.42;
    applyGains();
  }

  function toggleBgm() {
    prefs.bgm = !prefs.bgm;
    savePrefs(prefs);
    unlock();
    applyGains();
    return prefs.bgm;
  }

  function toggleSfx() {
    prefs.sfx = !prefs.sfx;
    savePrefs(prefs);
    unlock();
    applyGains();
    return prefs.sfx;
  }

  function setVolume(val) {
    prefs.volume = Math.max(0, Math.min(1, Number(val) || 0));
    savePrefs(prefs);
    if (ctx) applyGains();
    return prefs.volume;
  }

  // ===== EFEK SUARA (SFX) =====
  function playTone(freq, startOffset, duration, type = 'sine', peak = 0.25, endFreq = null) {
    if (!prefs.sfx) return;
    const c = ensureContext();
    if (!c || c.state !== 'running') return;
    const t = c.currentTime + startOffset;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + duration);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, t + duration);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  }

  function playTurnChime() {
    // Denting lembut tapi jelas saat giliranmu tiba (E5 -> A5)
    playTone(659.25, 0, 0.28, 'sine', 0.30);
    playTone(880.0, 0.11, 0.45, 'triangle', 0.26);
    playTone(1318.5, 0.11, 0.32, 'sine', 0.09);
  }

  function playCardDeal(count = 1) {
    if (!prefs.sfx) return;
    const c = ensureContext();
    if (!c || c.state !== 'running') return;
    for (let i = 0; i < count; i++) {
      const t = c.currentTime + i * 0.11;
      const src = c.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, t);
      bp.frequency.exponentialRampToValueAtTime(950, t + 0.08);
      bp.Q.setValueAtTime(1.6, t);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.09);
      src.connect(bp);
      bp.connect(g);
      g.connect(sfxGain);
      src.start(t);
      src.stop(t + 0.11);
    }
  }

  function playChipClick() {
    // Klik keramik chip poker realistis
    playTone(2650, 0, 0.055, 'triangle', 0.22, 1900);
    playTone(3420, 0.035, 0.045, 'sine', 0.16, 2800);
  }

  function playCheckKnock() {
    // Ketuk lantai/tikar 2x ("tok-tok")
    playTone(185, 0, 0.065, 'triangle', 0.32, 95);
    playTone(195, 0.13, 0.065, 'triangle', 0.28, 100);
  }

  function playFoldSwoosh() {
    if (!prefs.sfx) return;
    const c = ensureContext();
    if (!c || c.state !== 'running') return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1600, t);
    lp.frequency.exponentialRampToValueAtTime(280, t + 0.16);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.18);
    src.connect(lp);
    lp.connect(g);
    g.connect(sfxGain);
    src.start(t);
    src.stop(t + 0.2);
  }

  function playAllIn() {
    playTone(110, 0, 0.35, 'sine', 0.32, 58);
    playChipClick();
    setTimeout(() => playChipClick(), 75);
    setTimeout(() => playChipClick(), 150);
  }

  function playWinFanfare() {
    playTone(523.25, 0, 0.32, 'triangle', 0.24);
    playTone(659.25, 0.1, 0.36, 'triangle', 0.24);
    playTone(783.99, 0.2, 0.42, 'triangle', 0.25);
    playTone(1046.5, 0.32, 0.65, 'sine', 0.28);
  }

  function playSitDown() {
    playTone(220, 0, 0.14, 'sine', 0.14, 150);
  }

// sfx jalan kaki
let footSide = 0;

  function playFootstep(surface = 'tile', crouching = false) {
    if (!prefs.sfx) return;
    const c = ensureContext();
    if (!c || c.state !== 'running' || !noiseBuffer) return;

    const t = c.currentTime;
    footSide = 1 - footSide;
    const sidePitch = footSide === 0 ? 1.0 : 0.93;
    const jitter = 0.93 + Math.random() * 0.14;
    const vol = (crouching ? 0.42 : 1.0) * (footSide === 0 ? 1.0 : 0.9);

    // Profil akustik per permukaan lantai
    const profile =
      surface === 'wet'
        ? { thudFreq: 165, thudGain: 0.11, noiseFreq: 2100, q: 1.4, noiseGain: 0.12, dur: 0.085 }
        : surface === 'outdoor'
        ? { thudFreq: 110, thudGain: 0.14, noiseFreq: 780, q: 0.9, noiseGain: 0.16, dur: 0.095 }
        : { thudFreq: 132, thudGain: 0.13, noiseFreq: 1180, q: 1.5, noiseGain: 0.09, dur: 0.068 };

    // 1. Hentakan pelan telapak kaki
    const osc = c.createOscillator();
    const oGain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(profile.thudFreq * sidePitch * jitter, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + profile.dur);
    oGain.gain.setValueAtTime(0.0001, t);
    oGain.gain.linearRampToValueAtTime(profile.thudGain * vol, t + 0.008);
    oGain.gain.exponentialRampToValueAtTime(0.0008, t + profile.dur);
    osc.connect(oGain);
    oGain.connect(sfxGain);
    osc.start(t);
    osc.stop(t + profile.dur + 0.02);

    // 2. Tap/gesekan permukaan lantai
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const offset = Math.random() * 0.6;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(profile.noiseFreq * sidePitch * jitter, t);
    bp.Q.setValueAtTime(profile.q, t);
    const nGain = c.createGain();
    nGain.gain.setValueAtTime(0.0001, t);
    nGain.gain.linearRampToValueAtTime(profile.noiseGain * vol, t + 0.006);
    nGain.gain.exponentialRampToValueAtTime(0.0008, t + profile.dur + 0.015);
    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(sfxGain);
    src.start(t, offset, profile.dur + 0.04);
  }

  function playTimerTick(urgent = false) {
    if (!prefs.sfx) return;
    playTone(urgent ? 1040 : 780, 0, 0.055, 'triangle', urgent ? 0.22 : 0.14, urgent ? 880 : 640);
    if (urgent) {
      playTone(1560, 0.01, 0.04, 'sine', 0.08);
    }
  }

  function playEmotePop() {
    if (!prefs.sfx) return;
    playTone(360, 0, 0.09, 'sine', 0.18, 690);
    playTone(540, 0.045, 0.11, 'triangle', 0.11, 860);
  }

  function playConfettiPop() {
    if (!prefs.sfx) return;
    const c = ensureContext();
    if (!c || c.state !== 'running' || !noiseBuffer) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1400, t);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.24);
    src.connect(hp);
    hp.connect(g);
    g.connect(sfxGain);
    src.start(t);
    src.stop(t + 0.26);

    [1174.66, 1396.91, 1760.0, 2093.0].forEach((freq, i) => {
      playTone(freq, 0.06 + i * 0.055, 0.22, 'sine', 0.09);
    });
  }

//   sfx emote
function playGallonBonk() {
    if (!prefs.sfx) return;
    const c = ensureContext();
    if (!c || c.state !== 'running' || !noiseBuffer) return;
    const t = c.currentTime;

    // Resonansi plastik galon kosong ("THOINK-BONK!")
    const body = c.createOscillator();
    const bGain = c.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(240, t);
    body.frequency.exponentialRampToValueAtTime(410, t + 0.045);
    body.frequency.exponentialRampToValueAtTime(118, t + 0.24);
    bGain.gain.setValueAtTime(0.0001, t);
    bGain.gain.linearRampToValueAtTime(0.42, t + 0.008);
    bGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.28);
    body.connect(bGain);
    bGain.connect(sfxGain);
    body.start(t);
    body.stop(t + 0.3);

    // Gema rongga botol
    playTone(520, 0.012, 0.14, 'sine', 0.18, 290);

    // Tamparan awal plastik
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(980, t);
    bp.Q.setValueAtTime(2.2, t);
    const nGain = c.createGain();
    nGain.gain.setValueAtTime(0.0001, t);
    nGain.gain.linearRampToValueAtTime(0.24, t + 0.005);
    nGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.09);
    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(sfxGain);
    src.start(t);
    src.stop(t + 0.11);
  }

  function playSandalSlap() {
    if (!prefs.sfx) return;
    const c = ensureContext();
    if (!c || c.state !== 'running' || !noiseBuffer) return;
    const t = c.currentTime;

    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1850, t);
    bp.frequency.exponentialRampToValueAtTime(620, t + 0.08);
    bp.Q.setValueAtTime(1.1, t);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.36, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.095);
    src.connect(bp);
    bp.connect(g);
    g.connect(sfxGain);
    src.start(t);
    src.stop(t + 0.11);

    playTone(190, 0, 0.09, 'triangle', 0.25, 85);
  }

  function playWaterSplash() {
    if (!prefs.sfx) return;
    const c = ensureContext();
    if (!c || c.state !== 'running' || !noiseBuffer) return;
    const t = c.currentTime;

    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1350, t);
    bp.frequency.exponentialRampToValueAtTime(480, t + 0.45);
    bp.Q.setValueAtTime(0.75, t);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.3, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.52);
    src.connect(bp);
    bp.connect(g);
    g.connect(sfxGain);
    src.start(t);
    src.stop(t + 0.56);

    [420, 610, 880].forEach((freq, i) => {
      playTone(freq, 0.08 + i * 0.06, 0.11, 'sine', 0.09, freq * 1.35);
    });
  }

//   suara air

  function playPeeStream(durationSec = 2.3) {
    if (!prefs.sfx) return;
    const c = ensureContext();
    if (!c || c.state !== 'running' || !noiseBuffer) return;

    const t = c.currentTime;
    const dur = Math.max(0.8, durationSec);

    // Desis aliran air kontinu dengan sedikit sapuan frekuensi
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;

    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, t);
    bp.frequency.linearRampToValueAtTime(1320, t + dur * 0.65);
    bp.frequency.exponentialRampToValueAtTime(920, t + dur);
    bp.Q.setValueAtTime(1.15, t);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.16, t + 0.14);
    g.gain.setValueAtTime(0.14, t + dur - 0.35);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(sfxGain);
    src.start(t);
    src.stop(t + dur + 0.05);

    // Percikan kecil saat aliran mulai mendarat
    const dropletCount = Math.floor((dur - 0.45) * 7);
    for (let i = 0; i < dropletCount; i++) {
      const startOffset = 0.5 + i * 0.13 + Math.random() * 0.04;
      if (startOffset >= dur) break;
      const baseFreq = 780 + Math.random() * 620;
      playTone(baseFreq, startOffset, 0.055, 'sine', 0.045, baseFreq * 1.45);
    }
  }

return {
    unlock,
    setSeatedMode,
    toggleBgm,
    toggleSfx,
    setVolume,
    getSettings: () => ({ ...prefs }),
    playTurnChime,
    playCardDeal,
    playChipClick,
    playCheckKnock,
    playFoldSwoosh,
    playAllIn,
    playWinFanfare,
    playSitDown,
    playFootstep,
    playTimerTick,
    playEmotePop,
    playConfettiPop,
    playGallonBonk,
    playSandalSlap,
    playWaterSplash,
    playPeeStream,
  };
}