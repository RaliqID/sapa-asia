import {
  BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Euler,
  Float32BufferAttribute, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Quaternion, RingGeometry, SphereGeometry, Vector3,
} from './vendor/three.module.js';

// Shared museum-grade diorama palette. Names matching world-ecosystem materials are
// supplied by the caller so landmark parts reuse the exact same material instances.
export const LANDMARK_PALETTE = {
  plinth: { color: '#4d6048', roughness: 0.96, metalness: 0.0 },
  earthLush: { color: '#3b5735', roughness: 0.97, metalness: 0.0 },
  earthArid: { color: '#978462', roughness: 0.96, metalness: 0.0 },
  earthAlpine: { color: '#586255', roughness: 0.97, metalness: 0.0 },
  earthSand: { color: '#b4a17e', roughness: 0.95, metalness: 0.0 },
  vermilion: { color: '#a93429', roughness: 0.52, metalness: 0.06 },
  charcoal: { color: '#262b2a', roughness: 0.78, metalness: 0.08 },
  volcanicStone: { color: '#70695e', roughness: 0.88, metalness: 0.03 },
  paleStone: { color: '#d7cfc0', roughness: 0.82, metalness: 0.04 },
  celadonRoof: { color: '#31544a', roughness: 0.62, metalness: 0.08 },
  glassTower: { color: '#789894', roughness: 0.35, metalness: 0.25 },
  warmBrass: { color: '#c49a4c', roughness: 0.38, metalness: 0.52 },
  terracotta: { color: '#be835b', roughness: 0.78, metalness: 0.04 },
  domeLead: { color: '#838d89', roughness: 0.68, metalness: 0.14 },
  roseRock: { color: '#ba7359', roughness: 0.84, metalness: 0.03 },
  deepRose: { color: '#8f523e', roughness: 0.88, metalness: 0.02 },
  snow: { color: '#f3f1ea', roughness: 0.82, metalness: 0 },
  gold: { color: '#d2a94a', roughness: 0.36, metalness: 0.62 },
  turquoise: { color: '#2f7f86', roughness: 0.48, metalness: 0.12 },
  cobalt: { color: '#2b4e86', roughness: 0.5, metalness: 0.12 },
  marbleWhite: { color: '#efeae0', roughness: 0.55, metalness: 0.03 },
  sandstone: { color: '#c9a878', roughness: 0.84, metalness: 0.03 },
  mudBrick: { color: '#b08252', roughness: 0.9, metalness: 0.02 },
  redBrick: { color: '#9d4c34', roughness: 0.86, metalness: 0.03 },
  silver: { color: '#b9c0bf', roughness: 0.4, metalness: 0.5 },
  cream: { color: '#e6dcc6', roughness: 0.72, metalness: 0.02 },
  crimson: { color: '#8d2a2c', roughness: 0.62, metalness: 0.05 },
  saffron: { color: '#d98a3a', roughness: 0.6, metalness: 0.05 },
  leafGreen: { color: '#4f7a4f', roughness: 0.78, metalness: 0 },
  waterBlue: { color: '#3d6368', roughness: 0.4, metalness: 0.08 },
  darkGlass: { color: '#3f5a63', roughness: 0.3, metalness: 0.3 },
  ember: { color: '#b85a24', roughness: 0.7, metalness: 0, emissive: '#c9501a', emissiveIntensity: 0.45 },
};

const PI = Math.PI;
const UP = new Vector3(0, 1, 0);
const UNIT = new Vector3(1, 1, 1);
const r4 = (n) => Math.round(n * 10000) / 10000;

function quatFrom(rot) {
  const q = new Quaternion();
  if (rot) q.setFromEuler(new Euler(rot[0] || 0, rot[1] || 0, rot[2] || 0));
  return q;
}

// 48 iconic landmarks, one per UN M49 Asia country in assets/profiles/*.json.
// Coordinates are real-world lat/lon of the landmark itself (not the capital).
export const LANDMARKS = [
  {
    id: 'AFG', name: 'Minaret of Jam', lon: 64.516, lat: 34.396, rot: 0.4, plinth: 0.16,
    build(b) {
      b.cyl('sandstone', 0.074, 0.088, 0.03, 0, 0.029, 0, { seg: 8 });
      b.cyl('redBrick', 0.032, 0.064, 0.28, 0, 0.044 + 0.14, 0, { seg: 12 });
      b.cyl('cream', 0.053, 0.057, 0.012, 0, 0.12, 0, { seg: 12 });
      b.cyl('cream', 0.044, 0.048, 0.012, 0, 0.21, 0, { seg: 12 });
      b.cyl('cream', 0.035, 0.039, 0.012, 0, 0.29, 0, { seg: 12 });
      b.cyl('redBrick', 0.04, 0.033, 0.035, 0, 0.324 + 0.0175, 0, { seg: 12 });
      b.cone('gold', 0.03, 0.045, 0, 0.3815, 0, { seg: 8 });
    },
  },
  {
    id: 'ARE', name: 'Burj Khalifa', lon: 55.2744, lat: 25.1972, rot: 0.5, plinth: 0.22,
    build(b) {
      b.box('warmBrass', 0.118, 0.01, 0.118, 0, 0.019, 0);
      b.box('glassTower', 0.115, 0.10, 0.115, 0, 0.064, 0);
      b.box('glassTower', 0.095, 0.11, 0.095, 0, 0.169, 0);
      b.box('glassTower', 0.074, 0.10, 0.074, 0, 0.274, 0);
      b.box('glassTower', 0.055, 0.09, 0.055, 0, 0.369, 0);
      b.box('darkGlass', 0.036, 0.07, 0.036, 0, 0.449, 0);
      b.cone('silver', 0.015, 0.10, 0, 0.534, 0, { seg: 8 });
    },
  },
  {
    id: 'ARM', name: 'Khor Virap Monastery', lon: 44.5761, lat: 39.8783, rot: -0.25, plinth: 0.2,
    build(b) {
      b.cone('sandstone', 0.17, 0.075, 0, 0.014 + 0.0375, 0, { seg: 12 });
      b.box('paleStone', 0.13, 0.016, 0.11, 0, 0.089, 0.01);
      const base = 0.097;
      b.box('mudBrick', 0.11, 0.085, 0.095, 0, base + 0.0425, 0.01);
      b.cyl('mudBrick', 0.038, 0.044, 0.04, 0, base + 0.085 + 0.02, 0.01, { seg: 12 });
      b.cone('domeLead', 0.058, 0.06, 0, base + 0.125 + 0.03, 0.01, { seg: 12 });
      b.spindle('warmBrass', [0, base + 0.185, 0.01], [0, base + 0.22, 0.01], 0.003, 0.004, 4);
      b.box('warmBrass', 0.03, 0.004, 0.004, 0, base + 0.203, 0.01);
      b.box('mudBrick', 0.036, 0.12, 0.036, -0.085, base + 0.06, 0.03);
      b.cone('domeLead', 0.028, 0.045, -0.085, base + 0.12 + 0.0225, 0.03, { seg: 8 });
    },
  },
  {
    id: 'AZE', name: 'Flame Towers Baku', lon: 49.8352, lat: 40.3563, rot: 0.2, plinth: 0.24,
    build(b) {
      const base = 0.014;
      b.box('paleStone', 0.26, 0.016, 0.12, 0, base + 0.008, 0);
      for (const [x, z, h, lean] of [[-0.075, 0, 0.34, -0.03], [0.005, -0.02, 0.40, 0], [0.082, 0.01, 0.31, 0.035]]) {
        const tipX = x + lean;
        b.spindle('glassTower', [x, base + 0.016, z], [tipX, base + h * 0.62, z], 0.018, 0.048, 6);
        b.spindle('glassTower', [tipX, base + h * 0.62, z], [x + lean * 1.8, base + h, z], 0.003, 0.018, 6);
        b.spindle('glassTower', [x + lean * 1.8, base + h, z], [x + lean * 2.2, base + h + 0.05, z], 0.001, 0.003, 4);
        b.cyl('warmBrass', 0.022, 0.025, 0.008, x + lean * 0.5, base + h * 0.31, z, { seg: 6 });
      }
    },
  },
  {
    id: 'BGD', name: "National Martyrs' Memorial, Savar", lon: 89.7489, lat: 23.8383, rot: 0.3, plinth: 0.22,
    build(b) {
      b.box('paleStone', 0.30, 0.018, 0.14, 0, 0.023, 0);
      for (let i = -3; i <= 3; i++) {
        const h = 0.27 - Math.abs(i) * 0.033;
        const x = i * 0.037;
        const z = 0.035 - Math.abs(i) * 0.018;
        b.box(i === 0 ? 'cream' : 'paleStone', 0.03, h, 0.022, x, 0.032 + h / 2, z, [0, i * 0.2, 0]);
      }
    },
  },
  {
    id: 'BHR', name: 'Bahrain World Trade Center', lon: 50.5786, lat: 26.2413, rot: -0.3, plinth: 0.16, scale: 0.80,
    build(b) {
      const base = 0.014;
      b.box('paleStone', 0.25, 0.018, 0.12, 0, base + 0.009, 0);
      for (const sx of [-1, 1]) {
        b.spindle('glassTower', [sx * 0.075, base + 0.018, 0], [sx * 0.075, base + 0.30, 0], 0.014, 0.05, 4);
        b.spindle('glassTower', [sx * 0.075, base + 0.30, 0], [sx * 0.075, base + 0.42, 0], 0.003, 0.014, 4);
      }
      for (const y of [0.15, 0.22, 0.29]) {
        b.box('paleStone', 0.15, 0.012, 0.02, 0, base + y, 0);
        b.sph('snow', 0.018, 0, base + y, 0, { ws: 8, hs: 6 });
      }
    },
  },
  {
    id: 'BRN', name: 'Sultan Omar Ali Saifuddien Mosque', lon: 114.9434, lat: 4.8897, rot: 0.35, plinth: 0.19, scale: 0.90,
    build(b) {
      const base = 0.016;
      b.box('paleStone', 0.24, 0.022, 0.20, 0, base + 0.011, 0);
      let y = base + 0.022;
      b.box('marbleWhite', 0.155, 0.11, 0.155, 0, y + 0.055, 0);
      y += 0.11;
      b.cyl('cream', 0.06, 0.068, 0.026, 0, y + 0.013, 0, { seg: 16 });
      y += 0.026;
      b.sph('gold', 0.082, 0, y, 0, { ws: 16, hs: 8, theta: PI / 2 });
      b.cone('warmBrass', 0.012, 0.062, 0, y + 0.082 + 0.028, 0, { seg: 8 });
      const mx = 0.095, mz = -0.045, my = base + 0.022;
      b.box('paleStone', 0.046, 0.045, 0.046, mx, my + 0.0225, mz);
      b.cyl('marbleWhite', 0.015, 0.019, 0.34, mx, my + 0.022 + 0.17, mz, { seg: 10 });
      b.cyl('gold', 0.026, 0.024, 0.014, mx, my + 0.362, mz, { seg: 10 });
      b.cone('gold', 0.021, 0.058, mx, my + 0.362 + 0.036, mz, { seg: 10 });
    },
  },
  {
    id: 'BTN', name: "Paro Taktsang (Tiger's Nest)", lon: 90.45, lat: 27.02, rot: 0.15, plinth: 0.14, scale: 0.78, lift: -0.006,
    build(b) {
      b.box('earthAlpine', 0.145, 0.23, 0.075, 0, 0.125, -0.042, [0.04, 0, 0.05]);
      b.box('paleStone', 0.165, 0.024, 0.075, 0, 0.108, 0.026);
      const ledge = 0.12;
      const houses = [
        [-0.06, 0.03, 0.052, 0.10, 0.048],
        [0.0, 0.045, 0.058, 0.135, 0.05],
        [0.062, 0.03, 0.05, 0.09, 0.046],
        [0.022, 0.068, 0.042, 0.07, 0.04],
      ];
      for (const [x, z, w, h, d] of houses) {
        b.box('cream', w, h, d, x, ledge + h / 2, z);
        b.box('crimson', w * 1.12, 0.012, d * 1.15, x, ledge + h + 0.006, z);
        b.cone('warmBrass', w * 0.34, 0.035, x, ledge + h + 0.012 + 0.0175, z, { seg: 4, rot: [0, PI / 4, 0] });
      }
    },
  },
  {
    id: 'CHN', name: 'Great Wall at Mutianyu', lon: 116.5704, lat: 40.4319, rot: 0.25, plinth: 0.24,
    build(b) {
      b.cone('celadonRoof', 0.25, 0.08, 0, 0.054, 0, { seg: 14 });
      const wallY = 0.094;
      b.box('paleStone', 0.15, 0.065, 0.05, -0.085, wallY + 0.02, 0.01, [0, 0.32, 0]);
      b.box('paleStone', 0.15, 0.065, 0.05, 0.085, wallY + 0.02, 0.01, [0, -0.32, 0]);
      b.box('paleStone', 0.075, 0.12, 0.075, 0, wallY + 0.02, 0);
      b.box('charcoal', 0.086, 0.014, 0.086, 0, wallY + 0.134 + 0.007, 0);
      const top = wallY + 0.134 + 0.014;
      for (const [cx, cz] of [[-0.047, -0.047], [0.047, -0.047], [-0.047, 0.047], [0.047, 0.047]]) {
        b.box('paleStone', 0.016, 0.022, 0.016, cx, top + 0.011, cz);
      }
      for (const [cx, cz, ry] of [[-0.12, 0.024, 0.32], [-0.06, 0.02, 0.32], [0.06, 0.02, -0.32], [0.12, 0.024, -0.32]]) {
        b.box('paleStone', 0.018, 0.022, 0.04, cx, wallY + 0.052 + 0.011, cz, [0, ry, 0]);
      }
    },
  },
  {
    id: 'CYP', name: "Petra tou Romiou (Aphrodite's Rock)", lon: 32.6222, lat: 34.6642, rot: 0.2, plinth: 0.23,
    build(b) {
      b.cyl('sandstone', 0.185, 0.195, 0.02, 0, 0.024, 0, { seg: 20 });
      b.cyl('waterBlue', 0.162, 0.162, 0.022, 0, 0.026, 0, { seg: 20 });
      b.box('charcoal', 0.10, 0.15, 0.075, -0.03, 0.102, 0, [0.05, 0.4, 0.1]);
      b.box('paleStone', 0.082, 0.115, 0.065, 0.068, 0.086, 0.02, [0, -0.3, -0.08]);
      b.cone('volcanicStone', 0.048, 0.125, 0.02, 0.09, -0.035, { seg: 6, rot: [0.1, 0.5, 0.08] });
      b.box('volcanicStone', 0.048, 0.055, 0.04, -0.095, 0.052, 0.05, [0, 0.2, 0.2]);
      b.box('volcanicStone', 0.04, 0.044, 0.04, 0.095, 0.046, -0.055, [0, 0.6, -0.15]);
    },
  },
  {
    id: 'GEO', name: 'Gergeti Trinity Church, Kazbegi', lon: 44.6206, lat: 42.6625, rot: 0.15, plinth: 0.24,
    build(b) {
      b.cone('volcanicStone', 0.26, 0.16, 0, 0.094, -0.02, { seg: 14 });
      b.cone('snow', 0.085, 0.06, 0, 0.147, -0.02, { seg: 12 });
      b.box('paleStone', 0.11, 0.018, 0.095, 0.01, 0.112, 0.075);
      const base = 0.121;
      b.box('paleStone', 0.075, 0.07, 0.065, 0.01, base + 0.035, 0.075);
      b.cyl('paleStone', 0.028, 0.032, 0.038, 0.01, base + 0.07 + 0.019, 0.075, { seg: 12 });
      b.cone('domeLead', 0.044, 0.055, 0.01, base + 0.108 + 0.0275, 0.075, { seg: 12 });
      b.box('warmBrass', 0.005, 0.03, 0.005, 0.01, base + 0.163 + 0.015, 0.075);
      b.box('paleStone', 0.032, 0.10, 0.032, -0.065, base + 0.05, 0.085);
      b.cone('domeLead', 0.026, 0.042, -0.065, base + 0.10 + 0.021, 0.085, { seg: 8 });
    },
  },
  {
    id: 'IDN', name: 'Candi Borobudur', lon: 110.20, lat: -7.61, rot: 0, plinth: 0.24,
    build(b) {
      b.box('volcanicStone', 0.32, 0.06, 0.32, 0, 0.044, 0);
      b.box('volcanicStone', 0.24, 0.06, 0.24, 0, 0.104, 0);
      b.box('paleStone', 0.16, 0.055, 0.16, 0, 0.1615, 0);
      b.cyl('volcanicStone', 0.056, 0.072, 0.07, 0, 0.224, 0, { seg: 14 });
      b.sph('volcanicStone', 0.056, 0, 0.259, 0, { ws: 12, hs: 8 });
      b.cone('warmBrass', 0.018, 0.085, 0, 0.345, 0, { seg: 8 });
      for (const [sx, sz] of [[-0.085, -0.085], [0.085, -0.085], [-0.085, 0.085], [0.085, 0.085]]) {
        b.cone('paleStone', 0.022, 0.055, sx, 0.2165, sz, { seg: 8 });
      }
    },
  },
  {
    id: 'IND', name: 'Taj Mahal', lon: 78.0421, lat: 27.1751, rot: 0.15, plinth: 0.26,
    build(b) {
      b.box('paleStone', 0.31, 0.02, 0.31, 0, 0.024, 0);
      b.box('marbleWhite', 0.20, 0.11, 0.20, 0, 0.089, 0);
      b.box('charcoal', 0.055, 0.075, 0.008, 0, 0.079, 0.101);
      b.box('charcoal', 0.008, 0.055, 0.03, 0.101, 0.0675, 0.05);
      b.box('charcoal', 0.008, 0.055, 0.03, -0.101, 0.0675, 0.05);
      b.cyl('marbleWhite', 0.062, 0.066, 0.024, 0, 0.156, 0, { seg: 16 });
      b.sph('marbleWhite', 0.07, 0, 0.168, 0, { ws: 16, hs: 8, theta: PI * 0.62 });
      b.cone('gold', 0.008, 0.06, 0, 0.258, 0, { seg: 6 });
      b.sph('marbleWhite', 0.03, -0.085, 0.144, 0, { ws: 10, hs: 6, theta: PI / 2 });
      b.sph('marbleWhite', 0.03, 0.085, 0.144, 0, { ws: 10, hs: 6, theta: PI / 2 });
      for (const [mx, mz] of [[-0.155, -0.155], [0.155, -0.155], [-0.155, 0.155], [0.155, 0.155]]) {
        b.cyl('marbleWhite', 0.011, 0.015, 0.17, mx, 0.119, mz, { seg: 8 });
        b.cyl('marbleWhite', 0.02, 0.02, 0.01, mx, 0.204, mz, { seg: 8 });
        b.cone('marbleWhite', 0.017, 0.035, mx, 0.2265, mz, { seg: 8 });
      }
    },
  },
  {
    id: 'IRN', name: 'Azadi Tower, Tehran', lon: 51.3380, lat: 35.6997, rot: 0.2, plinth: 0.24,
    build(b) {
      b.box('paleStone', 0.24, 0.035, 0.17, 0, 0.0315, 0);
      for (const sx of [-1, 1]) {
        b.spindle('marbleWhite', [sx * 0.10, 0.049, 0], [sx * 0.038, 0.30, 0], 0.02, 0.055, 6);
        b.spindle('paleStone', [sx * 0.075, 0.049, 0.04], [sx * 0.03, 0.30, 0.02], 0.014, 0.03, 6);
        b.spindle('paleStone', [sx * 0.075, 0.049, -0.04], [sx * 0.03, 0.30, -0.02], 0.014, 0.03, 6);
      }
      b.box('marbleWhite', 0.10, 0.035, 0.10, 0, 0.3175, 0);
      b.box('paleStone', 0.06, 0.03, 0.06, 0, 0.35, 0);
      b.box('paleStone', 0.028, 0.03, 0.028, 0, 0.38, 0);
    },
  },
  {
    id: 'IRQ', name: 'Malwiya Minaret, Samarra', lon: 43.8735, lat: 34.1986, rot: 0.3, plinth: 0.24,
    build(b) {
      b.box('sandstone', 0.22, 0.025, 0.22, 0, 0.0265, 0);
      const coneBase = 0.039, coneH = 0.30, coneR = 0.10;
      b.cone('sandstone', coneR, coneH, 0, coneBase + coneH / 2, 0, { seg: 18 });
      let prev = null;
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        const y = coneBase + 0.02 + t * (coneH - 0.04);
        const r = coneR * (1 - (y - coneBase) / coneH) + 0.008;
        const a = i * 0.78;
        const p = [Math.cos(a) * r, y, Math.sin(a) * r];
        if (prev) b.spindle('deepRose', prev, p, 0.009, 0.009, 5);
        prev = p;
      }
      const top = coneBase + coneH;
      b.cyl('sandstone', 0.016, 0.02, 0.05, 0, top + 0.02, 0, { seg: 8 });
      b.cone('domeLead', 0.02, 0.035, 0, top + 0.045 + 0.0175, 0, { seg: 8 });
    },
  },
  {
    id: 'ISR', name: "Bahá'í Shrine of the Báb, Haifa", lon: 34.9883, lat: 32.8124, rot: 0.1, plinth: 0.17, scale: 0.82,
    build(b) {
      b.box('leafGreen', 0.30, 0.012, 0.14, 0, 0.02, 0);
      b.box('paleStone', 0.24, 0.012, 0.12, 0, 0.032, 0);
      b.box('paleStone', 0.18, 0.012, 0.10, 0, 0.044, 0);
      b.box('cream', 0.12, 0.06, 0.095, 0, 0.074, 0);
      for (const [px, pz] of [[-0.058, -0.045], [0.058, -0.045], [-0.058, 0.045], [0.058, 0.045]]) {
        b.cyl('paleStone', 0.009, 0.009, 0.065, px, 0.0765, pz, { seg: 8 });
      }
      b.cyl('cream', 0.032, 0.036, 0.03, 0, 0.119, 0, { seg: 14 });
      b.sph('gold', 0.055, 0, 0.134, 0, { ws: 14, hs: 8, theta: PI * 0.58 });
      b.cone('warmBrass', 0.008, 0.04, 0, 0.204, 0, { seg: 6 });
      for (const [tx, tz] of [[-0.12, 0.03], [0.12, 0.03]]) {
        b.cone('leafGreen', 0.022, 0.10, tx, 0.094, tz, { seg: 7 });
      }
    },
  },
  {
    id: 'JOR', name: 'Petra Treasury (Al-Khazneh)', lon: 35.44, lat: 30.33, rot: 0.25, plinth: 0.21,
    build(b) {
      b.box('deepRose', 0.26, 0.30, 0.12, 0, 0.17, -0.04);
      b.box('roseRock', 0.21, 0.23, 0.05, 0, 0.14, 0.03);
      b.cone('roseRock', 0.11, 0.06, 0, 0.28, 0.035, { seg: 3, rot: [0, PI / 6, 0] });
      b.cyl('paleStone', 0.026, 0.022, 0.08, 0, 0.275, 0.05, { seg: 10 });
      b.box('charcoal', 0.048, 0.09, 0.02, 0, 0.075, 0.054);
    },
  },
  {
    id: 'JPN', name: 'Itsukushima Torii & Mt. Fuji', lon: 138.73, lat: 35.36, rot: -0.35, plinth: 0.25,
    build(b) {
      b.cone('charcoal', 0.18, 0.26, -0.07, 0.14, -0.07, { seg: 14 });
      b.cone('snow', 0.088, 0.125, -0.07, 0.21, -0.07, { seg: 14 });
      b.cyl('vermilion', 0.02, 0.024, 0.36, -0.05, 0.20, 0.06, { seg: 10 });
      b.cyl('vermilion', 0.02, 0.024, 0.36, 0.13, 0.20, 0.06, { seg: 10 });
      b.box('vermilion', 0.26, 0.026, 0.03, 0.04, 0.30, 0.06);
      b.box('vermilion', 0.32, 0.032, 0.045, 0.04, 0.37, 0.06);
      b.box('charcoal', 0.34, 0.018, 0.052, 0.04, 0.392, 0.06);
    },
  },
  {
    id: 'KAZ', name: 'Baiterek Tower, Astana', lon: 71.4305, lat: 51.1282, rot: 0.3, plinth: 0.22,
    build(b) {
      b.box('paleStone', 0.19, 0.02, 0.19, 0, 0.024, 0);
      b.box('cream', 0.14, 0.025, 0.14, 0, 0.0465, 0);
      b.spindle('cream', [0, 0.059, 0], [0, 0.36, 0], 0.016, 0.042, 8);
      for (const [yy, rr] of [[0.12, 0.036], [0.2, 0.03], [0.28, 0.024]]) {
        b.cyl('warmBrass', rr, rr, 0.009, 0, yy, 0, { seg: 10 });
      }
      for (let i = 0; i < 4; i++) {
        const y0 = 0.07 + i * 0.065;
        const r0 = 0.042 - i * 0.006;
        b.spindle('warmBrass', [-r0, y0, 0], [r0 * 0.85, y0 + 0.065, 0], 0.003, 0.003, 4);
        b.spindle('warmBrass', [r0, y0, 0], [-r0 * 0.85, y0 + 0.065, 0], 0.003, 0.003, 4);
      }
      b.sph('gold', 0.058, 0, 0.40, 0, { ws: 16, hs: 10 });
      b.cone('gold', 0.012, 0.06, 0, 0.483, 0, { seg: 8 });
    },
  },
  {
    id: 'KGZ', name: 'Burana Tower, Tokmok', lon: 75.2501, lat: 42.7463, rot: 0.25, plinth: 0.2,
    build(b) {
      b.cyl('redBrick', 0.056, 0.076, 0.03, 0, 0.029, 0, { seg: 12 });
      b.cyl('redBrick', 0.038, 0.056, 0.26, 0, 0.174, 0, { seg: 14 });
      b.cyl('cream', 0.05, 0.053, 0.01, 0, 0.11, 0, { seg: 14 });
      b.cyl('cream', 0.044, 0.047, 0.01, 0, 0.2, 0, { seg: 14 });
      b.cyl('cream', 0.036, 0.04, 0.012, 0, 0.29, 0, { seg: 14 });
      b.cyl('redBrick', 0.044, 0.04, 0.026, 0, 0.317, 0, { seg: 12 });
      b.cone('domeLead', 0.036, 0.055, 0, 0.3705, 0, { seg: 10 });
      b.box('sandstone', 0.13, 0.09, 0.03, 0, 0.089, 0.085);
      b.box('charcoal', 0.045, 0.06, 0.012, 0, 0.074, 0.098);
    },
  },
  {
    id: 'KHM', name: 'Angkor Wat', lon: 103.8670, lat: 13.4125, rot: 0.2, plinth: 0.26,
    build(b) {
      b.box('paleStone', 0.34, 0.024, 0.28, 0, 0.026, 0);
      b.box('waterBlue', 0.312, 0.026, 0.252, 0, 0.028, 0);
      b.box('sandstone', 0.275, 0.032, 0.215, 0, 0.046, 0);
      b.box('sandstone', 0.215, 0.032, 0.165, 0, 0.076, 0);
      b.box('sandstone', 0.158, 0.034, 0.124, 0, 0.108, 0);
      const base = 0.125;
      let ty = base;
      b.box('sandstone', 0.078, 0.046, 0.078, 0, ty + 0.023, 0); ty += 0.046;
      b.cone('sandstone', 0.054, 0.072, 0, ty + 0.036, 0, { seg: 8 }); ty += 0.064;
      b.cone('sandstone', 0.038, 0.068, 0, ty + 0.034, 0, { seg: 8 }); ty += 0.062;
      b.cone('sandstone', 0.022, 0.078, 0, ty + 0.039, 0, { seg: 8 });
      for (const [cx, cz] of [[-0.078, -0.058], [0.078, -0.058], [-0.078, 0.058], [0.078, 0.058]]) {
        b.box('sandstone', 0.042, 0.05, 0.042, cx, base + 0.025, cz);
        b.cone('sandstone', 0.032, 0.046, cx, base + 0.072, cz, { seg: 8 });
        b.cone('sandstone', 0.021, 0.046, cx, base + 0.114, cz, { seg: 8 });
        b.cone('sandstone', 0.012, 0.056, cx, base + 0.16, cz, { seg: 8 });
      }
    },
  },
  {
    id: 'KOR', name: 'Gyeongbokgung Pavilion, Seoul', lon: 126.98, lat: 37.58, rot: 0, plinth: 0.21,
    build(b) {
      b.box('paleStone', 0.28, 0.045, 0.22, 0, 0.048, 0);
      b.box('vermilion', 0.20, 0.11, 0.14, 0, 0.125, 0);
      b.cone('celadonRoof', 0.21, 0.075, 0, 0.21, 0, { seg: 4, rot: [0, PI / 4, 0] });
      b.box('vermilion', 0.12, 0.06, 0.09, 0, 0.25, 0);
      b.cone('celadonRoof', 0.145, 0.065, 0, 0.305, 0, { seg: 4, rot: [0, PI / 4, 0] });
      b.box('warmBrass', 0.11, 0.016, 0.018, 0, 0.335, 0);
    },
  },
  {
    id: 'KWT', name: 'Kuwait Towers', lon: 48.0032, lat: 29.3894, rot: 0.35, plinth: 0.19, scale: 0.88,
    build(b) {
      b.box('paleStone', 0.30, 0.016, 0.09, 0.04, 0.024, 0);
      b.spindle('silver', [0, 0.03, 0], [0, 0.44, 0], 0.007, 0.02, 6);
      b.sph('turquoise', 0.056, 0, 0.20, 0, { ws: 14, hs: 8 });
      b.sph('turquoise', 0.042, 0, 0.33, 0, { ws: 14, hs: 8 });
      b.cone('warmBrass', 0.01, 0.05, 0, 0.465, 0, { seg: 6 });
      b.spindle('silver', [0.125, 0.03, 0.01], [0.125, 0.34, 0.01], 0.006, 0.016, 6);
      b.sph('turquoise', 0.042, 0.125, 0.21, 0.01, { ws: 12, hs: 8 });
      b.sph('turquoise', 0.024, 0.125, 0.30, 0.01, { ws: 10, hs: 6 });
      b.cone('warmBrass', 0.008, 0.035, 0.125, 0.3575, 0.01, { seg: 6 });
      b.spindle('silver', [0.215, 0.03, -0.01], [0.215, 0.22, -0.01], 0.005, 0.013, 6);
      b.sph('turquoise', 0.03, 0.215, 0.16, -0.01, { ws: 10, hs: 6 });
      b.cone('warmBrass', 0.006, 0.03, 0.215, 0.235, -0.01, { seg: 6 });
    },
  },
  {
    id: 'LAO', name: 'Pha That Luang, Vientiane', lon: 102.6330, lat: 17.9770, rot: 0.2, plinth: 0.24,
    build(b) {
      b.box('paleStone', 0.24, 0.03, 0.24, 0, 0.029, 0);
      b.box('paleStone', 0.19, 0.03, 0.19, 0, 0.059, 0);
      b.box('paleStone', 0.15, 0.03, 0.15, 0, 0.089, 0);
      let y = 0.104;
      b.cyl('gold', 0.032, 0.056, 0.09, 0, y + 0.045, 0, { seg: 12 }); y += 0.09;
      b.cone('gold', 0.045, 0.075, 0, y + 0.03, 0, { seg: 12 }); y += 0.06;
      b.cone('gold', 0.03, 0.045, 0, y + 0.0325, 0, { seg: 12 }); y += 0.045;
      b.cone('gold', 0.012, 0.07, 0, y + 0.035, 0, { seg: 8 });
      for (const [sx, sz] of [[-0.082, -0.082], [0.082, -0.082], [-0.082, 0.082], [0.082, 0.082]]) {
        b.cyl('gold', 0.012, 0.022, 0.05, sx, 0.129, sz, { seg: 8 });
        b.cone('gold', 0.014, 0.045, sx, 0.1765, sz, { seg: 8 });
      }
    },
  },
  {
    id: 'LBN', name: 'Our Lady of Lebanon, Harissa', lon: 35.6500, lat: 33.9800, rot: 0.1, plinth: 0.17, scale: 0.82,
    build(b) {
      b.cone('sandstone', 0.2, 0.10, 0, 0.064, -0.02, { seg: 12 });
      b.cyl('paleStone', 0.055, 0.08, 0.07, 0, 0.144, -0.01, { seg: 10 });
      b.cyl('paleStone', 0.04, 0.055, 0.03, 0, 0.194, -0.01, { seg: 10 });
      b.spindle('marbleWhite', [-0.01, 0.209, -0.01], [-0.01, 0.40, -0.01], 0.012, 0.03, 8);
      b.sph('marbleWhite', 0.019, -0.01, 0.415, -0.01, { ws: 10, hs: 8 });
      b.cone('gold', 0.012, 0.03, -0.01, 0.448, -0.01, { seg: 6 });
      b.spindle('marbleWhite', [-0.01, 0.37, -0.01], [-0.085, 0.335, -0.01], 0.008, 0.011, 6);
      b.spindle('marbleWhite', [-0.01, 0.37, -0.01], [0.065, 0.335, -0.01], 0.008, 0.011, 6);
    },
  },
  {
    id: 'LKA', name: 'Sigiriya Lion Rock', lon: 80.7603, lat: 7.9569, rot: 0.3, plinth: 0.25,
    build(b) {
      b.cyl('volcanicStone', 0.125, 0.195, 0.23, 0, 0.13, -0.015, { seg: 9 });
      b.box('paleStone', 0.18, 0.024, 0.125, 0, 0.255, -0.015);
      b.box('volcanicStone', 0.096, 0.034, 0.06, 0, 0.282, -0.025);
      b.box('charcoal', 0.035, 0.032, 0.01, 0, 0.282, 0.02);
      b.box('sandstone', 0.175, 0.018, 0.075, 0, 0.024, 0.145);
      b.box('waterBlue', 0.15, 0.02, 0.054, 0, 0.026, 0.145);
      b.box('leafGreen', 0.05, 0.012, 0.22, -0.105, 0.022, 0.02, [0, 0.22, 0]);
      b.box('leafGreen', 0.05, 0.012, 0.22, 0.105, 0.022, 0.02, [0, -0.22, 0]);
      b.box('charcoal', 0.06, 0.05, 0.048, -0.14, 0.042, -0.07, [0, 0.4, 0.2]);
      b.box('charcoal', 0.048, 0.042, 0.04, 0.145, 0.038, -0.05, [0, 1.1, -0.15]);
    },
  },
  {
    id: 'MDV', name: 'Malé Overwater Villas', lon: 73.5060, lat: 4.1755, rot: 0.2, plinth: 0.18, scale: 0.84,
    build(b) {
      b.cyl('sandstone', 0.155, 0.165, 0.018, 0, 0.022, 0, { seg: 20 });
      b.cyl('waterBlue', 0.138, 0.138, 0.02, 0, 0.024, 0, { seg: 20 });
      b.cyl('sandstone', 0.095, 0.105, 0.016, 0, 0.04, -0.058, { seg: 16 });
      b.spindle('mudBrick', [0.03, 0.046, -0.058], [0.045, 0.19, -0.058], 0.005, 0.008, 5);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * PI * 2;
        b.spindle('leafGreen', [0.045, 0.19, -0.058], [0.045 + Math.cos(a) * 0.065, 0.165, -0.058 + Math.sin(a) * 0.065], 0.003, 0.012, 4);
      }
      b.spindle('mudBrick', [-0.028, 0.046, -0.072], [-0.018, 0.155, -0.072], 0.004, 0.007, 5);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * PI * 2 + 0.6;
        b.spindle('leafGreen', [-0.018, 0.155, -0.072], [-0.018 + Math.cos(a) * 0.052, 0.135, -0.072 + Math.sin(a) * 0.052], 0.003, 0.01, 4);
      }
      b.box('terracotta', 0.24, 0.008, 0.016, 0.01, 0.102, 0.065);
      for (const vx of [-0.075, 0.012, 0.098]) {
        b.cyl('terracotta', 0.006, 0.007, 0.075, vx, 0.062, 0.065, { seg: 5 });
        b.box('cream', 0.056, 0.032, 0.046, vx, 0.118, 0.065);
        b.cone('terracotta', 0.046, 0.042, vx, 0.154, 0.065, { seg: 4, rot: [0, PI / 4, 0] });
      }
    },
  },
  {
    id: 'MMR', name: 'Shwedagon Pagoda, Yangon', lon: 96.1497, lat: 16.7980, rot: 0.2, plinth: 0.24,
    build(b) {
      b.cyl('paleStone', 0.165, 0.175, 0.024, 0, 0.028, 0, { seg: 18 });
      const base = 0.04;
      b.cyl('gold', 0.135, 0.152, 0.032, 0, base + 0.016, 0, { seg: 18 });
      b.cyl('gold', 0.112, 0.13, 0.038, 0, base + 0.051, 0, { seg: 18 });
      b.cyl('gold', 0.088, 0.106, 0.044, 0, base + 0.092, 0, { seg: 18 });
      b.sph('gold', 0.082, 0, base + 0.115, 0, { ws: 16, hs: 8, theta: PI * 0.62 });
      b.cone('gold', 0.058, 0.18, 0, base + 0.268, 0, { seg: 12 });
      b.cyl('gold', 0.034, 0.046, 0.038, 0, base + 0.345, 0, { seg: 12 });
      b.cone('gold', 0.028, 0.066, 0, base + 0.386, 0, { seg: 8 });
      b.cone('warmBrass', 0.012, 0.052, 0, base + 0.445, 0, { seg: 6 });
      for (const [sx, sz] of [[-0.105, -0.105], [0.105, -0.105], [-0.105, 0.105], [0.105, 0.105]]) {
        b.cyl('gold', 0.014, 0.02, 0.04, sx, base + 0.022, sz, { seg: 8 });
        b.cone('gold', 0.02, 0.06, sx, base + 0.072, sz, { seg: 8 });
      }
    },
  },
  {
    id: 'MNG', name: 'Genghis Khan Equestrian Statue', lon: 106.8910, lat: 47.8080, rot: 0.35, plinth: 0.24,
    build(b) {
      b.cyl('silver', 0.13, 0.15, 0.05, 0, 0.039, 0, { seg: 16 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * PI * 2;
        b.cyl('cream', 0.008, 0.009, 0.05, Math.cos(a) * 0.125, 0.039, Math.sin(a) * 0.125, { seg: 5 });
      }
      b.cyl('paleStone', 0.115, 0.115, 0.012, 0, 0.07, 0, { seg: 16 });
      const deck = 0.076;
      for (const [lx, lz] of [[-0.03, 0.022], [0.03, 0.022], [-0.03, -0.022], [0.03, -0.022]]) {
        b.cyl('silver', 0.007, 0.009, 0.09, lx, deck + 0.045, lz, { seg: 6 });
      }
      b.spindle('silver', [-0.055, 0.165, 0], [0.05, 0.17, 0], 0.033, 0.033, 8);
      b.spindle('silver', [0.045, 0.18, 0], [0.095, 0.255, 0], 0.02, 0.024, 6);
      b.spindle('silver', [0.095, 0.255, 0], [0.14, 0.235, 0], 0.012, 0.018, 6);
      b.spindle('silver', [0.005, 0.195, 0], [0.012, 0.285, 0], 0.018, 0.024, 6);
      b.sph('silver', 0.016, 0.014, 0.30, 0, { ws: 8, hs: 6 });
      b.spindle('silver', [0.01, 0.26, 0], [0.07, 0.25, 0], 0.007, 0.009, 5);
    },
  },
  {
    id: 'MYS', name: 'Petronas Twin Towers, Kuala Lumpur', lon: 101.7117, lat: 3.1578, rot: 0.4, plinth: 0.25,
    build(b) {
      b.box('paleStone', 0.28, 0.026, 0.15, 0, 0.029, 0);
      for (const sx of [-1, 1]) {
        const tx = sx * 0.072;
        let y = 0.042;
        b.cyl('silver', 0.036, 0.044, 0.15, tx, y + 0.075, 0, { seg: 8 }); y += 0.15;
        b.cyl('warmBrass', 0.038, 0.04, 0.011, tx, y, 0, { seg: 8 });
        b.cyl('glassTower', 0.028, 0.036, 0.13, tx, y + 0.065, 0, { seg: 8 }); y += 0.13;
        b.cyl('warmBrass', 0.03, 0.032, 0.01, tx, y, 0, { seg: 8 });
        b.cyl('silver', 0.019, 0.028, 0.11, tx, y + 0.055, 0, { seg: 8 }); y += 0.11;
        b.cone('silver', 0.017, 0.042, tx, y + 0.021, 0, { seg: 8 }); y += 0.042;
        b.spindle('silver', [tx, y, 0], [tx, y + 0.105, 0], 0.0025, 0.0085, 6);
      }
      b.box('silver', 0.11, 0.015, 0.024, 0, 0.245, 0);
      b.box('warmBrass', 0.11, 0.005, 0.028, 0, 0.256, 0);
    },
  },
  {
    id: 'NPL', name: 'Boudhanath Stupa, Kathmandu', lon: 85.15, lat: 27.18, rot: 0.15, plinth: 0.16, scale: 0.84,
    build(b) {
      b.cyl('paleStone', 0.165, 0.185, 0.028, 0, 0.026, 0, { seg: 18 });
      b.cyl('paleStone', 0.138, 0.156, 0.028, 0, 0.054, 0, { seg: 18 });
      b.sph('marbleWhite', 0.125, 0, 0.068, 0, { ws: 18, hs: 8, theta: PI / 2 });
      b.box('gold', 0.062, 0.05, 0.062, 0, 0.234, 0);
      b.cone('gold', 0.05, 0.11, 0, 0.309, 0, { seg: 8 });
      b.cyl('gold', 0.036, 0.036, 0.008, 0, 0.285, 0, { seg: 12 });
      b.cyl('gold', 0.03, 0.03, 0.008, 0, 0.31, 0, { seg: 12 });
      b.cyl('gold', 0.024, 0.024, 0.008, 0, 0.335, 0, { seg: 12 });
      b.cone('warmBrass', 0.01, 0.04, 0, 0.384, 0, { seg: 6 });
      const flagMats = ['saffron', 'vermilion', 'cobalt', 'leafGreen'];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * PI * 2 + PI / 4;
        b.spindle('charcoal', [0, 0.37, 0], [Math.cos(a) * 0.2, 0.1, Math.sin(a) * 0.2], 0.0015, 0.0015, 4);
        b.box(flagMats[i], 0.024, 0.024, 0.004, Math.cos(a) * 0.1, 0.24, Math.sin(a) * 0.1, [0, -a + PI / 2, 0]);
      }
    },
  },
  {
    id: 'OMN', name: 'Sultan Qaboos Grand Mosque, Muscat', lon: 58.4053, lat: 23.5892, rot: 0.2, plinth: 0.26,
    build(b) {
      b.box('paleStone', 0.27, 0.025, 0.20, 0, 0.0265, 0);
      b.box('cream', 0.19, 0.085, 0.14, 0.02, 0.0815, 0);
      b.cyl('cream', 0.064, 0.07, 0.022, 0.02, 0.135, 0, { seg: 16 });
      b.sph('turquoise', 0.072, 0.02, 0.157, 0, { ws: 16, hs: 8, theta: PI * 0.58 });
      b.cone('warmBrass', 0.01, 0.045, 0.02, 0.249, 0, { seg: 6 });
      b.sph('turquoise', 0.03, -0.085, 0.124, 0.03, { ws: 10, hs: 6, theta: PI / 2 });
      b.sph('turquoise', 0.03, -0.085, 0.124, -0.03, { ws: 10, hs: 6, theta: PI / 2 });
      b.cyl('paleStone', 0.016, 0.022, 0.30, -0.12, 0.189, -0.06, { seg: 10 });
      b.cyl('cream', 0.028, 0.026, 0.012, -0.12, 0.339, -0.06, { seg: 10 });
      b.cone('turquoise', 0.022, 0.05, -0.12, 0.37, -0.06, { seg: 10 });
      for (const cx of [-0.12, -0.09, 0.12]) b.box('cream', 0.02, 0.05, 0.02, cx, 0.064, 0.07);
    },
  },
  {
    id: 'PAK', name: 'Faisal Mosque, Islamabad', lon: 73.0373, lat: 33.7297, rot: 0.15, plinth: 0.26,
    build(b) {
      b.box('paleStone', 0.28, 0.025, 0.24, 0, 0.0265, 0);
      b.box('cream', 0.20, 0.05, 0.17, 0, 0.064, 0);
      b.cone('marbleWhite', 0.14, 0.15, 0, 0.129, 0, { seg: 4, rot: [0, PI / 4, 0] });
      b.cone('marbleWhite', 0.14, 0.15, 0, 0.134, 0, { seg: 4, rot: [0, 0, 0] });
      for (const [mx, mz] of [[-0.13, -0.1], [0.13, -0.1], [-0.13, 0.1], [0.13, 0.1]]) {
        b.spindle('marbleWhite', [mx, 0.039, mz], [mx, 0.40, mz], 0.004, 0.011, 6);
        b.cyl('paleStone', 0.014, 0.012, 0.01, mx, 0.33, mz, { seg: 8 });
        b.cone('marbleWhite', 0.012, 0.03, mx, 0.415, mz, { seg: 6 });
      }
    },
  },
  {
    id: 'PHL', name: 'Mayon Volcano, Albay', lon: 123.6856, lat: 13.2578, rot: 0.2, plinth: 0.26,
    build(b) {
      b.cyl('leafGreen', 0.26, 0.28, 0.012, 0, 0.02, 0, { seg: 18 });
      b.cone('leafGreen', 0.24, 0.10, 0, 0.064, 0, { seg: 16 });
      b.cone('leafGreen', 0.18, 0.22, 0, 0.19, 0, { seg: 16 });
      b.sph('domeLead', 0.03, 0.005, 0.30, 0, { ws: 8, hs: 6 });
      b.sph('snow', 0.022, 0.03, 0.335, 0.01, { ws: 8, hs: 6 });
      b.sph('snow', 0.016, 0.055, 0.36, 0.025, { ws: 6, hs: 5 });
    },
  },
  {
    id: 'PRK', name: 'Juche Tower, Pyongyang', lon: 125.7597, lat: 39.0178, rot: 0.2, plinth: 0.22,
    build(b) {
      b.box('paleStone', 0.18, 0.02, 0.18, 0, 0.024, 0);
      b.spindle('cream', [0, 0.034, 0], [0, 0.44, 0], 0.022, 0.036, 8);
      for (const yy of [0.1, 0.19, 0.28, 0.37]) {
        const r = 0.036 - ((yy - 0.034) / (0.44 - 0.034)) * 0.014 + 0.002;
        b.cyl('warmBrass', r, r, 0.008, 0, yy, 0, { seg: 10 });
      }
      b.cone('vermilion', 0.034, 0.085, 0, 0.475, 0, { seg: 8 });
      b.cone('saffron', 0.018, 0.05, 0.008, 0.49, 0.004, { seg: 6 });
      for (const sx of [-1, 1]) b.box('paleStone', 0.03, 0.12, 0.03, sx * 0.09, 0.094, 0);
    },
  },
  {
    id: 'PSE', name: 'Dome of the Rock, Jerusalem', lon: 35.2354, lat: 31.7781, rot: 0.2, plinth: 0.17, scale: 0.80,
    build(b) {
      b.box('paleStone', 0.26, 0.022, 0.2, 0, 0.025, 0);
      b.cyl('cobalt', 0.085, 0.088, 0.07, 0, 0.071, 0, { seg: 8 });
      b.cyl('cream', 0.07, 0.074, 0.03, 0, 0.121, 0, { seg: 16 });
      b.sph('gold', 0.075, 0, 0.136, 0, { ws: 16, hs: 8, theta: PI * 0.58 });
      b.cone('gold', 0.008, 0.05, 0, 0.231, 0, { seg: 6 });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * PI * 2 + PI / 4;
        b.box('charcoal', 0.026, 0.05, 0.012, Math.cos(a) * 0.088, 0.062, Math.sin(a) * 0.088, [0, -a + PI / 2, 0]);
      }
      for (const [cx, cz] of [[-0.1, -0.075], [0.1, -0.075], [-0.1, 0.075], [0.1, 0.075]]) {
        b.sph('gold', 0.016, cx, 0.036, cz, { ws: 8, hs: 5, theta: PI / 2 });
      }
    },
  },
  {
    id: 'QAT', name: 'Museum of Islamic Art, Doha', lon: 51.5389, lat: 25.2952, rot: 0.3, plinth: 0.19, scale: 0.86,
    build(b) {
      b.box('paleStone', 0.28, 0.02, 0.19, 0, 0.024, 0);
      b.box('waterBlue', 0.252, 0.022, 0.162, 0, 0.026, 0);
      b.box('paleStone', 0.225, 0.02, 0.125, 0, 0.04, -0.01);
      b.box('cream', 0.15, 0.075, 0.11, -0.01, 0.088, -0.01);
      b.box('sandstone', 0.11, 0.065, 0.085, 0.015, 0.158, -0.01, [0, 0.12, 0]);
      b.box('cream', 0.072, 0.055, 0.062, -0.005, 0.218, -0.015, [0, -0.12, 0]);
      for (const wy of [0.082, 0.145, 0.21]) b.box('darkGlass', 0.022, 0.018, 0.008, 0.02, wy, 0.046);
      b.spindle('mudBrick', [-0.095, 0.046, 0.065], [0.095, 0.046, 0.065], 0.012, 0.012, 6);
      b.box('snow', 0.046, 0.03, 0.004, -0.01, 0.092, 0.065);
    },
  },
  {
    id: 'SAU', name: 'Kingdom Centre, Riyadh', lon: 46.6744, lat: 24.7114, rot: 0.25, plinth: 0.22,
    build(b) {
      b.box('paleStone', 0.2, 0.016, 0.13, 0, 0.022, 0);
      b.box('darkGlass', 0.15, 0.26, 0.10, 0, 0.144, 0);
      b.box('darkGlass', 0.042, 0.16, 0.10, -0.054, 0.354, 0);
      b.box('darkGlass', 0.042, 0.16, 0.10, 0.054, 0.354, 0);
      b.box('silver', 0.15, 0.028, 0.10, 0, 0.448, 0);
      b.box('warmBrass', 0.15, 0.006, 0.102, 0, 0.465, 0);
      for (const fx of [-0.04, 0, 0.04]) b.box('glassTower', 0.008, 0.26, 0.102, fx, 0.144, 0);
    },
  },
  {
    id: 'SGP', name: 'Marina Bay Sands', lon: 103.86, lat: 1.26, rot: 0.4, plinth: 0.16, scale: 0.76,
    build(b) {
      b.box('paleStone', 0.27, 0.022, 0.13, 0, 0.027, 0);
      for (const offset of [-0.082, 0, 0.082]) {
        b.box('glassTower', 0.046, 0.33, 0.074, offset, 0.203, 0);
      }
      b.box('paleStone', 0.30, 0.028, 0.098, 0.016, 0.382, 0);
      b.box('warmBrass', 0.308, 0.012, 0.102, 0.016, 0.402, 0);
    },
  },
  {
    id: 'SYR', name: 'Krak des Chevaliers', lon: 36.2942, lat: 34.7569, rot: 0.3, plinth: 0.24,
    build(b) {
      b.cone('sandstone', 0.23, 0.09, 0, 0.059, 0, { seg: 12 });
      b.box('paleStone', 0.25, 0.085, 0.19, 0, 0.1265, 0);
      b.box('sandstone', 0.17, 0.06, 0.13, 0, 0.199, 0);
      for (const [tx, tz] of [[-0.108, -0.078], [0.108, -0.078], [-0.108, 0.078], [0.108, 0.078]]) {
        b.cyl('paleStone', 0.03, 0.034, 0.14, tx, 0.154, tz, { seg: 10 });
        b.cone('domeLead', 0.032, 0.03, tx, 0.239, tz, { seg: 10 });
      }
      b.box('charcoal', 0.04, 0.06, 0.015, 0, 0.116, 0.098);
      b.box('sandstone', 0.07, 0.02, 0.02, 0, 0.152, 0.098);
    },
  },
  {
    id: 'THA', name: 'Wat Arun, Bangkok', lon: 100.4927, lat: 13.7437, rot: 0.2, plinth: 0.24,
    build(b) {
      b.box('paleStone', 0.25, 0.026, 0.25, 0, 0.029, 0);
      b.box('cream', 0.19, 0.026, 0.19, 0, 0.055, 0);
      b.cyl('cream', 0.068, 0.09, 0.07, 0, 0.103, 0, { seg: 8 });
      b.spindle('cream', [0, 0.135, 0], [0, 0.47, 0], 0.008, 0.066, 8);
      for (const [yy, rr] of [[0.185, 0.062], [0.255, 0.049], [0.325, 0.036], [0.395, 0.024]]) {
        b.cyl('paleStone', rr, rr, 0.014, 0, yy, 0, { seg: 8 });
      }
      b.cone('warmBrass', 0.014, 0.055, 0, 0.495, 0, { seg: 8 });
      for (const [sx, sz] of [[-0.088, -0.088], [0.088, -0.088], [-0.088, 0.088], [0.088, 0.088]]) {
        b.spindle('cream', [sx, 0.042, sz], [sx, 0.24, sz], 0.006, 0.028, 6);
        b.cyl('paleStone', 0.018, 0.022, 0.014, sx, 0.14, sz, { seg: 6 });
      }
    },
  },
  {
    id: 'TJK', name: 'Hisor Fortress Gate', lon: 68.7800, lat: 38.5380, rot: 0.15, plinth: 0.24,
    build(b) {
      b.box('mudBrick', 0.27, 0.14, 0.10, 0, 0.084, 0);
      for (let i = -2; i <= 2; i++) b.box('mudBrick', 0.03, 0.022, 0.02, i * 0.045, 0.165, 0.04);
      for (const sx of [-1, 1]) {
        b.cyl('mudBrick', 0.05, 0.058, 0.2, sx * 0.095, 0.114, 0.035, { seg: 12 });
        b.cyl('mudBrick', 0.06, 0.06, 0.016, sx * 0.095, 0.222, 0.035, { seg: 12 });
        b.cone('sandstone', 0.05, 0.04, sx * 0.095, 0.242, 0.035, { seg: 12 });
        b.cyl('mudBrick', 0.03, 0.034, 0.04, sx * 0.095, 0.26, 0.035, { seg: 8 });
      }
      b.box('charcoal', 0.05, 0.085, 0.02, 0, 0.0565, 0.05);
      b.box('sandstone', 0.09, 0.014, 0.03, 0, 0.106, 0.05);
    },
  },
  {
    id: 'TKM', name: 'Darvaza Gas Crater', lon: 58.4397, lat: 40.2526, rot: 0.3, plinth: 0.26,
    build(b) {
      b.cyl('sandstone', 0.21, 0.24, 0.028, 0, 0.028, 0, { seg: 18 });
      b.cyl('charcoal', 0.15, 0.165, 0.022, 0, 0.053, 0, { seg: 16 });
      b.cyl('ember', 0.09, 0.098, 0.006, 0, 0.058, 0, { seg: 16 });
      for (const [rx, rz, s] of [[-0.13, 0.06, 0.03], [0.12, -0.08, 0.026], [0.08, 0.11, 0.022], [-0.06, -0.12, 0.024]]) {
        b.box('charcoal', s, s, s, rx, 0.042 + s / 2, rz, [0.3, rx * 10, 0.2]);
      }
      for (const [fx, fz, fh] of [[-0.03, 0.02, 0.05], [0.035, -0.015, 0.045], [0.0, 0.045, 0.035]]) {
        b.cone('ember', fh * 0.3, fh, fx, 0.06 + fh / 2, fz, { seg: 5 });
      }
    },
  },
  {
    id: 'TLS', name: 'Cristo Rei of Dili', lon: 125.5960, lat: -8.5560, rot: 0.2, plinth: 0.24,
    build(b) {
      b.cone('sandstone', 0.22, 0.085, 0, 0.0565, 0, { seg: 14 });
      b.cyl('paleStone', 0.055, 0.07, 0.05, 0, 0.11, 0, { seg: 12 });
      b.sph('paleStone', 0.052, 0, 0.15, 0, { ws: 14, hs: 8 });
      b.spindle('marbleWhite', [0, 0.19, 0], [0, 0.42, 0], 0.013, 0.028, 8);
      b.sph('marbleWhite', 0.016, 0, 0.435, 0, { ws: 8, hs: 6 });
      b.spindle('marbleWhite', [0, 0.375, 0], [-0.075, 0.375, 0], 0.006, 0.009, 5);
      b.spindle('marbleWhite', [0, 0.375, 0], [0.075, 0.375, 0], 0.006, 0.009, 5);
    },
  },
  {
    id: 'TUR', name: 'Hagia Sophia, Istanbul', lon: 29.0, lat: 41.0, rot: 0, plinth: 0.24,
    build(b) {
      b.box('terracotta', 0.24, 0.11, 0.22, 0, 0.08, 0);
      b.sph('domeLead', 0.095, 0, 0.132, 0, { ws: 16, hs: 8, theta: PI * 0.55 });
      b.cone('warmBrass', 0.012, 0.045, 0, 0.245, 0, { seg: 8 });
      for (const [mx, mz] of [[-0.14, -0.12], [0.14, -0.12], [-0.14, 0.12], [0.14, 0.12]]) {
        b.cyl('paleStone', 0.012, 0.016, 0.27, mx, 0.155, mz, { seg: 8 });
        b.cone('domeLead', 0.014, 0.055, mx, 0.31, mz, { seg: 8 });
      }
    },
  },
  {
    id: 'UZB', name: 'Registan, Samarkand', lon: 66.9758, lat: 39.6547, rot: 0.15, plinth: 0.28,
    build(b) {
      b.box('sandstone', 0.36, 0.02, 0.22, 0, 0.024, 0);
      const wings = [[-0.115, -0.02, 0.55, 0.10], [0.115, -0.02, -0.55, 0.10], [0, 0.005, 0, 0.135]];
      for (const [cx, cz, ry, w] of wings) {
        const d = 0.075;
        const c = Math.cos(ry), s = Math.sin(ry);
        const off = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
        b.box('terracotta', w, 0.115, d, cx, 0.0915, cz, [0, ry, 0]);
        let [px, pz] = off(0, d / 2 + 0.012);
        b.box('terracotta', w * 0.5, 0.14, 0.028, px, 0.104, pz, [0, ry, 0]);
        [px, pz] = off(0, d / 2 + 0.03);
        b.box('charcoal', w * 0.24, 0.06, 0.01, px, 0.084, pz, [0, ry, 0]);
        for (const side of [-0.3, 0.3]) {
          [px, pz] = off(side * w, -d * 0.2);
          b.sph('turquoise', w * 0.28, px, 0.149, pz, { ws: 12, hs: 6, theta: PI / 2 });
        }
        for (const side of [-1, 1]) {
          [px, pz] = off(side * (w / 2 + 0.004), d / 2 + 0.01);
          b.cyl('redBrick', 0.009, 0.013, 0.19, px, 0.129, pz, { seg: 6 });
          b.cone('turquoise', 0.016, 0.04, px, 0.244, pz, { seg: 6 });
        }
      }
    },
  },
  {
    id: 'VNM', name: 'One Pillar Pagoda, Hanoi', lon: 105.8335, lat: 21.0358, rot: 0.2, plinth: 0.18,
    build(b) {
      b.cyl('paleStone', 0.138, 0.148, 0.022, 0, 0.026, 0, { seg: 8 });
      b.cyl('waterBlue', 0.118, 0.118, 0.024, 0, 0.028, 0, { seg: 8 });
      b.cyl('paleStone', 0.034, 0.048, 0.038, 0, 0.052, 0, { seg: 10 });
      b.cyl('paleStone', 0.024, 0.03, 0.165, 0, 0.152, 0, { seg: 10 });
      b.box('paleStone', 0.155, 0.022, 0.155, 0, 0.244, 0);
      b.box('vermilion', 0.112, 0.068, 0.112, 0, 0.289, 0);
      b.cone('celadonRoof', 0.118, 0.072, 0, 0.359, 0, { seg: 4, rot: [0, PI / 4, 0] });
      b.cone('warmBrass', 0.014, 0.04, 0, 0.415, 0, { seg: 6 });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * PI * 2 + PI / 4;
        b.sph('snow', 0.022, Math.cos(a) * 0.082, 0.246, Math.sin(a) * 0.082, { ws: 6, hs: 4 });
      }
    },
  },
  {
    id: 'YEM', name: "Old City of Sana'a", lon: 44.2066, lat: 15.3547, rot: 0.2, plinth: 0.26,
    build(b) {
      b.box('sandstone', 0.26, 0.02, 0.22, 0, 0.024, 0);
      const towers = [
        [-0.065, -0.045, 0.07, 0.24, 0.06],
        [0.01, -0.055, 0.075, 0.28, 0.065],
        [0.085, -0.04, 0.068, 0.22, 0.058],
        [-0.03, 0.05, 0.07, 0.2, 0.06],
        [0.055, 0.055, 0.068, 0.23, 0.058],
      ];
      for (const [tx, tz, w, h, d] of towers) {
        b.box('mudBrick', w, h, d, tx, 0.034 + h / 2, tz);
        for (const t of [0.35, 0.65, 0.92]) {
          b.box('cream', w + 0.008, 0.008, d + 0.008, tx, 0.034 + h * t, tz);
        }
        for (const wx of [-w * 0.22, w * 0.22]) {
          b.box('cobalt', 0.014, 0.014, 0.006, tx + wx, 0.034 + h * 0.8, tz + d / 2 + 0.002);
        }
        b.box('cream', w * 0.28, 0.012, d * 0.28, tx, 0.034 + h + 0.006, tz);
      }
    },
  },
];

export function createCountryLandmarks({
  project, sampleSurface, modelHeight, materials: sharedMaterials = {},
  trackGeometry = (g) => g, trackMaterial = (m) => m,
}) {
  const materials = {};
  for (const [name, spec] of Object.entries(LANDMARK_PALETTE)) {
    materials[name] = sharedMaterials[name] || trackMaterial(new MeshStandardMaterial(spec));
  }

  const geoCache = new Map();
  const template = (key, make) => {
    let g = geoCache.get(key);
    if (!g) { g = trackGeometry(make()); geoCache.set(key, g); }
    return g;
  };
  const boxGeo = (w, h, d) => template(`b:${r4(w)}:${r4(h)}:${r4(d)}`, () => new BoxGeometry(w, h, d));
  const cylGeo = (rt, rb, h, seg) => template(`c:${r4(rt)}:${r4(rb)}:${r4(h)}:${seg}`, () => new CylinderGeometry(rt, rb, h, seg));
  const coneGeo = (r, h, seg) => template(`k:${r4(r)}:${r4(h)}:${seg}`, () => new ConeGeometry(r, h, seg));
  const sphGeo = (r, ws, hs, theta) => template(`s:${r4(r)}:${ws}:${hs}:${r4(theta)}`, () => new SphereGeometry(r, ws, hs, 0, PI * 2, 0, theta));

  const parts = [];
  let activeBase = new Matrix4();

  const push = (geo, mat, localMatrix) => {
    if (!materials[mat]) throw new Error(`Material landmark tidak dikenal: ${mat}`);
    parts.push({ geo, mat, matrix: new Matrix4().multiplyMatrices(activeBase, localMatrix) });
  };
  const local = (x, y, z, rot) => new Matrix4().compose(new Vector3(x, y, z), quatFrom(rot), UNIT);

  const b = {
    box(mat, w, h, d, x = 0, y = 0, z = 0, rot = null) {
      push(boxGeo(w, h, d), mat, local(x, y, z, rot));
    },
    cyl(mat, rt, rb, h, x = 0, y = 0, z = 0, opts = {}) {
      push(cylGeo(rt, rb, h, opts.seg || 10), mat, local(x, y, z, opts.rot));
    },
    cone(mat, r, h, x = 0, y = 0, z = 0, opts = {}) {
      push(coneGeo(r, h, opts.seg || 8), mat, local(x, y, z, opts.rot));
    },
    sph(mat, r, x = 0, y = 0, z = 0, opts = {}) {
      push(sphGeo(r, opts.ws || 12, opts.hs || 8, opts.theta ?? PI), mat, local(x, y, z, opts.rot));
    },
    // Tapered rod from `from` to `to`; rTop sits at the `to` end, rBottom at `from`.
    spindle(mat, from, to, rTop, rBottom, seg = 8) {
      const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
      const len = Math.hypot(dx, dy, dz);
      if (len < 1e-5) return;
      const geo = cylGeo(rTop, rBottom, r4(len), seg);
      const q = new Quaternion().setFromUnitVectors(UP, new Vector3(dx, dy, dz).normalize());
      const m = new Matrix4().compose(
        new Vector3((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2), q, UNIT,
      );
      push(geo, mat, m);
    },
  };

  const ARID_IDS = new Set([
    'AFG', 'ARE', 'AZE', 'BHR', 'IRN', 'IRQ', 'ISR', 'JOR', 'KAZ', 'KWT',
    'LBN', 'MNG', 'OMN', 'PAK', 'PSE', 'QAT', 'SAU', 'SYR', 'TKM', 'TUR', 'UZB', 'YEM',
  ]);
  const ALPINE_IDS = new Set(['ARM', 'BTN', 'GEO', 'KGZ', 'NPL', 'TJK']);
  const SAND_IDS = new Set(['CYP', 'MDV']);
  const MICRO_ISLAND_IDS = new Set([
    'BHR', 'BRN', 'CYP', 'ISR', 'KWT', 'LBN', 'LKA', 'MDV', 'PSE', 'QAT', 'SGP', 'TLS',
  ]);

  const earthMatFor = (id) => {
    if (SAND_IDS.has(id)) return 'earthSand';
    if (ALPINE_IDS.has(id)) return 'earthAlpine';
    if (ARID_IDS.has(id)) return 'earthArid';
    return 'earthLush';
  };

  const sampleFootprint = (x, z, lon, lat, sampleRadius) => {
    const center = sampleSurface(x, z) ?? modelHeight(lon, lat);
    const hits = [center];
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * PI * 2;
      const hit = sampleSurface(x + Math.cos(angle) * sampleRadius, z + Math.sin(angle) * sampleRadius);
      if (hit != null) hits.push(hit);
    }
    hits.sort((a, b) => a - b);
    const p25 = hits[Math.floor(hits.length * 0.25)];
    const median = hits[Math.floor(hits.length * 0.5)];
    const minH = hits[0];
    const topY = Math.min(center, p25 + (median - p25) * 0.35) - 0.005;
    const dropDepth = Math.min(0.058, Math.max(0.028, (topY - minH) + 0.022));
    return { topY, dropDepth };
  };

  const placed = [];
  const tmpCorner = new Vector3();
  for (const entry of LANDMARKS) {
    const [x, z] = project([entry.lon, entry.lat]);
    const terrainFit = ALPINE_IDS.has(entry.id) ? 0.78 : (MICRO_ISLAND_IDS.has(entry.id) ? 0.84 : 1);
    const scale = (entry.scale ?? 1) * 0.56 * terrainFit;
    const { topY, dropDepth } = sampleFootprint(x, z, entry.lon, entry.lat, entry.plinth * scale * 0.42);
    const y = topY + (entry.lift ?? 0);
    activeBase = new Matrix4().compose(
      new Vector3(x, y, z),
      quatFrom([0, entry.rot || 0, 0]),
      new Vector3(scale, scale, scale),
    );
    const startIdx = parts.length;
    const maxSkirt = ALPINE_IDS.has(entry.id) ? 0.085 : 0.125;
    const skirtH = Math.min(maxSkirt, Math.max(0.032, dropDepth / scale));
    const earthMat = earthMatFor(entry.id);
    b.cyl(earthMat, entry.plinth * 0.42, entry.plinth * 0.64, skirtH, 0, 0.014 - skirtH / 2, 0, { seg: 12 });
    entry.build(b);
    let peakY = y + 0.35 * scale;
    for (let i = startIdx; i < parts.length; i++) {
      const p = parts[i];
      if (!p.geo.boundingBox) p.geo.computeBoundingBox();
      const bb = p.geo.boundingBox;
      if (!bb) continue;
      for (const sx of [bb.min.x, bb.max.x]) {
        for (const sy of [bb.min.y, bb.max.y]) {
          for (const sz of [bb.min.z, bb.max.z]) {
            tmpCorner.set(sx, sy, sz).applyMatrix4(p.matrix);
            if (tmpCorner.y > peakY) peakY = tmpCorner.y;
          }
        }
      }
    }
    placed.push({ id: entry.id, name: entry.name, x, y, z, peakY, radius: entry.plinth * scale });
  }
  const placedById = new Map(placed.map((p) => [p.id, p]));

  const byMaterial = new Map();
  for (const p of parts) {
    let list = byMaterial.get(p.mat);
    if (!list) byMaterial.set(p.mat, list = []);
    list.push(p);
  }

  const group = new Group();
  group.name = 'Country Landmarks';
  let totalTriangles = 0;
  for (const [matName, list] of byMaterial) {
    const chunks = [];
    let vertexCount = 0;
    for (const p of list) {
      const src = p.geo.toNonIndexed();
      src.applyMatrix4(p.matrix);
      chunks.push(src);
      vertexCount += src.getAttribute('position').count;
    }
    const positions = new Float32Array(vertexCount * 3);
    const normals = new Float32Array(vertexCount * 3);
    const uvs = new Float32Array(vertexCount * 2);
    let offset = 0;
    for (const c of chunks) {
      const pos = c.getAttribute('position');
      const nor = c.getAttribute('normal');
      const uv = c.getAttribute('uv');
      positions.set(pos.array.subarray(0, pos.count * 3), offset * 3);
      normals.set(nor.array.subarray(0, nor.count * 3), offset * 3);
      if (uv) uvs.set(uv.array.subarray(0, uv.count * 2), offset * 2);
      offset += pos.count;
      c.dispose();
    }
    const merged = new BufferGeometry();
    merged.setAttribute('position', new Float32BufferAttribute(positions, 3));
    merged.setAttribute('normal', new Float32BufferAttribute(normals, 3));
    merged.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
    merged.computeBoundingSphere();
    trackGeometry(merged);
    const mesh = new Mesh(merged, materials[matName]);
    mesh.name = `Landmarks · ${matName}`;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    totalTriangles += vertexCount / 3;
  }

  const focusRingGeo = trackGeometry(new RingGeometry(0.88, 0.99, 44));
  focusRingGeo.rotateX(-PI / 2);
  const focusRingMat = trackMaterial(new MeshBasicMaterial({
    color: '#ebad54',
    transparent: true,
    opacity: 0.9,
    side: DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const focusRing = new Mesh(focusRingGeo, focusRingMat);
  focusRing.name = 'Landmark Focus Ring';
  focusRing.renderOrder = 5;
  focusRing.visible = false;
  group.add(focusRing);

  const pulseRingGeo = trackGeometry(new RingGeometry(0.99, 1.1, 44));
  pulseRingGeo.rotateX(-PI / 2);
  const pulseRingMat = trackMaterial(new MeshBasicMaterial({
    color: '#ffd17b',
    transparent: true,
    opacity: 0.44,
    side: DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  }));
  const pulseRing = new Mesh(pulseRingGeo, pulseRingMat);
  pulseRing.name = 'Landmark Pulse Ring';
  pulseRing.renderOrder = 5;
  pulseRing.visible = false;
  group.add(pulseRing);

  let currentActiveId = null;
  function setActive(countryId, elapsed = 0, zoom = 0) {
    const id = countryId && placedById.has(countryId) ? countryId : null;
    currentActiveId = id;
    if (typeof window !== 'undefined' && window.__sapaLandmarks) {
      window.__sapaLandmarks.activeCountry = id;
    }
    if (!id) {
      focusRing.visible = false;
      pulseRing.visible = false;
      return;
    }
    const target = placedById.get(id);
    const baseRadius = Math.max(0.13, target.radius * 1.12);
    focusRing.visible = true;
    focusRing.position.set(target.x, target.y + 0.02, target.z);
    focusRing.scale.setScalar(baseRadius);
    focusRingMat.opacity = 0.78 + zoom * 0.18;

    const wave = (elapsed * 0.6) % 1;
    pulseRing.visible = true;
    pulseRing.position.set(target.x, target.y + 0.019, target.z);
    pulseRing.scale.setScalar(baseRadius * (1.02 + wave * 0.36));
    pulseRingMat.opacity = (1 - wave) * (0.38 + zoom * 0.2);
  }

  const getTarget = (countryId) => (countryId ? placedById.get(countryId) || null : null);

  const stats = {
    count: LANDMARKS.length,
    ids: LANDMARKS.map((e) => e.id),
    names: Object.fromEntries(LANDMARKS.map((e) => [e.id, e.name])),
    triangles: Math.round(totalTriangles),
    parts: parts.length,
    drawGroups: group.children.length - 2,
    mergedBytes: group.children.slice(0, -2).reduce((sum, m) => sum + m.geometry.getAttribute('position').array.byteLength, 0),
  };

  if (typeof window !== 'undefined') {
    window.__sapaLandmarks = {
      count: stats.count, ids: stats.ids, names: stats.names,
      triangles: stats.triangles, parts: stats.parts, drawGroups: stats.drawGroups,
      positions: Object.fromEntries(placed.map((p) => [p.id, [p.x, p.y, p.z, p.peakY]])),
      activeCountry: currentActiveId,
      groupName: group.name,
    };
  }

  return { group, stats, setActive, getTarget, dispose() {} };
}
