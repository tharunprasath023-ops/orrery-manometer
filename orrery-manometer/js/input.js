(function () {
  "use strict";

  class InputManager {
    constructor() {
      this.down = new Set();
      this.pressed = new Set();
      this.virtualDown = new Set();
      this.mouse = { x: 0, y: 0, down: false, pressed: false, button: 0 };

      window.addEventListener("keydown", (event) => {
        const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
        if (!this.down.has(key)) this.pressed.add(key);
        this.down.add(key);
        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(event.key)) {
          event.preventDefault();
        }
      });

      window.addEventListener("keyup", (event) => {
        const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
        this.down.delete(key);
      });

      window.addEventListener("blur", () => {
        this.down.clear();
        this.pressed.clear();
        this.virtualDown.clear();
        this.mouse.down = false;
      });

      const canvas = document.getElementById("gameCanvas");
      if (canvas) {
        const updatePointer = (clientX, clientY) => {
          const rect = canvas.getBoundingClientRect();
          this.mouse.x = clientX - rect.left;
          this.mouse.y = clientY - rect.top;
        };

        canvas.addEventListener("mousemove", (event) => {
          updatePointer(event.clientX, event.clientY);
        });
        canvas.addEventListener("mousedown", (event) => {
          updatePointer(event.clientX, event.clientY);
          this.mouse.down = true;
          this.mouse.pressed = true;
          this.mouse.button = event.button;
        });
        canvas.addEventListener("touchstart", (event) => {
          if (event.touches.length === 0) return;
          const touch = event.touches[0];
          updatePointer(touch.clientX, touch.clientY);
          this.mouse.down = true;
          this.mouse.pressed = true;
          this.mouse.button = 0;
        }, { passive: true });
        canvas.addEventListener("touchmove", (event) => {
          if (event.touches.length === 0) return;
          const touch = event.touches[0];
          updatePointer(touch.clientX, touch.clientY);
        }, { passive: true });
        canvas.addEventListener("touchend", () => {
          this.mouse.down = false;
        });
        canvas.addEventListener("contextmenu", (event) => event.preventDefault());
      }
      window.addEventListener("mouseup", () => {
        this.mouse.down = false;
      });
    }

    setVirtualKey(key, active) {
      const normalized = key.length === 1 ? key.toLowerCase() : key;
      if (active) {
        if (!this.virtualDown.has(normalized)) this.pressed.add(normalized);
        this.virtualDown.add(normalized);
      } else {
        this.virtualDown.delete(normalized);
      }
    }

    isDown(...keys) {
      return keys.some((key) => {
        const normalized = key.length === 1 ? key.toLowerCase() : key;
        return this.down.has(normalized) || this.virtualDown.has(normalized);
      });
    }

    wasPressed(...keys) {
      return keys.some((key) => {
        const normalized = key.length === 1 ? key.toLowerCase() : key;
        return this.pressed.has(normalized);
      });
    }

    getHorizontalAxis() {
      const left = this.isDown("a", "ArrowLeft");
      const right = this.isDown("d", "ArrowRight");
      return (right ? 1 : 0) - (left ? 1 : 0);
    }

    endFrame() {
      this.pressed.clear();
      this.mouse.pressed = false;
    }
  }

  window.OrreryInput = InputManager;
})();
