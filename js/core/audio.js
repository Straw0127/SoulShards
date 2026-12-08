// SOULSHARD — audio manager. Procedural chiptune music + synthesized SFX via WebAudio.
// Real audio files can override any cue: put them in assets/audio/ and register them in SS.Audio.files,
// e.g. SS.Audio.files['music:world1'] = 'assets/audio/music/world1.ogg'; SS.Audio.files['sfx:hit'] = 'assets/audio/sfx/hit.wav'.
(function () {
  const SS = window.SS;
  const U = SS.U;

  const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const SCALES = {
    major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10],
    phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], harmonic: [0, 2, 3, 5, 7, 8, 11], mixo: [0, 2, 4, 5, 7, 9, 10],
  };

  const Audio = (SS.Audio = {
    ctx: null, master: null, musicGain: null, sfxGain: null,
    files: {}, buffers: {},
    musicVol: 0.5, sfxVol: 0.7,
    _noise: null, _seq: null, _last: {},

    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4;
      this.master.connect(comp); comp.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain(); this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain(); this.sfxGain.connect(this.master);
      this.setVolumes(this.musicVol, this.sfxVol);
      const len = this.ctx.sampleRate;
      this._noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this._noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // Preload any registered audio files
      Object.entries(this.files).forEach(([k, url]) => this._loadFile(k, url));
    },
    unlock() {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    },
    setVolumes(m, s) {
      this.musicVol = m; this.sfxVol = s;
      if (!this.ctx) return;
      this.musicGain.gain.value = m * 0.45;
      this.sfxGain.gain.value = s * 0.8;
    },
    async _loadFile(key, url) {
      try {
        const r = await fetch(url);
        const ab = await r.arrayBuffer();
        this.buffers[key] = await this.ctx.decodeAudioData(ab);
      } catch (e) { /* missing file: synth fallback */ }
    },
    _playBuffer(key, dest, loop = false) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffers[key]; src.loop = loop; src.connect(dest); src.start();
      return src;
    },

    // ---------- synth primitives ----------
    tone(freq, dur, { type = 'square', vol = 0.3, attack = 0.005, slide = 0, delay = 0, dest = null, detune = 0 } = {}) {
      const c = this.ctx; const t = c.currentTime + delay;
      const o = c.createOscillator(); const g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t); o.detune.value = detune;
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest || this.sfxGain);
      o.start(t); o.stop(t + dur + 0.02);
    },
    noise(dur, { vol = 0.3, filter = 'lowpass', freq = 2000, q = 1, slide = 0, delay = 0, dest = null } = {}) {
      const c = this.ctx; const t = c.currentTime + delay;
      const s = c.createBufferSource(); s.buffer = this._noise;
      const f = c.createBiquadFilter(); f.type = filter; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
      if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur);
      const g = c.createGain();
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(dest || this.sfxGain);
      s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    },

    // ---------- SFX ----------
    sfx(name, opts = {}) {
      if (!this.ctx || this.sfxVol <= 0) return;
      const now = performance.now();
      const gap = opts.gap ?? 35; // throttle identical sounds
      if (this._last[name] && now - this._last[name] < gap) return;
      this._last[name] = now;
      if (this.buffers['sfx:' + name]) { this._playBuffer('sfx:' + name, this.sfxGain); return; }
      const p = U.rand(0.92, 1.08) * (opts.pitch || 1);
      const T = this.tone.bind(this), N = this.noise.bind(this);
      switch (name) {
        case 'click': T(880 * p, 0.05, { type: 'square', vol: 0.12 }); break;
        case 'hover': T(1320 * p, 0.03, { type: 'triangle', vol: 0.05 }); break;
        case 'back': T(520 * p, 0.07, { type: 'square', vol: 0.1, slide: 0.6 }); break;
        case 'slash': N(0.12, { vol: 0.35, filter: 'bandpass', freq: 3200 * p, q: 2, slide: 0.35 }); T(220 * p, 0.08, { type: 'sawtooth', vol: 0.06, slide: 0.5 }); break;
        case 'heavy': N(0.22, { vol: 0.5, filter: 'lowpass', freq: 1400, slide: 0.2 }); T(110 * p, 0.2, { type: 'square', vol: 0.18, slide: 0.4 }); break;
        case 'hit': N(0.08, { vol: 0.4, filter: 'lowpass', freq: 2600 * p, slide: 0.3 }); T(160 * p, 0.07, { type: 'square', vol: 0.12, slide: 0.5 }); break;
        case 'crit': N(0.14, { vol: 0.5, filter: 'highpass', freq: 1800 }); T(980 * p, 0.12, { type: 'square', vol: 0.14, slide: 1.6 }); T(140, 0.15, { type: 'square', vol: 0.2, slide: 0.4 }); break;
        case 'arrow': N(0.15, { vol: 0.22, filter: 'bandpass', freq: 5200 * p, q: 3, slide: 0.4 }); T(700 * p, 0.05, { type: 'triangle', vol: 0.08, slide: 0.5 }); break;
        case 'gun': N(0.16, { vol: 0.55, filter: 'lowpass', freq: 3500, slide: 0.15 }); T(90, 0.12, { type: 'square', vol: 0.25, slide: 0.5 }); break;
        case 'magic': T(660 * p, 0.25, { type: 'sine', vol: 0.18, slide: 1.8 }); T(990 * p, 0.2, { type: 'triangle', vol: 0.1, slide: 1.5, delay: 0.04 }); break;
        case 'fire': N(0.4, { vol: 0.35, filter: 'lowpass', freq: 900, slide: 2.5 }); T(120 * p, 0.3, { type: 'sawtooth', vol: 0.08, slide: 0.6 }); break;
        case 'ice': T(1600 * p, 0.25, { type: 'triangle', vol: 0.12, slide: 0.5 }); N(0.25, { vol: 0.2, filter: 'highpass', freq: 5000 }); break;
        case 'thunder': N(0.5, { vol: 0.6, filter: 'lowpass', freq: 5000, slide: 0.05 }); T(60, 0.4, { type: 'sawtooth', vol: 0.2, slide: 0.5 }); break;
        case 'holy': [0, 4, 7, 12].forEach((s, i) => T(NOTE(76 + s) * p, 0.5, { type: 'sine', vol: 0.09, delay: i * 0.04 })); break;
        case 'dark': T(110 * p, 0.5, { type: 'sawtooth', vol: 0.14, slide: 0.5 }); N(0.4, { vol: 0.2, filter: 'bandpass', freq: 400, q: 4 }); break;
        case 'explosion': N(0.7, { vol: 0.7, filter: 'lowpass', freq: 2400, slide: 0.08 }); T(70, 0.5, { type: 'square', vol: 0.3, slide: 0.3 }); break;
        case 'whoosh': N(0.22, { vol: 0.25, filter: 'bandpass', freq: 900 * p, q: 1.5, slide: 3 }); break;
        case 'dodge': N(0.18, { vol: 0.22, filter: 'bandpass', freq: 1800, q: 2, slide: 2 }); T(500, 0.1, { type: 'sine', vol: 0.08, slide: 2 }); break;
        case 'coin': T(1318 * p, 0.06, { type: 'square', vol: 0.08 }); T(1760 * p, 0.12, { type: 'square', vol: 0.08, delay: 0.05 }); break;
        case 'pickup': T(880 * p, 0.08, { type: 'triangle', vol: 0.12, slide: 2 }); break;
        case 'heal': [0, 4, 7].forEach((s, i) => T(NOTE(72 + s), 0.3, { type: 'triangle', vol: 0.1, delay: i * 0.06 })); break;
        case 'buff': T(330, 0.4, { type: 'sawtooth', vol: 0.08, slide: 2.5 }); T(660, 0.3, { type: 'square', vol: 0.05, slide: 2, delay: 0.1 }); break;
        case 'shield': T(440, 0.3, { type: 'triangle', vol: 0.14, slide: 1.5 }); T(880, 0.3, { type: 'sine', vol: 0.08 }); break;
        case 'summon': T(220, 0.5, { type: 'sawtooth', vol: 0.1, slide: 3 }); N(0.4, { vol: 0.15, filter: 'bandpass', freq: 700, q: 3, slide: 3 }); break;
        case 'hurt': T(200 * p, 0.15, { type: 'square', vol: 0.16, slide: 0.5 }); N(0.1, { vol: 0.25, freq: 1500 }); break;
        case 'death': T(300 * p, 0.35, { type: 'square', vol: 0.1, slide: 0.2 }); N(0.3, { vol: 0.2, freq: 800, slide: 0.3 }); break;
        case 'levelup': [0, 4, 7, 12, 16].forEach((s, i) => T(NOTE(67 + s), 0.18, { type: 'square', vol: 0.1, delay: i * 0.07 })); break;
        case 'wave': T(NOTE(64), 0.12, { type: 'square', vol: 0.1 }); T(NOTE(71), 0.25, { type: 'square', vol: 0.1, delay: 0.1 }); break;
        case 'qte_tick': T(1200, 0.04, { type: 'square', vol: 0.08 }); break;
        case 'qte_hit': T(NOTE(84) * p, 0.08, { type: 'square', vol: 0.12 }); break;
        case 'qte_ok': [0, 7, 12].forEach((s, i) => T(NOTE(76 + s), 0.15, { type: 'square', vol: 0.12, delay: i * 0.05 })); break;
        case 'qte_fail': T(220, 0.35, { type: 'sawtooth', vol: 0.18, slide: 0.5 }); T(233, 0.35, { type: 'sawtooth', vol: 0.12, slide: 0.5 }); break;
        case 'warn': T(NOTE(81), 0.1, { type: 'square', vol: 0.12 }); T(NOTE(81), 0.1, { type: 'square', vol: 0.12, delay: 0.16 }); break;
        case 'roar': N(1.0, { vol: 0.55, filter: 'bandpass', freq: 300, q: 1, slide: 0.5 }); T(70, 0.9, { type: 'sawtooth', vol: 0.25, slide: 0.6 }); T(105, 0.9, { type: 'sawtooth', vol: 0.15, slide: 0.55 }); break;
        case 'victory': [0, 4, 7, 12, 7, 12, 16, 19].forEach((s, i) => T(NOTE(64 + s), 0.22, { type: 'square', vol: 0.1, delay: i * 0.11 })); break;
        case 'defeat': [7, 3, 0, -5].forEach((s, i) => T(NOTE(60 + s), 0.4, { type: 'triangle', vol: 0.14, delay: i * 0.22 })); break;
        case 'upgrade': [0, 7, 12, 19, 24].forEach((s, i) => T(NOTE(72 + s), 0.12, { type: 'square', vol: 0.09, delay: i * 0.05 })); N(0.3, { vol: 0.15, filter: 'highpass', freq: 6000, delay: 0.2 }); break;
        case 'equip': T(300, 0.08, { type: 'square', vol: 0.12 }); N(0.1, { vol: 0.2, filter: 'bandpass', freq: 3000, q: 3, delay: 0.03 }); break;
        default: T(440, 0.05);
      }
    },

    // ---------- Music ----------
    // theme: { tempo, root, scale, prog:[degrees], lead:'square'|'triangle'|..., pad, drums:0..1, dark:bool }
    playMusic(id, theme) {
      if (!this.ctx) return;
      if (this._seq && this._seq.id === id) return;
      this.stopMusic();
      if (this.buffers['music:' + id]) {
        const g = this.ctx.createGain(); g.connect(this.musicGain);
        this._seq = { id, src: this._playBuffer('music:' + id, g, true), gain: g };
        return;
      }
      const gain = this.ctx.createGain(); gain.gain.value = 0; gain.connect(this.musicGain);
      gain.gain.linearRampToValueAtTime(1, this.ctx.currentTime + 1.5);
      const seq = { id, theme, gain, step: 0, next: this.ctx.currentTime + 0.1, timer: null, rng: U.rng(U.hash(id)) };
      // Pre-compose a 4-bar melody so the loop is consistent
      const sc = SCALES[theme.scale] || SCALES.minor;
      seq.melody = [];
      let deg = 4;
      for (let i = 0; i < 64; i++) {
        if (seq.rng() < 0.62) { deg += seq.rng.pick([-2, -1, -1, 1, 1, 2, 3, -3]); deg = U.clamp(deg, 0, 11); seq.melody.push(deg); } else seq.melody.push(null);
      }
      seq.sc = sc;
      const tick = () => {
        const spb = 60 / theme.tempo / 4; // 16th notes
        while (seq.next < this.ctx.currentTime + 0.15) { this._step(seq, seq.next, spb); seq.next += spb; seq.step++; }
      };
      seq.timer = setInterval(tick, 40);
      this._seq = seq;
    },
    stopMusic() {
      if (!this._seq) return;
      const s = this._seq; this._seq = null;
      if (s.timer) clearInterval(s.timer);
      try {
        s.gain.gain.cancelScheduledValues(this.ctx.currentTime);
        s.gain.gain.setValueAtTime(s.gain.gain.value, this.ctx.currentTime);
        s.gain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.6);
        setTimeout(() => { try { if (s.src) s.src.stop(); s.gain.disconnect(); } catch (e) {} }, 700);
      } catch (e) {}
    },
    _note(seq, deg, oct) {
      const sc = seq.sc; const o = Math.floor(deg / sc.length);
      return seq.theme.root + oct * 12 + o * 12 + sc[((deg % sc.length) + sc.length) % sc.length];
    },
    _step(seq, t, spb) {
      const th = seq.theme; const s = seq.step % 64; const bar = Math.floor(s / 16); const beat = s % 16;
      const chordDeg = th.prog[bar % th.prog.length];
      const d = t - this.ctx.currentTime;
      const dest = seq.gain;
      // bass
      if (beat % 4 === 0 || (th.drums > 0.6 && beat % 4 === 2 && beat !== 2)) {
        this.tone(NOTE(this._note(seq, chordDeg, -2)), spb * 3.2, { type: 'triangle', vol: 0.32, delay: d, dest });
      }
      // arpeggio
      if (th.arp !== false && beat % 2 === 0) {
        const arp = [0, 2, 4, 2, 0, 4, 2, 4][(beat / 2) % 8];
        this.tone(NOTE(this._note(seq, chordDeg + arp, 0)), spb * 1.6, { type: th.pad || 'square', vol: 0.045, delay: d, dest, detune: 6 });
      }
      // lead melody (sparser)
      const m = seq.melody[s];
      if (m !== null && (beat % 2 === 0 || th.tempo < 120)) {
        this.tone(NOTE(this._note(seq, chordDeg + m, 1)), spb * 1.8, { type: th.lead || 'square', vol: 0.06, delay: d, dest });
      }
      // drums
      if (th.drums > 0) {
        if (beat % 8 === 0 || (th.drums > 0.7 && beat % 8 === 6 && seq.rng() < 0.5)) {
          this.tone(130, 0.14, { type: 'sine', vol: 0.5 * th.drums, slide: 0.35, delay: d, dest });
        }
        if (beat % 8 === 4) this.noise(0.12, { vol: 0.22 * th.drums, filter: 'bandpass', freq: 1800, q: 0.8, delay: d, dest });
        if (beat % 2 === 1 || th.drums > 0.8) this.noise(0.03, { vol: 0.06 * th.drums, filter: 'highpass', freq: 7000, delay: d, dest });
      }
    },
  });
})();
