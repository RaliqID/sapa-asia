import { expeditionCountries, expeditionCountriesById } from './expedition-data.mjs';
import { getCurrentUser, loadUserExpedition, logout, saveUserExpedition } from './auth.mjs';

const activityNames = ['journal', 'mission', 'passport'];
const activityModels = new Map([
  ['training', 'journal'],
  ['dialogue', 'mission'],
]);
const xpValues = { journal: 20, training: 25, dialogue: 20, mission: 35 };

const cameraPresets = {
  overview: { pos: [0, 9.6, 8.6], look: [0, 0.05, 0.2] },
  journal: { pos: [-2.8, 7.4, 6.4], look: [-3.15, 0.2, 0.15] },
  mission: { pos: [0.18, 7.2, 6.2], look: [0.18, 0.18, -0.15] },
  passport: { pos: [3.8, 7.4, 6.5], look: [3.85, 0.22, 0.12] },
};

const speakerIcon = `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>`;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function defaultCountryState() {
  return {
    journal: false,
    training: false,
    dialogue: false,
    mission: false,
    missionStep: 0,
    stamped: false,
  };
}

function loadAllProgress() {
  const result = {};
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(progressStorageKey) || '{}') || {};
  } catch {
    saved = {};
  }
  for (const country of expeditionCountries) {
    const entry = saved[country.id] || {};
    result[country.id] = {
      journal: Boolean(entry.journal),
      training: Boolean(entry.training),
      dialogue: Boolean(entry.dialogue),
      mission: Boolean(entry.mission),
      missionStep: entry.mission ? 2 : Math.max(0, Math.min(2, Number(entry.missionStep) || 0)),
      stamped: Boolean(entry.stamped),
    };
  }
  return result;
}

function saveAllProgress(state) {
  try {
    localStorage.setItem(progressStorageKey, JSON.stringify(state));
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

function disposeScene(scene) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  scene.traverse(object => {
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) materials.add(object.material);
    object.shadow?.dispose();
  });
  for (const material of materials) {
    if (material.map) textures.add(material.map);
    material.dispose();
  }
  for (const geometry of geometries) geometry.dispose();
  for (const texture of textures) texture.dispose();
}

function lightStage({ Color, DirectionalLight, FogExp2, HemisphereLight, PointLight }, scene, cinema = false) {
  if (cinema) {
    scene.background = new Color('#1e1610');
    scene.fog = new FogExp2('#1e1610', 0.032);
    scene.add(new HemisphereLight('#ffe7c2', '#3a2c22', 1.35));
    const sun = new DirectionalLight('#ffebd0', 2.15);
    sun.position.set(-5.4, 9.2, -2.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = sun.shadow.camera.bottom = -8.5;
    sun.shadow.camera.right = sun.shadow.camera.top = 8.5;
    sun.shadow.normalBias = 0.018;
    sun.shadow.bias = -0.00013;
    scene.add(sun);
    const rim = new DirectionalLight('#8cd6be', 0.52);
    rim.position.set(6.5, 4.5, 7.5);
    scene.add(rim);
    const lamp = new PointLight('#ffd38a', 22, 22, 1.35);
    lamp.position.set(0, 4.9, 1.4);
    scene.add(lamp);
    return lamp;
  }
  scene.background = new Color('#9e6f49');
  scene.add(new HemisphereLight('#fff2da', '#8e6f4d', 2.25));
  const sun = new DirectionalLight('#fff1d4', 3.0);
  sun.position.set(-5.7, 8.8, -3.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -8;
  sun.shadow.camera.right = sun.shadow.camera.top = 8;
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00013;
  scene.add(sun);
  const rim = new DirectionalLight('#e6f4ec', 0.45);
  rim.position.set(6, 5, 7);
  scene.add(rim);
  return null;
}

async function loadDeskModel(renderer) {
  const { GLTFLoader, KTX2Loader, MeshoptDecoder } = await import('./vendor/expedition-gltf.mjs');
  const decoder = new KTX2Loader()
    .setTranscoderPath(new URL('./vendor/basis/', import.meta.url).href)
    .setWorkerLimit(1)
    .detectSupport(renderer);
  try {
    const { scene } = await new GLTFLoader()
      .setKTX2Loader(decoder)
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync(new URL('./media/expedition-desk.glb', import.meta.url).href);
    return scene;
  } finally {
    decoder.dispose();
  }
}

function createMissionMarker({ Mesh, MeshStandardMaterial, MeshBasicMaterial, SphereGeometry, RingGeometry, Vector3, DoubleSide }, model, mission) {
  const observe = model.getObjectByName('pin-observe-cap');
  const ask = model.getObjectByName('pin-ask-cap');
  const station = model.getObjectByName('pin-station-cap');
  if (!ask || !station) throw new Error('Missing mission anchors in expedition desk');
  const rawAnchors = [observe ?? ask, ask, station];
  const anchors = rawAnchors.map(anchor => {
    const position = mission.worldToLocal(anchor.getWorldPosition(new Vector3()));
    position.y += 0.16;
    return position;
  });

  const mesh = new Mesh(
    new SphereGeometry(0.11, 14, 10),
    new MeshStandardMaterial({ color: '#f2ac3d', emissive: '#6e3d05', emissiveIntensity: 0.35, roughness: 0.34 }),
  );
  mesh.castShadow = true;

  const halo = new Mesh(
    new RingGeometry(0.15, 0.22, 24),
    new MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.72, side: DoubleSide }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = -0.11;
  mesh.add(halo);
  mission.add(mesh);

  return { mesh, halo, anchors };
}

export async function createExpeditionView(host, canvas, options = {}) {
  const cinema = Boolean(options?.cinema);
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'low-power' });
  if (!context) throw new Error('WebGL 2 unavailable');
  const three = await import('./vendor/three.module.js');
  const {
    ACESFilmicToneMapping, DoubleSide, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, PCFShadowMap, Raycaster, RingGeometry, Scene, Vector2, Vector3, WebGLRenderer,
  } = three;

  const renderer = new WebGLRenderer({ canvas, context });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = cinema ? 1.06 : 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  try {
    const model = await loadDeskModel(renderer);
    scene.add(model);
    // Blender source uses metres; scene layout uses decimetres.
    model.scale.setScalar(10);
    const woodMesh = model.getObjectByName('wood');
    if (woodMesh) {
      if (cinema) woodMesh.scale.set(4.2, 1, 4.4);
      else woodMesh.scale.set(2.2, 1, 2.8);
    }
    scene.updateMatrixWorld(true);

    const activities = activityNames.map(name => {
      const group = model.getObjectByName(name);
      if (!group) throw new Error('Missing desk activity: ' + name);
      group.traverse(child => {
        if (child.isMesh) child.userData.deskTarget = name;
      });
      return { name, group, restY: group.position.y, currentLift: 0 };
    });

    const stampGroup = model.getObjectByName('stamp');
    const stampRest = stampGroup ? stampGroup.position.clone() : null;
    const stampRestRot = stampGroup ? stampGroup.rotation.clone() : null;
    if (stampGroup) {
      stampGroup.traverse(child => {
        if (child.isMesh) child.userData.deskTarget = 'stamp';
      });
    }

    const pencilGroup = model.getObjectByName('pencil');
    const pencilRest = pencilGroup ? pencilGroup.position.clone() : null;
    const pencilRestRotZ = pencilGroup ? pencilGroup.rotation.z : 0;

    model.traverse(object => {
      if (!object.isMesh) return;
      object.castShadow = object.userData.castShadow !== false;
      object.receiveShadow = true;
    });

    const lampLight = lightStage(three, scene, cinema);
    const { mesh: marker, halo, anchors } = createMissionMarker(three, model, model.getObjectByName('mission'));

    // Golden stamp-impact ripple ring over the passport cover (cinema mode)
    let stampRipple = null;
    if (cinema) {
      const passportGroup = model.getObjectByName('passport');
      if (passportGroup) {
        stampRipple = new Group();
        const ringMat = new MeshBasicMaterial({
          color: '#f2bd6b',
          transparent: true,
          opacity: 0,
          side: DoubleSide,
          depthWrite: false,
        });
        const ringMesh = new Mesh(new RingGeometry(0.18, 0.27, 32), ringMat);
        ringMesh.rotation.x = -Math.PI / 2;
        stampRipple.add(ringMesh);
        stampRipple.position.set(0, 0.24, 0);
        stampRipple.userData.mat = ringMat;
        passportGroup.add(stampRipple);
      }
    }

    const camera = new PerspectiveCamera(cinema ? 32 : 34, 16 / 9, 0.1, 75);
    const currentPos = new Vector3(...cameraPresets.overview.pos);
    const currentLook = new Vector3(...cameraPresets.overview.look);
    const targetPos = currentPos.clone();
    const targetLook = currentLook.clone();
    const projected = new Vector3();
    const raycaster = new Raycaster();
    const pointer = new Vector2();

    let missionProgress = 0; // 0..2
    let targetMission = 0;
    let activeModel = 'journal';
    let overviewMode = false;
    let hoveredTarget = null;
    let aimX = 0;
    let aimY = 0;
    let stampAnim = -1; // -1 inactive, 0..1 active
    let rippleTime = -1;

    function sampleMissionPosition(t, out) {
      const clamped = Math.max(0, Math.min(2, t));
      if (clamped <= 1) return out.lerpVectors(anchors[0], anchors[1], clamped);
      return out.lerpVectors(anchors[1], anchors[2], clamped - 1);
    }

    function updateHotspotProjections() {
      for (const { name, group } of activities) {
        group.getWorldPosition(projected);
        projected.y = 0.25;
        projected.project(camera);
        const rawX = 50 + projected.x * 50;
        const rawY = 50 - projected.y * 50;
        const pill = host.querySelector(`[data-hotspot="${name}"]`);
        const inFrame = rawX >= 14 && rawX <= 86 && rawY >= 20 && rawY <= 86;
        const visibleInZoom = cinema ? overviewMode : (overviewMode || name === activeModel);
        if (pill) pill.hidden = !(inFrame && visibleInZoom);
        host.style.setProperty('--desk-' + name + '-x', Math.max(12, Math.min(88, rawX)).toFixed(2) + '%');
        host.style.setProperty('--desk-' + name + '-y', Math.max(20, Math.min(86, rawY)).toFixed(2) + '%');
      }
    }

    function applyStampAnim(t) {
      if (!stampGroup || !stampRest || !stampRestRot) return;
      if (t < 0 || t >= 1) {
        stampGroup.position.copy(stampRest);
        stampGroup.rotation.copy(stampRestRot);
        return;
      }
      // 0..0.30 lift & glide over passport center (0, 0)
      // 0.30..0.48 press briskly onto passport cover
      // 0.48..0.68 hold firmly
      // 0.68..1.00 lift & glide back home
      const overX = 0;
      const overZ = 0;
      if (t < 0.30) {
        const k = 1 - (1 - t / 0.30) ** 3;
        stampGroup.position.set(
          stampRest.x + (overX - stampRest.x) * k,
          stampRest.y + Math.sin(k * Math.PI * 0.5) * 1.15,
          stampRest.z + (overZ - stampRest.z) * k,
        );
        stampGroup.rotation.z = stampRestRot.z + 0.12 * k;
      } else if (t < 0.48) {
        const k = ((t - 0.30) / 0.18) ** 2;
        stampGroup.position.set(overX, stampRest.y + 1.15 - 0.90 * k, overZ);
        stampGroup.rotation.z = stampRestRot.z + 0.12 * (1 - k);
      } else if (t < 0.68) {
        stampGroup.position.set(overX, stampRest.y + 0.25, overZ);
        stampGroup.rotation.z = stampRestRot.z;
      } else {
        const k = 1 - (1 - (t - 0.68) / 0.32) ** 3;
        stampGroup.position.set(
          overX + (stampRest.x - overX) * k,
          stampRest.y + 0.25 + Math.sin(k * Math.PI) * 0.72 - 0.25 * k,
          overZ + (stampRest.z - overZ) * k,
        );
        stampGroup.rotation.z = stampRestRot.z;
      }
    }

    return {
      resize() {
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        if (width < 1 || height < 1) return;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
        renderer.setSize(width, height, false);
      },
      setTargets({ activity, missionStep, overview, hover, pointerAim, customCamera }) {
        activeModel = activityModels.get(activity) ?? activity ?? 'journal';
        targetMission = Math.max(0, Math.min(2, Number(missionStep) || 0));
        overviewMode = Boolean(overview);
        if (hover !== undefined) hoveredTarget = hover;
        if (pointerAim) {
          aimX = pointerAim.x;
          aimY = pointerAim.y;
        }
        const preset = customCamera ?? cameraPresets[overviewMode ? 'overview' : (activeModel in cameraPresets ? activeModel : 'overview')];
        const aimScaleX = cinema ? 0.56 : 0.42;
        const aimScaleY = cinema ? 0.28 : 0.22;
        targetPos.set(preset.pos[0] + aimX * aimScaleX, preset.pos[1] - aimY * aimScaleY, preset.pos[2] + aimY * 0.3);
        targetLook.set(preset.look[0] + aimX * 0.14, preset.look[1], preset.look[2] + aimY * 0.08);
      },
      triggerStamp() {
        stampAnim = 0;
      },
      pickObject(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) return null;
        pointer.set(
          ((clientX - rect.left) / rect.width) * 2 - 1,
          1 - ((clientY - rect.top) / rect.height) * 2,
        );
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(model.children, true);
        for (const hit of hits) {
          if (hit.object?.userData?.deskTarget) return hit.object.userData.deskTarget;
        }
        return null;
      },
      step(dt, reducedMotion, nowSec) {
        const smooth = reducedMotion ? 1 : Math.min(1, 1 - Math.exp(-dt * 8.5));
        currentPos.lerp(targetPos, smooth);
        currentLook.lerp(targetLook, smooth);
        camera.position.copy(currentPos);
        camera.lookAt(currentLook);

        const pinSmooth = reducedMotion ? 1 : Math.min(1, 1 - Math.exp(-dt * 7));
        missionProgress += (targetMission - missionProgress) * pinSmooth;
        if (Math.abs(targetMission - missionProgress) < 0.002) missionProgress = targetMission;
        sampleMissionPosition(missionProgress, marker.position);

        if (!reducedMotion) {
          marker.position.y += Math.sin(nowSec * 3.6) * 0.035;
          const pulse = 1 + Math.sin(nowSec * 3.6) * 0.16;
          halo.scale.set(pulse, pulse, 1);
          halo.material.opacity = 0.52 + Math.sin(nowSec * 3.6) * 0.24;
        } else {
          halo.scale.set(1, 1, 1);
          halo.material.opacity = 0.68;
        }

        let needsMore = currentPos.distanceToSquared(targetPos) > 0.0002
          || currentLook.distanceToSquared(targetLook) > 0.0002
          || Math.abs(targetMission - missionProgress) > 0.002;

        for (const item of activities) {
          const isHovered = hoveredTarget === item.name || (hoveredTarget === 'stamp' && item.name === 'passport');
          const isSelected = !overviewMode && activeModel === item.name;
          const targetLift = isHovered ? 0.16 : (isSelected ? 0.07 : 0);
          item.currentLift += (targetLift - item.currentLift) * smooth;
          if (Math.abs(targetLift - item.currentLift) < 0.001) item.currentLift = targetLift;
          else needsMore = true;
          item.group.position.y = item.restY + item.currentLift;
        }

        if (pencilGroup && pencilRest) {
          const writePose = !overviewMode && activeModel === 'journal';
          const targetX = pencilRest.x + (writePose ? 0.28 : 0);
          const targetZ = pencilRest.z + (writePose ? -0.35 : 0);
          const targetRot = pencilRestRotZ + (writePose ? 0.18 : 0);
          pencilGroup.position.x += (targetX - pencilGroup.position.x) * smooth;
          pencilGroup.position.z += (targetZ - pencilGroup.position.z) * smooth;
          pencilGroup.rotation.z += (targetRot - pencilGroup.rotation.z) * smooth;
          if (Math.abs(targetX - pencilGroup.position.x) > 0.002) needsMore = true;
        }

        if (stampAnim >= 0) {
          const prevAnim = stampAnim;
          stampAnim = reducedMotion ? 1 : Math.min(1, stampAnim + dt / 1.05);
          applyStampAnim(stampAnim);
          if (prevAnim < 0.47 && stampAnim >= 0.47 && stampRipple) {
            rippleTime = 0;
          }
          if (stampAnim >= 1) stampAnim = -1;
          else needsMore = true;
        }

        if (stampRipple && rippleTime >= 0) {
          rippleTime += dt / 0.85;
          const k = Math.min(1, rippleTime);
          const scale = 0.7 + k * 2.1;
          stampRipple.scale.set(scale, 1, scale);
          stampRipple.userData.mat.opacity = (1 - k) * 0.85;
          if (rippleTime >= 1) {
            rippleTime = -1;
            stampRipple.userData.mat.opacity = 0;
          } else {
            needsMore = true;
          }
        }

        if (lampLight) {
          lampLight.position.x += (currentLook.x - lampLight.position.x) * smooth;
          lampLight.position.z += ((currentLook.z + 1.2) - lampLight.position.z) * smooth;
          if (!reducedMotion) {
            lampLight.intensity = 21 + Math.sin(nowSec * 1.4) * 1.2;
          }
        }

        camera.updateMatrixWorld();
        updateHotspotProjections();
        renderer.render(scene, camera);
        return needsMore || !reducedMotion;
      },
      get stats() { return renderer.info.render; },
      dispose() {
        disposeScene(scene);
        renderer.dispose();
      },
    };
  } catch (error) {
    disposeScene(scene);
    renderer.dispose();
    throw error;
  }
}

function mountExpeditionDesk() {
  const isDashboard = document.body?.dataset?.page === 'dashboard';
  const user = getCurrentUser();
  if (isDashboard && !user) {
    const next = encodeURIComponent(location.pathname + location.search);
    location.replace('/masuk?reason=auth&next=' + next);
    return;
  }

  const host = document.getElementById('expedition-scene');
  const canvas = document.getElementById('expedition-canvas');
  const desk = host?.closest('.expedition-grid');
  if (!desk || !canvas) return;

  const userId = user?.id ?? 'guest';
  const dashGreeting = document.getElementById('dash-greeting');
  const dashUserBadge = document.getElementById('dash-user-badge');
  const dashLevel = document.getElementById('dash-level');
  const dashTotalXp = document.getElementById('dash-total-xp');
  const dashTotalStamps = document.getElementById('dash-total-stamps');
  const logoutBtn = document.getElementById('dashboard-logout-btn');

  if (user) {
    if (dashGreeting) dashGreeting.textContent = `Halo, ${user.name}!`;
    const dashEyebrow = document.querySelector('.dash-eyebrow');
    if (dashEyebrow && user.provider === 'google') {
      dashEyebrow.textContent = `Ruang Ekspedisi Akun · Google (${user.email})`;
    }
    if (dashUserBadge) {
      dashUserBadge.replaceChildren();
      if (user.avatar) {
        const avatar = document.createElement('img');
        avatar.className = 'dash-user-avatar';
        avatar.src = user.avatar;
        avatar.alt = '';
        avatar.width = 24;
        avatar.height = 24;
        avatar.referrerPolicy = 'no-referrer';
        dashUserBadge.appendChild(avatar);
      }
      const label = document.createElement('span');
      label.textContent = user.name;
      dashUserBadge.appendChild(label);
    }
  }

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const { signal } = controller;

  logoutBtn?.addEventListener('click', () => {
    logout();
    location.href = '/landing/';
  }, { signal });

  const countryIds = expeditionCountries.map(c => c.id);
  const allProgress = loadUserExpedition(userId, countryIds);
  const saveProgress = () => saveUserExpedition(userId, allProgress);
  const urlCountry = new URLSearchParams(location.search).get('negara')?.toUpperCase();
  let activeCountryId = expeditionCountriesById.has(urlCountry) ? urlCountry : 'JPN';
  let activeJournalTab = allProgress[activeCountryId].journal ? 'phrase' : 'place';
  let overviewMode = true;
  let hovered3D = null;
  let pointerAim = { x: 0, y: 0 };

  // Per-session ephemeral mini-game states (keyed by countryId)
  const miniState = new Map();
  function getMini(countryId) {
    if (!miniState.has(countryId)) {
      const done = allProgress[countryId];
      miniState.set(countryId, {
        trainingRound: done.training ? 2 : 1,
        trainingRound1Feedback: '',
        trainingRound1Ok: done.training,
        builtTiles: [],
        trainingRound2Feedback: '',
        dialogueTurn: done.dialogue ? 2 : 0,
        dialogueLog: [],
        dialogueError: '',
        missionFeedback: '',
      });
    }
    return miniState.get(countryId);
  }

  // DOM references
  const countryTabs = document.getElementById('expedition-country-tabs');
  const countryBadge = document.getElementById('expedition-country-badge');
  const xpLabel = document.getElementById('expedition-xp-label');
  const xpSteps = document.getElementById('expedition-xp-steps');
  const xpFill = document.getElementById('expedition-xp-fill');
  const overviewBtn = document.getElementById('desk-overview-btn');
  const hoverBadge = document.getElementById('desk-hover-badge');

  const journalLead = document.getElementById('journal-lead');
  const journalPhoto = document.getElementById('journal-photo');
  const journalPhotoCaption = document.getElementById('journal-photo-caption');
  const journalBody = document.getElementById('journal-body');
  const trainingLead = document.getElementById('training-lead');
  const trainingRoundBadge = document.getElementById('training-round-badge');
  const trainingStage = document.getElementById('training-stage');
  const dialogueLead = document.getElementById('dialogue-lead');
  const dialogueTurnBadge = document.getElementById('dialogue-turn-badge');
  const dialogueStage = document.getElementById('dialogue-stage');
  const missionLead = document.getElementById('mission-lead');
  const missionStepBadge = document.getElementById('mission-step-badge');
  const missionStage = document.getElementById('mission-stage');
  const passportStage = document.getElementById('passport-stage');
  const stampBtn = document.getElementById('passport-stamp-btn');
  const resetBtn = document.getElementById('passport-reset');
  const progressNote = document.getElementById('passport-progress-note');

  let view;
  let pending = false;
  let visible = false;
  let fallback = false;
  let rafId = 0;
  let lastTick = 0;

  function activeCountry() {
    return expeditionCountriesById.get(activeCountryId) ?? expeditionCountries[0];
  }

  function currentActivity() {
    return desk.querySelector('[data-desk-activity]:checked')?.value ?? 'journal';
  }

  function selectActivity(name) {
    const radio = desk.querySelector(`[data-desk-activity][value="${name}"]`);
    if (!radio) return;
    radio.checked = true;
    overviewMode = false;
    if (overviewBtn) overviewBtn.setAttribute('aria-pressed', 'false');
    radio.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function countryXp(id) {
    const p = allProgress[id];
    return Object.keys(xpValues).reduce((sum, key) => sum + (p[key] ? xpValues[key] : 0), 0);
  }

  function countryDoneCount(id) {
    const p = allProgress[id];
    return Object.keys(xpValues).filter(key => p[key]).length;
  }

  function totalStamps() {
    return expeditionCountries.filter(c => allProgress[c.id].stamped).length;
  }

  function sync3DTargets() {
    if (!view) return;
    const p = allProgress[activeCountryId];
    view.setTargets({
      activity: currentActivity(),
      missionStep: p.missionStep,
      overview: overviewMode,
      hover: hovered3D,
      pointerAim,
    });
    ensureLoop();
  }

  function tick(now) {
    rafId = 0;
    if (!visible || !view) return;
    const dt = lastTick ? Math.min(0.05, (now - lastTick) / 1000) : 0.016;
    lastTick = now;
    const keepGoing = view.step(dt, motion.matches, now / 1000);
    host.dataset.deskRender = 'ready';
    host.dataset.deskTriangles = String(view.stats.triangles);
    if (keepGoing && visible) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function ensureLoop() {
    if (!visible || !view || rafId) return;
    lastTick = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function syncHeaderAndCards() {
    const country = activeCountry();
    const p = allProgress[country.id];
    const xp = countryXp(country.id);
    const done = countryDoneCount(country.id);
    const stamps = totalStamps();

    if (countryBadge) countryBadge.textContent = `Ekspedisi Interaktif · ${country.badge}`;
    if (xpLabel) xpLabel.innerHTML = `Progres ${escapeHtml(country.name)} · <strong>${xp} / 100 XP</strong>`;
    if (xpSteps) xpSteps.textContent = `${stamps} / ${expeditionCountries.length} stempel`;
    if (xpFill) xpFill.style.transform = `scaleX(${(xp / 100).toFixed(3)})`;

    const grandXp = expeditionCountries.reduce((sum, c) => sum + countryXp(c.id), 0);
    if (dashTotalXp) dashTotalXp.textContent = `${grandXp} / ${expeditionCountries.length * 100} XP`;
    if (dashTotalStamps) dashTotalStamps.textContent = `${stamps} / ${expeditionCountries.length} stempel`;
    if (dashLevel) {
      dashLevel.textContent = grandXp >= 300
        ? 'Master Ekspedisi'
        : grandXp >= 200
          ? 'Duta Budaya'
          : grandXp >= 100
            ? 'Perintis Asia'
            : 'Penjelajah Pemula';
    }

    if (countryTabs) {
      for (const btn of countryTabs.querySelectorAll('[data-exp-country]')) {
        const cid = btn.dataset.expCountry;
        const cObj = expeditionCountriesById.get(cid);
        const cState = allProgress[cid];
        btn.setAttribute('aria-pressed', String(cid === country.id));
        btn.dataset.stamped = String(Boolean(cState?.stamped));
        btn.textContent = cState?.stamped ? `${cObj.name} ✓` : cObj.name;
      }
    }

    for (const key of Object.keys(xpValues)) {
      const tab = desk.querySelector(`.desk-step-tab[data-task="${key}"]`);
      if (tab) tab.dataset.done = String(p[key]);
    }
    const passportTab = desk.querySelector('.desk-step-tab[data-task="passport"]');
    if (passportTab) passportTab.dataset.done = String(p.stamped);
  }

  function renderJournal() {
    const country = activeCountry();
    const j = country.journal;
    if (journalLead) journalLead.textContent = j.lead;
    if (journalPhoto) {
      journalPhoto.src = country.photo;
      journalPhoto.alt = country.photoAlt;
    }
    if (journalPhotoCaption) journalPhotoCaption.textContent = country.city;

    for (const tab of desk.querySelectorAll('[data-journal-tab]')) {
      tab.setAttribute('aria-selected', String(tab.dataset.journalTab === activeJournalTab));
    }

    if (!journalBody) return;
    if (activeJournalTab === 'place') {
      journalBody.innerHTML = `
        <h4>${escapeHtml(j.placeTitle)}</h4>
        <p>${escapeHtml(j.placeBody)}</p>
        <div class="mini-actions">
          <button class="desk-next-btn" type="button" data-open-journal-tab="culture">Lanjut ke Budaya →</button>
        </div>`;
    } else if (activeJournalTab === 'culture') {
      journalBody.innerHTML = `
        <h4>${escapeHtml(j.cultureTitle)}</h4>
        <p>${escapeHtml(j.cultureBody)}</p>
        <div class="mini-actions">
          <button class="desk-next-btn" type="button" data-open-journal-tab="phrase">Buka Frasa (+20 XP) →</button>
        </div>`;
    } else {
      journalBody.innerHTML = `
        <h4><span lang="${escapeHtml(j.phraseLang.split('-')[0])}">${escapeHtml(j.phraseScript)}</span> · <i>${escapeHtml(j.phraseReading)}</i></h4>
        <p><strong>${escapeHtml(j.phraseMeaning)}.</strong> ${escapeHtml(j.phraseNote)}</p>
        <div class="phrase-audio-row">
          <button class="phrase-audio-btn" type="button" data-speak-text="${escapeHtml(j.phraseScript)}" data-speak-lang="${escapeHtml(j.phraseLang)}" aria-pressed="false">
            ${speakerIcon}<span data-speak-label>Dengar pengucapan</span>
          </button>
          <button class="desk-next-btn" type="button" data-go-activity="training" style="margin-block-start:0">Lanjut ke Latihan →</button>
          <span class="phrase-audio-status" data-speak-status role="status" aria-live="polite"></span>
        </div>`;
    }
  }

  function renderTraining() {
    const country = activeCountry();
    const p = allProgress[country.id];
    const m = getMini(country.id);
    const tr = country.training;
    if (trainingLead) trainingLead.textContent = tr.lead;
    if (trainingRoundBadge) {
      trainingRoundBadge.textContent = p.training ? 'Selesai · +25 XP' : `Ronde ${m.trainingRound} dari 2`;
      trainingRoundBadge.dataset.done = String(p.training);
    }
    if (!trainingStage) return;

    if (m.trainingRound === 1) {
      const cards = tr.round1.options.map(opt => `
        <div class="phrase-option-wrap">
          <button class="phrase-option-btn" type="button" data-r1-opt="${escapeHtml(opt.id)}">
            <strong lang="${escapeHtml(opt.lang.split('-')[0])}">${escapeHtml(opt.script)}</strong>
            <span>${escapeHtml(opt.reading)}</span>
          </button>
          <button class="mini-speak-btn" type="button" data-speak-text="${escapeHtml(opt.script)}" data-speak-lang="${escapeHtml(opt.lang)}" aria-label="Dengar ${escapeHtml(opt.reading)}" aria-pressed="false">${speakerIcon}</button>
        </div>`).join('');
      trainingStage.innerHTML = `
        <p class="mini-prompt">${escapeHtml(tr.round1.prompt)}</p>
        <div class="phrase-option-grid">${cards}</div>
        ${m.trainingRound1Feedback ? `<p class="mini-feedback" data-ok="${m.trainingRound1Ok}" role="status">${escapeHtml(m.trainingRound1Feedback)}</p>` : ''}
        <span class="phrase-audio-status" data-speak-status role="status" aria-live="polite"></span>`;
      return;
    }

    const r2 = tr.round2;
    const usedIds = new Set(m.builtTiles.map(t => t.id));
    const slotText = p.training
      ? r2.answerOrder.join(' ')
      : m.builtTiles.map(t => t.text).join(' ');
    const tilesHtml = r2.tiles.map(tile => `
      <button class="word-tile" type="button" data-tile-id="${escapeHtml(tile.id)}" ${usedIds.has(tile.id) || p.training ? 'disabled' : ''}>
        <strong>${escapeHtml(tile.text)}</strong>
        <small>${escapeHtml(tile.gloss)}</small>
      </button>`).join('');

    trainingStage.innerHTML = `
      <p class="mini-prompt">${escapeHtml(r2.prompt)}</p>
      <div class="tile-answer-box" data-solved="${p.training}">
        ${slotText ? `<strong>${escapeHtml(slotText)}</strong>` : '<span class="tile-placeholder">Ketuk ubin kata di bawah secara berurutan…</span>'}
      </div>
      <div class="word-tile-row">${tilesHtml}</div>
      ${m.trainingRound2Feedback ? `<p class="mini-feedback" data-ok="${p.training}" role="status">${escapeHtml(m.trainingRound2Feedback)}</p>` : ''}
      <div class="mini-actions">
        ${!p.training && m.builtTiles.length ? '<button class="mini-ghost-btn" type="button" data-tile-clear>Ulangi susunan</button>' : ''}
        ${p.training ? `
          <button class="phrase-audio-btn" type="button" data-speak-text="${escapeHtml(r2.speakText)}" data-speak-lang="${escapeHtml(r2.speakLang)}" aria-pressed="false">
            ${speakerIcon}<span data-speak-label>Dengar kalimat utuh</span>
          </button>
          <button class="desk-next-btn" type="button" data-go-activity="dialogue" style="margin-block-start:0">Lanjut ke Dialog →</button>
        ` : ''}
        <span class="phrase-audio-status" data-speak-status role="status" aria-live="polite"></span>
      </div>`;
  }

  function renderDialogue() {
    const country = activeCountry();
    const p = allProgress[country.id];
    const m = getMini(country.id);
    const dlg = country.dialogue;
    if (dialogueLead) dialogueLead.textContent = dlg.lead;
    if (dialogueTurnBadge) {
      dialogueTurnBadge.textContent = p.dialogue ? 'Selesai · +20 XP' : `Giliran ${m.dialogueTurn + 1} dari ${dlg.turns.length}`;
      dialogueTurnBadge.dataset.done = String(p.dialogue);
    }
    if (!dialogueStage) return;

    const currentTurn = dlg.turns[Math.min(m.dialogueTurn, dlg.turns.length - 1)];
    const bubbles = [];
    if (p.dialogue && !m.dialogueLog.length) {
      for (const turn of dlg.turns) {
        const right = turn.choices.find(c => c.correct);
        bubbles.push({ from: 'npc', name: dlg.npcName, text: turn.npcLine });
        if (right) {
          bubbles.push({ from: 'user', name: 'Kamu & Nara', text: right.label });
          bubbles.push({ from: 'npc', name: dlg.npcName, text: right.npcReply });
        }
      }
    } else {
      bubbles.push(...m.dialogueLog);
      if (!p.dialogue) {
        const alreadyPrompted = bubbles.at(-1)?.text === currentTurn.npcLine;
        if (!alreadyPrompted) bubbles.push({ from: 'npc', name: dlg.npcName, text: currentTurn.npcLine });
      }
    }

    const threadHtml = bubbles.slice(-4).map(msg => `
      <div class="chat-bubble chat-bubble--${msg.from}">
        <span class="chat-sender">${escapeHtml(msg.name)}</span>
        <p>${escapeHtml(msg.text)}</p>
      </div>`).join('');

    const choicesHtml = p.dialogue
      ? `<div class="mini-actions">
           <p class="mini-feedback" data-ok="true" role="status">Percakapan selesai (+20 XP)! Warga lokal sangat menghargai kesopananmu.</p>
           <button class="desk-next-btn" type="button" data-go-activity="mission" style="margin-block-start:0">Lanjut ke Rute Nara →</button>
         </div>`
      : `<div class="chat-choices">
           ${currentTurn.choices.map((ch, idx) => `
             <button class="chat-choice-btn" type="button" data-dlg-choice="${idx}">${escapeHtml(ch.label)}</button>`).join('')}
         </div>
         ${m.dialogueError ? `<p class="mini-feedback" data-ok="false" role="status">${escapeHtml(m.dialogueError)}</p>` : ''}`;

    dialogueStage.innerHTML = `<div class="chat-thread">${threadHtml}</div>${choicesHtml}`;
  }

  function renderMission() {
    const country = activeCountry();
    const p = allProgress[country.id];
    const m = getMini(country.id);
    const ms = country.mission;
    if (missionLead) missionLead.textContent = ms.lead;
    if (missionStepBadge) {
      missionStepBadge.textContent = p.mission ? 'Tujuan tercapai · +35 XP' : `Pos ${p.missionStep + 1} dari 3`;
      missionStepBadge.dataset.done = String(p.mission);
    }
    if (!missionStage) return;

    const checkpointsHtml = ms.checkpoints.map((label, idx) => {
      const state = idx < p.missionStep ? 'done' : idx === p.missionStep ? 'current' : 'pending';
      return `<li data-pos-state="${state}"><span>${escapeHtml(label)}</span></li>`;
    }).join('');

    const stepObj = ms.steps[Math.min(p.missionStep, ms.steps.length - 1)];
    const actionArea = p.mission
      ? `<div class="nara-example-scene">
           <img src="/landing/media/nara.webp" alt="" width="396" height="433">
           <p><strong>Misi selesai (+35 XP)!</strong> Nara sudah tiba di ${escapeHtml(ms.checkpoints[2])} dan pin 3D di meja kayu telah mencapai titik akhir.</p>
         </div>
         <div class="mini-actions">
           <button class="desk-next-btn" type="button" data-go-activity="passport" style="margin-block-start:0">Buka Paspor &amp; Cap Stempel →</button>
         </div>`
      : `<div class="nara-example-scene">
           <img src="/landing/media/nara.webp" alt="" width="396" height="433">
           <p>${escapeHtml(stepObj.prompt)}</p>
         </div>
         <div class="chat-choices">
           ${stepObj.choices.map((ch, idx) => `
             <button class="chat-choice-btn" type="button" data-mission-choice="${idx}">${escapeHtml(ch.label)}</button>`).join('')}
         </div>
         ${m.missionFeedback ? `<p class="mini-feedback" data-ok="${m.missionFeedback.startsWith('Bagus') || m.missionFeedback.startsWith('Mantap') || m.missionFeedback.startsWith('Tepat')}" role="status">${escapeHtml(m.missionFeedback)}</p>` : ''}`;

    missionStage.innerHTML = `
      <ol class="route-track" aria-label="Jalur 3 pos di peta 3D">${checkpointsHtml}</ol>
      ${actionArea}`;
  }

  function renderPassport() {
    const country = activeCountry();
    const p = allProgress[country.id];
    const xp = countryXp(country.id);
    const done = countryDoneCount(country.id);
    const canStamp = xp === 100 && !p.stamped;

    if (stampBtn) {
      stampBtn.disabled = !canStamp;
      stampBtn.dataset.ready = String(canStamp);
      stampBtn.textContent = p.stamped
        ? `Stempel ${country.name} Tercetak ✓`
        : canStamp
          ? `Cap Stempel ${country.name} Sekarang!`
          : `Selesaikan 4 tahap dulu (${done}/4)`;
    }
    if (resetBtn) resetBtn.hidden = xp === 0 && !p.stamped && p.missionStep === 0;
    if (progressNote) {
      progressNote.textContent = p.stamped
        ? `Stempel ${country.name} sudah tercetak di Paspor! Coba pilih negara lain di atas untuk mengoleksi ketiga stempel.`
        : canStamp
          ? `100 XP terkumpul! Klik tombol “Cap Stempel ${country.name} Sekarang!” untuk menjalankan stempel kayu 3D di meja.`
          : `Progres dan koleksi 3 stempel tersimpan otomatis di peramban ini.`;
    }
    if (!passportStage) return;

    const slotsHtml = expeditionCountries.map(c => {
      const st = allProgress[c.id];
      const cxp = countryXp(c.id);
      const state = st.stamped ? 'stamped' : (cxp === 100 ? 'ready' : 'locked');
      return `
        <button type="button" class="passport-slot" data-slot-country="${c.id}" data-slot-state="${state}" data-active="${c.id === country.id}">
          <span class="passport-slot-seal">
            <span lang="${escapeHtml(c.journal.phraseLang.split('-')[0])}">${escapeHtml(c.stampScript)}</span>
            <strong>${escapeHtml(c.stampTitle)}</strong>
            <small>${st.stamped ? 'TERCAP · 100 XP' : cxp === 100 ? 'SIAP DICAP' : `${cxp} / 100 XP`}</small>
          </span>
          <span class="passport-slot-city">${escapeHtml(c.city)}</span>
        </button>`;
    }).join('');

    const rows = [
      ['journal', 'Jurnal (baca Frasa)', 20],
      ['training', 'Latihan (2 ronde)', 25],
      ['dialogue', 'Dialog (2 giliran)', 20],
      ['mission', 'Rute Nara (3 pos)', 35],
    ].map(([k, label, val]) => `
      <div data-done="${p[k]}"><dt>${label}</dt><dd>${p[k] ? `✓ +${val} XP` : `${val} XP`}</dd></div>`).join('');

    passportStage.innerHTML = `
      <div class="passport-collection">${slotsHtml}</div>
      <div class="passport-detail-bar">
        <dl class="passport-xp-inline">${rows}</dl>
        <a class="passport-profile-link" href="${escapeHtml(country.profileHref)}">Buka profil penuh ${escapeHtml(country.name)} →</a>
      </div>`;
  }

  function renderAllUI() {
    syncHeaderAndCards();
    renderJournal();
    renderTraining();
    renderDialogue();
    renderMission();
    renderPassport();
    sync3DTargets();
  }

  function completeTask(taskName) {
    const p = allProgress[activeCountryId];
    if (!p[taskName]) {
      p[taskName] = true;
      saveProgress();
    }
  }

  // Country tab switching
  countryTabs?.addEventListener('click', event => {
    const btn = event.target.closest('[data-exp-country]');
    if (!btn) return;
    activeCountryId = btn.dataset.expCountry;
    activeJournalTab = allProgress[activeCountryId].journal ? 'phrase' : 'place';
    renderAllUI();
  }, { signal });

  // Overview toggle button on 3D canvas
  overviewBtn?.addEventListener('click', () => {
    overviewMode = !overviewMode;
    overviewBtn.setAttribute('aria-pressed', String(overviewMode));
    overviewBtn.textContent = overviewMode ? 'Fokus objek aktif' : 'Lihat seluruh meja';
    sync3DTargets();
  }, { signal });

  // Stamp trigger button (triggers real 3D wooden stamp slam!)
  stampBtn?.addEventListener('click', () => {
    const p = allProgress[activeCountryId];
    if (countryXp(activeCountryId) < 100 || p.stamped) return;
    overviewMode = false;
    if (overviewBtn) {
      overviewBtn.setAttribute('aria-pressed', 'false');
      overviewBtn.textContent = 'Lihat seluruh meja';
    }
    p.stamped = true;
    saveProgress();
    view?.triggerStamp?.();
    renderAllUI();
  }, { signal });

  // Reset active country simulation
  resetBtn?.addEventListener('click', () => {
    allProgress[activeCountryId] = defaultCountryState();
    miniState.delete(activeCountryId);
    activeJournalTab = 'place';
    saveProgress();
    renderAllUI();
  }, { signal });

  // Delegate clicks across interactive reading panel
  desk.addEventListener('click', event => {
    const jTab = event.target.closest('[data-journal-tab], [data-open-journal-tab]');
    if (jTab) {
      activeJournalTab = jTab.dataset.journalTab ?? jTab.dataset.openJournalTab;
      if (activeJournalTab === 'phrase') completeTask('journal');
      renderAllUI();
      return;
    }

    const goAct = event.target.closest('[data-go-activity]');
    if (goAct) {
      selectActivity(goAct.dataset.goActivity);
      return;
    }

    const r1Btn = event.target.closest('[data-r1-opt]');
    if (r1Btn) {
      const country = activeCountry();
      const m = getMini(country.id);
      const opt = country.training.round1.options.find(o => o.id === r1Btn.dataset.r1Opt);
      if (!opt) return;
      m.trainingRound1Ok = opt.correct;
      m.trainingRound1Feedback = opt.feedback;
      if (opt.correct) {
        m.trainingRound = 2;
        m.trainingRound2Feedback = '';
      }
      renderTraining();
      return;
    }

    const tileBtn = event.target.closest('[data-tile-id]');
    if (tileBtn) {
      const country = activeCountry();
      const m = getMini(country.id);
      const r2 = country.training.round2;
      const tile = r2.tiles.find(t => t.id === tileBtn.dataset.tileId);
      if (!tile || m.builtTiles.some(t => t.id === tile.id)) return;
      m.builtTiles.push(tile);
      if (m.builtTiles.length === r2.answerOrder.length) {
        const match = m.builtTiles.every((t, idx) => t.text === r2.answerOrder[idx]);
        if (match) {
          m.trainingRound2Feedback = 'Sempurna (+25 XP)! Susunan kalimat sopanmu tepat.';
          completeTask('training');
          renderAllUI();
        } else {
          m.trainingRound2Feedback = 'Urutannya belum tepat. Klik “Ulangi susunan” lalu mulai dari kata sapaan.';
          renderTraining();
        }
      } else {
        m.trainingRound2Feedback = '';
        renderTraining();
      }
      return;
    }

    if (event.target.closest('[data-tile-clear]')) {
      const m = getMini(activeCountryId);
      m.builtTiles = [];
      m.trainingRound2Feedback = '';
      renderTraining();
      return;
    }

    const dlgBtn = event.target.closest('[data-dlg-choice]');
    if (dlgBtn) {
      const country = activeCountry();
      const m = getMini(country.id);
      const dlg = country.dialogue;
      const turn = dlg.turns[m.dialogueTurn];
      const choice = turn?.choices[Number(dlgBtn.dataset.dlgChoice)];
      if (!choice) return;
      if (!choice.correct) {
        m.dialogueError = choice.npcReply;
        renderDialogue();
        return;
      }
      if (!m.dialogueLog.length || m.dialogueLog.at(-1)?.text !== turn.npcLine) {
        m.dialogueLog.push({ from: 'npc', name: dlg.npcName, text: turn.npcLine });
      }
      m.dialogueLog.push({ from: 'user', name: 'Kamu & Nara', text: choice.label });
      m.dialogueLog.push({ from: 'npc', name: dlg.npcName, text: choice.npcReply });
      m.dialogueError = '';
      m.dialogueTurn++;
      if (m.dialogueTurn >= dlg.turns.length) {
        completeTask('dialogue');
        renderAllUI();
      } else {
        renderDialogue();
      }
      return;
    }

    const msBtn = event.target.closest('[data-mission-choice]');
    if (msBtn) {
      const country = activeCountry();
      const p = allProgress[country.id];
      const m = getMini(country.id);
      const stepObj = country.mission.steps[p.missionStep];
      const choice = stepObj?.choices[Number(msBtn.dataset.missionChoice)];
      if (!choice) return;
      m.missionFeedback = choice.reply;
      if (choice.correct) {
        p.missionStep = Math.min(2, p.missionStep + 1);
        if (p.missionStep >= 2) p.mission = true;
        saveProgress();
        renderAllUI();
      } else {
        renderMission();
      }
      return;
    }

    const slotBtn = event.target.closest('[data-slot-country]');
    if (slotBtn) {
      activeCountryId = slotBtn.dataset.slotCountry;
      activeJournalTab = allProgress[activeCountryId].journal ? 'phrase' : 'place';
      renderAllUI();
      return;
    }
  }, { signal });

  // Activity radio changes
  desk.addEventListener('change', event => {
    if (!event.target.matches('[data-desk-activity]')) return;
    overviewMode = false;
    if (overviewBtn) {
      overviewBtn.setAttribute('aria-pressed', 'false');
      overviewBtn.textContent = 'Lihat seluruh meja';
    }
    sync3DTargets();
  }, { signal });

  // Direct 3D canvas hover, parallax & click interaction!
  const targetLabels = {
    journal: 'Klik 3D: Jurnal & Latihan',
    mission: 'Klik 3D: Peta Misi & Dialog',
    passport: 'Klik 3D: Paspor Ekspedisi',
    stamp: 'Klik 3D: Stempel Kayu',
  };

  canvas.addEventListener('pointermove', event => {
    if (!view || event.pointerType === 'touch') return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      pointerAim = {
        x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
        y: ((event.clientY - rect.top) / rect.height) * 2 - 1,
      };
    }
    const hit = view.pickObject(event.clientX, event.clientY);
    hovered3D = hit;
    canvas.style.cursor = hit ? 'pointer' : 'grab';
    if (hoverBadge) hoverBadge.textContent = hit ? targetLabels[hit] : 'Klik objek 3D di meja';
    sync3DTargets();
  }, { signal });

  canvas.addEventListener('pointerleave', () => {
    hovered3D = null;
    pointerAim = { x: 0, y: 0 };
    canvas.style.cursor = '';
    if (hoverBadge) hoverBadge.textContent = 'Klik objek 3D di meja';
    sync3DTargets();
  }, { signal });

  canvas.addEventListener('click', event => {
    if (!view) return;
    const hit = view.pickObject(event.clientX, event.clientY);
    if (!hit) return;
    if (hit === 'stamp') {
      selectActivity('passport');
      if (countryXp(activeCountryId) === 100 && !allProgress[activeCountryId].stamped) {
        stampBtn?.click();
      } else {
        view.triggerStamp();
        ensureLoop();
      }
      return;
    }
    selectActivity(hit);
  }, { signal });

  function release() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    view?.dispose();
    view = undefined;
  }

  function showPoster() {
    fallback = true;
    release();
    host.dataset.deskRender = 'poster';
  }

  async function reveal(entry) {
    visible = entry.isIntersecting;
    if (!visible) {
      cancelAnimationFrame(rafId);
      rafId = 0;
      return;
    }
    if (fallback) return;
    if (view) {
      view.resize();
      sync3DTargets();
      return;
    }
    if (pending) return;
    pending = true;
    try {
      const mounted = await createExpeditionView(host, canvas);
      if (signal.aborted || fallback) {
        mounted.dispose();
        return;
      }
      view = mounted;
      view.resize();
      sync3DTargets();
    } catch {
      if (!signal.aborted) showPoster();
    } finally {
      pending = false;
    }
  }

  const sizeObserver = new ResizeObserver(() => {
    if (!view || !visible) return;
    view.resize();
    sync3DTargets();
  });
  sizeObserver.observe(host);
  const intersection = new IntersectionObserver(([entry]) => void reveal(entry));
  intersection.observe(host);

  motion.addEventListener('change', () => sync3DTargets(), { signal });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    showPoster();
  }, { signal });
  window.addEventListener('pageshow', event => {
    if (event.persisted && view) {
      view.resize();
      sync3DTargets();
    }
  }, { signal });
  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    controller.abort();
    sizeObserver.disconnect();
    intersection.disconnect();
    release();
  }, { signal });

  renderAllUI();
}

if (typeof document !== 'undefined' && document.body?.dataset?.page === 'dashboard') mountExpeditionDesk();
