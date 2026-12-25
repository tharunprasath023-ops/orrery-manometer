(function () {
  "use strict";

  class GameStorage {
    constructor(key = "g0903_progress") {
      this.key = key;
    }

    load() {
      let value;
      try {
        const saved = localStorage.getItem(this.key);
        value = saved === null ? null : JSON.parse(saved);
      } catch (error) {
        return this.defaultProgress();
      }

      if (!value || typeof value !== "object" || Array.isArray(value)) {
        return this.defaultProgress();
      }

      const scores = Array.isArray(value.scores)
        ? Array.from(value.scores).slice(0, 5).map((score) =>
          Number.isInteger(score) ? Math.max(0, Math.min(3, score)) : 0)
        : [];
      return {
        unlocked: Number.isInteger(value.unlocked)
          ? Math.max(1, Math.min(5, value.unlocked))
          : 1,
        scores,
        blowouts: Number.isFinite(value.blowouts) ? Math.max(0, value.blowouts) : 0,
        noise: Number.isFinite(value.noise) ? Math.max(0, value.noise) : 0
      };
    }

    defaultProgress() {
      return { unlocked: 1, scores: [], blowouts: 0, noise: 0 };
    }

    defaultSettings() {
      return { volume: 0.65, muted: false, quality: "standard", sensitivity: 1 };
    }

    normalizeSettings(settings) {
      const value = settings && typeof settings === "object" && !Array.isArray(settings)
        ? settings
        : {};
      return {
        volume: Number.isFinite(value.volume)
          ? Math.max(0, Math.min(1, value.volume))
          : 0.65,
        muted: typeof value.muted === "boolean" ? value.muted : false,
        quality: ["high", "standard", "low"].includes(value.quality)
          ? value.quality
          : "standard",
        sensitivity: Number.isFinite(value.sensitivity)
          ? Math.round(Math.max(0.6, Math.min(1.5, value.sensitivity)) * 100) / 100
          : 1
      };
    }

    loadSettings() {
      try {
        const saved = localStorage.getItem("g0903_settings");
        return this.normalizeSettings(saved === null ? null : JSON.parse(saved));
      } catch (error) {
        return this.defaultSettings();
      }
    }

    saveSettings(settings) {
      const normalized = this.normalizeSettings(settings);
      localStorage.setItem("g0903_settings", JSON.stringify(normalized));
      return normalized;
    }

    save(progress) {
      localStorage.setItem(this.key, JSON.stringify(progress));
    }

    completeLevel(level, stars) {
      const progress = this.load();
      progress.unlocked = Math.max(progress.unlocked || 1, Math.min(5, level + 1));
      progress.scores = progress.scores || [];
      progress.scores[level - 1] = Math.max(progress.scores[level - 1] || 0, stars);
      this.save(progress);
      return progress;
    }

    reset() {
      localStorage.removeItem(this.key);
      this.save({ unlocked: 1, scores: [], blowouts: 0, noise: 0 });
    }
  }

  window.OrreryStorage = GameStorage;
})();
