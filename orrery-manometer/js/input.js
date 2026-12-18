(function () {
  "use strict";

  class InputManager {
    constructor() {
      this.down = new Set();
      this.pressed = new Set();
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

      const canvas = document.getElementById("gameCanvas");
      canvas.addEventListener("mousemove", (event) => {
        const rect = canvas.getBoundingClientRect();
        this.mouse.x = event.clientX - rect.left;
        this.mouse.y = event.clientY - rect.top;
      });
      canvas.addEventListener("mousedown", (event) => {
        this.mouse.down = true;
        this.mouse.pressed = true;
        this.mouse.button = event.button;
      });
      window.addEventListener("mouseup", () => {
        this.mouse.down = false;
      });
      canvas.addEventListener("contextmenu", (event) => event.preventEvent || event.preventDefault());
    }

    isDown(...keys) {
      return keys.some((key) => this.down.has(key));
    }

    wasPressed(...keys) {
      return keys.some((key) => this.pressed.has(key));
    }

    endFrame() {
      this.pressed.clear();
      this.mouse.pressed = false;
    }
  }

  window.OrreryInput = InputManager;
})();
