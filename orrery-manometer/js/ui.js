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
      if (!element) return;
      const clamped = Math.max(0, Math.min(100, value));
      element.style.width = clamped + "%";
      element.classList.toggle("noise-high", clamped >= 70);
    }

    setSentry(status, alertPercent) {
      const statusElement = document.getElementById("sentryStatus");
      const alertElement = document.getElementById("alertFill");
      if (statusElement) {
        statusElement.textContent = status === "PATROL" ? "PATROLLING" : status;
        statusElement.classList.toggle("sentry-alert", status === "ALERT");
        statusElement.classList.toggle("sentry-investigating", status === "INVESTIGATING");
      }
      if (alertElement) {
        const clamped = Math.max(0, Math.min(100, alertPercent));
        alertElement.style.width = clamped + "%";
        alertElement.classList.toggle("alert-high", clamped >= 75);
      }
    }

    setPressureWarning(status) {
      const element = document.getElementById("pressureStatus");
      if (!element) return;
      element.textContent = status + " PRESSURE";
      element.classList.toggle("pressure-safe", status === "SAFE");
      element.classList.toggle("pressure-warning", status === "WARNING");
      element.classList.toggle("pressure-critical", status === "CRITICAL" || status === "DANGER");
    }
  }

  window.OrreryUI = UIManager;
})();
