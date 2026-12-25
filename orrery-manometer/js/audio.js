(function () {
  "use strict";

  class GameAudio {
    constructor() {
      this.context = null;
      this.master = null;
      this.volume = 0.65;
      this.muted = false;
      this.ambience = null;
    }

    ensure() {
      if (!this.context) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.gain.value = this.muted ? 0 : this.volume;
        this.master.connect(this.context.destination);
      }
      if (this.context.state === "suspended") {
        this.context.resume().catch(() => {});
      }
    }

    setVolume(value) {
      this.volume = Math.max(0, Math.min(1, value));
      if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.context.currentTime, 0.02);
    }

    setMuted(muted) {
      this.muted = muted;
      if (this.master) this.master.gain.setTargetAtTime(muted ? 0 : this.volume, this.context.currentTime, 0.02);
    }

    tone(frequency, duration, type = "sine", gain = 0.12, delay = 0) {
      this.ensure();
      if (!this.context || this.muted) return;
      const oscillator = this.context.createOscillator();
      const envelope = this.context.createGain();
      const start = this.context.currentTime + delay;
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start);
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(gain, start + 0.015);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(envelope);
      envelope.connect(this.master);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.02);
    }

    valve() { this.tone(180, 0.08, "square", 0.08); this.tone(120, 0.12, "triangle", 0.05, 0.05); }
    gear() { this.tone(95, 0.16, "sawtooth", 0.055); }
    release() { this.tone(70, 0.55, "sawtooth", 0.1); }
    alert() { this.tone(520, 0.12, "square", 0.11); this.tone(390, 0.12, "square", 0.11, 0.16); }
    warning() { this.tone(260, 0.14, "sawtooth", 0.08); this.tone(220, 0.14, "sawtooth", 0.07, 0.16); }
    align() { this.tone(440, 0.12, "triangle", 0.08); this.tone(660, 0.18, "triangle", 0.09, 0.1); }
    victory() { [330, 440, 554, 660].forEach((frequency, index) => this.tone(frequency, 0.32, "triangle", 0.09, index * 0.12)); }
  }

  window.OrreryAudio = GameAudio;
})();
