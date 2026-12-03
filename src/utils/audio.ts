export type BgmTrackId =
  | 'title'
  | 'map'
  | 'combat-normal'
  | 'combat-elite'
  | 'combat-boss'
  | 'event'
  | 'rest-normal'
  | 'rest-ernie'
  | 'shop'
  | 'ending1'
  | 'ending2'
  | 'ending3';

interface BgmTrackConfig {
  stepMs: number;
  leadType: OscillatorType;
  bassType: OscillatorType;
  leadGain: number;
  bassGain: number;
  noteDur: number;
  leadNotes: number[];
  bassNotes: number[];
}

// Offline Web Audio procedural BGM tracks for every screen and ending
const BGM_TRACKS: Record<BgmTrackId, BgmTrackConfig> = {
  // 初始页面：深邃而神秘的赛博前奏
  title: {
    stepMs: 420,
    leadType: 'sine',
    bassType: 'triangle',
    leadGain: 0.032,
    bassGain: 0.028,
    noteDur: 0.52,
    leadNotes: [261.63, 329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 293.66],
    bassNotes: [130.81, 0, 130.81, 0, 110.0, 0, 98.0, 0],
  },
  // 爬塔页面：稳健推进的战术脉冲
  map: {
    stepMs: 360,
    leadType: 'triangle',
    bassType: 'triangle',
    leadGain: 0.028,
    bassGain: 0.028,
    noteDur: 0.34,
    leadNotes: [293.66, 349.23, 440.0, 392.0, 349.23, 329.63, 293.66, 261.63],
    bassNotes: [146.83, 0, 146.83, 130.81, 116.54, 0, 130.81, 0],
  },
  // 普通战斗：紧凑明快的节拍
  'combat-normal': {
    stepMs: 220,
    leadType: 'triangle',
    bassType: 'sawtooth',
    leadGain: 0.032,
    bassGain: 0.018,
    noteDur: 0.2,
    leadNotes: [329.63, 392.0, 493.88, 392.0, 329.63, 440.0, 493.88, 587.33],
    bassNotes: [82.41, 82.41, 98.0, 82.41, 110.0, 110.0, 98.0, 73.42],
  },
  // 精英战斗：高压急促的切分音
  'combat-elite': {
    stepMs: 185,
    leadType: 'sawtooth',
    bassType: 'square',
    leadGain: 0.022,
    bassGain: 0.016,
    noteDur: 0.17,
    leadNotes: [369.99, 440.0, 554.37, 493.88, 440.0, 554.37, 587.33, 659.25],
    bassNotes: [92.5, 0, 92.5, 110.0, 123.47, 0, 110.0, 92.5],
  },
  // 首领战斗：厚重压迫感史诗旋律
  'combat-boss': {
    stepMs: 195,
    leadType: 'sawtooth',
    bassType: 'sawtooth',
    leadGain: 0.026,
    bassGain: 0.024,
    noteDur: 0.23,
    leadNotes: [261.63, 311.13, 392.0, 466.16, 392.0, 311.13, 349.23, 293.66, 261.63, 311.13, 392.0, 523.25],
    bassNotes: [65.41, 65.41, 77.78, 65.41, 87.31, 87.31, 77.78, 73.42, 65.41, 65.41, 98.0, 77.78],
  },
  // 奇遇：轻盈神秘的星芒风铃
  event: {
    stepMs: 390,
    leadType: 'sine',
    bassType: 'sine',
    leadGain: 0.032,
    bassGain: 0.022,
    noteDur: 0.48,
    leadNotes: [392.0, 493.88, 587.33, 739.99, 659.25, 587.33, 493.88, 440.0],
    bassNotes: [196.0, 0, 164.81, 0, 146.83, 0, 164.81, 0],
  },
  // 普通休息节点：温暖舒缓的避风港
  'rest-normal': {
    stepMs: 520,
    leadType: 'sine',
    bassType: 'triangle',
    leadGain: 0.028,
    bassGain: 0.022,
    noteDur: 0.65,
    leadNotes: [349.23, 440.0, 523.25, 440.0, 329.63, 392.0, 493.88, 392.0],
    bassNotes: [174.61, 0, 164.81, 0, 146.83, 0, 130.81, 0],
  },
  // 文心一言的病房：空灵静谧的八音盒微光
  'rest-ernie': {
    stepMs: 580,
    leadType: 'sine',
    bassType: 'sine',
    leadGain: 0.026,
    bassGain: 0.018,
    noteDur: 0.78,
    leadNotes: [466.16, 587.33, 698.46, 587.33, 523.25, 466.16, 392.0, 440.0],
    bassNotes: [116.54, 0, 0, 196.0, 155.56, 0, 130.81, 0],
  },
  // 商店：俏皮精明的爵士步调
  shop: {
    stepMs: 280,
    leadType: 'triangle',
    bassType: 'triangle',
    leadGain: 0.03,
    bassGain: 0.028,
    noteDur: 0.24,
    leadNotes: [329.63, 0, 392.0, 440.0, 493.88, 440.0, 392.0, 349.23],
    bassNotes: [110.0, 130.81, 146.83, 164.81, 110.0, 146.83, 130.81, 98.0],
  },
  // 一结局：克制沉稳的夜色余韵
  ending1: {
    stepMs: 540,
    leadType: 'sine',
    bassType: 'triangle',
    leadGain: 0.03,
    bassGain: 0.022,
    noteDur: 0.7,
    leadNotes: [293.66, 369.99, 440.0, 493.88, 440.0, 369.99, 329.63, 293.66],
    bassNotes: [146.83, 0, 123.47, 0, 98.0, 0, 110.0, 0],
  },
  // 二结局：温柔澄澈的破晓释怀
  ending2: {
    stepMs: 480,
    leadType: 'sine',
    bassType: 'triangle',
    leadGain: 0.032,
    bassGain: 0.024,
    noteDur: 0.64,
    leadNotes: [311.13, 392.0, 466.16, 587.33, 523.25, 466.16, 392.0, 466.16],
    bassNotes: [155.56, 0, 130.81, 0, 103.83, 0, 116.54, 0],
  },
  // 三结局：悲怆却坚定的文明挽歌
  ending3: {
    stepMs: 560,
    leadType: 'sine',
    bassType: 'triangle',
    leadGain: 0.032,
    bassGain: 0.026,
    noteDur: 0.76,
    leadNotes: [349.23, 415.3, 523.25, 466.16, 415.3, 349.23, 311.13, 349.23],
    bassNotes: [87.31, 0, 138.59, 0, 103.83, 0, 77.78, 0],
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private _muted = false;
  private activeBgm: BgmTrackId | null = null;
  private desiredBgm: BgmTrackId | null = null;
  private bgmTimer: number | null = null;
  private bgmMasterGain: GainNode | null = null;
  private stepIdx = 0;
  private unlockBound = false;

  get muted(): boolean {
    return this._muted;
  }

  set muted(val: boolean) {
    this._muted = val;
    if (typeof document !== 'undefined') {
      document.body.dataset.bgmMuted = val ? '1' : '0';
    }
    if (val) {
      this.stopBgmLoop();
    } else if (this.desiredBgm) {
      this.startBgmLoop(this.desiredBgm);
    }
  }

  private ensureUnlockListener() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const onUnlock = () => {
      if (this._muted || !this.desiredBgm) return;
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.bgmTimer) {
        this.startBgmLoop(this.desiredBgm);
      }
    };
    window.addEventListener('pointerdown', onUnlock, { passive: true });
    window.addEventListener('keydown', onUnlock, { passive: true });
  }

  private getCtx(requireActivation = true): AudioContext | null {
    if (this._muted || typeof window === 'undefined') return null;
    if (requireActivation) {
      const ua = (navigator as unknown as { userActivation?: { hasBeenActive: boolean } }).userActivation;
      if (ua && !ua.hasBeenActive) return null;
    }
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.08,
    delay = 0,
    dest?: AudioNode
  ) {
    const ctx = this.getCtx(true);
    if (!ctx || freq <= 0) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(dest ?? ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private stopBgmLoop() {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.bgmMasterGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.bgmMasterGain.gain.cancelScheduledValues(now);
        this.bgmMasterGain.gain.setValueAtTime(this.bgmMasterGain.gain.value || 0.001, now);
        this.bgmMasterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      } catch {
        // ignore audio node teardown edge cases
      }
      this.bgmMasterGain = null;
    }
    this.activeBgm = null;
  }

  private startBgmLoop(trackId: BgmTrackId) {
    if (typeof window === 'undefined' || this._muted) return;
    const ctx = this.getCtx(true);
    if (!ctx) return;

    this.stopBgmLoop();
    const cfg = BGM_TRACKS[trackId];
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.85, ctx.currentTime + 0.25);
    master.connect(ctx.destination);

    this.bgmMasterGain = master;
    this.activeBgm = trackId;
    this.stepIdx = 0;

    const tick = () => {
      if (this._muted || this.activeBgm !== trackId || !this.bgmMasterGain) return;
      const lFreq = cfg.leadNotes[this.stepIdx % cfg.leadNotes.length];
      const bFreq = cfg.bassNotes[this.stepIdx % cfg.bassNotes.length];
      if (lFreq > 0) {
        this.tone(lFreq, cfg.noteDur, cfg.leadType, cfg.leadGain, 0, this.bgmMasterGain);
      }
      if (bFreq > 0) {
        this.tone(bFreq, cfg.noteDur * 1.15, cfg.bassType, cfg.bassGain, 0, this.bgmMasterGain);
      }
      this.stepIdx += 1;
    };

    tick();
    this.bgmTimer = window.setInterval(tick, cfg.stepMs);
  }

  setBgm(trackId: BgmTrackId | null) {
    this.ensureUnlockListener();
    this.desiredBgm = trackId;
    if (typeof document !== 'undefined') {
      if (trackId) {
        document.body.dataset.bgm = trackId;
      } else {
        delete document.body.dataset.bgm;
      }
    }
    if (!trackId) {
      this.stopBgmLoop();
      return;
    }
    if (this.activeBgm === trackId && this.bgmTimer !== null) {
      return;
    }
    if (!this._muted) {
      this.startBgmLoop(trackId);
    }
  }

  getActiveBgm(): BgmTrackId | null {
    return this.desiredBgm;
  }

  playCard() {
    this.tone(420 + Math.random() * 40, 0.09, 'triangle', 0.06);
  }

  playHit() {
    this.tone(160 + Math.random() * 30, 0.14, 'sawtooth', 0.09);
    this.tone(95, 0.12, 'square', 0.06, 0.02);
  }

  playShield() {
    this.tone(520, 0.12, 'sine', 0.07);
    this.tone(760, 0.14, 'triangle', 0.06, 0.04);
  }

  playSkill() {
    this.tone(540, 0.12, 'sine', 0.08);
    this.tone(720, 0.14, 'triangle', 0.08, 0.06);
    this.tone(960, 0.18, 'sine', 0.07, 0.12);
  }

  playHeal() {
    this.tone(440, 0.15, 'sine', 0.07);
    this.tone(660, 0.2, 'sine', 0.07, 0.08);
  }

  playVictory() {
    this.tone(523.25, 0.16, 'triangle', 0.09, 0);
    this.tone(659.25, 0.16, 'triangle', 0.09, 0.12);
    this.tone(783.99, 0.28, 'triangle', 0.1, 0.24);
  }

  playDefeat() {
    this.tone(240, 0.24, 'sawtooth', 0.07, 0);
    this.tone(175, 0.35, 'sawtooth', 0.07, 0.18);
  }
}

export const soundFx = new SoundEngine();
