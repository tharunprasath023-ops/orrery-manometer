(function () {
  "use strict";

  class SentryAI {
    constructor() {
      this.x = 1550;
      this.floorY = 0;
      this.direction = -1;
      this.state = "SLEEPING";
      this.patrolMin = window.OrreryConfig.world.sentryPatrol.minimumX;
      this.patrolMax = window.OrreryConfig.world.sentryPatrol.maximumX;
      this.speed = 48;
      this.investigationTarget = null;
      this.alertProgress = 0;
      this.searchTime = 0;
      this.footPhase = 0;
      this.lastNoiseEventId = 0;
    }

    reset(floorY, levelConfig) {
      this.floorY = floorY;
      this.x = levelConfig.number >= 5 ? 1850 : 1550;
      this.direction = -1;
      this.state = levelConfig.sentry ? "PATROL" : "SLEEPING";
      this.investigationTarget = null;
      this.alertProgress = 0;
      this.searchTime = 0;
      this.lastNoiseEventId = 0;
    }

    hearNoise(noiseEvent, stealth) {
      if (!noiseEvent || noiseEvent.id <= this.lastNoiseEventId) return;
      this.lastNoiseEventId = noiseEvent.id;
      if (this.state === "SLEEPING") return;
      const { sourceX, intensity } = noiseEvent;
      const range = 260 + intensity * 2.8;
      if (intensity >= 18 && Math.abs(sourceX - this.x) <= range) {
        this.investigationTarget = sourceX;
        this.state = "INVESTIGATING";
        stealth.alert = Math.min(100, stealth.alert + intensity * 0.42);
      }
    }

    update(deltaTime, player, stealth, hidden) {
      if (this.state === "SLEEPING") return;

      if (this.state === "PATROL") {
        this.x += this.direction * this.speed * deltaTime;
        if (this.x <= this.patrolMin) {
          this.x = this.patrolMin;
          this.direction = 1;
        }
        if (this.x >= this.patrolMax) {
          this.x = this.patrolMax;
          this.direction = -1;
        }
      }

      if (this.state === "INVESTIGATING") {
        if (this.investigationTarget !== null) {
          const delta = this.investigationTarget - this.x;
          if (Math.abs(delta) > 8) this.x += Math.sign(delta) * 70 * deltaTime;
          else {
            this.searchTime += deltaTime;
            if (this.searchTime > 2.5) {
              this.searchTime = 0;
              this.investigationTarget = null;
              this.state = "PATROL";
            }
          }
        }
      }

      if (!hidden) {
        const distance = Math.abs(player.x - this.x);
        if (distance < 145) {
          this.alertProgress += deltaTime * 34;
          if (this.alertProgress >= 100) this.state = "ALERT";
        } else {
          this.alertProgress = Math.max(0, this.alertProgress - deltaTime * 12);
        }
      } else {
        this.alertProgress = Math.max(0, this.alertProgress - deltaTime * 24);
      }

      if (this.state === "ALERT") stealth.alert = 100;
      this.footPhase += deltaTime * (this.state === "PATROL" ? 7 : 10);
    }

    render(context, cameraX, floorY) {
      if (this.state === "SLEEPING") return;
      const x = this.x - cameraX;
      const y = floorY - 58;
      context.save();
      context.translate(x, y);
      context.scale(this.direction, 1);

      context.fillStyle = "rgba(0,0,0,.5)";
      context.beginPath();
      context.ellipse(0, 58, 24, 6, 0, 0, Math.PI * 2);
      context.fill();

      context.strokeStyle = "#201e1a";
      context.lineWidth = 8;
      const step = Math.sin(this.footPhase) * 6;
      context.beginPath();
      context.moveTo(-8, 40);
      context.lineTo(-10 + step, 56);
      context.moveTo(8, 40);
      context.lineTo(10 - step, 56);
      context.stroke();

      context.fillStyle = this.state === "ALERT" ? "#7d332b" : "#3d4441";
      context.strokeStyle = "#9b8051";
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(-15, 38);
      context.lineTo(-18, 10);
      context.lineTo(-9, 2);
      context.lineTo(9, 2);
      context.lineTo(18, 10);
      context.lineTo(15, 38);
      context.closePath();
      context.fill();
      context.stroke();

      context.fillStyle = this.state === "ALERT" ? "#ff684f" : "#79b9b3";
      context.beginPath();
      context.arc(-7, 14, 3, 0, Math.PI * 2);
      context.arc(7, 14, 3, 0, Math.PI * 2);
      context.fill();

      context.fillStyle = "#9a7b4a";
      context.fillRect(-22, 24, 44, 5);
      context.restore();

      if (this.state !== "PATROL") {
        context.fillStyle = this.state === "ALERT" ? "#c85a48" : "#c2a35f";
        context.font = "bold 9px Segoe UI";
        context.textAlign = "center";
        context.fillText(this.state, x, y - 12);
      }
    }

    isAlert() {
      return this.state === "ALERT";
    }
  }

  window.OrrerySentry = SentryAI;
})();
