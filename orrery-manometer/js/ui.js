(function () {
  "use strict";

  class UIManager {
    constructor() {
      this.lives = 3;
    }

    setTimer(seconds) {
      const element = document.getElementById("hudTimer");
      if (!element) return;
      const minutes = Math.floor(seconds / 60);
      const remainder = Math.floor(seconds % 60);
      element.textContent =
        String(minutes).padStart(2, "0") + ":" + String(remainder).padStart(2, "0");
    }

    setLives(lives) {
      this.lives = Math.max(0, lives);
      const element = document.getElementById("hudLives");
      if (element) element.textContent = String(this.lives);
    }

    setObjective(text) {
      const element = document.getElementById("hudObjective");
      if (element) element.textContent = text;
    }

    setNoise(value) {
      const element = document.getElementById("noiseFill");
      if (element) element.style.width = Math.max(0, Math.min(100, value)) + "%";
    }

    setSentry(status, alertPercent) {
      const statusElement = document.getElementById("sentryStatus");
      const alertElement = document.getElementById("alertFill");
      if (statusElement) statusElement.textContent = status === "PATROL" ? "PATROLLING" : status;
      if (alertElement) alertElement.style.width = Math.max(0, Math.min(100, alertPercent)) + "%";
    }

    setPressureWarning(status) {
      const element = document.getElementById("pressureStatus");
      if (element) element.textContent = status + " PRESSURE";
    }
  }

  window.OrreryUI = UIManager;
})();
