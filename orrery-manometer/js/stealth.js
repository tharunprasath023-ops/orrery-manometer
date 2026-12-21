(function () {
  "use strict";

  class StealthSystem {
    constructor() {
      this.noise = 0;
      this.alert = 0;
      this.source = null;
      this.decayDelay = 0;
      this.noiseEventId = 0;
      this.latestNoiseEvent = null;
    }

    reset() {
      this.noise = 0;
      this.alert = 0;
      this.source = null;
      this.decayDelay = 0;
      this.noiseEventId = 0;
      this.latestNoiseEvent = null;
    }

    makeNoise(sourceX, intensity) {
      this.source = sourceX;
      this.noise = Math.min(100, Math.max(this.noise, intensity));
      this.decayDelay = 1.2;
      if (intensity >= 18) {
        this.noiseEventId += 1;
        this.latestNoiseEvent = { id: this.noiseEventId, sourceX, intensity };
      }
    }

    update(deltaTime, player, hidingLocations) {
      if (this.decayDelay > 0) {
        this.decayDelay -= deltaTime;
      } else {
        this.noise = Math.max(0, this.noise - deltaTime * 14);
      }

      const hidden = player.hiding && hidingLocations.some((location) =>
        Math.abs(player.x - location) < 72
      );
      if (hidden) this.alert = Math.max(0, this.alert - deltaTime * 18);
      return hidden;
    }

    getNoiseLabel() {
      if (this.noise >= 75) return "EXPLOSIVE";
      if (this.noise >= 45) return "LOUD";
      if (this.noise >= 20) return "SUSPICIOUS";
      return "QUIET";
    }
  }

  window.OrreryStealth = StealthSystem;
})();
