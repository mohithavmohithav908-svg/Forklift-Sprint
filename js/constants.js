// Global game constants and tuning parameters for Forklift Sprint (G0262)

const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 600;

const GAME_STATES = {
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  VICTORY: 'VICTORY',
  GAME_OVER: 'GAME_OVER'
};

const FORKLIFT_CONFIG = {
  radius: 17,             // Body collision radius (px)
  forkOffset: 30,         // Distance from forklift center to carried crate center
  pickupRange: 50,        // Max distance from fork tip to crate center to pick up
  accel: 540,             // Forward acceleration (px/s^2)
  reverseAccel: 380,      // Reverse acceleration (px/s^2)
  friction: 5.5,          // Natural deceleration factor
  baseMaxSpeed: 195,      // Normal cruise max speed (px/s)
  reverseFactor: 0.58,    // Reverse speed multiplier
  loadedFactor: 0.76,     // Speed multiplier while carrying cargo
  sprintFactor: 1.48,     // Speed multiplier while holding Shift
  oilSlowFactor: 0.52,    // Speed multiplier on oil spill zones
  boostZoneFactor: 1.38,  // Speed multiplier on express strips
  turnSpeed: 3.1,         // Base turning speed (radians/s)
  loadedTurnFactor: 0.82, // Slightly wider turning when carrying cargo
  cargoRadius: 13         // Collision radius of the carried crate on forks
};

const RESOURCE_CONFIG = {
  maxBattery: 100,
  idleDrainPerSec: 0.25,
  driveDrainPerSec: 1.5,
  sprintDrainPerSec: 5.4,
  crashBatteryPenalty: 4,
  rechargePerSec: 22
};

const SCORING = {
  crateDeliver: 150,
  tutorialStepBonus: 25,
  crashPenalty: 15,
  crashCooldown: 0.65,    // Seconds between crash penalties
  timeBonusPerSec: 4,
  batteryBonusPerPct: 2
};

const COLORS = {
  floor: '#1c232d',
  floorGrid: '#232c39',
  wall: '#334155',
  wallTop: '#475569',
  shelf: '#3f4c5e',
  shelfBorder: '#64748b',
  forkliftBody: '#f59e0b',
  forkliftCab: '#1e293b',
  forkProngs: '#cbd5e1',
  oilZone: 'rgba(239, 68, 68, 0.26)',
  boostZone: 'rgba(16, 185, 129, 0.24)',
  chargePad: 'rgba(34, 197, 94, 0.28)'
};
