/**
 * ============================================================
 *  AUDIO ENGINE — Kotak Musik / Piano Sintetis + SFX Halus
 *  100% mandiri (Web Audio API) tanpa file eksternal wajib.
 *  Jika `customAudioSrc` diisi di config.js, akan otomatis
 *  memutar file MP3 pribadi tersebut.
 * ============================================================
 */
class BirthdayAudio {
  constructor(config = {}) {
    this.config = config;
    this.ctx = null;
    this.master = null;
    this.delay = null;
    this.delayFeedback = null;
    this.isPlaying = false;
    this.timer = null;
    this.step = 0;
    this.customEl = null;

    if (config.customAudioSrc) {
      this.customEl = new Audio(config.customAudioSrc);
      this.customEl.loop = true;
      this.customEl.volume = 0.65;
    }

    // Melodi "Happy Birthday" bernuansa hangat dalam nada F mayor ( lembut & dreamy )
    // [noteMidi, durationBeats, bassMidi?]
    this.sequence = [
      // Phrase 1: Happy birthday to you
      [60, 0.72, 41], [60, 0.36], [62, 1.05], [60, 1.05, 48], [65, 1.05], [64, 2.0, 45],
      // Phrase 2: Happy birthday to you
      [60, 0.72, 43], [60, 0.36], [62, 1.05], [60, 1.05, 48], [67, 1.05], [65, 2.0, 41],
      // Phrase 3: Happy birthday dear Talita
      [60, 0.72, 41], [60, 0.36], [72, 1.05, 45], [69, 1.05], [65, 1.05, 46], [64, 1.05], [62, 1.75, 43],
      // Phrase 4: Happy birthday to you
      [70, 0.72, 46], [70, 0.36], [69, 1.05, 45], [65, 1.05], [67, 1.05, 48], [65, 2.4, 41],
      // Interlude lembut (arpeggio hangat)
      [69, 0.85, 41], [72, 0.85], [77, 1.2, 48], [76, 1.2, 45], [72, 2.1, 41]
    ];
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.28;

    // Subtle dreamy echo / hall space
    this.delay = this.ctx.createDelay();
    this.delay.delayTime.value = 0.28;
    this.delayFeedback = this.ctx.createGain();
    this.delayFeedback.gain.value = 0.26;
    const delayFilter = this.ctx.createBiquadFilter();
    delayFilter.type = "lowpass";
    delayFilter.frequency.value = 2100;

    this.master.connect(this.ctx.destination);
    this.master.connect(this.delay);
    this.delay.connect(delayFilter);
    delayFilter.connect(this.delayFeedback);
    this.delayFeedback.connect(this.delay);
    delayFilter.connect(this.ctx.destination);

    return this.ctx;
  }

  midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  playTone(midi, duration = 1.0, volume = 0.22, type = "sine") {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const freq = this.midiToFreq(midi);

    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();
    const hGain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    // Shimmer overtone for music-box / celesta warmth
    harmonic.type = "triangle";
    harmonic.frequency.setValueAtTime(freq * 2, now);

    hGain.gain.setValueAtTime(volume * 0.14, now);
    hGain.gain.exponentialRampToValueAtTime(0.0008, now + duration * 0.7);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration * 1.45);

    osc.connect(gain);
    harmonic.connect(hGain);
    hGain.connect(gain);
    gain.connect(this.master);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + duration * 1.55);
    harmonic.stop(now + duration * 1.55);
  }

  playPad(midi, duration = 2.5) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(this.midiToFreq(midi), now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(480, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);

    osc.start(now);
    osc.stop(now + duration + 0.1);
  }

  scheduleNext() {
    if (!this.isPlaying) return;
    const [midi, beats, bass] = this.sequence[this.step];
    const msPerBeat = 500;
    const durSec = (beats * msPerBeat) / 1000;

    this.playTone(midi, durSec * 1.05, 0.24, "sine");
    if (bass) {
      this.playPad(bass, durSec * 2.1);
      this.playTone(bass + 12, durSec * 1.5, 0.09, "sine");
    }

    this.step = (this.step + 1) % this.sequence.length;
    this.timer = window.setTimeout(() => this.scheduleNext(), beats * msPerBeat);
  }

  start() {
    if (this.customEl) {
      this.customEl.play().catch(() => {});
      this.isPlaying = true;
      return true;
    }
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (this.isPlaying) return true;
    this.isPlaying = true;
    this.scheduleNext();
    return true;
  }

  stop() {
    this.isPlaying = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.customEl) {
      this.customEl.pause();
    }
  }

  toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    return this.start();
  }

  // Micro Sound Effects
  sfxChime() {
    if (!this.ensureContext()) return;
    [72, 76, 79].forEach((m, i) => {
      setTimeout(() => this.playTone(m, 0.55, 0.12, "sine"), i * 65);
    });
  }

  sfxFlip() {
    if (!this.ensureContext()) return;
    this.playTone(79, 0.28, 0.08, "sine");
  }

  sfxWishComplete() {
    if (!this.ensureContext()) return;
    [65, 69, 72, 77, 81].forEach((m, i) => {
      setTimeout(() => this.playTone(m, 1.4, 0.14, "sine"), i * 95);
    });
  }

  sfxSparkle() {
    if (!this.ensureContext()) return;
    const base = 74 + Math.floor(Math.random() * 10);
    this.playTone(base, 0.35, 0.06, "triangle");
    setTimeout(() => this.playTone(base + 7, 0.4, 0.05, "sine"), 55);
  }
}

window.BirthdayAudio = BirthdayAudio;
