(function () {
  "use strict";

  const world = Object.freeze({
    width: 2600,
    playerBounds: Object.freeze({ minimumX: 70, maximumX: 2530 }),
    interactionDistance: 115,
    tanks: Object.freeze([
      Object.freeze({
        id: "A",
        name: "TANK A",
        centerX: 310,
        solidHeight: 210,
        collision: Object.freeze({ x: 230, y: 0, width: 160, height: 210 })
      }),
      Object.freeze({
        id: "B",
        name: "TANK B",
        centerX: 2290,
        solidHeight: 210,
        collision: Object.freeze({ x: 2210, y: 0, width: 160, height: 210 })
      })
    ]),
    orrery: Object.freeze({
      centerX: 1300,
      solidHeight: 24,
      collision: Object.freeze({ x: 1240, y: 0, width: 120, height: 150 })
    }),
    hidingLocations: Object.freeze([720, 1780]),
    sentryPatrol: Object.freeze({ minimumX: 980, maximumX: 2100 })
  });

  window.OrreryConfig = Object.freeze({ world });
})();
