(function () {
  "use strict";

  const levels = [
    {
      number: 1,
      name: "THE BRASS ENTRANCE",
      objective: "Balance both pressure tanks",
      sentry: false,
      orrery: false,
      retrograde: false,
      pressure: { a: 68, b: 32 },
      checkpoint: 150
    },
    {
      number: 2,
      name: "PLANETARY ALIGNMENT",
      objective: "Align Sol, Luna, and Mars",
      sentry: false,
      orrery: true,
      retrograde: false,
      pressure: { a: 72, b: 28 },
      checkpoint: 1220
    },
    {
      number: 3,
      name: "RETROGRADE CHAMBER",
      objective: "Balance pressure during alignment windows",
      sentry: false,
      orrery: true,
      retrograde: true,
      pressure: { a: 78, b: 24 },
      checkpoint: 1220
    },
    {
      number: 4,
      name: "THE CENTRAL WALKWAY",
      objective: "Balance pressure without alerting the sentry",
      sentry: true,
      orrery: false,
      retrograde: false,
      pressure: { a: 76, b: 26 },
      checkpoint: 720
    },
    {
      number: 5,
      name: "THE GRAND ORRERY",
      objective: "Align the orrery and stabilize the network",
      sentry: true,
      orrery: true,
      retrograde: true,
      pressure: { a: 82, b: 20 },
      checkpoint: 1220
    }
  ];

  function getLevel(number) {
    return levels.find((level) => level.number === number) || levels[0];
  }

  window.OrreryLevels = { levels, getLevel };
})();
