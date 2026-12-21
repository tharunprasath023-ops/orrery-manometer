(function () {
  "use strict";

  class Orrery {
    constructor() {
      this.arms = [
        { name: "SOL", angle: -42, target: 0, speed: 18, selected: true, alignedTime: 0 },
        { name: "LUNA", angle: 48, target: 120, speed: 14, selected: false, alignedTime: 0 },
        { name: "MARS", angle: 138, target: 240, speed: 11, selected: false, alignedTime: 0 }
      ];
      this.sunAngle = 0;
      this.completed = false;
      this.completedTime = 0;
      this.retrograde = false;
      this.cycleTime = 0;
      this.normalDuration = 9;
      this.retrogradeDuration = 5;
      this.alignmentWindow = false;
      this.retrogradeEnabled = true;
    }

    reset() {
      const initialAngles = [-42, 48, 138];
      this.arms.forEach((arm, index) => {
        arm.angle = initialAngles[index];
        arm.alignedTime = 0;
        arm.selected = index === 0;
      });
      this.sunAngle = 0;
      this.completed = false;
      this.completedTime = 0;
      this.cycleTime = 0;
      this.retrograde = false;
      this.alignmentWindow = false;
      this.retrogradeEnabled = true;
    }

    selectNext(direction) {
      const index = this.arms.findIndex((arm) => arm.selected);
      this.arms[index].selected = false;
      const next = (index + direction + this.arms.length) % this.arms.length;
      this.arms[next].selected = true;
      return this.arms[next];
    }

    rotate(deltaDegrees) {
      const arm = this.arms.find((item) => item.selected);
      arm.angle = this.wrapAngle(arm.angle + deltaDegrees);
    }

    update(deltaTime, retrogradeEnabled = true) {
      this.retrogradeEnabled = retrogradeEnabled;
      if (retrogradeEnabled) this.cycleTime += deltaTime;
      else this.cycleTime = 0;
      const cycleDuration = this.normalDuration + this.retrogradeDuration;
      const phase = retrogradeEnabled ? this.cycleTime % cycleDuration : 0;
      this.retrograde = retrogradeEnabled && phase >= this.normalDuration;
      this.alignmentWindow = retrogradeEnabled && phase >= cycleDuration - 2.2;

      const direction = this.retrograde ? -1 : 1;
      this.sunAngle += deltaTime * 8 * direction;
      if (this.retrograde) {
        this.arms[2].angle = this.wrapAngle(this.arms[2].angle - deltaTime * 7);
      } else {
        this.arms[2].angle = this.wrapAngle(this.arms[2].angle + deltaTime * 3);
      }
      let allAligned = true;
      this.arms.forEach((arm) => {
        const difference = Math.abs(this.wrapAngle(arm.angle - arm.target));
        if (difference <= 7) {
          arm.alignedTime += deltaTime;
        } else {
          arm.alignedTime = Math.max(0, arm.alignedTime - deltaTime);
          allAligned = false;
        }
      });

      if (allAligned && this.arms.every((arm) => arm.alignedTime >= 0.6)) {
        this.completedTime += deltaTime;
      } else {
        this.completedTime = Math.max(0, this.completedTime - deltaTime * 0.35);
      }
      if (this.completedTime >= 1.8) this.completed = true;
    }

    isAligned(arm) {
      return Math.abs(this.wrapAngle(arm.angle - arm.target)) <= 7;
    }

    wrapAngle(angle) {
      return ((angle + 180) % 360 + 360) % 360 - 180;
    }

    getCountdown() {
      if (!this.retrogradeEnabled) {
        return { label: "CONTINUOUS", seconds: 0 };
      }
      const cycleDuration = this.normalDuration + this.retrogradeDuration;
      const phase = this.cycleTime % cycleDuration;
      if (this.retrograde) {
        return {
          label: "RETROGRADE",
          seconds: Math.max(0, cycleDuration - phase)
        };
      }
      return {
        label: "NORMAL",
        seconds: Math.max(0, this.normalDuration - phase)
      };
    }
  }

  window.OrreryMechanism = Orrery;
})();
