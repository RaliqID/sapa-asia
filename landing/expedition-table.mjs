import { expeditionCountries, expeditionCountriesById } from './expedition-data.mjs';
import { getCurrentUser, loadUserExpedition, logout, saveUserExpedition } from './auth.mjs';
import { createDynamicDeskTextures } from './desk-textures.mjs';
import { createCollectorDeskProps } from './expedition-collector.mjs';
import {
  applyWalnutDeskPbr, buildExplorerStudioEnvironment, mountPolyhavenDeskProps,
} from './expedition-pbr-props.mjs';

const activityNames = ['journal', 'mission', 'passport'];
const activityModels = new Map([
  ['training', 'journal'],
  ['dialogue', 'mission'],
]);
const xpValues = { journal: 20, training: 25, dialogue: 20, mission: 35 };

const cameraPresets = {
  overview: { pos: [0.05, 10.2, 9.5], look: [0.05, 0.05, 0.24] },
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

function disposeScene(scene) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  scene.traverse(object => {
    if (object.geometry) geometries.add(object.geometry);
    if (Array.isArray(object.material)) {
      for (const mat of object.material) if (mat) materials.add(mat);
    } else if (object.material) {
      materials.add(object.material);
    }
    object.shadow?.dispose();
  });
  for (const material of materials) {
    for (const mapKey of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) {
      if (material[mapKey]) textures.add(material[mapKey]);
    }
    material.dispose();
  }
  for (const geometry of geometries) geometry.dispose();
  for (const texture of textures) texture.dispose();
}

function lightStage({ Color, DirectionalLight, FogExp2, HemisphereLight, PointLight }, scene, cinema = false) {
  const cfg = cinema
    ? { bg: '#1b140e', hemi: ['#ffe5bf', '#35261c', 1.1], sunColor: '#ffebd0', sunIntensity: 2.35, sunPos: [-5.4, 9.2, -2.6], shadowSpan: 8.5, rimColor: '#98dcc6', rimIntensity: 0.62, rimPos: [6.5, 4.5, 7.5] }
    : { bg: '#2c1f16', hemi: ['#fff0d6', '#563c28', 1.45], sunColor: '#fff0d2', sunIntensity: 2.85, sunPos: [-5.7, 9.2, -3.2], shadowSpan: 8.8, rimColor: '#ccebe0', rimIntensity: 0.65, rimPos: [6.2, 5.2, 7.2] };

  scene.background = new Color(cfg.bg);
  if (cinema) scene.fog = new FogExp2(cfg.bg, 0.032);
  scene.add(new HemisphereLight(...cfg.hemi));

  const sun = new DirectionalLight(cfg.sunColor, cfg.sunIntensity);
  sun.position.set(...cfg.sunPos);
  sun.castShadow = true;
  const shadowSize = 1024;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -cfg.shadowSpan;
  sun.shadow.camera.right = sun.shadow.camera.top = cfg.shadowSpan;
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00012;
  scene.add(sun);

  const rim = new DirectionalLight(cfg.rimColor, cfg.rimIntensity);
  rim.position.set(...cfg.rimPos);
  scene.add(rim);

  if (!cinema) return null;
  const lamp = new PointLight('#ffd38a', 22, 22, 1.35);
  lamp.position.set(0, 4.9, 1.4);
  scene.add(lamp);
  return lamp;
}

async function loadDeskModel(renderer) {
  const { GLTFLoader, KTX2Loader, MeshoptDecoder } = await import('./vendor/expedition-gltf.mjs');
  const decoder = new KTX2Loader()
    .setTranscoderPath(new URL('./vendor/basis/', import.meta.url).href)
    .setWorkerLimit(1)
    .detectSupport(renderer);
  try {
    // Fetch the buffer ourselves: three's FileLoader streaming fetch gets aborted intermittently in Chromium.
    const url = new URL('./media/expedition-desk.glb', import.meta.url).href;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buffer = await res.arrayBuffer();
    const { scene } = await new GLTFLoader()
      .setKTX2Loader(decoder)
      .setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(buffer, url.slice(0, url.lastIndexOf('/') + 1));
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

function applyDeskStampAnimation(stampGroup, stampRest, stampRestRot, t) {
  if (!stampGroup || !stampRest || !stampRestRot) return;
  if (t < 0 || t >= 1) {
    stampGroup.position.copy(stampRest);
    stampGroup.rotation.copy(stampRestRot);
    return;
  }
  if (t < 0.30) {
    const k = 1 - (1 - t / 0.30) ** 3;
    stampGroup.position.set(stampRest.x * (1 - k), stampRest.y + Math.sin(k * Math.PI * 0.5) * 1.15, stampRest.z * (1 - k));
    stampGroup.rotation.z = stampRestRot.z + 0.12 * k;
  } else if (t < 0.48) {
    const k = ((t - 0.30) / 0.18) ** 2;
    stampGroup.position.set(0, stampRest.y + 1.15 - 0.90 * k, 0);
    stampGroup.rotation.z = stampRestRot.z + 0.12 * (1 - k);
  } else if (t < 0.68) {
    stampGroup.position.set(0, stampRest.y + 0.25, 0);
    stampGroup.rotation.z = stampRestRot.z;
  } else {
    const k = 1 - (1 - (t - 0.68) / 0.32) ** 3;
    stampGroup.position.set(stampRest.x * k, stampRest.y + 0.25 + Math.sin(k * Math.PI) * 0.72 - 0.25 * k, stampRest.z * k);
    stampGroup.rotation.z = stampRestRot.z;
  }
}

function setupDeskModelAndProps(three, scene, model, cinema) {
  const { DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry } = three;
  scene.add(model);
  model.scale.setScalar(10);
  const woodMesh = model.getObjectByName('wood');
  if (woodMesh) woodMesh.scale.set(cinema ? 4.2 : 2.2, 1, cinema ? 4.4 : 2.8);
  scene.updateMatrixWorld(true);

  const activities = activityNames.map(name => {
    const group = model.getObjectByName(name);
    if (!group) throw new Error('Missing desk activity: ' + name);
    group.traverse(child => { if (child.isMesh) child.userData.deskTarget = name; });
    return { name, group, restY: group.position.y, currentLift: 0 };
  });

  const stampGroup = model.getObjectByName('stamp');
  const stampRest = stampGroup ? stampGroup.position.clone() : null;
  const stampRestRot = stampGroup ? stampGroup.rotation.clone() : null;
  stampGroup?.traverse(child => { if (child.isMesh) child.userData.deskTarget = 'stamp'; });

  const pencilGroup = model.getObjectByName('pencil');
  const pencilRest = pencilGroup ? pencilGroup.position.clone() : null;
  const pencilRestRotZ = pencilGroup ? pencilGroup.rotation.z : 0;

  model.traverse(object => {
    if (!object.isMesh) return;
    object.castShadow = object !== woodMesh && object.userData.castShadow !== false;
    object.receiveShadow = true;
  });

  const interactiveMeshes = [];
  for (const item of activities) {
    item.group.traverse(child => { if (child.isMesh) interactiveMeshes.push(child); });
  }
  stampGroup?.traverse(child => { if (child.isMesh) interactiveMeshes.push(child); });
  const collectorProps = createCollectorDeskProps(three, scene, model);
  interactiveMeshes.push(...collectorProps.interactiveMeshes);

  const lampLight = lightStage(three, scene, cinema);
  const { mesh: marker, halo, anchors } = createMissionMarker(three, model, model.getObjectByName('mission'));
  let stampRipple = null;
  if (cinema) {
    const passportGroup = model.getObjectByName('passport');
    if (passportGroup) {
      stampRipple = new Group();
      const ringMat = new MeshBasicMaterial({ color: '#f2bd6b', transparent: true, opacity: 0, side: DoubleSide, depthWrite: false });
      const ringMesh = new Mesh(new RingGeometry(0.18, 0.27, 32), ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      stampRipple.add(ringMesh);
      stampRipple.position.set(0, 0.24, 0);
      stampRipple.userData.mat = ringMat;
      passportGroup.add(stampRipple);
    }
  }
  return { activities, interactiveMeshes, collectorProps, stampGroup, stampRest, stampRestRot, pencilGroup, pencilRest, pencilRestRotZ, lampLight, marker, halo, anchors, stampRipple };
}

function stepDeskProps(props, anim, dt, smooth, reducedMotion, nowSec, cinema = false) {
  const { activities, stampGroup, stampRest, stampRestRot, pencilGroup, pencilRest, pencilRestRotZ, lampLight, stampRipple } = props;
  let needsMore = false;
  let shadowDirty = false;
  for (const item of activities) {
    const isHovered = anim.hoveredTarget === item.name || (anim.hoveredTarget === 'stamp' && item.name === 'passport');
    const targetLift = isHovered ? 0.16 : (!anim.overviewMode && anim.activeModel === item.name ? 0.07 : 0);
    const prevLift = item.currentLift;
    item.currentLift += (targetLift - item.currentLift) * smooth;
    if (Math.abs(targetLift - item.currentLift) < 0.001) item.currentLift = targetLift;
    else needsMore = true;
    if (Math.abs(item.currentLift - prevLift) > 0.008) shadowDirty = true;
    item.group.position.y = item.restY + item.currentLift;
  }
  if (pencilGroup && pencilRest) {
    const writePose = !anim.overviewMode && anim.activeModel === 'journal';
    const targetX = pencilRest.x + (writePose ? 0.28 : 0);
    const prevX = pencilGroup.position.x;
    pencilGroup.position.x += (targetX - pencilGroup.position.x) * smooth;
    pencilGroup.position.z += (pencilRest.z + (writePose ? -0.35 : 0) - pencilGroup.position.z) * smooth;
    pencilGroup.rotation.z += (pencilRestRotZ + (writePose ? 0.18 : 0) - pencilGroup.rotation.z) * smooth;
    if (Math.abs(targetX - pencilGroup.position.x) > 0.002) needsMore = true;
    if (Math.abs(pencilGroup.position.x - prevX) > 0.008) shadowDirty = true;
  }
  if (anim.stampAnim >= 0) {
    const prev = anim.stampAnim;
    anim.stampAnim = reducedMotion ? 1 : Math.min(1, anim.stampAnim + dt / 1.05);
    applyDeskStampAnimation(stampGroup, stampRest, stampRestRot, anim.stampAnim);
    shadowDirty = true;
    if (prev < 0.47 && anim.stampAnim >= 0.47 && stampRipple) anim.rippleTime = 0;
    if (anim.stampAnim >= 1) anim.stampAnim = -1;
    else needsMore = true;
  }
  if (stampRipple && anim.rippleTime >= 0) {
    anim.rippleTime += dt / 0.85;
    const k = Math.min(1, anim.rippleTime);
    const scale = 0.7 + k * 2.1;
    stampRipple.scale.set(scale, 1, scale);
    stampRipple.userData.mat.opacity = (1 - k) * 0.85;
    if (anim.rippleTime >= 1) { anim.rippleTime = -1; stampRipple.userData.mat.opacity = 0; }
    else needsMore = true;
  }
  if (lampLight) {
    const lampDelta = Math.abs(anim.currentLook.x - lampLight.position.x) + Math.abs((anim.currentLook.z + 1.2) - lampLight.position.z);
    if (lampDelta > 0.008) {
      lampLight.position.x += (anim.currentLook.x - lampLight.position.x) * smooth;
      lampLight.position.z += ((anim.currentLook.z + 1.2) - lampLight.position.z) * smooth;
    }
  }
  props.pbrProps?.update?.(nowSec, reducedMotion || cinema);
  return { needsMore, shadowDirty };
}

function projectDeskHotspots(host, cinema, camera, activities, anim, projected, hotspotCache, viewSize) {
  camera.updateMatrixWorld();
  const vw = viewSize.w || host.clientWidth || 1;
  const vh = viewSize.h || host.clientHeight || 1;
  for (const { name, group } of activities) {
    group.getWorldPosition(projected);
    projected.y = 0.35;
    projected.z -= 1.85;
    projected.project(camera);
    const rawX = 50 + projected.x * 50, rawY = 50 - projected.y * 50;
    const entry = hotspotCache.get(name);
    const pill = entry?.el ?? null;
    const inFrame = rawX >= 4 && rawX <= 96 && rawY >= 14 && rawY <= 88;
    const visible = inFrame && (cinema ? anim.overviewMode : (anim.overviewMode || name === anim.activeModel));
    if (pill && entry.visible !== visible) {
      pill.hidden = !visible;
      entry.visible = visible;
    }
    const clampedX = Math.max(12, Math.min(88, rawX));
    const clampedY = Math.max(18, Math.min(86, rawY));
    if (pill && entry.useTransform) {
      const pxX = Math.round((clampedX / 100) * vw * 2) / 2;
      const pxY = Math.round((clampedY / 100) * vh * 2) / 2;
      if (Math.abs(pxX - entry.lastX) >= 0.5 || Math.abs(pxY - entry.lastY) >= 0.5) {
        pill.style.setProperty('--me-hx', pxX + 'px');
        pill.style.setProperty('--me-hy', pxY + 'px');
        entry.lastX = pxX;
        entry.lastY = pxY;
      }
    } else if (entry) {
      const pctX = Math.round(clampedX * 20) / 20;
      const pctY = Math.round(clampedY * 20) / 20;
      if (Math.abs(pctX - entry.lastX) >= 0.05 || Math.abs(pctY - entry.lastY) >= 0.05) {
        host.style.setProperty('--desk-' + name + '-x', pctX.toFixed(2) + '%');
        host.style.setProperty('--desk-' + name + '-y', pctY.toFixed(2) + '%');
        entry.lastX = pctX;
        entry.lastY = pctY;
      }
    }
  }
}

function stepDeskFrame({ host, cinema, scene, renderer, camera, props, anim, projected, hotspotCache, viewSize, perf }, dt, reducedMotion, nowSec) {
  const { marker, halo, anchors, activities } = props;
  const smooth = reducedMotion ? 1 : Math.min(1, 1 - Math.exp(-dt * 8.5));
  const prevCamMoved = anim.currentPos.distanceToSquared(anim.targetPos) > 0.0002
    || anim.currentLook.distanceToSquared(anim.targetLook) > 0.0002;
  anim.currentPos.lerp(anim.targetPos, smooth);
  anim.currentLook.lerp(anim.targetLook, smooth);
  camera.position.copy(anim.currentPos);
  camera.lookAt(anim.currentLook);
  const zoomSettled = Math.abs(camera.zoom - anim.targetZoom) <= 0.001;
  if (camera.zoom !== anim.targetZoom) {
    camera.zoom = zoomSettled ? anim.targetZoom : camera.zoom + (anim.targetZoom - camera.zoom) * smooth;
    camera.updateProjectionMatrix();
  }
  const pinSmooth = reducedMotion ? 1 : Math.min(1, 1 - Math.exp(-dt * 7));
  const prevMission = anim.missionProgress;
  anim.missionProgress += (anim.targetMission - anim.missionProgress) * pinSmooth;
  if (Math.abs(anim.targetMission - anim.missionProgress) < 0.002) anim.missionProgress = anim.targetMission;
  const clamped = Math.max(0, Math.min(2, anim.missionProgress));
  if (clamped <= 1) marker.position.lerpVectors(anchors[0], anchors[1], clamped);
  else marker.position.lerpVectors(anchors[1], anchors[2], clamped - 1);
  if (!reducedMotion) {
    marker.position.y += Math.sin(nowSec * 3.6) * 0.035;
    const pulse = 1 + Math.sin(nowSec * 3.6) * 0.16;
    halo.scale.set(pulse, pulse, 1);
    halo.material.opacity = 0.52 + Math.sin(nowSec * 3.6) * 0.24;
  } else {
    halo.scale.set(1, 1, 1);
    halo.material.opacity = 0.68;
  }
  const cameraActive = anim.currentPos.distanceToSquared(anim.targetPos) > 0.0002
    || anim.currentLook.distanceToSquared(anim.targetLook) > 0.0002
    || !zoomSettled || Math.abs(anim.targetMission - anim.missionProgress) > 0.002;
  const { needsMore: propsActive, shadowDirty } = stepDeskProps(props, anim, dt, smooth, reducedMotion, nowSec, cinema);
  if (shadowDirty || Math.abs(anim.missionProgress - prevMission) > 0.001) {
    renderer.shadowMap.needsUpdate = true;
    perf.shadowUpdates++;
  }
  if (prevCamMoved || cameraActive || propsActive || anim.hotspotsDirty) {
    projectDeskHotspots(host, cinema, camera, activities, anim, projected, hotspotCache, viewSize);
    anim.hotspotsDirty = false;
  }
  const activeMotion = prevCamMoved || cameraActive || propsActive || shadowDirty;
  const dueAmbient = !cinema && !reducedMotion && (nowSec - anim.lastAmbientSec >= 0.095);
  if (activeMotion || dueAmbient || anim.firstRenderPending) {
    anim.lastAmbientSec = nowSec;
    anim.firstRenderPending = false;
    renderer.render(scene, camera);
  }
  return cameraActive || propsActive || (!cinema && !reducedMotion);
}

export async function createExpeditionView(host, canvas, options = {}) {
  const cinema = Boolean(options?.cinema);
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'default' });
  if (!context) throw new Error('WebGL 2 unavailable');
  const three = await import('./vendor/three.module.js');
  const { ACESFilmicToneMapping, PerspectiveCamera, PCFShadowMap, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } = three;

  const renderer = new WebGLRenderer({ canvas, context });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = cinema ? 1.06 : 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new Scene();
  const studioEnv = buildExplorerStudioEnvironment(three, renderer);
  scene.environment = studioEnv.texture;
  scene.environmentIntensity = cinema ? 0.78 : 0.68;
  let walnutPbr = null;
  let pbrProps = null;
  try {
    const model = await loadDeskModel(renderer);
    const props = setupDeskModelAndProps(three, scene, model, cinema);
    const camera = new PerspectiveCamera(cinema ? 32 : 34, 16 / 9, 0.1, 75);
    let refreshRaf = 0;
    const triggerDeskRefresh = () => {
      if (refreshRaf) return;
      refreshRaf = requestAnimationFrame(() => {
        refreshRaf = 0;
        renderer.shadowMap.needsUpdate = true;
        perf.shadowUpdates++;
        if (viewSize.w > 0 && viewSize.h > 0) renderer.render(scene, camera);
      });
    };
    const viewSize = { w: 0, h: 0, dpr: 0 };
    const perf = { shadowUpdates: 1 };
    walnutPbr = applyWalnutDeskPbr(three, model, renderer, { cinema, onReady: triggerDeskRefresh });
    pbrProps = mountPolyhavenDeskProps({
      three, scene, model, cinema, onUpdated: triggerDeskRefresh,
    });
    props.pbrProps = pbrProps;
    const hotspotCache = new Map();
    for (const name of activityNames) {
      const el = host.querySelector(`[data-hotspot="${name}"]`);
      hotspotCache.set(name, {
        el,
        useTransform: Boolean(el?.classList.contains('me-hotspot')),
        visible: el ? !el.hidden : null,
        lastX: -9999,
        lastY: -9999,
      });
    }
    const dynamicTextures = createDynamicDeskTextures(three, renderer, model, () => {
      if (canvas.clientWidth > 0 && canvas.clientHeight > 0) renderer.render(scene, camera);
    });
    if (options?.initialTheme) {
      dynamicTextures.applyTheme(options.initialTheme);
      props.collectorProps?.sync?.(options.initialTheme);
      renderer.shadowMap.needsUpdate = true;
    }
    const currentPos = new Vector3(...cameraPresets.overview.pos);
    const currentLook = new Vector3(...cameraPresets.overview.look);
    const anim = {
      currentPos, currentLook, targetPos: currentPos.clone(), targetLook: currentLook.clone(),
      missionProgress: 0, targetMission: 0, activeModel: 'journal', overviewMode: false,
      hoveredTarget: null, aimX: 0, aimY: 0, targetZoom: 1, stampAnim: -1, rippleTime: -1,
      hotspotsDirty: true, lastAmbientSec: 0, firstRenderPending: true,
    };
    const projected = new Vector3(), raycaster = new Raycaster(), pointer = new Vector2();

    return {
      resize() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (w < 1 || h < 1) return;
        const maxDpr = w >= 900 ? 1.5 : 1.25;
        const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
        if (w === viewSize.w && h === viewSize.h && dpr === viewSize.dpr) return;
        viewSize.w = w;
        viewSize.h = h;
        viewSize.dpr = dpr;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(dpr);
        renderer.setSize(w, h, false);
        anim.hotspotsDirty = true;
        anim.firstRenderPending = true;
      },
      setTargets({ activity, missionStep, overview, hover, pointerAim, customCamera, immediate = false }) {
        const prevOverview = anim.overviewMode;
        const prevActive = anim.activeModel;
        anim.activeModel = activityModels.get(activity) ?? activity ?? 'journal';
        anim.targetMission = Math.max(0, Math.min(2, Number(missionStep) || 0));
        anim.overviewMode = Boolean(overview);
        if (prevOverview !== anim.overviewMode || prevActive !== anim.activeModel) anim.hotspotsDirty = true;
        if (hover !== undefined) anim.hoveredTarget = hover;
        if (pointerAim) {
          anim.aimX = Math.max(-1, Math.min(1, Number(pointerAim.x) || 0));
          anim.aimY = Math.max(-1, Math.min(1, Number(pointerAim.y) || 0));
        }
        const preset = customCamera ?? cameraPresets[anim.overviewMode ? 'overview' : (anim.activeModel in cameraPresets ? anim.activeModel : 'overview')];
        anim.targetZoom = customCamera?.zoom ?? 1;
        const aimScaleX = cinema ? 0.24 : 0.42;
        const aimScaleY = cinema ? 0.14 : 0.22;
        const aimScaleZ = cinema ? 0.14 : 0.3;
        anim.targetPos.set(preset.pos[0] + anim.aimX * aimScaleX, preset.pos[1] - anim.aimY * aimScaleY, preset.pos[2] + anim.aimY * aimScaleZ);
        anim.targetLook.set(preset.look[0] + anim.aimX * (cinema ? 0.08 : 0.14), preset.look[1], preset.look[2] + anim.aimY * 0.06);
        if (immediate) {
          anim.currentPos.copy(anim.targetPos);
          anim.currentLook.copy(anim.targetLook);
          camera.position.copy(anim.currentPos);
          camera.lookAt(anim.currentLook);
          anim.hotspotsDirty = true;
        }
      },
      triggerStamp() { anim.stampAnim = 0; renderer.shadowMap.needsUpdate = true; perf.shadowUpdates++; },
      setCountryTheme(theme, { render = false } = {}) {
        const texChanged = dynamicTextures.applyTheme(theme);
        const propChanged = Boolean(props.collectorProps?.sync?.(theme));
        if (propChanged) {
          renderer.shadowMap.needsUpdate = true;
          perf.shadowUpdates++;
        }
        const changed = texChanged || propChanged;
        if (changed && render && canvas.clientWidth > 0 && canvas.clientHeight > 0) renderer.render(scene, camera);
        return changed;
      },
      pickObject(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        if (rect.width < 1 || rect.height < 1) return null;
        pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, 1 - ((clientY - rect.top) / rect.height) * 2);
        raycaster.setFromCamera(pointer, camera);
        for (const hit of raycaster.intersectObjects(props.interactiveMeshes, false)) {
          if (hit.object?.userData?.deskTarget) return hit.object.userData.deskTarget;
        }
        return null;
      },
      step: (dt, reducedMotion, nowSec) => stepDeskFrame({ host, cinema, scene, renderer, camera, props, anim, projected, hotspotCache, viewSize, perf }, dt, reducedMotion, nowSec),
      get stats() { return { ...renderer.info.render, shadowUpdates: perf.shadowUpdates }; },
      dispose() {
        if (refreshRaf) { cancelAnimationFrame(refreshRaf); refreshRaf = 0; }
        pbrProps?.dispose?.();
        walnutPbr?.dispose?.();
        dynamicTextures.dispose();
        studioEnv.dispose();
        disposeScene(scene);
        renderer.dispose();
      },
    };
  } catch (error) {
    pbrProps?.dispose?.();
    walnutPbr?.dispose?.();
    studioEnv.dispose();
    disposeScene(scene);
    renderer.dispose();
    throw error;
  }
}

function collectLegacyDeskDom(host, canvas, desk) {
  const byId = id => document.getElementById(id);
  return {
    host, canvas, desk,
    dashGreeting: byId('dash-greeting'), dashUserBadge: byId('dash-user-badge'),
    dashLevel: byId('dash-level'), dashTotalXp: byId('dash-total-xp'),
    dashTotalStamps: byId('dash-total-stamps'), logoutBtn: byId('dashboard-logout-btn'),
    countryTabs: byId('expedition-country-tabs'), countryBadge: byId('expedition-country-badge'),
    xpLabel: byId('expedition-xp-label'), xpSteps: byId('expedition-xp-steps'),
    xpFill: byId('expedition-xp-fill'), overviewBtn: byId('desk-overview-btn'),
    hoverBadge: byId('desk-hover-badge'), journalLead: byId('journal-lead'),
    journalPhoto: byId('journal-photo'), journalPhotoCaption: byId('journal-photo-caption'),
    journalBody: byId('journal-body'), trainingLead: byId('training-lead'),
    trainingRoundBadge: byId('training-round-badge'), trainingStage: byId('training-stage'),
    dialogueLead: byId('dialogue-lead'), dialogueTurnBadge: byId('dialogue-turn-badge'),
    dialogueStage: byId('dialogue-stage'), missionLead: byId('mission-lead'),
    missionStepBadge: byId('mission-step-badge'), missionStage: byId('mission-stage'),
    passportStage: byId('passport-stage'), stampBtn: byId('passport-stamp-btn'),
    resetBtn: byId('passport-reset'), progressNote: byId('passport-progress-note'),
  };
}

function populateLegacyDashUser(user, dom) {
  if (!user) return;
  if (dom.dashGreeting) dom.dashGreeting.textContent = `Halo, ${user.name}!`;
  const dashEyebrow = document.querySelector('.dash-eyebrow');
  if (dashEyebrow && user.provider === 'google') dashEyebrow.textContent = `Ruang Ekspedisi Akun · Google (${user.email})`;
  if (!dom.dashUserBadge) return;
  dom.dashUserBadge.replaceChildren();
  if (user.avatar) {
    const avatar = document.createElement('img');
    avatar.className = 'dash-user-avatar'; avatar.src = user.avatar; avatar.alt = '';
    avatar.width = 24; avatar.height = 24; avatar.referrerPolicy = 'no-referrer';
    dom.dashUserBadge.appendChild(avatar);
  }
  const label = document.createElement('span');
  label.textContent = user.name;
  dom.dashUserBadge.appendChild(label);
}

function renderLegacyDeskHeaderAndJournal(dom, state, country, p, metrics) {
  if (dom.countryBadge) dom.countryBadge.textContent = `Ekspedisi Interaktif · ${country.badge}`;
  if (dom.xpLabel) dom.xpLabel.innerHTML = `Progres ${escapeHtml(country.name)} · <strong>${metrics.xp} / 100 XP</strong>`;
  if (dom.xpSteps) dom.xpSteps.textContent = `${metrics.stamps} / ${expeditionCountries.length} stempel`;
  if (dom.xpFill) dom.xpFill.style.transform = `scaleX(${(metrics.xp / 100).toFixed(3)})`;
  if (dom.dashTotalXp) dom.dashTotalXp.textContent = `${metrics.grandXp} / ${expeditionCountries.length * 100} XP`;
  if (dom.dashTotalStamps) dom.dashTotalStamps.textContent = `${metrics.stamps} / ${expeditionCountries.length} stempel`;
  if (dom.dashLevel) dom.dashLevel.textContent = metrics.grandXp >= 300 ? 'Master Ekspedisi' : metrics.grandXp >= 200 ? 'Duta Budaya' : metrics.grandXp >= 100 ? 'Perintis Asia' : 'Penjelajah Pemula';

  if (dom.countryTabs) {
    for (const btn of dom.countryTabs.querySelectorAll('[data-exp-country]')) {
      const cid = btn.dataset.expCountry, cObj = expeditionCountriesById.get(cid), cState = state.allProgress[cid];
      btn.setAttribute('aria-pressed', String(cid === country.id));
      btn.dataset.stamped = String(Boolean(cState?.stamped));
      btn.textContent = cState?.stamped ? `${cObj.name} ✓` : cObj.name;
    }
  }
  for (const key of Object.keys(xpValues)) {
    const tab = dom.desk.querySelector(`.desk-step-tab[data-task="${key}"]`);
    if (tab) tab.dataset.done = String(p[key]);
  }
  const passportTab = dom.desk.querySelector('.desk-step-tab[data-task="passport"]');
  if (passportTab) passportTab.dataset.done = String(p.stamped);

  const j = country.journal;
  if (dom.journalLead) dom.journalLead.textContent = j.lead;
  if (dom.journalPhoto) { dom.journalPhoto.src = country.photo; dom.journalPhoto.alt = country.photoAlt; }
  if (dom.journalPhotoCaption) dom.journalPhotoCaption.textContent = country.city;
  for (const tab of dom.desk.querySelectorAll('[data-journal-tab]')) tab.setAttribute('aria-selected', String(tab.dataset.journalTab === state.activeJournalTab));
  if (!dom.journalBody) return;
  if (state.activeJournalTab === 'place') {
    dom.journalBody.innerHTML = `<h4>${escapeHtml(j.placeTitle)}</h4><p>${escapeHtml(j.placeBody)}</p><div class="mini-actions"><button class="desk-next-btn" type="button" data-open-journal-tab="culture">Lanjut ke Budaya →</button></div>`;
  } else if (state.activeJournalTab === 'culture') {
    dom.journalBody.innerHTML = `<h4>${escapeHtml(j.cultureTitle)}</h4><p>${escapeHtml(j.cultureBody)}</p><div class="mini-actions"><button class="desk-next-btn" type="button" data-open-journal-tab="phrase">Buka Frasa (+20 XP) →</button></div>`;
  } else {
    dom.journalBody.innerHTML = `<h4><span lang="${escapeHtml(j.phraseLang.split('-')[0])}">${escapeHtml(j.phraseScript)}</span> · <i>${escapeHtml(j.phraseReading)}</i></h4><p><strong>${escapeHtml(j.phraseMeaning)}.</strong> ${escapeHtml(j.phraseNote)}</p><div class="phrase-audio-row"><button class="phrase-audio-btn" type="button" data-speak-text="${escapeHtml(j.phraseScript)}" data-speak-lang="${escapeHtml(j.phraseLang)}" aria-pressed="false">${speakerIcon}<span data-speak-label>Dengar pengucapan</span></button><button class="desk-next-btn" type="button" data-go-activity="training" style="margin-block-start:0">Lanjut ke Latihan →</button><span class="phrase-audio-status" data-speak-status role="status" aria-live="polite"></span></div>`;
  }
}

function renderLegacyTrainingDom(dom, country, p, m) {
  const tr = country.training;
  if (dom.trainingLead) dom.trainingLead.textContent = tr.lead;
  if (dom.trainingRoundBadge) {
    dom.trainingRoundBadge.textContent = p.training ? 'Selesai · +25 XP' : `Ronde ${m.trainingRound} dari 2`;
    dom.trainingRoundBadge.dataset.done = String(p.training);
  }
  if (!dom.trainingStage) return;
  if (m.trainingRound === 1) {
    const cards = tr.round1.options.map(opt => `<div class="phrase-option-wrap"><button class="phrase-option-btn" type="button" data-r1-opt="${escapeHtml(opt.id)}"><strong lang="${escapeHtml(opt.lang.split('-')[0])}">${escapeHtml(opt.script)}</strong><span>${escapeHtml(opt.reading)}</span></button><button class="mini-speak-btn" type="button" data-speak-text="${escapeHtml(opt.script)}" data-speak-lang="${escapeHtml(opt.lang)}" aria-label="Dengar ${escapeHtml(opt.reading)}" aria-pressed="false">${speakerIcon}</button></div>`).join('');
    dom.trainingStage.innerHTML = `<p class="mini-prompt">${escapeHtml(tr.round1.prompt)}</p><div class="phrase-option-grid">${cards}</div>${m.trainingRound1Feedback ? `<p class="mini-feedback" data-ok="${m.trainingRound1Ok}" role="status">${escapeHtml(m.trainingRound1Feedback)}</p>` : ''}<span class="phrase-audio-status" data-speak-status role="status" aria-live="polite"></span>`;
    return;
  }
  const r2 = tr.round2, usedIds = new Set(m.builtTiles.map(t => t.id));
  const slotText = p.training ? r2.answerOrder.join(' ') : m.builtTiles.map(t => t.text).join(' ');
  const tilesHtml = r2.tiles.map(tile => `<button class="word-tile" type="button" data-tile-id="${escapeHtml(tile.id)}" ${usedIds.has(tile.id) || p.training ? 'disabled' : ''}><strong>${escapeHtml(tile.text)}</strong><small>${escapeHtml(tile.gloss)}</small></button>`).join('');
  dom.trainingStage.innerHTML = `<p class="mini-prompt">${escapeHtml(r2.prompt)}</p><div class="tile-answer-box" data-solved="${p.training}">${slotText ? `<strong>${escapeHtml(slotText)}</strong>` : '<span class="tile-placeholder">Ketuk ubin kata di bawah secara berurutan…</span>'}</div><div class="word-tile-row">${tilesHtml}</div>${m.trainingRound2Feedback ? `<p class="mini-feedback" data-ok="${p.training}" role="status">${escapeHtml(m.trainingRound2Feedback)}</p>` : ''}<div class="mini-actions">${!p.training && m.builtTiles.length ? '<button class="mini-ghost-btn" type="button" data-tile-clear>Ulangi susunan</button>' : ''}${p.training ? `<button class="phrase-audio-btn" type="button" data-speak-text="${escapeHtml(r2.speakText)}" data-speak-lang="${escapeHtml(r2.speakLang)}" aria-pressed="false">${speakerIcon}<span data-speak-label>Dengar kalimat utuh</span></button><button class="desk-next-btn" type="button" data-go-activity="dialogue" style="margin-block-start:0">Lanjut ke Dialog →</button>` : ''}<span class="phrase-audio-status" data-speak-status role="status" aria-live="polite"></span></div>`;
}

function renderLegacyDialogueAndMissionDom(dom, country, p, m) {
  const dlg = country.dialogue;
  if (dom.dialogueLead) dom.dialogueLead.textContent = dlg.lead;
  if (dom.dialogueTurnBadge) {
    dom.dialogueTurnBadge.textContent = p.dialogue ? 'Selesai · +20 XP' : `Giliran ${m.dialogueTurn + 1} dari ${dlg.turns.length}`;
    dom.dialogueTurnBadge.dataset.done = String(p.dialogue);
  }
  if (dom.dialogueStage) {
    const currentTurn = dlg.turns[Math.min(m.dialogueTurn, dlg.turns.length - 1)];
    const bubbles = [];
    if (p.dialogue && !m.dialogueLog.length) {
      for (const turn of dlg.turns) {
        const right = turn.choices.find(c => c.correct);
        bubbles.push({ from: 'npc', name: dlg.npcName, text: turn.npcLine });
        if (right) { bubbles.push({ from: 'user', name: 'Kamu & Nara', text: right.label }, { from: 'npc', name: dlg.npcName, text: right.npcReply }); }
      }
    } else {
      bubbles.push(...m.dialogueLog);
      if (!p.dialogue && bubbles.at(-1)?.text !== currentTurn.npcLine) bubbles.push({ from: 'npc', name: dlg.npcName, text: currentTurn.npcLine });
    }
    const threadHtml = bubbles.slice(-4).map(msg => `<div class="chat-bubble chat-bubble--${msg.from}"><span class="chat-sender">${escapeHtml(msg.name)}</span><p>${escapeHtml(msg.text)}</p></div>`).join('');
    const choicesHtml = p.dialogue
      ? `<div class="mini-actions"><p class="mini-feedback" data-ok="true" role="status">Percakapan selesai (+20 XP)! Warga lokal sangat menghargai kesopananmu.</p><button class="desk-next-btn" type="button" data-go-activity="mission" style="margin-block-start:0">Lanjut ke Rute Nara →</button></div>`
      : `<div class="chat-choices">${currentTurn.choices.map((ch, idx) => `<button class="chat-choice-btn" type="button" data-dlg-choice="${idx}">${escapeHtml(ch.label)}</button>`).join('')}</div>${m.dialogueError ? `<p class="mini-feedback" data-ok="false" role="status">${escapeHtml(m.dialogueError)}</p>` : ''}`;
    dom.dialogueStage.innerHTML = `<div class="chat-thread">${threadHtml}</div>${choicesHtml}`;
  }

  const ms = country.mission;
  if (dom.missionLead) dom.missionLead.textContent = ms.lead;
  if (dom.missionStepBadge) {
    dom.missionStepBadge.textContent = p.mission ? 'Tujuan tercapai · +35 XP' : `Pos ${p.missionStep + 1} dari 3`;
    dom.missionStepBadge.dataset.done = String(p.mission);
  }
  if (!dom.missionStage) return;
  const checkpointsHtml = ms.checkpoints.map((label, idx) => `<li data-pos-state="${idx < p.missionStep ? 'done' : idx === p.missionStep ? 'current' : 'pending'}"><span>${escapeHtml(label)}</span></li>`).join('');
  const stepObj = ms.steps[Math.min(p.missionStep, ms.steps.length - 1)];
  const actionArea = p.mission
    ? `<div class="nara-example-scene"><img src="/landing/media/nara-wave.webp" alt="" width="560" height="536"><p><strong>Misi selesai (+35 XP)!</strong> Nara sudah tiba di ${escapeHtml(ms.checkpoints[2])} dan pin 3D di meja kayu telah mencapai titik akhir.</p></div><div class="mini-actions"><button class="desk-next-btn" type="button" data-go-activity="passport" style="margin-block-start:0">Buka Paspor &amp; Cap Stempel →</button></div>`
    : `<div class="nara-example-scene"><img src="/landing/media/nara-wave.webp" alt="" width="560" height="536"><p>${escapeHtml(stepObj.prompt)}</p></div><div class="chat-choices">${stepObj.choices.map((ch, idx) => `<button class="chat-choice-btn" type="button" data-mission-choice="${idx}">${escapeHtml(ch.label)}</button>`).join('')}</div>${m.missionFeedback ? `<p class="mini-feedback" data-ok="${m.missionFeedback.startsWith('Bagus') || m.missionFeedback.startsWith('Mantap') || m.missionFeedback.startsWith('Tepat')}" role="status">${escapeHtml(m.missionFeedback)}</p>` : ''}`;
  dom.missionStage.innerHTML = `<ol class="route-track" aria-label="Jalur 3 pos di peta 3D">${checkpointsHtml}</ol>${actionArea}`;
}

function renderLegacyPassportDom(dom, state, country, p, { xp, done, countryXp }) {
  const canStamp = xp === 100 && !p.stamped;
  if (dom.stampBtn) {
    dom.stampBtn.disabled = !canStamp;
    dom.stampBtn.dataset.ready = String(canStamp);
    dom.stampBtn.textContent = p.stamped ? `Stempel ${country.name} Tercetak ✓` : canStamp ? `Cap Stempel ${country.name} Sekarang!` : `Selesaikan 4 tahap dulu (${done}/4)`;
  }
  if (dom.resetBtn) dom.resetBtn.hidden = xp === 0 && !p.stamped && p.missionStep === 0;
  if (dom.progressNote) {
    dom.progressNote.textContent = p.stamped
      ? `Stempel ${country.name} sudah tercetak di Paspor! Coba pilih negara lain di atas untuk mengoleksi ketiga stempel.`
      : canStamp
        ? `100 XP terkumpul! Klik tombol “Cap Stempel ${country.name} Sekarang!” untuk menjalankan stempel kayu 3D di meja.`
        : `Progres dan koleksi 3 stempel tersimpan otomatis di peramban ini.`;
  }
  if (!dom.passportStage) return;
  const slotsHtml = expeditionCountries.map(c => {
    const st = state.allProgress[c.id], cxp = countryXp(c.id), slotState = st.stamped ? 'stamped' : (cxp === 100 ? 'ready' : 'locked');
    return `<button type="button" class="passport-slot" data-slot-country="${c.id}" data-slot-state="${slotState}" data-active="${c.id === country.id}"><span class="passport-slot-seal"><span lang="${escapeHtml(c.journal.phraseLang.split('-')[0])}">${escapeHtml(c.stampScript)}</span><strong>${escapeHtml(c.stampTitle)}</strong><small>${st.stamped ? 'TERCAP · 100 XP' : cxp === 100 ? 'SIAP DICAP' : `${cxp} / 100 XP`}</small></span><span class="passport-slot-city">${escapeHtml(c.city)}</span></button>`;
  }).join('');
  const rows = [['journal', 'Jurnal (baca Frasa)', 20], ['training', 'Latihan (2 ronde)', 25], ['dialogue', 'Dialog (2 giliran)', 20], ['mission', 'Rute Nara (3 pos)', 35]]
    .map(([k, label, val]) => `<div data-done="${p[k]}"><dt>${label}</dt><dd>${p[k] ? `✓ +${val} XP` : `${val} XP`}</dd></div>`).join('');
  dom.passportStage.innerHTML = `<div class="passport-collection">${slotsHtml}</div><div class="passport-detail-bar"><dl class="passport-xp-inline">${rows}</dl><a class="passport-profile-link" href="${escapeHtml(country.profileHref)}">Buka profil penuh ${escapeHtml(country.name)} →</a></div>`;
}

function handleLegacyDeskClick(event, { state, activeCountry, getMini, completeTask, selectActivity, saveProgress, renderAllUI, renderTraining, renderDialogue, renderMission }) {
  const jTab = event.target.closest('[data-journal-tab], [data-open-journal-tab]');
  if (jTab) { state.activeJournalTab = jTab.dataset.journalTab ?? jTab.dataset.openJournalTab; if (state.activeJournalTab === 'phrase') completeTask('journal'); renderAllUI(); return; }
  const goAct = event.target.closest('[data-go-activity]');
  if (goAct) { selectActivity(goAct.dataset.goActivity); return; }
  const r1Btn = event.target.closest('[data-r1-opt]');
  if (r1Btn) {
    const country = activeCountry(), m = getMini(country.id), opt = country.training.round1.options.find(o => o.id === r1Btn.dataset.r1Opt);
    if (!opt) return;
    m.trainingRound1Ok = opt.correct; m.trainingRound1Feedback = opt.feedback;
    if (opt.correct) { m.trainingRound = 2; m.trainingRound2Feedback = ''; }
    renderTraining();
    return;
  }
  const tileBtn = event.target.closest('[data-tile-id]');
  if (tileBtn) {
    const country = activeCountry(), m = getMini(country.id), r2 = country.training.round2, tile = r2.tiles.find(t => t.id === tileBtn.dataset.tileId);
    if (!tile || m.builtTiles.some(t => t.id === tile.id)) return;
    m.builtTiles.push(tile);
    if (m.builtTiles.length === r2.answerOrder.length) {
      if (m.builtTiles.every((t, idx) => t.text === r2.answerOrder[idx])) { m.trainingRound2Feedback = 'Sempurna (+25 XP)! Susunan kalimat sopanmu tepat.'; completeTask('training'); renderAllUI(); }
      else { m.trainingRound2Feedback = 'Urutannya belum tepat. Klik “Ulangi susunan” lalu mulai dari kata sapaan.'; renderTraining(); }
    } else { m.trainingRound2Feedback = ''; renderTraining(); }
    return;
  }
  if (event.target.closest('[data-tile-clear]')) { const m = getMini(state.activeCountryId); m.builtTiles = []; m.trainingRound2Feedback = ''; renderTraining(); return; }
  const dlgBtn = event.target.closest('[data-dlg-choice]');
  if (dlgBtn) {
    const country = activeCountry(), m = getMini(country.id), dlg = country.dialogue, turn = dlg.turns[m.dialogueTurn], choice = turn?.choices[Number(dlgBtn.dataset.dlgChoice)];
    if (!choice) return;
    if (!choice.correct) { m.dialogueError = choice.npcReply; renderDialogue(); return; }
    if (!m.dialogueLog.length || m.dialogueLog.at(-1)?.text !== turn.npcLine) m.dialogueLog.push({ from: 'npc', name: dlg.npcName, text: turn.npcLine });
    m.dialogueLog.push({ from: 'user', name: 'Kamu & Nara', text: choice.label }, { from: 'npc', name: dlg.npcName, text: choice.npcReply });
    m.dialogueError = ''; m.dialogueTurn++;
    if (m.dialogueTurn >= dlg.turns.length) { completeTask('dialogue'); renderAllUI(); } else renderDialogue();
    return;
  }
  const msBtn = event.target.closest('[data-mission-choice]');
  if (msBtn) {
    const country = activeCountry(), p = state.allProgress[country.id], m = getMini(country.id), choice = country.mission.steps[p.missionStep]?.choices[Number(msBtn.dataset.missionChoice)];
    if (!choice) return;
    m.missionFeedback = choice.reply;
    if (choice.correct) { p.missionStep = Math.min(2, p.missionStep + 1); if (p.missionStep >= 2) p.mission = true; saveProgress(); renderAllUI(); }
    else renderMission();
    return;
  }
  const slotBtn = event.target.closest('[data-slot-country]');
  if (slotBtn) { state.activeCountryId = slotBtn.dataset.slotCountry; state.activeJournalTab = state.allProgress[state.activeCountryId].journal ? 'phrase' : 'place'; renderAllUI(); }
}

const LEGACY_TARGET_LABELS = {
  journal: 'Klik 3D: Jurnal & Latihan', mission: 'Klik 3D: Peta Misi & Dialog',
  passport: 'Klik 3D: Paspor Ekspedisi', stamp: 'Klik 3D: Stempel Kayu',
};

function bindLegacyDeskCanvasAndLifecycle({ dom, state, motion, controller, signal, countryXp, selectActivity, sync3DTargets, ensureLoop }) {
  dom.canvas.addEventListener('pointermove', event => {
    if (!state.view || event.pointerType === 'touch') return;
    const rect = dom.canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) state.pointerAim = { x: ((event.clientX - rect.left) / rect.width) * 2 - 1, y: ((event.clientY - rect.top) / rect.height) * 2 - 1 };
    const hit = state.view.pickObject(event.clientX, event.clientY);
    state.hovered3D = hit;
    dom.canvas.style.cursor = hit ? 'pointer' : 'grab';
    if (dom.hoverBadge) dom.hoverBadge.textContent = hit ? LEGACY_TARGET_LABELS[hit] : 'Klik objek 3D di meja';
    sync3DTargets();
  }, { signal });
  dom.canvas.addEventListener('pointerleave', () => {
    state.hovered3D = null; state.pointerAim = { x: 0, y: 0 }; dom.canvas.style.cursor = '';
    if (dom.hoverBadge) dom.hoverBadge.textContent = 'Klik objek 3D di meja';
    sync3DTargets();
  }, { signal });
  dom.canvas.addEventListener('click', event => {
    if (!state.view) return;
    const hit = state.view.pickObject(event.clientX, event.clientY);
    if (!hit) return;
    if (hit === 'stamp') {
      selectActivity('passport');
      if (countryXp(state.activeCountryId) === 100 && !state.allProgress[state.activeCountryId].stamped) dom.stampBtn?.click();
      else { state.view.triggerStamp(); ensureLoop(); }
      return;
    }
    selectActivity(hit);
  }, { signal });

  const release = () => { cancelAnimationFrame(state.rafId); state.rafId = 0; state.view?.dispose(); state.view = undefined; };
  const showPoster = () => { state.fallback = true; release(); dom.host.dataset.deskRender = 'poster'; };
  async function reveal(entry) {
    state.visible = entry.isIntersecting;
    if (!state.visible) { cancelAnimationFrame(state.rafId); state.rafId = 0; return; }
    if (state.fallback) return;
    if (state.view) { state.view.resize(); sync3DTargets(); return; }
    if (state.pending) return;
    state.pending = true;
    try {
      const mounted = await createExpeditionView(dom.host, dom.canvas);
      if (signal.aborted || state.fallback) { mounted.dispose(); return; }
      state.view = mounted; state.view.resize(); sync3DTargets();
    } catch { if (!signal.aborted) showPoster(); } finally { state.pending = false; }
  }

  const sizeObserver = new ResizeObserver(() => { if (state.view && state.visible) { state.view.resize(); sync3DTargets(); } });
  sizeObserver.observe(dom.host);
  const intersection = new IntersectionObserver(([entry]) => void reveal(entry));
  intersection.observe(dom.host);
  motion.addEventListener('change', () => sync3DTargets(), { signal });
  dom.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); showPoster(); }, { signal });
  window.addEventListener('pageshow', e => { if (e.persisted && state.view) { state.view.resize(); sync3DTargets(); } }, { signal });
  window.addEventListener('pagehide', e => { if (!e.persisted) { controller.abort(); sizeObserver.disconnect(); intersection.disconnect(); release(); } }, { signal });
}

function mountExpeditionDesk() {
  const isDashboard = document.body?.dataset?.page === 'dashboard';
  const user = getCurrentUser();
  if (isDashboard && !user) { location.replace('/masuk?reason=auth&next=' + encodeURIComponent(location.pathname + location.search)); return; }
  const host = document.getElementById('expedition-scene');
  const canvas = document.getElementById('expedition-canvas');
  const desk = host?.closest('.expedition-grid');
  if (!desk || !canvas) return;

  const dom = collectLegacyDeskDom(host, canvas, desk);
  populateLegacyDashUser(user, dom);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController(), { signal } = controller;
  dom.logoutBtn?.addEventListener('click', () => { logout(); location.href = '/landing/'; }, { signal });

  const userId = user?.id ?? 'guest';
  const allProgress = loadUserExpedition(userId, expeditionCountries.map(c => c.id));
  const saveProgress = () => saveUserExpedition(userId, allProgress);
  const urlCountry = new URLSearchParams(location.search).get('negara')?.toUpperCase();
  const initialId = expeditionCountriesById.has(urlCountry) ? urlCountry : 'JPN';
  const state = {
    allProgress, activeCountryId: initialId, activeJournalTab: allProgress[initialId].journal ? 'phrase' : 'place',
    overviewMode: true, hovered3D: null, pointerAim: { x: 0, y: 0 }, miniState: new Map(),
    view: undefined, pending: false, visible: false, fallback: false, rafId: 0, lastTick: 0,
  };

  const activeCountry = () => expeditionCountriesById.get(state.activeCountryId) ?? expeditionCountries[0];
  const currentActivity = () => desk.querySelector('[data-desk-activity]:checked')?.value ?? 'journal';
  const countryXp = id => Object.keys(xpValues).reduce((s, k) => s + (allProgress[id][k] ? xpValues[k] : 0), 0);
  const getMini = id => {
    if (!state.miniState.has(id)) {
      const done = allProgress[id];
      state.miniState.set(id, { trainingRound: done.training ? 2 : 1, trainingRound1Feedback: '', trainingRound1Ok: done.training, builtTiles: [], trainingRound2Feedback: '', dialogueTurn: done.dialogue ? 2 : 0, dialogueLog: [], dialogueError: '', missionFeedback: '' });
    }
    return state.miniState.get(id);
  };
  const tick = now => {
    state.rafId = 0;
    if (!state.visible || !state.view) return;
    const dt = state.lastTick ? Math.min(0.05, (now - state.lastTick) / 1000) : 0.016;
    state.lastTick = now;
    const keepGoing = state.view.step(dt, motion.matches, now / 1000);
    host.dataset.deskRender = 'ready';
    host.dataset.deskTriangles = String(state.view.stats.triangles);
    if (keepGoing && state.visible) state.rafId = requestAnimationFrame(tick);
  };
  const ensureLoop = () => { if (state.visible && state.view && !state.rafId) { state.lastTick = performance.now(); state.rafId = requestAnimationFrame(tick); } };
  const sync3DTargets = () => {
    if (!state.view) return;
    state.view.setTargets({ activity: currentActivity(), missionStep: allProgress[state.activeCountryId].missionStep, overview: state.overviewMode, hover: state.hovered3D, pointerAim: state.pointerAim });
    ensureLoop();
  };
  const selectActivity = name => {
    const radio = desk.querySelector(`[data-desk-activity][value="${name}"]`);
    if (!radio) return;
    radio.checked = true; state.overviewMode = false;
    if (dom.overviewBtn) dom.overviewBtn.setAttribute('aria-pressed', 'false');
    radio.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const renderTraining = () => renderLegacyTrainingDom(dom, activeCountry(), allProgress[state.activeCountryId], getMini(state.activeCountryId));
  const renderDialogue = () => renderLegacyDialogueAndMissionDom(dom, activeCountry(), allProgress[state.activeCountryId], getMini(state.activeCountryId));
  const renderAllUI = () => {
    const country = activeCountry(), p = allProgress[country.id], m = getMini(country.id);
    const xp = countryXp(country.id), done = Object.keys(xpValues).filter(k => p[k]).length;
    const stamps = expeditionCountries.filter(c => allProgress[c.id].stamped).length;
    const grandXp = expeditionCountries.reduce((sum, c) => sum + countryXp(c.id), 0);
    renderLegacyDeskHeaderAndJournal(dom, state, country, p, { xp, stamps, grandXp });
    renderLegacyTrainingDom(dom, country, p, m);
    renderLegacyDialogueAndMissionDom(dom, country, p, m);
    renderLegacyPassportDom(dom, state, country, p, { xp, done, countryXp });
    sync3DTargets();
  };
  const completeTask = name => { const p = allProgress[state.activeCountryId]; if (!p[name]) { p[name] = true; saveProgress(); } };

  dom.countryTabs?.addEventListener('click', e => { const b = e.target.closest('[data-exp-country]'); if (b) { state.activeCountryId = b.dataset.expCountry; state.activeJournalTab = allProgress[state.activeCountryId].journal ? 'phrase' : 'place'; renderAllUI(); } }, { signal });
  dom.overviewBtn?.addEventListener('click', () => { state.overviewMode = !state.overviewMode; dom.overviewBtn.setAttribute('aria-pressed', String(state.overviewMode)); dom.overviewBtn.textContent = state.overviewMode ? 'Fokus objek aktif' : 'Lihat seluruh meja'; sync3DTargets(); }, { signal });
  dom.stampBtn?.addEventListener('click', () => { const p = allProgress[state.activeCountryId]; if (countryXp(state.activeCountryId) < 100 || p.stamped) return; state.overviewMode = false; if (dom.overviewBtn) { dom.overviewBtn.setAttribute('aria-pressed', 'false'); dom.overviewBtn.textContent = 'Lihat seluruh meja'; } p.stamped = true; saveProgress(); state.view?.triggerStamp?.(); renderAllUI(); }, { signal });
  dom.resetBtn?.addEventListener('click', () => { allProgress[state.activeCountryId] = defaultCountryState(); state.miniState.delete(state.activeCountryId); state.activeJournalTab = 'place'; saveProgress(); renderAllUI(); }, { signal });
  desk.addEventListener('click', e => handleLegacyDeskClick(e, { state, activeCountry, getMini, completeTask, selectActivity, saveProgress, renderAllUI, renderTraining, renderDialogue, renderMission: renderDialogue }), { signal });
  desk.addEventListener('change', e => { if (!e.target.matches('[data-desk-activity]')) return; state.overviewMode = false; if (dom.overviewBtn) { dom.overviewBtn.setAttribute('aria-pressed', 'false'); dom.overviewBtn.textContent = 'Lihat seluruh meja'; } sync3DTargets(); }, { signal });
  bindLegacyDeskCanvasAndLifecycle({ dom, state, motion, controller, signal, countryXp, selectActivity, sync3DTargets, ensureLoop });
  renderAllUI();
}

if (typeof document !== 'undefined' && document.body?.dataset?.page === 'dashboard') mountExpeditionDesk();
