(function () {
  "use strict";

  class GameStorage {
    constructor(key = "g0903_progress") {
      this.key = key;
    }

    load() {
      try {
        const value = JSON.parse(localStorage.getItem(this.key));
        return value && typeof value === "object"
          ? value
          : { unlocked: 1, scores: [], blowouts: 0, noise: 0 };
      } catch (error) {
        return { unlocked: 1, scores: [], blowouts: 0, noise: 0 };
      }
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
