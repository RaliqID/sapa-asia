const activityNames = ['journal', 'mission', 'passport'];
const activityModels = new Map([
  ['training', 'journal'],
  ['dialogue', 'mission'],
]);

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

function lightStage({ Color, DirectionalLight, HemisphereLight }, scene) {
  scene.background = new Color('#a97850');
  scene.add(new HemisphereLight('#fff0d6', '#9f815d', 2.3));
  const sun = new DirectionalLight('#fff0d1', 3.05);
  sun.position.set(-5.7, 8.8, -3.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -8;
  sun.shadow.camera.right = sun.shadow.camera.top = 8;
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00013;
  scene.add(sun);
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

function createMissionMarker({ Mesh, MeshStandardMaterial, SphereGeometry, Vector3 }, model, mission) {
  const question = model.getObjectByName('pin-ask-cap');
  const station = model.getObjectByName('pin-station-cap');
  if (!question || !station) throw new Error('Missing mission anchors in expedition desk');
  const anchors = [question, station].map(anchor => {
    const position = mission.worldToLocal(anchor.getWorldPosition(new Vector3()));
    position.y += 0.17;
    return position;
  });
  const mesh = new Mesh(
    new SphereGeometry(0.094, 12, 8),
    new MeshStandardMaterial({ color: '#e6a23b', roughness: 0.42 }),
  );
  mesh.castShadow = true;
  mission.add(mesh);
  return { mesh, anchors };
}

async function createExpeditionView(host, canvas) {
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'low-power' });
  if (!context) throw new Error('WebGL 2 unavailable');
  const three = await import('./vendor/three.module.js');
  const { ACESFilmicToneMapping, OrthographicCamera, PCFShadowMap, Scene, Vector3, WebGLRenderer } = three;
  const renderer = new WebGLRenderer({ canvas, context });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  try {
    const model = await loadDeskModel(renderer);
    scene.add(model);
    // The Blender source uses metres. The existing camera uses decimetres.
    model.scale.setScalar(10);
    scene.updateMatrixWorld(true);
    const activities = activityNames.map(name => {
      const group = model.getObjectByName(name);
      if (!group) throw new Error('Missing desk activity: ' + name);
      return { name, group, rest: group.position.y };
    });
    model.traverse(object => {
      if (!object.isMesh) return;
      object.castShadow = object.userData.castShadow !== false;
      object.receiveShadow = true;
    });
    lightStage(three, scene);
    const { mesh: marker, anchors } = createMissionMarker(three, model, model.getObjectByName('mission'));
    const camera = new OrthographicCamera(-6.65, 6.65, 4.16, -4.16, 0.1, 45);
    camera.position.set(0, 9.05, 8.45);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);
    const projected = new Vector3();
    let missionProgress = 0;

    return {
      resize() {
        const width = canvas.clientWidth, height = canvas.clientHeight;
        if (width < 1 || height < 1) return;
        const aspect = width / height;
        const halfW = Math.max(6.65, 3.65 * aspect);
        const halfH = halfW / aspect;
        camera.left = -halfW;
        camera.right = halfW;
        camera.top = halfH;
        camera.bottom = -halfH;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
        renderer.setSize(width, height, false);
        for (const { name, group } of activities) {
          group.getWorldPosition(projected);
          projected.y = 0.23;
          projected.project(camera);
          host.style.setProperty('--desk-' + name + '-x', (50 + projected.x * 50).toFixed(2) + '%');
          host.style.setProperty('--desk-' + name + '-y', (50 - projected.y * 50).toFixed(2) + '%');
        }
      },
      draw(activity, lift, progress) {
        missionProgress = progress;
        marker.position.lerpVectors(anchors[0], anchors[1], progress);
        const selectedModel = activityModels.get(activity) ?? activity;
        for (const { name, group, rest } of activities) {
          group.position.y = rest + (name === selectedModel ? lift : 0);
        }
        renderer.render(scene, camera);
      },
      get missionProgress() { return missionProgress; },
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
  const host = document.getElementById('expedition-scene');
  const canvas = document.getElementById('expedition-canvas');
  const desk = host?.closest('.expedition-grid');
  if (!desk || !canvas) return;

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const steps = desk.querySelectorAll('.mission-steps li');
  const controller = new AbortController();
  const { signal } = controller;
  let view;
  let pending = false;
  let visible = false;
  let fallback = false;
  let animation = 0;

  function selection() {
    const activity = desk.querySelector('[data-desk-activity]:checked')?.value;
    const reached = desk.querySelector('[name="nara-example"]:checked')?.value === 'sapaan';
    return { activity, reached };
  }

  function syncMission(reached) {
    steps[reached ? 1 : 2]?.removeAttribute('aria-current');
    steps[reached ? 2 : 1]?.setAttribute('aria-current', 'step');
  }

  function drawCurrent(resize = false) {
    if (!visible || !view) return;
    const { activity, reached } = selection();
    if (resize) view.resize();
    view.draw(activity, 0, Number(reached));
    host.dataset.deskRender = 'ready';
    host.dataset.deskTriangles = String(view.stats.triangles);
  }

  function release() {
    cancelAnimationFrame(animation);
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
    cancelAnimationFrame(animation);
    if (!visible || fallback) return;
    if (view) {
      drawCurrent(true);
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
      drawCurrent(true);
    } catch {
      if (!signal.aborted) showPoster();
    } finally {
      pending = false;
    }
  }

  const sizeObserver = new ResizeObserver(() => drawCurrent(true));
  sizeObserver.observe(host);
  const intersection = new IntersectionObserver(([entry]) => void reveal(entry));
  intersection.observe(host);
  syncMission(selection().reached);

  desk.addEventListener('click', event => {
    if (event.detail === 0) return;
    const activity = event.target.closest('.expedition-deck label[for]')?.control;
    const panel = document.getElementById(activity?.getAttribute('aria-controls'));
    const reading = panel?.closest('.expedition-reading');
    if (!reading) return;
    requestAnimationFrame(() => {
      if (!signal.aborted && activity.checked) {
        reading.scrollIntoView({ block: 'nearest', behavior: motion.matches ? 'instant' : 'smooth' });
      }
    });
  }, { signal });

  desk.addEventListener('focusin', event => {
    const activity = event.target;
    if (!activity.matches('[data-desk-activity]:focus-visible')) return;
    const card = [...activity.labels].find(label => label.closest('.expedition-deck'));
    card?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }, { signal });

  desk.addEventListener('change', event => {
    const changedActivity = event.target.matches('[data-desk-activity]');
    const changedAnswer = event.target.matches('[name="nara-example"]');
    if (!changedActivity && !changedAnswer) return;
    const { activity, reached } = selection();
    if (changedAnswer) syncMission(reached);
    if (!visible || !view) return;
    cancelAnimationFrame(animation);
    if (motion.matches) {
      drawCurrent();
      return;
    }
    const from = view.missionProgress;
    const start = performance.now();
    const duration = changedActivity ? 420 : 280;
    function drawFrame(now) {
      const elapsed = Math.min(1, (now - start) / duration);
      const lift = changedActivity ? 0.17 * Math.sin(Math.PI * elapsed) : 0;
      const eased = 1 - (1 - elapsed) ** 3;
      view.draw(activity, lift, from + (Number(reached) - from) * eased);
      if (elapsed < 1) animation = requestAnimationFrame(drawFrame);
    }
    animation = requestAnimationFrame(drawFrame);
  }, { signal });

  motion.addEventListener('change', () => {
    cancelAnimationFrame(animation);
    drawCurrent();
  }, { signal });

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    showPoster();
  }, { signal });

  window.addEventListener('pageshow', event => {
    if (event.persisted) drawCurrent(true);
  }, { signal });

  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    controller.abort();
    sizeObserver.disconnect();
    intersection.disconnect();
    release();
  }, { signal });
}

if (typeof document !== 'undefined') mountExpeditionDesk();

