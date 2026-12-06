// Level definitions for Forklift Sprint (G0262)
// Each level is cloned on load so restarts always restore a clean initial state.

const LEVELS = [
  {
    id: 1,
    name: '1 — Training Bay',
    subtitle: 'Guided Tutorial',
    timeLimit: 120,
    useBattery: false,
    isTutorial: true,
    spawn: { x: 100, y: 490, angle: 0 },
    tutorialMarkers: {
      driveZone: { x: 245, y: 490, r: 36, label: 'DRIVE HERE' },
      sprintZone: { x: 560, y: 490, r: 40, label: 'SPRINT TARGET' }
    },
    walls: [
      // Outer perimeter
      { x: 0, y: 0, w: 960, h: 20, kind: 'wall' },
      { x: 0, y: 580, w: 960, h: 20, kind: 'wall' },
      { x: 0, y: 20, w: 20, h: 560, kind: 'wall' },
      { x: 940, y: 20, w: 20, h: 560, kind: 'wall' },
      // Warehouse shelving racks
      { x: 180, y: 360, w: 460, h: 36, kind: 'shelf' },
      { x: 240, y: 180, w: 240, h: 36, kind: 'shelf' },
      { x: 700, y: 180, w: 36, h: 216, kind: 'shelf' }
    ],
    zones: [
      { x: 310, y: 462, w: 170, h: 56, type: 'BOOST', label: 'EXPRESS' },
      { x: 320, y: 255, w: 95, h: 65, type: 'OIL', label: 'OIL SPILL' }
    ],
    crates: [
      { id: 'A', label: 'A', color: '#f59e0b', x: 790, y: 485, w: 30, h: 30, targetId: 'zone-a' },
      { id: 'B', label: 'B', color: '#06b6d4', x: 110, y: 95, w: 30, h: 30, targetId: 'zone-b' }
    ],
    checkpoints: [
      { id: 'zone-a', order: 1, label: 'ZONE A', color: '#f59e0b', x: 70, y: 240, w: 90, h: 90 },
      { id: 'zone-b', order: 2, label: 'ZONE B', color: '#06b6d4', x: 800, y: 60, w: 100, h: 100 }
    ],
    switches: [],
    gates: [],
    chargePads: []
  },
  {
    id: 2,
    name: '2 — Security Depot',
    subtitle: 'Switches & Battery Limits',
    timeLimit: 105,
    useBattery: true,
    isTutorial: false,
    spawn: { x: 90, y: 505, angle: 0 },
    tutorialMarkers: null,
    walls: [
      // Outer perimeter
      { x: 0, y: 0, w: 960, h: 20, kind: 'wall' },
      { x: 0, y: 580, w: 960, h: 20, kind: 'wall' },
      { x: 0, y: 20, w: 20, h: 560, kind: 'wall' },
      { x: 940, y: 20, w: 20, h: 560, kind: 'wall' },
      // Horizontal security wall with Gate G1 (x:160..270) and Gate G2 (x:600..710)
      { x: 20, y: 330, w: 140, h: 26, kind: 'wall' },
      { x: 270, y: 330, w: 330, h: 26, kind: 'wall' },
      { x: 710, y: 330, w: 230, h: 26, kind: 'wall' },
      // Vertical security wall in upper half with Gate G3 (y:130..240)
      { x: 470, y: 20, w: 26, h: 110, kind: 'wall' },
      { x: 470, y: 240, w: 26, h: 90, kind: 'wall' },
      // Interior shelving racks
      { x: 460, y: 455, w: 180, h: 28, kind: 'shelf' },
      { x: 205, y: 120, w: 32, h: 120, kind: 'shelf' }
    ],
    zones: [
      { x: 260, y: 382, w: 170, h: 48, type: 'BOOST', label: 'EXPRESS' },
      { x: 520, y: 505, w: 110, h: 55, type: 'OIL', label: 'OIL SPILL' },
      { x: 560, y: 65, w: 95, h: 55, type: 'OIL', label: 'OIL SPILL' }
    ],
    crates: [
      { id: 'A', label: 'A', color: '#f59e0b', x: 830, y: 405, w: 30, h: 30, targetId: 'zone-a' },
      { id: 'B', label: 'B', color: '#06b6d4', x: 340, y: 225, w: 30, h: 30, targetId: 'zone-b' },
      { id: 'C', label: 'C', color: '#10b981', x: 825, y: 235, w: 30, h: 30, targetId: 'zone-c' }
    ],
    checkpoints: [
      { id: 'zone-a', order: 1, label: 'ZONE A', color: '#f59e0b', x: 60, y: 55, w: 90, h: 90 },
      { id: 'zone-b', order: 2, label: 'ZONE B', color: '#06b6d4', x: 810, y: 55, w: 90, h: 90 },
      { id: 'zone-c', order: 3, label: 'ZONE C', color: '#10b981', x: 220, y: 470, w: 90, h: 90 }
    ],
    gates: [
      { id: 'G1', label: 'G1', color: '#06b6d4', x: 160, y: 330, w: 110, h: 26, open: false, timer: 0 },
      { id: 'G2', label: 'G2', color: '#fb923c', x: 600, y: 330, w: 110, h: 26, open: false, timer: 0 },
      { id: 'G3', label: 'G3', color: '#a855f7', x: 470, y: 130, w: 26, h: 110, open: false, timer: 0 }
    ],
    switches: [
      { id: 'S1', label: 'S1', color: '#06b6d4', x: 840, y: 500, r: 22, gateId: 'G1', mode: 'TOGGLE', duration: 0 },
      { id: 'S2', label: 'S2', color: '#fb923c', x: 645, y: 195, r: 22, gateId: 'G2', mode: 'TIMED', duration: 11 },
      { id: 'S3', label: 'S3', color: '#a855f7', x: 350, y: 75, r: 22, gateId: 'G3', mode: 'TOGGLE', duration: 0 }
    ],
    chargePads: [
      { id: 'CHG1', label: 'CHARGE', x: 60, y: 210, w: 95, h: 75 }
    ]
  }
];

function createLevelState(levelIndex) {
  const template = LEVELS[levelIndex];
  return {
    id: template.id,
    name: template.name,
    subtitle: template.subtitle,
    timeLimit: template.timeLimit,
    timeRemaining: template.timeLimit,
    useBattery: template.useBattery,
    battery: RESOURCE_CONFIG.maxBattery,
    isTutorial: template.isTutorial,
    tutorialStep: 0,
    tutorialMarkers: template.tutorialMarkers
      ? JSON.parse(JSON.stringify(template.tutorialMarkers))
      : null,
    walls: template.walls.map((w) => ({ ...w })),
    zones: template.zones.map((z) => ({ ...z })),
    crates: template.crates.map((c) => ({
      ...c,
      state: 'WAITING', // 'WAITING' | 'CARRIED' | 'DELIVERED'
      angle: 0
    })),
    checkpoints: template.checkpoints.map((cp) => ({
      ...cp,
      completed: false
    })),
    gates: template.gates.map((g) => ({ ...g })),
    switches: template.switches.map((s) => ({
      ...s,
      active: false,
      playerInside: false
    })),
    chargePads: template.chargePads.map((p) => ({ ...p })),
    spawn: { ...template.spawn }
  };
}
