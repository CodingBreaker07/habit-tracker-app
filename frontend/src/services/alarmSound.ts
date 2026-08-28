// Web Audio API based alarm sound synthesizer - zero external audio asset dependencies!
class AlarmSoundService {
  private audioCtx: AudioContext | null = null;
  private isPlaying: boolean = false;
  private intervalId: any = null;
  private activeHabitId: string | null = null;

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  // Synthesize a pleasant, crisp, resonant bell/chime note
  private playBellTone(freq: number, startTime: number, duration: number = 0.8, gainVal: number = 0.3) {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      // Sine wave with soft harmonic
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      // Add a slight frequency glide for natural bell resonance
      osc.frequency.exponentialRampToValueAtTime(freq * 0.998, startTime + duration);

      // Exponential gain decay (authentic bell strike & ring-out)
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(gainVal, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration);

      // Overtone oscillator (chime shimmer)
      const overtone = ctx.createOscillator();
      const overtoneGain = ctx.createGain();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2.01, startTime);
      overtoneGain.gain.setValueAtTime(0.001, startTime);
      overtoneGain.gain.linearRampToValueAtTime(gainVal * 0.3, startTime + 0.02);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.6);

      overtone.connect(overtoneGain);
      overtoneGain.connect(ctx.destination);

      overtone.start(startTime);
      overtone.stop(startTime + duration * 0.6);
    } catch (e) {
      console.warn('Audio note play error:', e);
    }
  }

  // Play a full melodious 4-note chime sequence (e.g. Westminster / Zen Bell style)
  public playChimeSequence() {
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Chime notes: E5 (659Hz), G#5 (830Hz), F#5 (740Hz), B4 (493Hz)
    const notes = [
      { freq: 659.25, time: 0.0, dur: 0.6 },
      { freq: 830.61, time: 0.28, dur: 0.6 },
      { freq: 739.99, time: 0.56, dur: 0.6 },
      { freq: 987.77, time: 0.85, dur: 1.4 },
    ];

    notes.forEach((n) => {
      this.playBellTone(n.freq, now + n.time, n.dur, 0.35);
    });

    // Also trigger mobile vibration if available
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([200, 100, 200, 100, 400]);
      } catch (_) {}
    }
  }

  // Continuous Alarm Ringing Loop until stopped
  public startAlarm(habitId: string) {
    this.activeHabitId = habitId;
    this.isPlaying = true;
    this.stopAlarmLoop();

    // Play first chime immediately
    this.playChimeSequence();

    // Repeat every 2.4 seconds
    this.intervalId = setInterval(() => {
      if (this.isPlaying) {
        this.playChimeSequence();
      } else {
        this.stopAlarmLoop();
      }
    }, 2400);
  }

  public stopAlarm() {
    this.isPlaying = false;
    this.activeHabitId = null;
    this.stopAlarmLoop();
  }

  private stopAlarmLoop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  public isAlarmActive(): boolean {
    return this.isPlaying;
  }

  public getActiveHabitId(): string | null {
    return this.activeHabitId;
  }

  // Preview test sound
  public previewSound() {
    this.playChimeSequence();
  }
}

export const alarmSound = new AlarmSoundService();
