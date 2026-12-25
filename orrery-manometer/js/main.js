(function () {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const screens = [...document.querySelectorAll(".screen")];
  const hud = document.getElementById("hud");

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let state = "menu";
  let lastTime = performance.now();
  let ambiencePhase = 0;
  let steamParticles = [];
  const input = new window.OrreryInput();
  const audio = new window.OrreryAudio();
  const gameWorld = new window.OrreryGame(canvas, ctx, audio);
  const settings = gameWorld.storage.loadSettings();
  let quality = settings.quality;

  document.getElementById("volume").value = String(Math.round(settings.volume * 100));
  document.getElementById("sensitivity").value = String(Math.round(settings.sensitivity * 100));
  document.getElementById("mute").checked = settings.muted;
  document.getElementById("quality").value = settings.quality;
  audio.setVolume(settings.volume);
  audio.setMuted(settings.muted);
  gameWorld.player.setSensitivity(settings.sensitivity);

  const levels = [
    { name: "THE BRASS ENTRANCE", locked: false },
    { name: "PLANETARY ALIGNMENT", locked: true },
    { name: "RETROGRADE CHAMBER", locked: true },
    { name: "THE CENTRAL WALKWAY", locked: true },
    { name: "THE GRAND ORRERY", locked: true }
  ];

  function resize() {
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * pixelRatio);
    canvas.height = Math.floor(height * pixelRatio);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  function roundedRect(context, x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function drawBackground(time) {
    ambiencePhase += 0.002;
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#090d11");
    gradient.addColorStop(0.62, "#141719");
    gradient.addColorStop(1, "#080a0b");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    const cx = width * 0.5;
    const floorY = height * 0.74;

    ctx.save();
    ctx.globalAlpha = 0.22;
    for (let i = -2; i < 15; i++) {
      const x = i * 140 - ((time * 0.003) % 140);
      ctx.fillStyle = i % 2 ? "#25282a" : "#1c2021";
      ctx.fillRect(x, floorY - 130, 118, 130);
      ctx.fillStyle = "#090b0c";
      ctx.fillRect(x + 12, floorY - 118, 94, 118);
    }
    ctx.restore();

    ctx.fillStyle = "#111416";
    ctx.fillRect(0, floorY, width, height - floorY);
    ctx.fillStyle = "#1b1e1d";
    for (let y = floorY; y < height; y += 46) ctx.fillRect(0, y, width, 2);
    for (let x = 0; x < width; x += 84) {
      ctx.fillStyle = "rgba(191,155,84,.08)";
      ctx.fillRect(x, floorY, 2, height - floorY);
    }

    drawSideMachinery(cx);
    drawCentralOrrery(cx, floorY);
  }

  function drawSideMachinery(cx) {
    ctx.save();
    const tankY = height * 0.28;
    [-1, 1].forEach((side) => {
      const tx = cx + side * Math.min(width * 0.34, 430);
      const glow = ctx.createRadialGradient(tx, tankY + 80, 10, tx, tankY + 80, 120);
      glow.addColorStop(0, "rgba(91,166,169,.12)");
      glow.addColorStop(1, "rgba(91,166,169,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(tx - 130, tankY - 40, 260, 260);

      ctx.strokeStyle = "#5d5038";
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(tx - 150 * side, tankY + 100);
      ctx.lineTo(tx - 150 * side, tankY + 40);
      ctx.lineTo(tx - 70 * side, tankY + 40);
      ctx.stroke();

      ctx.fillStyle = "#6f5737";
      ctx.beginPath();
      ctx.ellipse(tx, tankY + 42, 88, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2e2d27";
      ctx.fillRect(tx - 88, tankY + 42, 176, 150);
      ctx.beginPath();
      ctx.ellipse(tx, tankY + 192, 88, 18, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#9d7d49";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(tx, tankY + 42, 88, 18, 0, 0, Math.PI * 2);
      ctx.moveTo(tx - 88, tankY + 42);
      ctx.lineTo(tx - 88, tankY + 192);
      ctx.moveTo(tx + 88, tankY + 42);
      ctx.lineTo(tx + 88, tankY + 192);
      ctx.stroke();

      const fill = ctx.createLinearGradient(0, tankY + 70, 0, tankY + 190);
      fill.addColorStop(0, "#35575a");
      fill.addColorStop(1, "#172d30");
      ctx.fillStyle = fill;
      ctx.globalAlpha = 0.75;
      ctx.fillRect(tx - 82, tankY + 108, 164, 78);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#1d2222";
      ctx.fillRect(tx - 13, tankY + 24, 26, 50);
      ctx.fillStyle = "#9a7a43";
      ctx.fillRect(tx - 16, tankY + 16, 32, 10);
    });
    ctx.restore();
  }

  function drawCentralOrrery(cx, floorY) {
    const cy = floorY - Math.min(height * 0.12, 105);
    const radius = Math.min(width * 0.09, 120);

    ctx.save();
    ctx.translate(cx, cy);

    ctx.globalAlpha = 0.22;
    ctx.fillStyle = "#b18a4e";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = "#74613e";
    ctx.lineWidth = 5;
    [1, 1.22, 1.48].forEach((scale, i) => {
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * scale, radius * scale * 0.55, ambiencePhase * (i % 2 ? -1 : 1), 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.rotate(ambiencePhase);
    ctx.fillStyle = "#3a3427";
    ctx.strokeStyle = "#b19356";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = i % 2 ? "#82643d" : "#b3975d";
      ctx.fillRect(radius * 0.38, -4, radius * 0.58, 8);
    }

    const sun = ctx.createRadialGradient(0, 0, 4, 0, 0, radius * 0.28);
    sun.addColorStop(0, "#fff1a4");
    sun.addColorStop(0.45, "#c99743");
    sun.addColorStop(1, "#5d4628");
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#090b0c";
    ctx.fillRect(cx - radius * 0.18, cy + radius * 0.38, radius * 0.36, floorY - cy);
  }

  function drawAtmosphericDetails(time) {
    ctx.save();
    ctx.globalAlpha = 0.32;
    for (let i = 0; i < 14; i++) {
      const x = (i * 137 + time * 0.012) % (width + 100) - 50;
      const y = (i * 71 + Math.sin(time * 0.0002 + i) * 18) % height;
      ctx.fillStyle = i % 3 ? "#b79c64" : "#79a6a5";
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.restore();

    ctx.fillStyle = "rgba(0,0,0,.22)";
    ctx.fillRect(0, 0, width, height);

    const vignette = ctx.createRadialGradient(width / 2, height / 2, height * 0.18, width / 2, height / 2, height * 0.72);
    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(1, "rgba(0,0,0,.78)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
  }

  function updateSteam(delta) {
    if (quality === "low") return;
    const limit = quality === "high" ? 28 : 16;
    if (steamParticles.length < limit && Math.random() < delta * 3.5) {
      steamParticles.push({
        x: width * (0.24 + Math.random() * 0.52),
        y: height * 0.55,
        radius: 3 + Math.random() * 5,
        speed: 8 + Math.random() * 14,
        life: 1
      });
    }
    steamParticles.forEach((particle) => {
      particle.y -= particle.speed * delta;
      particle.x += Math.sin(particle.y * 0.03) * delta * 4;
      particle.life -= delta * 0.18;
    });
    steamParticles = steamParticles.filter((particle) => particle.life > 0);
  }

  function drawSteam() {
    ctx.save();
    steamParticles.forEach((particle) => {
      ctx.globalAlpha = Math.max(0, particle.life) * 0.12;
      ctx.fillStyle = "#b8c1b8";
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.radius * (1.5 - particle.life * 0.35), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function render(time) {
    drawBackground(time);
    drawAtmosphericDetails(time);
    drawSteam();
  }

  function loop(time) {
    const delta = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;
    updateSteam(delta);
    render(time);
    if (state === "game") {
      gameWorld.update(delta, input);
      gameWorld.render();
    }
    input.endFrame();
    window.requestAnimationFrame(loop);
  }

  function showScreen(id) {
    screens.forEach((screen) => screen.classList.remove("active"));
    const target = document.getElementById(id);
    if (target) target.classList.add("active");
  }

  function buildLevelGrid() {
    const grid = document.getElementById("levelGrid");
    const progress = gameWorld.storage.load();
    grid.innerHTML = "";
    levels.forEach((level, index) => {
      const button = document.createElement("button");
      const locked = index + 1 > progress.unlocked;
      button.className = "level-card" + (locked ? " locked" : "");
      button.disabled = locked;
      button.innerHTML =
        "<span class=\"number\">" + String(index + 1).padStart(2, "0") + "</span>" +
        "<span class=\"name\">" + level.name + "</span>" +
        "<span class=\"stars\">" + "★".repeat(progress.scores[index] || 0) + "</span>";
      button.addEventListener("click", () => startLevel(index + 1));
      grid.appendChild(button);
    });
  }

  function startLevel(number) {
    state = "game";
    showScreen("");
    hud.classList.add("visible");
    syncTouchControls();
    gameWorld.start(number);
    document.getElementById("hudLevel").textContent = String(number).padStart(2, "0");
    document.getElementById("hudObjective").textContent =
      window.OrreryLevels.getLevel(number).objective;
  }

  document.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.action;
      if (action === "play") startLevel(1);
      if (action === "levels") { buildLevelGrid(); showScreen("levelMenu"); }
      if (action === "how") showScreen("howMenu");
      if (action === "settings") showScreen("settingsMenu");
      if (action === "credits") showScreen("creditsMenu");
      if (action === "back") showScreen("mainMenu");
    });
  });

  document.getElementById("pauseButton").addEventListener("click", () => {
    state = "paused";
    syncTouchControls();
    showScreen("pauseMenu");
  });
  document.getElementById("resumeButton").addEventListener("click", () => {
    state = "game";
    syncTouchControls();
    showScreen("");
  });
  document.getElementById("restartButton").addEventListener("click", () => {
    const level = gameWorld.level;
    showScreen("");
    gameWorld.start(level);
    state = "game";
    syncTouchControls();
  });
  document.getElementById("pauseMenuButton").addEventListener("click", () => {
    state = "menu";
    gameWorld.stop();
    hud.classList.remove("visible");
    syncTouchControls();
    showScreen("mainMenu");
  });
  document.getElementById("victoryMenuButton").addEventListener("click", () => {
    state = "menu";
    gameWorld.stop();
    hud.classList.remove("visible");
    syncTouchControls();
    showScreen("mainMenu");
  });
  document.getElementById("gameOverScreen").addEventListener("click", (event) => {
    if (!event.target || event.target.id !== "gameOverMenu") return;
    state = "menu";
    gameWorld.stop();
    hud.classList.remove("visible");
    syncTouchControls();
    showScreen("mainMenu");
  });
  document.getElementById("gameOverRestart").addEventListener("click", () => {
    showScreen("");
    gameWorld.restartFromCheckpoint();
    state = "game";
    syncTouchControls();
  });
  document.getElementById("nextLevelButton").addEventListener("click", () => {
    const next = gameWorld.level < 5 ? gameWorld.level + 1 : 1;
    startLevel(next);
  });
  document.getElementById("resetProgress").addEventListener("click", () => {
    new window.OrreryStorage().reset();
    alert("Progress reset.");
  });
  document.getElementById("volume").addEventListener("input", (event) => {
    settings.volume = Number(event.target.value) / 100;
    audio.setVolume(settings.volume);
  });
  document.getElementById("volume").addEventListener("change", () => {
    gameWorld.storage.saveSettings(settings);
  });
  document.getElementById("sensitivity").addEventListener("input", (event) => {
    settings.sensitivity = Number(event.target.value) / 100;
    gameWorld.player.setSensitivity(settings.sensitivity);
  });
  document.getElementById("sensitivity").addEventListener("change", () => {
    gameWorld.storage.saveSettings(settings);
  });
  document.getElementById("mute").addEventListener("change", (event) => {
    settings.muted = event.target.checked;
    audio.setMuted(settings.muted);
    gameWorld.storage.saveSettings(settings);
  });
  document.getElementById("quality").addEventListener("change", (event) => {
    quality = event.target.value;
    settings.quality = quality;
    gameWorld.storage.saveSettings(settings);
  });

  const touchControls = document.getElementById("touchControls");
  const isTouchDevice = () => "ontouchstart" in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 900;

  function syncTouchControls() {
    if (!touchControls) return;
    const active = state === "game" && hud.classList.contains("visible") && isTouchDevice();
    touchControls.classList.toggle("visible", active);
  }

  document.querySelectorAll(".touch-btn[data-key]").forEach((button) => {
    const key = button.getAttribute("data-key");
    const press = (event) => {
      event.preventDefault();
      button.classList.add("active");
      input.setVirtualKey(key, true);
    };
    const release = (event) => {
      event.preventDefault();
      button.classList.remove("active");
      input.setVirtualKey(key, false);
    };
    button.addEventListener("touchstart", press, { passive: false });
    button.addEventListener("touchend", release, { passive: false });
    button.addEventListener("touchcancel", release, { passive: false });
    button.addEventListener("mousedown", press);
    button.addEventListener("mouseup", release);
    button.addEventListener("mouseleave", () => {
      button.classList.remove("active");
      input.setVirtualKey(key, false);
    });
  });

  window.addEventListener("resize", () => {
    resize();
    syncTouchControls();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (state === "paused") {
        state = "game";
        showScreen("");
        syncTouchControls();
        return;
      }
      if (state === "game") {
        if (gameWorld.panelOpen) {
          gameWorld.closeTankPanel();
          return;
        }
        if (gameWorld.orreryOpen) {
          gameWorld.closeOrreryPanel();
          return;
        }
        state = "paused";
        showScreen("pauseMenu");
        syncTouchControls();
      }
    }
  });

  function updateClock() {
    const now = new Date();
    document.getElementById("clock").textContent =
      String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
  }

  resize();
  updateClock();
  setInterval(updateClock, 30000);
  window.requestAnimationFrame(loop);
})();
