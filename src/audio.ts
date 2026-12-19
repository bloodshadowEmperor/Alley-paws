export type SfxName =
  | 'nibble_sparkle'
  | 'jump'
  | 'bounce'
  | 'land_loud'
  | 'land_soft'
  | 'dog_alert'
  | 'dog_caught'
  | 'upgrade_paws'
  | 'victory'
  | 'ui_click';

const SFX_FILES: Record<SfxName, string> = {
  nibble_sparkle: 'assets/audio/nibble_sparkle.wav',
  jump: 'assets/audio/jump.wav',
  bounce: 'assets/audio/bounce.wav',
  land_loud: 'assets/audio/land_loud.wav',
  land_soft: 'assets/audio/land_soft.wav',
  dog_alert: 'assets/audio/dog_alert.wav',
  dog_caught: 'assets/audio/dog_caught.wav',
  upgrade_paws: 'assets/audio/upgrade_paws.wav',
  victory: 'assets/audio/victory.wav',
  ui_click: 'assets/audio/ui_click.wav',
};

export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private runSfxGain: GainNode | null = null;
  private buffers = new Map<SfxName, AudioBuffer>();
  private bgmEl: HTMLAudioElement | null = null;
  private bgmDuckTimer: number | null = null;
  private unlocked = false;
  private userMuted = false;
  private sdkMuted = false;
  private tabHidden = false;
  private loadingStarted = false;

  constructor(initialMuted = false) {
    this.userMuted = initialMuted;
  }

  private getEffectiveMuted(): boolean {
    return this.userMuted || this.sdkMuted || this.tabHidden;
  }

  private getMasterDestination(): AudioNode | null {
    if (!this.ctx) return null;
    if (!this.masterGain) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.getEffectiveMuted() ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.masterGain;
  }

  private getRunSfxDestination(): AudioNode | null {
    if (!this.ctx) return null;
    const master = this.getMasterDestination();
    if (!master) return null;
    if (!this.runSfxGain) {
      this.runSfxGain = this.ctx.createGain();
      this.runSfxGain.gain.value = 1;
      this.runSfxGain.connect(master);
    }
    return this.runSfxGain;
  }

  private syncMuteState(): void {
    const effectiveMuted = this.getEffectiveMuted();
    if (this.masterGain) {
      this.masterGain.gain.value = effectiveMuted ? 0 : 1;
    }
    if (this.ctx) {
      if (effectiveMuted && this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      } else if (!effectiveMuted && this.unlocked && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
    }
    if (this.bgmEl) {
      this.bgmEl.muted = effectiveMuted;
      if (effectiveMuted) {
        if (!this.bgmEl.paused) {
          this.bgmEl.pause();
        }
      } else if (this.unlocked && this.bgmEl.paused) {
        void this.bgmEl.play().catch(() => {});
      }
    }
  }

  public stopRunAudio(): void {
    if (this.bgmDuckTimer !== null) {
      window.clearTimeout(this.bgmDuckTimer);
      this.bgmDuckTimer = null;
    }
    if (this.bgmEl) {
      this.bgmEl.volume = 0.28;
    }
    if (this.runSfxGain) {
      try {
        this.runSfxGain.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      this.runSfxGain = null;
    }
  }

  public isMuted(): boolean {
    return this.userMuted || this.sdkMuted;
  }

  public setMuted(muted: boolean): void {
    this.userMuted = muted;
    this.syncMuteState();
  }

  public setSdkMuted(muted: boolean): void {
    this.sdkMuted = muted;
    this.syncMuteState();
  }

  public setTabHidden(hidden: boolean): void {
    this.tabHidden = hidden;
    this.syncMuteState();
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    this.getMasterDestination();
    if (this.ctx && this.ctx.state === 'suspended' && !this.getEffectiveMuted()) {
      void this.ctx.resume().catch(() => {});
    }

    if (!this.loadingStarted) {
      this.loadingStarted = true;
      void this.preloadSfx();
    }

    if (!this.bgmEl) {
      const el = new Audio('assets/audio/alley_bgm.mp3');
      el.loop = true;
      el.volume = 0.28;
      el.muted = this.getEffectiveMuted();
      this.bgmEl = el;
    }

    this.unlocked = true;
    this.syncMuteState();
  }

  private async preloadSfx(): Promise<void> {
    if (!this.ctx) return;
    const entries = Object.entries(SFX_FILES) as Array<[SfxName, string]>;
    await Promise.all(
      entries.map(async ([name, url]) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return;
          const arr = await res.arrayBuffer();
          if (!this.ctx) return;
          const decoded = await this.ctx.decodeAudioData(arr);
          this.buffers.set(name, decoded);
        } catch {
          // Ignore audio fetch errors in headless environments
        }
      })
    );
  }

  public play(name: SfxName, volume = 0.72, pitchJitter = 0.04): void {
    if (this.getEffectiveMuted() || !this.unlocked || !this.ctx) return;
    const buf = this.buffers.get(name);
    if (!buf) {
      if (name === 'bounce') this.playSynthBounce(volume);
      return;
    }
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      if (pitchJitter > 0) {
        src.playbackRate.value = 1 + (Math.random() * 2 - 1) * pitchJitter;
      }
      const gain = this.ctx.createGain();
      gain.gain.value = volume;
      src.connect(gain);
      const dest =
        name === 'ui_click'
          ? (this.getMasterDestination() ?? this.ctx.destination)
          : (this.getRunSfxDestination() ?? this.getMasterDestination() ?? this.ctx.destination);
      gain.connect(dest);
      src.start();
    } catch {
      // Ignore playback errors
    }
  }

  /**
   * Plays a joyful multi-voice celebratory fanfare on level completion.
   * Uses the pre-rendered victory.wav plus a crisp Web Audio sparkle layer
   * (or full Web Audio fanfare if the buffer hasn't decoded yet).
   */
  public playVictoryFanfare(): void {
    if (this.getEffectiveMuted() || !this.unlocked || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Duck BGM briefly so the celebratory fanfare shines
    if (this.bgmEl && !this.bgmEl.paused) {
      this.bgmEl.volume = 0.1;
      if (this.bgmDuckTimer !== null) {
        window.clearTimeout(this.bgmDuckTimer);
      }
      this.bgmDuckTimer = window.setTimeout(() => {
        this.bgmDuckTimer = null;
        if (this.bgmEl) this.bgmEl.volume = 0.28;
      }, 2200);
    }

    const hasBuffer = this.buffers.has('victory');
    if (hasBuffer) {
      this.play('victory', 0.88, 0.0);
    }

    // Bright Web Audio celebratory arpeggio + sparkle chimes
    try {
      const master = ctx.createGain();
      master.gain.value = hasBuffer ? 0.22 : 0.42;
      master.connect(this.getRunSfxDestination() ?? ctx.destination);

      const notes: Array<{ t: number; f: number; dur: number; type: OscillatorType; vol: number }> = [
        { t: 0.0, f: 523.25, dur: 0.16, type: 'triangle', vol: 0.55 }, // C5
        { t: 0.11, f: 659.25, dur: 0.16, type: 'triangle', vol: 0.55 }, // E5
        { t: 0.22, f: 783.99, dur: 0.18, type: 'triangle', vol: 0.6 }, // G5
        { t: 0.36, f: 1046.5, dur: 0.24, type: 'triangle', vol: 0.65 }, // C6
        { t: 0.55, f: 783.99, dur: 0.15, type: 'triangle', vol: 0.5 }, // G5
        { t: 0.68, f: 987.77, dur: 0.15, type: 'triangle', vol: 0.55 }, // B5
        // Triumphant final C major 9 chord
        { t: 0.82, f: 523.25, dur: 1.05, type: 'triangle', vol: 0.42 }, // C5
        { t: 0.82, f: 659.25, dur: 1.05, type: 'triangle', vol: 0.38 }, // E5
        { t: 0.82, f: 783.99, dur: 1.05, type: 'triangle', vol: 0.38 }, // G5
        { t: 0.82, f: 1046.5, dur: 1.15, type: 'sine', vol: 0.55 }, // C6
        // Sparkling high bell cascade
        { t: 0.92, f: 1567.98, dur: 0.45, type: 'sine', vol: 0.28 }, // G6
        { t: 1.01, f: 2093.0, dur: 0.5, type: 'sine', vol: 0.26 }, // C7
        { t: 1.11, f: 2637.02, dur: 0.55, type: 'sine', vol: 0.2 }, // E7
      ];

      for (const n of notes) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = n.type;
        osc.frequency.setValueAtTime(n.f, now + n.t);
        g.gain.setValueAtTime(0.0001, now + n.t);
        g.gain.exponentialRampToValueAtTime(n.vol, now + n.t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.dur);
        osc.connect(g);
        g.connect(master);
        osc.start(now + n.t);
        osc.stop(now + n.t + n.dur + 0.03);
      }
    } catch {
      // Ignore Web Audio errors
    }
  }

  public playDogScared(volume = 0.4): void {
    if (this.getEffectiveMuted() || !this.unlocked || !this.ctx) return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.16);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.28);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(volume * 0.38, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      osc.connect(g);
      g.connect(this.getMasterDestination() ?? ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    } catch {
      // Ignore Web Audio errors
    }
  }

  private lastBoneMeowTime = 0;

  /**
   * Expressive playful upward cat chirp/meow on jump (or excited higher chirp on bounce pads).
   * Uses formant-filtered triangle/sawtooth synthesis so it sounds warm and vocal, blending
   * naturally with jump.wav / bounce.wav.
   */
  public playCatJumpMeow(excited = false, volume = 0.28): void {
    if (this.getEffectiveMuted() || !this.unlocked || !this.ctx) return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const jitter = 0.94 + Math.random() * 0.13;
      const baseF = (excited ? 560 : 470) * jitter;
      const peakF = (excited ? 1040 : 840) * jitter;
      const endF = (excited ? 920 : 720) * jitter;
      const dur = excited ? 0.19 : 0.15;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';

      osc1.frequency.setValueAtTime(baseF, now);
      osc1.frequency.exponentialRampToValueAtTime(peakF, now + dur * 0.62);
      osc1.frequency.exponentialRampToValueAtTime(endF, now + dur);

      osc2.frequency.setValueAtTime(baseF * 1.004, now);
      osc2.frequency.exponentialRampToValueAtTime(peakF * 1.004, now + dur * 0.62);
      osc2.frequency.exponentialRampToValueAtTime(endF * 1.004, now + dur);

      // Subtle playful cat trill vibrato
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = excited ? 22 : 18;
      lfoGain.gain.value = excited ? 18 : 12;
      lfo.connect(lfoGain);
      lfoGain.connect(osc1.frequency);

      // Dual vocal formant filters ("mr-eep!")
      const formant1 = ctx.createBiquadFilter();
      formant1.type = 'bandpass';
      formant1.frequency.setValueAtTime(920 * jitter, now);
      formant1.frequency.exponentialRampToValueAtTime(1620 * jitter, now + dur * 0.7);
      formant1.Q.value = 3.2;

      const formant2 = ctx.createBiquadFilter();
      formant2.type = 'bandpass';
      formant2.frequency.setValueAtTime(2150 * jitter, now);
      formant2.frequency.exponentialRampToValueAtTime(2850 * jitter, now + dur * 0.7);
      formant2.Q.value = 4.0;

      const smoothLp = ctx.createBiquadFilter();
      smoothLp.type = 'lowpass';
      smoothLp.frequency.value = 3600;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(volume * 0.55, now + 0.022);
      env.gain.setValueAtTime(volume * 0.48, now + dur * 0.58);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.02);

      const mix = ctx.createGain();
      mix.gain.value = 0.7;

      osc1.connect(mix);
      osc2.connect(mix);
      mix.connect(formant1);
      mix.connect(formant2);
      formant1.connect(smoothLp);
      formant2.connect(smoothLp);
      smoothLp.connect(env);
      env.connect(this.getMasterDestination() ?? ctx.destination);

      lfo.start(now);
      osc1.start(now);
      osc2.start(now);
      lfo.stop(now + dur + 0.04);
      osc1.stop(now + dur + 0.04);
      osc2.stop(now + dur + 0.04);
    } catch {
      // Ignore Web Audio errors
    }
  }

  /**
   * Soft, gentle landing purr (when landing softly / padded paws) or brief settling mew on land.
   */
  public playCatLandPurr(soft: boolean, volume = 0.24): void {
    if (this.getEffectiveMuted() || !this.unlocked || !this.ctx) return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const jitter = 0.94 + Math.random() * 0.12;

      if (soft) {
        // Warm velvet purr-trill
        const dur = 0.18;
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(210 * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(175 * jitter, now + dur);

        const breath = ctx.createOscillator();
        breath.type = 'sine';
        breath.frequency.setValueAtTime(510 * jitter, now);
        breath.frequency.exponentialRampToValueAtTime(420 * jitter, now + dur * 0.8);

        // 26 Hz purr flutter amplitude modulation
        const purrLfo = ctx.createOscillator();
        purrLfo.frequency.value = 26;
        const purrDepth = ctx.createGain();
        purrDepth.gain.value = 0.32;

        const modGain = ctx.createGain();
        modGain.gain.value = 0.68;
        purrLfo.connect(purrDepth);
        purrDepth.connect(modGain.gain);

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1150;

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(volume * 0.52, now + 0.025);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        const breathGain = ctx.createGain();
        breathGain.gain.value = 0.25;

        osc.connect(modGain);
        breath.connect(breathGain);
        breathGain.connect(modGain);
        modGain.connect(lp);
        lp.connect(env);
        env.connect(this.getMasterDestination() ?? ctx.destination);

        purrLfo.start(now);
        osc.start(now);
        breath.start(now);
        purrLfo.stop(now + dur + 0.03);
        osc.stop(now + dur + 0.03);
        breath.stop(now + dur + 0.03);
      } else {
        // Brief gentle downward "mew" on regular landing
        const dur = 0.125;
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(560 * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(385 * jitter, now + dur);

        const formant = ctx.createBiquadFilter();
        formant.type = 'bandpass';
        formant.frequency.setValueAtTime(1180 * jitter, now);
        formant.frequency.exponentialRampToValueAtTime(760 * jitter, now + dur);
        formant.Q.value = 3.0;

        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(volume * 0.42, now + 0.018);
        env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        osc.connect(formant);
        formant.connect(env);
        env.connect(this.getMasterDestination() ?? ctx.destination);

        osc.start(now);
        osc.stop(now + dur + 0.03);
      }
    } catch {
      // Ignore Web Audio errors
    }
  }

  /**
   * Happy celebratory cat meow/chirp when collecting fish bones.
   * Layered smoothly with nibble_sparkle.wav with a short cooldown to prevent clipping.
   */
  public playCatBoneMeow(volume = 0.28): void {
    if (this.getEffectiveMuted() || !this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastBoneMeowTime < 0.095) return;
    this.lastBoneMeowTime = now;

    try {
      const ctx = this.ctx;
      const jitter = 0.95 + Math.random() * 0.14;
      const dur = 0.22;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';

      // Cheerful arched "mrr-oww!" pitch contour
      osc1.frequency.setValueAtTime(540 * jitter, now);
      osc1.frequency.exponentialRampToValueAtTime(930 * jitter, now + 0.085);
      osc1.frequency.exponentialRampToValueAtTime(700 * jitter, now + dur);

      osc2.frequency.setValueAtTime(540 * jitter * 1.005, now);
      osc2.frequency.exponentialRampToValueAtTime(930 * jitter * 1.005, now + 0.085);
      osc2.frequency.exponentialRampToValueAtTime(700 * jitter * 1.005, now + dur);

      // Gentle happy vibrato
      const vib = ctx.createOscillator();
      const vibGain = ctx.createGain();
      vib.frequency.value = 14;
      vibGain.gain.value = 14;
      vib.connect(vibGain);
      vibGain.connect(osc1.frequency);

      // Vowel formant sweep ("ee" -> "aa" -> "oo")
      const f1 = ctx.createBiquadFilter();
      f1.type = 'bandpass';
      f1.frequency.setValueAtTime(1100 * jitter, now);
      f1.frequency.exponentialRampToValueAtTime(1720 * jitter, now + 0.09);
      f1.frequency.exponentialRampToValueAtTime(980 * jitter, now + dur);
      f1.Q.value = 3.2;

      const f2 = ctx.createBiquadFilter();
      f2.type = 'bandpass';
      f2.frequency.setValueAtTime(2400 * jitter, now);
      f2.frequency.exponentialRampToValueAtTime(2950 * jitter, now + 0.09);
      f2.frequency.exponentialRampToValueAtTime(1900 * jitter, now + dur);
      f2.Q.value = 3.8;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3800;

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(volume * 0.56, now + 0.025);
      env.gain.setValueAtTime(volume * 0.46, now + 0.11);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.02);

      const mix = ctx.createGain();
      mix.gain.value = 0.65;

      osc1.connect(mix);
      osc2.connect(mix);
      mix.connect(f1);
      mix.connect(f2);
      f1.connect(lp);
      f2.connect(lp);
      lp.connect(env);
      env.connect(this.getMasterDestination() ?? ctx.destination);

      vib.start(now);
      osc1.start(now);
      osc2.start(now);
      vib.stop(now + dur + 0.04);
      osc1.stop(now + dur + 0.04);
      osc2.stop(now + dur + 0.04);
    } catch {
      // Ignore Web Audio errors
    }
  }

  /**
   * Bright celebratory chime when completing the Daily Challenge goal.
   */
  public playDailyGoalChime(): void {
    if (this.getEffectiveMuted() || !this.unlocked || !this.ctx) return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const notes = [587.33, 739.99, 880.0, 1174.66]; // D5, F#5, A5, D6
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.085;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.26, t + 0.014);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
        osc.connect(g);
        g.connect(this.getMasterDestination() ?? ctx.destination);
        osc.start(t);
        osc.stop(t + 0.38);
      });
    } catch {
      // Ignore Web Audio errors
    }
  }

  private playSynthBounce(volume: number): void {
    if (!this.ctx) return;
    try {
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.22);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(volume * 0.45, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      osc.connect(g);
      g.connect(this.getMasterDestination() ?? ctx.destination);
      osc.start(now);
      osc.stop(now + 0.35);
    } catch {
      // Ignore Web Audio errors
    }
  }
}
