# G0903 – Orrery Manometer

A steampunk 2D browser puzzle game built with HTML5 Canvas, CSS3, and vanilla JavaScript.

## Phase 1

This phase contains:

- The complete main-menu structure
- Level selection, How to Play, Settings, and Credits screens
- A responsive canvas
- A procedural animated observatory background
- Central orrery, brass tanks, stone walkway, and atmospheric effects
- LocalStorage-ready level progress data

## Phase 2

This phase adds:

- Keyboard input for WASD and arrow-key movement
- A 54-pixel engineer character with walking and hiding animations
- Horizontal camera tracking across a 2600-unit observatory
- Rectangular collision detection against tanks and machinery
- Canvas interaction hints for nearby mechanisms
- Hiding locations and Space-key cover behavior

## Phase 3

This phase adds:

- Numerical pressure tanks with safe, warning, and critical ranges
- Conservation-based valve equalization
- Tank blowout detection
- Open, close, and pressure-release controls
- A responsive mechanism panel with pressure gauge
- Visual pipe flow and dynamic tank liquid levels

## Phase 4

This phase adds:

- Interactive three-arm celestial orrery
- Sol, Luna, and Mars arm selection
- A/D and arrow-key arm rotation
- Rotation limits and target alignment detection
- Alignment gauge and target-angle readouts
- Animated gear rings and planetary connection points

## Phase 5

This phase adds:

- Normal and retrograde planetary rotation cycles
- Countdown timing indicators
- Alignment-window state
- Reverse movement for the Mars arm
- Valve-flow gating outside safe alignment windows

## Phase 6

This phase adds:

- Patrol, investigation, and alert sentry states
- Noise propagation and distance-based hearing
- Noise and sentry-alert HUD meters
- Movement, valve, pressure-release, and mechanism noise
- Valid hiding locations
- Visual sentry patrol and detection indicators

## Phase 7

This phase adds:

- Five level configurations with distinct objectives
- Level-specific pressure and mechanic settings
- Checkpoint positions
- Pause, restart, and main-menu actions
- Victory score and star calculation
- Pressure-overload and sentry-discovery failure screens
- Level progression and unlocked-level storage

## Phase 8

This phase adds:

- Centralized LocalStorage progression and score handling
- Generated valve, gear, release, alarm, and victory sounds
- Master volume and mute controls
- HUD timer and lives
- Reusable UI meter updates
- No-audio fallback behavior

## Phase 9

This phase adds:

- Screen and mechanism-panel transitions
- Reduced-motion accessibility support
- Responsive HUD and compact mobile layouts
- Configurable particle quality
- Animated steam particles
- Short-height display adaptations

## Phase 10

Final validation completed:

- All JavaScript modules pass syntax checks
- Main menu, level menu, settings, how-to-play, and credits panels load
- Player movement and mechanism interaction are playable
- Pressure equalization and tank panels work
- Orrery arm controls and alignment work
- Retrograde timing and sentry patrol systems initialize
- Pause, victory, and game-over interfaces are wired
- LocalStorage progression and Web Audio fallbacks are covered
- Responsive desktop and narrow viewport layouts were tested

## Run

Open `index.html` directly in Chrome, Edge, or Firefox. No installation or web server is required.

## Tests

The core game systems have regression tests using Node.js's built-in test runner. From this directory, run:

```bash
npm test
```

Node.js 18 or newer is required to run the tests. The browser game itself does not require Node.js.

## GitHub Pages

The project is a static browser game and does not require a build step.

1. Push `main` to the GitHub repository.
2. Open **Repository Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Select `main` and `/ (root)`, then save.
5. Wait for GitHub Pages to publish the repository.

The game entry point is `orrery-manometer/index.html`. If the repository is
published from the root, open the game at:

`https://<github-user>.github.io/<repository>/orrery-manometer/`

## Controls

- **W/A/S/D** or arrow keys: Move
- **E**: Interact
- **A/D**: Rotate a selected planetary arm
- **Left click**: Select controls
- **Right click**: Cancel selection
- **Space**: Hide or take cover
- **Esc**: Pause
