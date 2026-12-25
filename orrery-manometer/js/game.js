(function () {
  "use strict";

  class GameWorld {
    constructor(canvas, ctx, audio) {
      this.canvas = canvas;
      this.ctx = ctx;
      this.level = 1;
      this.world = window.OrreryConfig.world;
      this.worldWidth = this.world.width;
      this.cameraX = 0;
      this.player = null;
      this.active = false;
      this.pressure = new window.OrreryPressureSystem();
      this.selectedTank = null;
      this.panelOpen = false;
      this.orrery = new window.OrreryMechanism();
      this.orreryOpen = false;
      this.stealth = new window.OrreryStealth();
      this.sentry = new window.OrrerySentry();
      this.hidingLocations = this.world.hidingLocations;
      this.levelConfig = window.OrreryLevels.getLevel(1);
      this.levelTime = 0;
      this.checkpointX = 150;
      this.levelFinished = false;
      this.gameOver = false;
      this.storage = new window.OrreryStorage();
      this.audio = audio;
      this.ui = new window.OrreryUI();

      this.collisionRects = this.world.tanks.map((tank) =>
        Object.assign({ name: tank.name, solidHeight: tank.solidHeight }, tank.collision)
      ).concat([
        Object.assign({
          name: "ORRERY",
          solidHeight: this.world.orrery.solidHeight
        }, this.world.orrery.collision)
      ]);

      this.bindMechanismControls();
    }

    start(level, { lives = 3, spawnAtCheckpoint = false } = {}) {
      this.level = level;
      this.levelConfig = window.OrreryLevels.getLevel(level);
      this.levelTime = 0;
      this.checkpointX = this.levelConfig.checkpoint;
      this.levelFinished = false;
      this.gameOver = false;
      this.active = true;
      this.ui.setLives(lives);
      this.pressure.reset(level);
      this.pressure.tanks[0].pressure = this.levelConfig.pressure.a;
      this.pressure.tanks[1].pressure = this.levelConfig.pressure.b;
      this.selectedTank = null;
      this.panelOpen = false;
      this.orreryOpen = false;
      this.orrery.reset();
      this.stealth.reset();
      this.sentry.reset(this.getFloorY(), this.levelConfig);
      document.getElementById("mechanismPanel").classList.remove("visible");
      document.getElementById("orreryPanel").classList.remove("visible");
      const floorY = this.getFloorY();
      this.player = new window.OrreryPlayer(
        spawnAtCheckpoint ? this.checkpointX : 150,
        floorY
      );
      this.cameraX = 0;
      this.interactionCooldown = 0;
    }

    restartFromCheckpoint() {
      if (this.ui.lives > 0) {
        this.start(this.level, { lives: this.ui.lives, spawnAtCheckpoint: true });
      } else {
        this.start(this.level);
      }
    }

    stop() {
      this.active = false;
      this.closeTankPanel();
      this.closeOrreryPanel();
    }

    bindMechanismControls() {
      document.getElementById("mechanismClose").addEventListener("click", () => this.closeTankPanel());
      document.getElementById("valveOpen").addEventListener("click", () => {
        this.pressure.setValve(true);
        this.audio.valve();
        this.stealth.makeNoise(this.player ? this.player.x : 310, 28);
        this.updateMechanismPanel();
      });
      document.getElementById("valveClose").addEventListener("click", () => {
        this.pressure.setValve(false);
        this.updateMechanismPanel();
      });
      document.getElementById("pressureRelease").addEventListener("click", () => {
        this.pressure.releasePressure();
        this.audio.release();
        this.stealth.makeNoise(this.player ? this.player.x : 310, 82);
        this.updateMechanismPanel();
      });
      document.getElementById("orreryClose").addEventListener("click", () => this.closeOrreryPanel());
      document.getElementById("armLeft").addEventListener("click", () => this.orrery.rotate(-8));
      document.getElementById("armRight").addEventListener("click", () => this.orrery.rotate(8));
      document.getElementById("armNext").addEventListener("click", () => this.orrery.selectNext(1));
    }

    openTankPanel(name) {
      this.selectedTank = this.pressure.tanks.find((tank) => tank.name === name) || this.pressure.tanks[0];
      this.panelOpen = true;
      document.getElementById("mechanismPanel").classList.add("visible");
      this.updateMechanismPanel();
      document.getElementById("hudObjective").textContent =
        name + " control // Valve " + (this.pressure.valve.open ? "OPEN" : "CLOSED");
    }

    closeTankPanel() {
      this.panelOpen = false;
      this.selectedTank = null;
      document.getElementById("mechanismPanel").classList.remove("visible");
    }

    openOrreryPanel() {
      this.orreryOpen = true;
      document.getElementById("orreryPanel").classList.add("visible");
      this.updateOrreryPanel();
    }

    closeOrreryPanel() {
      this.orreryOpen = false;
      document.getElementById("orreryPanel").classList.remove("visible");
    }

    triggerVictory() {
      if (this.levelFinished) return;
      this.levelFinished = true;
      this.active = false;
      this.audio.victory();
      const noiseScore = Math.max(0, 100 - Math.round(this.stealth.noise));
      const stability = this.pressure.valve.blowout ? 0 : 100;
      const stars = stability >= 95 && noiseScore >= 85 ? 3 : stability >= 75 ? 2 : 1;
      this.storage.completeLevel(this.level, stars);

      document.getElementById("resultStars").textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
      document.getElementById("pressureScore").textContent = stability;
      document.getElementById("noiseScore").textContent = noiseScore;
      const minutes = Math.floor(this.levelTime / 60);
      const seconds = Math.floor(this.levelTime % 60);
      document.getElementById("timeScore").textContent =
        String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
      document.getElementById("nextLevelButton").textContent =
        this.level < 5 ? "NEXT LEVEL" : "REPLAY FINAL";
      document.getElementById("victoryMenu").classList.add("active");
    }

    triggerGameOver(title, reason) {
      if (this.gameOver) return;
      this.gameOver = true;
      this.active = false;
      this.ui.setLives(this.ui.lives - 1);
      document.getElementById("gameOverRestart").textContent =
        this.ui.lives > 0 ? "RECOVER AT CHECKPOINT" : "RESTART LEVEL";
      this.audio.alert();
      document.getElementById("failureTitle").textContent = title;
      document.getElementById("failureReason").textContent = reason;
      document.getElementById("gameOverScreen").classList.add("active");
    }

    updateOrreryPanel() {
      const arm = this.orrery.arms.find((item) => item.selected);
      const aligned = this.orrery.isAligned(arm);
      const timing = this.orrery.getCountdown();
      document.getElementById("armName").textContent = arm.name;
      document.getElementById("armAngle").textContent = Math.round(arm.angle) + "°";
      document.getElementById("targetReadout").textContent = "TARGET " + arm.target + "°";
      document.getElementById("alignmentStatus").textContent =
        aligned ? "ALIGNED" : "OUT OF ALIGNMENT";
      document.getElementById("alignmentStatus").className = aligned ? "aligned" : "";
      document.getElementById("armPointer").style.transform =
        "rotate(" + arm.angle + "deg)";
      document.getElementById("rotationMode").textContent =
        this.levelConfig.retrograde ? timing.label + " ROTATION" : "CONTINUOUS ROTATION";
      document.getElementById("rotationMode").className =
        this.orrery.retrograde ? "retrograde" : "normal";
      document.getElementById("retrogradeCountdown").textContent =
        this.levelConfig.retrograde ? timing.seconds.toFixed(1) + "s" : "--";
      document.getElementById("timingStatus").textContent =
        !this.levelConfig.retrograde
          ? "TIMING WINDOW NOT REQUIRED"
          : this.orrery.alignmentWindow ? "ALIGNMENT WINDOW OPEN" : "ALIGNMENT WINDOW CLOSED";
      document.getElementById("timingStatus").className =
        this.orrery.alignmentWindow ? "open" : "";
      document.getElementById("timingFill").style.width =
        !this.levelConfig.retrograde ? "0%" : (this.orrery.alignmentWindow ? 100 : 38) + "%";
    }

    updateMechanismPanel() {
      if (!this.selectedTank) return;
      const tank = this.selectedTank;
      const connected = this.pressure.tanks.find((item) => item !== tank);
      const status = this.pressure.getStatus(tank);
      const percent = Math.max(0, Math.min(100, tank.pressure / tank.maximum * 100));
      const angle = -125 + percent * 2.5;

      document.getElementById("mechanismName").textContent = tank.name;
      document.getElementById("selectedPressure").textContent = tank.pressure.toFixed(1);
      document.getElementById("gaugeValue").textContent = Math.round(tank.pressure);
      document.getElementById("gaugeNeedle").style.transform = "rotate(" + angle + "deg)";
      this.ui.setPressureWarning(status);
      if ((status === "WARNING" || status === "CRITICAL") && this.lastPressureStatus !== status) {
        this.audio.warning();
      }
      this.lastPressureStatus = status;
      document.getElementById("connectedTank").textContent = connected.name;
      document.getElementById("safeLimit").textContent = tank.safe + " BAR";
      document.getElementById("valveStatus").textContent =
        this.pressure.valve.open ? "OPEN" : "CLOSED";

      const noCritical = status !== "CRITICAL";
      document.getElementById("valveOpen").disabled = !noCritical;
      document.getElementById("pressureRelease").disabled = !noCritical;
    }

    getFloorY() {
      return window.innerHeight * 0.74;
    }

    handlePointerInput(input, floorY) {
      if (!input.mouse.pressed) return;
      if (input.mouse.button === 2) {
        this.closeTankPanel();
        this.closeOrreryPanel();
        return;
      }
      if (input.mouse.button !== 0) return;

      const worldX = input.mouse.x + this.cameraX;
      const worldY = input.mouse.y;
      const tank = this.world.tanks.find((item) =>
        Math.abs(worldX - item.centerX) <= item.collision.width * 0.5 &&
        worldY >= floorY - 210 && worldY <= floorY
      );
      if (tank && Math.abs(this.player.x - tank.centerX) <= this.world.interactionDistance) {
        this.openTankPanel(tank.name);
        return;
      }

      const orrery = this.world.orrery;
      if (
        Math.abs(worldX - orrery.centerX) <= 80 &&
        worldY >= floorY - 150 && worldY <= floorY &&
        Math.abs(this.player.x - orrery.centerX) <= this.world.interactionDistance
      ) {
        this.openOrreryPanel();
        document.getElementById("hudObjective").textContent =
          "Align all planetary arms // A / D rotate";
      }
    }

    update(deltaTime, input) {
      if (!this.active || !this.player) return;
      this.levelTime += deltaTime;
      this.ui.setTimer(this.levelTime);
      this.interactionCooldown = Math.max(0, this.interactionCooldown - deltaTime);
      const floorY = this.getFloorY();
      this.handlePointerInput(input, floorY);

      const obstacles = this.collisionRects.map((rect) => ({
        x: rect.x,
        y: floorY - rect.solidHeight,
        width: rect.width,
        height: rect.solidHeight
      }));
      this.player.update(deltaTime, input, obstacles, !this.panelOpen && !this.orreryOpen);
      if (this.player.moving && this.levelConfig.sentry) {
        this.stealth.makeNoise(this.player.x, 12);
      }

      const hidden = this.stealth.update(deltaTime, this.player, this.hidingLocations);
      this.sentry.update(deltaTime, this.player, this.stealth, hidden);
      this.sentry.hearNoise(this.stealth.latestNoiseEvent, this.stealth);
      document.getElementById("noiseFill").style.width =
        this.stealth.noise + "%";
      document.getElementById("alertFill").style.width =
        this.sentry.state === "ALERT" ? "100%" : this.stealth.alert + "%";
      document.getElementById("sentryStatus").textContent =
        this.sentry.state === "PATROL" ? "PATROLLING" : this.sentry.state;

      if (this.sentry.isAlert()) {
        document.getElementById("hudObjective").textContent =
          "SENTRY ALERT // HIDDEN ENGINEER DISCOVERED";
        this.triggerGameOver("SENTRY DISCOVERY", "The mechanical sentry located the engineer.");
      }

      if (this.orreryOpen) {
        if (input.wasPressed("a", "A", "ArrowLeft")) {
          this.orrery.rotate(-8);
          this.audio.gear();
          this.stealth.makeNoise(this.player.x, 22);
        }
        if (input.wasPressed("d", "D", "ArrowRight")) {
          this.orrery.rotate(8);
          this.audio.gear();
          this.stealth.makeNoise(this.player.x, 22);
        }
        if (input.wasPressed("ArrowUp")) this.orrery.selectNext(-1);
        if (input.wasPressed("ArrowDown")) this.orrery.selectNext(1);
        this.orrery.update(deltaTime, this.levelConfig.retrograde);
        this.updateOrreryPanel();
      } else if (this.levelConfig.orrery) {
        this.orrery.update(deltaTime, this.levelConfig.retrograde);
      }

      let nearest = null;
      let nearestDistance = this.world.interactionDistance;
      this.collisionRects.forEach((rect) => {
        const rectCenter = rect.x + rect.width * 0.5;
        const distance = Math.abs(this.player.x - rectCenter);
        if (distance < nearestDistance) {
          nearest = rect;
          nearestDistance = distance;
        }
      });
      this.player.interactHint = nearest ? "[E] " + nearest.name : "";

      if (nearest && input.wasPressed("e") && this.interactionCooldown === 0) {
        this.interactionCooldown = 0.35;
        if (nearest.name === "TANK A" || nearest.name === "TANK B") {
          this.openTankPanel(nearest.name);
        } else if (nearest.name === "ORRERY") {
          this.openOrreryPanel();
          document.getElementById("hudObjective").textContent =
            "Align all planetary arms // A / D rotate";
        } else {
          document.getElementById("hudObjective").textContent =
            nearest.name + " console // Pressure control not required";
        }
      }

      if (input.wasPressed(" ") && this.player.hiding) {
        document.getElementById("hudObjective").textContent = "Hidden in cover";
      }

      const timingAllowed = !this.levelConfig.retrograde || this.orrery.alignmentWindow;
      this.pressure.update(deltaTime, timingAllowed);
      this.updateMechanismPanel();

      if (this.pressure.valve.blowout) {
        document.getElementById("hudObjective").textContent =
          "CRITICAL PRESSURE // TANK OVERLOAD";
        this.triggerGameOver("PRESSURE OVERLOAD", "The manometer network exceeded critical pressure.");
      }

      let pressureComplete =
        this.level === 2 ? true : this.pressure.completed;
      const orreryComplete = this.levelConfig.orrery ? this.orrery.completed : true;
      if (pressureComplete && orreryComplete && !this.levelFinished) {
        this.triggerVictory();
      }

      const targetCamera = this.player.x - window.innerWidth * 0.5;
      const maxCamera = Math.max(0, this.worldWidth - window.innerWidth);
      this.cameraX += (Math.max(0, Math.min(maxCamera, targetCamera)) - this.cameraX) * Math.min(1, deltaTime * 4);
    }

    render() {
      if (!this.active || !this.player) return;
      const ctx = this.ctx;
      const floorY = this.getFloorY();

      ctx.save();
      ctx.translate(-this.cameraX, 0);

      ctx.fillStyle = "rgba(73,67,49,.22)";
      for (let x = 70; x < this.worldWidth; x += 420) {
        ctx.fillRect(x, floorY - 150, 18, 150);
        ctx.beginPath();
        ctx.arc(x + 9, floorY - 150, 28, 0, Math.PI * 2);
        ctx.fill();
      }

      this.world.tanks.forEach((tank) => this.drawTank(tank.centerX, floorY, tank.id));
      this.drawOrreryObelisk(this.world.orrery.centerX, floorY);
      this.drawHidingLocations(floorY);

      ctx.restore();

      this.player.render(ctx, this.cameraX, floorY, performance.now());
      this.sentry.render(ctx, this.cameraX, floorY);
    }

    drawTank(centerX, floorY, label) {
      const ctx = this.ctx;
      const y = floorY - 210;
      const tank = this.pressure.tanks.find((item) => item.id === label);
      const percent = tank ? Math.max(0, Math.min(1, tank.pressure / tank.maximum)) : 0.5;
      const status = tank ? this.pressure.getStatus(tank) : "SAFE";
      ctx.save();
      ctx.strokeStyle = "#7d6b46";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(centerX + (label === "A" ? 80 : -80), y + 118);
      ctx.lineTo(1300 + (label === "A" ? -20 : 20), y + 118);
      ctx.stroke();

      if (this.pressure.valve.open) {
        ctx.strokeStyle = "rgba(103,201,214,.85)";
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.moveTo(centerX + (label === "A" ? 80 : -80), y + 118);
        ctx.lineTo(1300 + (label === "A" ? -20 : 20), y + 118);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.strokeStyle = "#78643e";
      ctx.fillStyle = "#262927";
      ctx.lineWidth = 4;
      ctx.fillRect(centerX - 80, y + 38, 160, 172);
      ctx.strokeRect(centerX - 80, y + 38, 160, 172);

      ctx.fillStyle = "#76603d";
      ctx.beginPath();
      ctx.ellipse(centerX, y + 38, 80, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      const liquid = ctx.createLinearGradient(0, y + 105, 0, y + 200);
      liquid.addColorStop(0, status === "CRITICAL" ? "#8c3e32" : status === "WARNING" ? "#8f7740" : "#3d696b");
      liquid.addColorStop(1, status === "CRITICAL" ? "#3d1714" : "#172d30");
      ctx.fillStyle = liquid;
      ctx.fillRect(centerX - 72, y + 200 - 95 * percent, 144, 95 * percent);
      ctx.strokeStyle = "#69adb0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(centerX - 72, y + 105);
      ctx.lineTo(centerX + 72, y + 105);
      ctx.stroke();

      ctx.fillStyle = "#b69a61";
      ctx.fillRect(centerX - 22, y + 12, 44, 28);
      ctx.fillStyle = "#101414";
      ctx.fillRect(centerX - 12, y + 18, 24, 16);

      ctx.fillStyle = "#d1bd81";
      ctx.font = "12px Georgia";
      ctx.textAlign = "center";
      ctx.fillText("TANK " + label, centerX, y + 88);
      ctx.restore();
    }

    drawOrreryObelisk(centerX, floorY) {
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(centerX, floorY - 150);

      ctx.fillStyle = "#1a1d1c";
      ctx.strokeStyle = "#77633f";
      ctx.lineWidth = 4;
      ctx.fillRect(-60, 18, 120, 132);
      ctx.strokeRect(-60, 18, 120, 132);

      ctx.translate(0, 18);
      ctx.rotate(this.orrery.sunAngle * Math.PI / 180);
      ctx.strokeStyle = "#a58a52";
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(0, 0, 74 - i * 14, 42 - i * 8, i * 0.55, 0, Math.PI * 2);
        ctx.stroke();
      }

      this.orrery.arms.forEach((arm, index) => {
        ctx.save();
        ctx.rotate(arm.angle * Math.PI / 180);
        ctx.strokeStyle = this.orrery.isAligned(arm) ? "#78c4b5" : "#a58a52";
        ctx.fillStyle = index === 0 ? "#d0b264" : index === 1 ? "#9caeb1" : "#8d5f45";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(82 - index * 8, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(82 - index * 8, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      const sun = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
      sun.addColorStop(0, "#fff1a4");
      sun.addColorStop(.55, "#c69a47");
      sun.addColorStop(1, "#604826");
      ctx.fillStyle = sun;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawHidingLocations(floorY) {
      const ctx = this.ctx;
      this.hidingLocations.forEach((x) => {
        ctx.fillStyle = "#171a1a";
        ctx.strokeStyle = "#625137";
        ctx.lineWidth = 3;
        ctx.fillRect(x - 45, floorY - 42, 90, 42);
        ctx.strokeRect(x - 45, floorY - 42, 90, 42);
        ctx.fillStyle = "#0b0d0d";
        ctx.fillRect(x - 33, floorY - 30, 66, 30);
      });
    }
  }

  window.OrreryGame = GameWorld;
})();
