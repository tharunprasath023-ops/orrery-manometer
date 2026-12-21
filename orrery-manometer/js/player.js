(function () {
  "use strict";

  class Player {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.width = 28;
      this.height = 54;
      this.speed = 175;
      this.direction = 1;
      this.moving = false;
      this.hiding = false;
      this.walkPhase = 0;
      this.interactHint = "";
    }

    update(deltaTime, input, collisionRects, controlsEnabled = true) {
      const left = controlsEnabled && input.isDown("a", "A", "ArrowLeft");
      const right = controlsEnabled && input.isDown("d", "D", "ArrowRight");
      let movement = (right ? 1 : 0) - (left ? 1 : 0);

      this.hiding = controlsEnabled && input.isDown(" ");
      this.moving = movement !== 0 && !this.hiding;

      if (this.moving) {
        this.direction = movement;
        this.walkPhase += deltaTime * 10;
        const nextX = this.x + movement * this.speed * deltaTime;
        if (!this.collides(nextX, this.y, collisionRects)) this.x = nextX;
      }

      const bounds = window.OrreryConfig.world.playerBounds;
      this.x = Math.max(bounds.minimumX, Math.min(bounds.maximumX, this.x));
    }

    collides(x, y, rects) {
      const halfWidth = this.width * 0.5;
      const left = x - halfWidth;
      const right = x + halfWidth;
      const top = y - this.height;
      const bottom = y;
      return rects.some((rect) =>
        right > rect.x && left < rect.x + rect.width &&
        bottom > rect.y && top < rect.y + rect.height
      );
    }

    render(context, cameraX, floorY, time) {
      const x = this.x - cameraX;
      const y = this.hiding ? floorY - 28 : floorY - 54;
      context.save();
      context.translate(x, y);
      context.scale(this.direction, 1);

      context.shadowColor = "rgba(0,0,0,.8)";
      context.shadowBlur = 8;
      context.shadowOffsetY = 5;
      context.fillStyle = "rgba(0,0,0,.45)";
      context.beginPath();
      context.ellipse(0, this.hiding ? 30 : 54, 18, 5, 0, 0, Math.PI * 2);
      context.fill();
      context.shadowColor = "transparent";

      const legSwing = this.moving ? Math.sin(this.walkPhase) * 6 : 0;
      context.strokeStyle = "#201b16";
      context.lineWidth = 7;
      context.lineCap = "round";
      context.beginPath();
      context.moveTo(-5, 43);
      context.lineTo(-7 + legSwing, 53);
      context.moveTo(5, 43);
      context.lineTo(7 - legSwing, 53);
      context.stroke();

      context.fillStyle = "#3e4745";
      context.fillRect(-10, 21, 20, 25);
      context.strokeStyle = "#7c6947";
      context.lineWidth = 2;
      context.strokeRect(-10, 21, 20, 25);

      context.fillStyle = "#bea76f";
      context.beginPath();
      context.arc(0, 15, 9, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#2b2520";
      context.beginPath();
      context.arc(0, 12, 10, Math.PI, Math.PI * 2);
      context.fill();

      context.fillStyle = "#9d7d49";
      context.fillRect(-12, 8, 24, 5);
      context.fillRect(7, 7, 9, 3);

      context.strokeStyle = "#8f7b51";
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(-10, 27);
      context.lineTo(-18, 39);
      context.moveTo(10, 27);
      context.lineTo(18, 38);
      context.stroke();

      if (this.hiding) {
        context.fillStyle = "rgba(103,201,214,.5)";
        context.beginPath();
        context.arc(-14, 15, 3, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();

      if (!this.hiding && this.interactHint) {
        context.fillStyle = "rgba(8,12,13,.92)";
        context.strokeStyle = "#a58a52";
        context.lineWidth = 1;
        context.fillRect(x - 54, y - 34, 108, 24);
        context.strokeRect(x - 54, y - 34, 108, 24);
        context.fillStyle = "#dbc891";
        context.font = "10px Segoe UI";
        context.textAlign = "center";
        context.fillText(this.interactHint, x, y - 18);
      }
    }
  }

  window.OrreryPlayer = Player;
})();
