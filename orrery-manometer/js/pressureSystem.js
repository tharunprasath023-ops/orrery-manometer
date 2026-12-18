(function () {
  "use strict";

  class PressureSystem {
    constructor() {
      this.tanks = [
        { id: "A", name: "TANK A", pressure: 68, safe: 85, maximum: 100, minimum: 0 },
        { id: "B", name: "TANK B", pressure: 32, safe: 85, maximum: 100, minimum: 0 }
      ];
      this.valve = { open: false, conductance: 4.2, blowout: false, released: false };
      this.completedTime = 0;
      this.completed = false;
    }

    reset(level) {
      this.tanks[0].pressure = level === 1 ? 68 : 72;
      this.tanks[1].pressure = level === 1 ? 32 : 28;
      this.valve.open = false;
      this.valve.blowout = false;
      this.completed = false;
      this.completedTime = 0;
    }

    update(deltaTime, flowAllowed = true) {
      if (this.valve.open && !this.valve.blowout && flowAllowed) {
        const a = this.tanks[0];
        const b = this.tanks[1];
        const flow = (a.pressure - b.pressure) * this.valve.conductance * deltaTime;
        const transfer = Math.max(-b.pressure, Math.min(a.pressure, flow));
        a.pressure -= transfer;
        b.pressure += transfer;
      }

      this.tanks.forEach((tank) => {
        tank.pressure = Math.max(tank.minimum, Math.min(tank.maximum * 1.08, tank.pressure));
      });

      if (this.tanks.some((tank) => tank.pressure > tank.maximum)) {
        this.valve.blowout = true;
      }

      const difference = Math.abs(this.tanks[0].pressure - this.tanks[1].pressure);
      if (!this.valve.blowout && this.valve.open && difference <= 5) {
        this.completedTime += deltaTime;
      } else {
        this.completedTime = Math.max(0, this.completedTime - deltaTime * 0.5);
      }

      if (this.completedTime >= 2.5) this.completed = true;
    }

    setValve(open) {
      this.valve.open = open;
      return open;
    }

    releasePressure() {
      this.tanks.forEach((tank) => {
        tank.pressure = Math.max(tank.minimum, tank.pressure - 12);
      });
      this.valve.released = true;
    }

    getStatus(tank) {
      if (tank.pressure >= tank.maximum) return "CRITICAL";
      if (tank.pressure >= tank.safe) return "WARNING";
      if (tank.pressure <= tank.minimum + 5) return "LOW";
      return "SAFE";
    }
  }

  window.OrreryPressureSystem = PressureSystem;
})();
