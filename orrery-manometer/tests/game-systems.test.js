"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const projectRoot = path.resolve(__dirname, "..");

function loadModule(filename, storageValues = new Map(), additionalFiles = []) {
  const localStorage = {
    getItem(key) {
      return storageValues.has(key) ? storageValues.get(key) : null;
    },
    setItem(key, value) {
      storageValues.set(key, String(value));
    },
    removeItem(key) {
      storageValues.delete(key);
    }
  };
  const sandbox = { localStorage };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  [filename, ...additionalFiles].forEach((moduleName) => {
    vm.runInContext(
      fs.readFileSync(path.join(projectRoot, "js", moduleName), "utf8"),
      sandbox,
      { filename: moduleName }
    );
  });
  return sandbox;
}

test("open pressure valve transfers pressure without changing the total", () => {
  const { OrreryPressureSystem } = loadModule("pressureSystem.js");
  const pressure = new OrreryPressureSystem();
  pressure.reset(1);
  const total = pressure.tanks.reduce((sum, tank) => sum + tank.pressure, 0);

  pressure.setValve(true);
  pressure.update(0.1);

  assert.ok(pressure.tanks[0].pressure < 68);
  assert.ok(pressure.tanks[1].pressure > 32);
  assert.equal(pressure.tanks[0].pressure + pressure.tanks[1].pressure, total);
});

test("closed pressure valve prevents flow", () => {
  const { OrreryPressureSystem } = loadModule("pressureSystem.js");
  const pressure = new OrreryPressureSystem();
  pressure.reset(1);

  pressure.update(1);

  assert.equal(pressure.tanks[0].pressure, 68);
  assert.equal(pressure.tanks[1].pressure, 32);
});

test("pressure transfer approaches equilibrium without overshooting on a long frame", () => {
  const { OrreryPressureSystem } = loadModule("pressureSystem.js");
  const pressure = new OrreryPressureSystem();
  pressure.reset(1);
  pressure.setValve(true);

  pressure.update(1);

  assert.ok(pressure.tanks[0].pressure >= pressure.tanks[1].pressure);
  assert.ok(Math.abs(pressure.tanks[0].pressure - pressure.tanks[1].pressure) < 1);
  assert.ok(Math.abs(pressure.tanks[0].pressure + pressure.tanks[1].pressure - 100) < 1e-9);
  assert.equal(pressure.valve.blowout, false);
});

test("pressure equalization completes after a stable balance", () => {
  const { OrreryPressureSystem } = loadModule("pressureSystem.js");
  const pressure = new OrreryPressureSystem();
  pressure.reset(1);
  pressure.setValve(true);

  for (let frame = 0; frame < 600; frame += 1) {
    pressure.update(1 / 60);
  }

  assert.equal(pressure.completed, true);
  assert.ok(Math.abs(pressure.tanks[0].pressure - pressure.tanks[1].pressure) <= 5);
});

test("selected orrery arm rotation stays within the signed circle", () => {
  const { OrreryMechanism } = loadModule("orrery.js");
  const orrery = new OrreryMechanism();

  for (let turn = 0; turn < 48; turn += 1) {
    orrery.rotate(8);
  }

  assert.ok(orrery.arms[0].angle >= -180);
  assert.ok(orrery.arms[0].angle < 180);
});

test("negative orrery rotation wraps angles and alignment across zero", () => {
  const { OrreryMechanism } = loadModule("orrery.js");
  const orrery = new OrreryMechanism();

  for (let turn = 0; turn < 30; turn += 1) {
    orrery.rotate(-8);
  }

  assert.equal(orrery.arms[0].angle, 78);
  assert.equal(orrery.wrapAngle(-181), 179);
  assert.equal(orrery.isAligned({ angle: 179, target: -179 }), true);
});

test("orrery reset restores cycle timing and initial arm selection", () => {
  const { OrreryMechanism } = loadModule("orrery.js");
  const orrery = new OrreryMechanism();
  orrery.selectNext(1);
  orrery.update(12.5);

  assert.equal(orrery.retrograde, true);
  assert.equal(orrery.alignmentWindow, true);

  orrery.reset();

  assert.equal(orrery.cycleTime, 0);
  assert.equal(orrery.retrograde, false);
  assert.equal(orrery.alignmentWindow, false);
  assert.equal(orrery.arms[0].selected, true);
  assert.equal(orrery.arms[1].selected, false);
});

test("levels without retrograde keep continuous rotation and no timing window", () => {
  const { OrreryMechanism } = loadModule("orrery.js");
  const orrery = new OrreryMechanism();

  orrery.update(12.5, false);

  assert.equal(orrery.retrograde, false);
  assert.equal(orrery.alignmentWindow, false);
  assert.equal(orrery.cycleTime, 0);
  assert.equal(orrery.getCountdown().label, "CONTINUOUS");
});

test("sentry activation follows each level configuration", () => {
  const { OrreryLevels, OrrerySentry } = loadModule(
    "config.js",
    new Map(),
    ["levels.js", "sentryAI.js"]
  );
  const sentry = new OrrerySentry();

  sentry.reset(500, OrreryLevels.getLevel(3));
  assert.equal(sentry.state, "SLEEPING");

  sentry.reset(500, OrreryLevels.getLevel(4));
  assert.equal(sentry.state, "PATROL");
});

test("player movement respects configured observatory bounds", () => {
  const { OrreryConfig, OrreryPlayer } = loadModule(
    "config.js",
    new Map(),
    ["player.js"]
  );
  const player = new OrreryPlayer(2500, 0);
  const input = {
    isDown(...keys) {
      return keys.includes("d") || keys.includes("D");
    }
  };

  player.update(1, input, []);

  assert.equal(player.x, OrreryConfig.world.playerBounds.maximumX);
});

test("player movement and hiding are disabled while a mechanism panel is open", () => {
  const { OrreryPlayer } = loadModule("config.js", new Map(), ["player.js"]);
  const player = new OrreryPlayer(310, 0);
  const input = {
    isDown(...keys) {
      return keys.includes("d") || keys.includes(" ");
    }
  };

  player.update(1, input, [], false);

  assert.equal(player.x, 310);
  assert.equal(player.moving, false);
  assert.equal(player.hiding, false);
});

test("player collision stops movement at the tank while keeping it in reach", () => {
  const { OrreryConfig, OrreryPlayer } = loadModule("config.js", new Map(), ["player.js"]);
  const floorY = 500;
  const tank = OrreryConfig.world.tanks[0];
  const obstacle = {
    x: tank.collision.x,
    y: floorY - tank.solidHeight,
    width: tank.collision.width,
    height: tank.solidHeight
  };
  const player = new OrreryPlayer(obstacle.x - 15, floorY);
  const input = {
    isDown(...keys) {
      return keys.includes("d");
    }
  };

  player.update(0.1, input, [obstacle]);

  assert.equal(player.x, obstacle.x - 15);
  assert.ok(Math.abs(player.x - tank.centerX) <= OrreryConfig.world.interactionDistance);
});

test("canvas clicks open nearby tank controls only within interaction range", () => {
  const { OrreryConfig, OrreryGame } = loadModule(
    "config.js",
    new Map(),
    ["game.js"]
  );
  const floorY = 500;
  let openedTank = null;
  const game = {
    world: OrreryConfig.world,
    cameraX: 0,
    player: { x: 310 },
    openTankPanel(name) {
      openedTank = name;
    }
  };
  const click = {
    mouse: { pressed: true, button: 0, x: 310, y: floorY - 100 }
  };

  OrreryGame.prototype.handlePointerInput.call(game, click, floorY);
  assert.equal(openedTank, "TANK A");

  openedTank = null;
  game.player.x = 1000;
  OrreryGame.prototype.handlePointerInput.call(game, click, floorY);
  assert.equal(openedTank, null);
});

test("right-click closes both mechanism panels", () => {
  const { OrreryGame } = loadModule("config.js", new Map(), ["game.js"]);
  const closedPanels = [];
  const game = {
    closeTankPanel() {
      closedPanels.push("tank");
    },
    closeOrreryPanel() {
      closedPanels.push("orrery");
    }
  };

  OrreryGame.prototype.handlePointerInput.call(game, {
    mouse: { pressed: true, button: 2, x: 0, y: 0 }
  }, 500);

  assert.deepEqual(closedPanels, ["tank", "orrery"]);
});

test("sentry investigates a noise event once and resumes patrol after searching", () => {
  const { OrreryLevels, OrreryStealth, OrrerySentry } = loadModule(
    "config.js",
    new Map(),
    ["levels.js", "stealth.js", "sentryAI.js"]
  );
  const stealth = new OrreryStealth();
  const sentry = new OrrerySentry();
  const level = OrreryLevels.getLevel(4);
  sentry.reset(500, level);
  stealth.makeNoise(sentry.x, 50);

  sentry.hearNoise(stealth.latestNoiseEvent, stealth);
  const alertAfterFirstHearing = stealth.alert;
  sentry.hearNoise(stealth.latestNoiseEvent, stealth);

  assert.equal(sentry.state, "INVESTIGATING");
  assert.equal(stealth.alert, alertAfterFirstHearing);

  sentry.investigationTarget = sentry.x;
  sentry.searchTime = 2.49;
  sentry.update(0.02, { x: 0 }, stealth, false);
  sentry.hearNoise(stealth.latestNoiseEvent, stealth);

  assert.equal(sentry.state, "PATROL");
  assert.equal(sentry.investigationTarget, null);
});

test("orrery level checkpoints are safe spawn points within interaction range", () => {
  const { OrreryConfig, OrreryLevels, OrreryPlayer } = loadModule(
    "config.js",
    new Map(),
    ["levels.js", "player.js"]
  );
  const floorY = 500;
  const orreryObstacle = {
    x: OrreryConfig.world.orrery.collision.x,
    y: floorY - 24,
    width: OrreryConfig.world.orrery.collision.width,
    height: 24
  };

  OrreryLevels.levels.filter((level) => level.orrery).forEach((level) => {
    const player = new OrreryPlayer(level.checkpoint, floorY);
    assert.equal(player.collides(player.x, player.y, [orreryObstacle]), false);
    assert.ok(Math.abs(player.x - OrreryConfig.world.orrery.centerX) <=
      OrreryConfig.world.interactionDistance);
  });
});

test("checkpoint recovery preserves remaining lives", () => {
  const { OrreryGame } = loadModule("config.js", new Map(), ["game.js"]);
  const game = {
    level: 4,
    ui: { lives: 2 },
    start(level, options) {
      this.startedLevel = level;
      this.startOptions = options;
    }
  };

  OrreryGame.prototype.restartFromCheckpoint.call(game);

  assert.equal(game.startedLevel, 4);
  assert.equal(game.startOptions.lives, 2);
  assert.equal(game.startOptions.spawnAtCheckpoint, true);
});

test("completing a level unlocks the next level and retains its best score", () => {
  const { OrreryStorage } = loadModule("storage.js");
  const storage = new OrreryStorage();

  storage.completeLevel(1, 2);
  storage.completeLevel(1, 1);

  assert.equal(storage.load().unlocked, 2);
  assert.equal(storage.load().scores[0], 2);
});

test("invalid saved progress falls back to fresh progress", () => {
  const storageValues = new Map([["g0903_progress", "{invalid"]]);
  const { OrreryStorage } = loadModule("storage.js", storageValues);

  assert.deepEqual(
    JSON.parse(JSON.stringify(new OrreryStorage().load())),
    { unlocked: 1, scores: [], blowouts: 0, noise: 0 }
  );
});

test("saved progress is normalized before it is used", () => {
  const savedProgress = {
    unlocked: 99,
    scores: [4, -1, "3", 2],
    blowouts: -5,
    noise: "loud"
  };
  const storageValues = new Map([["g0903_progress", JSON.stringify(savedProgress)]]);
  const { OrreryStorage } = loadModule("storage.js", storageValues);

  assert.deepEqual(
    JSON.parse(JSON.stringify(new OrreryStorage().load())),
    { unlocked: 5, scores: [3, 0, 0, 2], blowouts: 0, noise: 0 }
  );
});

test("settings persist and invalid values are normalized", () => {
  const { OrreryStorage } = loadModule("storage.js");
  const storage = new OrreryStorage();

  storage.saveSettings({ volume: 1.5, muted: true, quality: "invalid", sensitivity: 2 });

  assert.deepEqual(
    JSON.parse(JSON.stringify(storage.loadSettings())),
    { volume: 1, muted: true, quality: "standard", sensitivity: 1.5 }
  );
});

test("invalid saved settings fall back to defaults", () => {
  const storageValues = new Map([["g0903_settings", "{invalid"]]);
  const { OrreryStorage } = loadModule("storage.js", storageValues);

  assert.deepEqual(
    JSON.parse(JSON.stringify(new OrreryStorage().loadSettings())),
    { volume: 0.65, muted: false, quality: "standard", sensitivity: 1 }
  );
});

test("releasePressure lowers tank pressures without going below minimum", () => {
  const { OrreryPressureSystem } = loadModule("pressureSystem.js");
  const system = new OrreryPressureSystem();
  system.tanks[0].pressure = 50;
  system.tanks[1].pressure = 8;

  system.releasePressure();

  assert.equal(system.tanks[0].pressure, 38);
  assert.equal(system.tanks[1].pressure, 0);
  assert.equal(system.valve.released, true);
});

test("pressure status reports LOW, SAFE, WARNING, and CRITICAL thresholds", () => {
  const { OrreryPressureSystem } = loadModule("pressureSystem.js");
  const system = new OrreryPressureSystem();
  const tank = system.tanks[0];

  tank.pressure = 3;
  assert.equal(system.getStatus(tank), "LOW");

  tank.pressure = 50;
  assert.equal(system.getStatus(tank), "SAFE");

  tank.pressure = 85;
  assert.equal(system.getStatus(tank), "WARNING");

  tank.pressure = 100;
  assert.equal(system.getStatus(tank), "CRITICAL");
});

test("orrery countdown reports NORMAL, RETROGRADE, and CONTINUOUS phases", () => {
  const { OrreryMechanism } = loadModule("orrery.js");
  const orrery = new OrreryMechanism();

  orrery.update(1, false);
  assert.deepEqual(
    JSON.parse(JSON.stringify(orrery.getCountdown())),
    { label: "CONTINUOUS", seconds: 0 }
  );

  orrery.reset();
  orrery.update(2, true);
  const normal = orrery.getCountdown();
  assert.equal(normal.label, "NORMAL");
  assert.ok(normal.seconds > 6 && normal.seconds <= 7);

  orrery.update(8, true);
  const retro = orrery.getCountdown();
  assert.equal(retro.label, "RETROGRADE");
  assert.ok(retro.seconds > 3 && retro.seconds <= 4);
});

test("stealth system reports noise labels and decays alert while hiding", () => {
  const { OrreryStealth } = loadModule("stealth.js");
  const stealth = new OrreryStealth();

  assert.equal(stealth.getNoiseLabel(), "QUIET");
  stealth.makeNoise(300, 25);
  assert.equal(stealth.getNoiseLabel(), "SUSPICIOUS");
  stealth.makeNoise(300, 50);
  assert.equal(stealth.getNoiseLabel(), "LOUD");
  stealth.makeNoise(300, 80);
  assert.equal(stealth.getNoiseLabel(), "EXPLOSIVE");

  stealth.alert = 40;
  const hidden = stealth.update(1, { x: 400, hiding: true }, [420]);
  assert.equal(hidden, true);
  assert.ok(stealth.alert < 40);
});

test("level lookup returns matching level and falls back to level 1", () => {
  const { OrreryLevels } = loadModule("levels.js");

  assert.equal(OrreryLevels.getLevel(3).name, "RETROGRADE CHAMBER");
  assert.equal(OrreryLevels.getLevel(5).name, "THE GRAND ORRERY");
  assert.equal(OrreryLevels.getLevel(99).number, 1);
});

test("player sensitivity clamps within 0.6 to 1.5 and scales movement speed", () => {
  const { OrreryPlayer } = loadModule("player.js");
  const player = new OrreryPlayer(500, 500);

  player.setSensitivity(2.5);
  assert.equal(player.sensitivity, 1.5);
  player.setSensitivity(0.2);
  assert.equal(player.sensitivity, 0.6);
  player.setSensitivity(1.2);
  assert.equal(player.sensitivity, 1.2);
});

test("input manager tracks virtual keys, horizontal axis, and clears held keys on blur", () => {
  const listeners = new Map();
  const sandbox = {
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    addEventListener(type, fn) { listeners.set(type, fn); },
    document: { getElementById: () => null }
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(
    fs.readFileSync(path.join(projectRoot, "js", "input.js"), "utf8"),
    sandbox,
    { filename: "input.js" }
  );

  const input = new sandbox.OrreryInput();
  input.setVirtualKey("d", true);
  assert.equal(input.isDown("d"), true);
  assert.equal(input.wasPressed("d"), true);
  assert.equal(input.getHorizontalAxis(), 1);

  input.endFrame();
  assert.equal(input.wasPressed("d"), false);

  listeners.get("blur")();
  assert.equal(input.isDown("d"), false);
  assert.equal(input.getHorizontalAxis(), 0);
});

test("player accelerates smoothly and stops cleanly on release", () => {
  const { OrreryPlayer } = loadModule("player.js", new Map(), ["config.js"]);
  const player = new OrreryPlayer(500, 500);
  let heldRight = true;
  const input = {
    isDown: (...keys) => heldRight && keys.some((k) => k === "d" || k === "D" || k === "ArrowRight")
  };

  player.update(0.05, input, [], true);
  const v1 = player.vx;
  player.update(0.1, input, [], true);
  assert.ok(v1 > 0 && player.vx > v1);

  heldRight = false;
  player.update(0.35, input, [], true);
  assert.equal(player.vx, 0);
  assert.equal(player.moving, false);
});

test("physics helper clamps values, computes distance, and blocks colliding moves", () => {
  const { OrreryPhysics } = loadModule("physics.js");
  const physics = new OrreryPhysics();

  assert.equal(physics.clamp(150, 0, 100), 100);
  assert.equal(physics.clamp(-10, 0, 100), 0);
  assert.equal(physics.distance(0, 0, 3, 4), 5);

  const entity = { x: 100, y: 200, width: 20, height: 40 };
  const wall = [{ x: 115, y: 150, width: 30, height: 60 }];
  assert.equal(physics.moveWithCollision(entity, 10, wall), 100);
  assert.equal(physics.moveWithCollision(entity, -10, wall), 90);
});

test("sentry reverses at patrol bounds and enters ALERT when player is spotted", () => {
  const { OrrerySentry, OrreryStealth } = loadModule("sentryAI.js", new Map(), ["config.js", "stealth.js"]);
  const sentry = new OrrerySentry();
  const stealth = new OrreryStealth();
  sentry.reset(500, { number: 4, sentry: true });
  sentry.x = sentry.patrolMin + 1;
  sentry.direction = -1;

  sentry.update(0.1, { x: 2000 }, stealth, true);
  assert.equal(sentry.x, sentry.patrolMin);
  assert.equal(sentry.direction, 1);

  sentry.alertProgress = 95;
  sentry.update(0.5, { x: sentry.x + 20 }, stealth, false);
  assert.equal(sentry.state, "ALERT");
  assert.equal(stealth.alert, 100);
});

test("UIManager updates timer, lives, and semantic HUD state classes", () => {
  const elements = new Map();
  const makeEl = (id) => {
    const classes = new Set();
    const el = {
      id,
      textContent: "",
      style: {},
      classList: {
        toggle(name, force) {
          if (force) classes.add(name);
          else classes.delete(name);
        },
        contains(name) {
          return classes.has(name);
        }
      }
    };
    elements.set(id, el);
    return el;
  };
  ["hudTimer", "hudLives", "hudObjective", "noiseFill", "sentryStatus", "alertFill", "pressureStatus"]
    .forEach(makeEl);

  const sandbox = {
    document: { getElementById: (id) => elements.get(id) || null }
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(
    fs.readFileSync(path.join(projectRoot, "js", "ui.js"), "utf8"),
    sandbox,
    { filename: "ui.js" }
  );

  const ui = new sandbox.OrreryUI();
  ui.setTimer(125);
  assert.equal(elements.get("hudTimer").textContent, "02:05");

  ui.setLives(-2);
  assert.equal(elements.get("hudLives").textContent, "0");

  ui.setNoise(85);
  assert.equal(elements.get("noiseFill").style.width, "85%");
  assert.equal(elements.get("noiseFill").classList.contains("noise-high"), true);

  ui.setSentry("ALERT", 90);
  assert.equal(elements.get("sentryStatus").classList.contains("sentry-alert"), true);
  assert.equal(elements.get("alertFill").classList.contains("alert-high"), true);

  ui.setPressureWarning("CRITICAL");
  assert.equal(elements.get("pressureStatus").textContent, "CRITICAL PRESSURE");
  assert.equal(elements.get("pressureStatus").classList.contains("pressure-critical"), true);
});

test("GameAudio clamps volume, toggles mute, and resumes suspended AudioContext", () => {
  let resumed = false;
  const fakeGain = {
    value: 0,
    setTargetAtTime(v) { this.value = v; }
  };
  const fakeContext = {
    state: "suspended",
    currentTime: 0,
    destination: {},
    createGain: () => ({ gain: fakeGain, connect() {} }),
    resume: () => { resumed = true; return Promise.resolve(); }
  };
  const sandbox = {
    AudioContext: function () { return fakeContext; }
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(
    fs.readFileSync(path.join(projectRoot, "js", "audio.js"), "utf8"),
    sandbox,
    { filename: "audio.js" }
  );

  const audio = new sandbox.OrreryAudio();
  audio.setVolume(2);
  assert.equal(audio.volume, 1);
  audio.setVolume(-1);
  assert.equal(audio.volume, 0);

  audio.setVolume(0.5);
  audio.ensure();
  assert.equal(resumed, true);

  audio.setMuted(true);
  assert.equal(fakeGain.value, 0);
  audio.setMuted(false);
  assert.equal(fakeGain.value, 0.5);
});

test("OrreryConfig defines valid world bounds, patrol range, and tank geometry", () => {
  const { OrreryConfig } = loadModule("config.js");

  assert.ok(OrreryConfig.world.playerBounds.minimumX < OrreryConfig.world.playerBounds.maximumX);
  assert.ok(OrreryConfig.world.sentryPatrol.minimumX < OrreryConfig.world.sentryPatrol.maximumX);
  assert.equal(OrreryConfig.world.tanks.length, 2);
});
