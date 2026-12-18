(function () {
  "use strict";

  class Physics {
    clamp(value, minimum, maximum) {
      return Math.max(minimum, Math.min(maximum, value));
    }

    moveWithCollision(entity, deltaX, rects) {
      const nextX = entity.x + deltaX;
      const halfWidth = entity.width * 0.5;
      const top = entity.y - entity.height;
      const bottom = entity.y;
      const blocked = rects.some((rect) =>
        nextX + halfWidth > rect.x &&
        nextX - halfWidth < rect.x + rect.width &&
        bottom > rect.y &&
        top < rect.y + rect.height
      );
      return blocked ? entity.x : nextX;
    }

    distance(aX, aY, bX, bY) {
      return Math.hypot(aX - bX, aY - bY);
    }
  }

  window.OrreryPhysics = Physics;
})();
