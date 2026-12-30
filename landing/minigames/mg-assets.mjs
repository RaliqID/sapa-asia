import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/expedition-gltf.mjs';

let loader = null;
let assetSessionId = 0;
const templateCache = new Map();
const charBufferCache = new Map();

const PACK_MAP = {
  'festival-island.glb': 'world',
  'hall-grand-hall.glb': 'world',
  'hall-culinary-house.glb': 'world',
  'hall-sakura-house.glb': 'world',
  'hall-windmill-house.glb': 'world',
  'hall-observatory-house.glb': 'world',
  'hall-harbor-house.glb': 'world',
  'asia-split-gate.glb': 'world',
  'asia-joglo.glb': 'world',
  'asia-monas.glb': 'world',
  'asia-volcano.glb': 'world',
  'char-player.glb': 'chars',
  'char-nara.glb': 'chars',
  'char-witness-0.glb': 'chars',
  'char-witness-1.glb': 'chars',
  'char-witness-2.glb': 'chars',
  'char-witness-3.glb': 'chars',
  'stall-red.glb': 'town',
  'stall-green.glb': 'town',
  'stall-stool.glb': 'town',
  'stall-bench.glb': 'town',
  'lantern.glb': 'town',
  'fountain.glb': 'town',
  'banner-red.glb': 'town',
  'banner-green.glb': 'town',
  'cart.glb': 'town',
  'cart-high.glb': 'town',
  'road.glb': 'town',
  'planks.glb': 'town',
  'tree.glb': 'town',
  'tree-high.glb': 'town',
  'tree-high-round.glb': 'town',
  'tree-crooked.glb': 'town',
  'hedge.glb': 'town',
  'fence.glb': 'town',
  'rock-small.glb': 'town',
  'rock-wide.glb': 'town',
  'wall-wood.glb': 'town',
  'wall-wood-door.glb': 'town',
  'wall-wood-window-shutters.glb': 'town',
  'roof-gable-detail.glb': 'town',
  'windmill.glb': 'town',
  'watermill.glb': 'town',
  'cash-register.glb': 'market',
  'bowl-broth.glb': 'food',
  'bowl-soup.glb': 'food',
  'chopsticks.glb': 'food',
  'egg-half.glb': 'food',
  'cup-tea.glb': 'food',
  'food-box.glb': 'food',
  'ship-medium.glb': 'pirate',
  'chest.glb': 'pirate',
  'tower-small.glb': 'pirate',
  'crate.glb': 'pirate',
  'barrel.glb': 'pirate',
  'coin-gold.glb': 'props',
  'flowers.glb': 'props',
  'grass.glb': 'props',
  'asia-gong.glb': 'props',
  'asia-gambang.glb': 'props',
  'asia-saron.glb': 'props',
  'asia-bubble-tea.glb': 'props',
  'asia-becak.glb': 'props',
  'asia-mango-tree.glb': 'props',
  'asia-rain-tree.glb': 'props',
  'asia-sakura-tree.glb': 'props',
  'asia-coconut-palm.glb': 'props',
  'asia-bamboo-clump.glb': 'props',
  'asia-borobudur-stupa.glb': 'props',
  'asia-delman.glb': 'props',
  'asia-kendang.glb': 'props',
  'asia-bonang.glb': 'props',
  'asia-kenong.glb': 'props',
  'asia-kerala-gatehouse.glb': 'props',
  'pf-five-storey-pagoda.glb': 'props',
  'pf-octagonal-pagoda.glb': 'props',
  'pf-jing-an-temple.glb': 'props',
  'pf-mumbai-chai-kiosk.glb': 'props',
  'pf-flower-planter.glb': 'props',
  'pf-azalea-hedge.glb': 'props',
  'pf-stone-lantern.glb': 'props',
  'pf-torii-gate.glb': 'props',
  'pf-pier-railing.glb': 'props',
  'pf-yakatabune-boat.glb': 'props',
  'pf-river-boat.glb': 'props',
  'pf-rowboat.glb': 'props',
  'pf-tiered-fountain.glb': 'props',
  'pf-nobori-banner.glb': 'props',
  'pf-faction-banner.glb': 'props',
  'pf-stone-ring-campfire.glb': 'props',
  'pf-hearth-log-bench.glb': 'props',
  'pf-canvas-tent.glb': 'props',
  'pf-khan-bazaar.glb': 'props',
  'pf-gateway-india.glb': 'props',
  'pf-cairo-cafe.glb': 'props',
  'pf-harbour-lighthouse.glb': 'props',
  'pf-round-bush.glb': 'props',
  'pf-white-clover.glb': 'props',
  'pf-common-daisy.glb': 'props',
  'pf-stepping-stone.glb': 'props',
  'pf-snowman.glb': 'props',
  'pf-snow-spruce.glb': 'props',
  'pf-snow-logs.glb': 'props',
  'pf-snow-fort.glb': 'props',
  'pf-bangasa-umbrella.glb': 'props',
  'pf-war-drum-frame.glb': 'props',
  'pf-traction-trebuchet.glb': 'props',
  'pf-temple-bell-pavilion.glb': 'props',
  'pf-sacred-temple-cat.glb': 'props',
  'pf-pirate-galleon.glb': 'props',
  'pf-felucca.glb': 'props',
  'pf-japanese-teahouse.glb': 'props',
  'pf-japanese-koi-pond.glb': 'props',
  'pf-kyoto-jizo-shrine.glb': 'props',
  'pf-chinese-paifang.glb': 'props',
  'pf-chinese-pavilion.glb': 'props',
  'pf-chinese-zigzag-bridge.glb': 'props',
};

export const MINIGAME_PRELOAD_LIST = [
  { name: 'hall-grand-hall.glb', kind: 'static', stage: 'Memuat 6 Balai Nusantara...' },
  { name: 'hall-culinary-house.glb', kind: 'static', stage: 'Memuat 6 Balai Nusantara...' },
  { name: 'hall-sakura-house.glb', kind: 'static', stage: 'Memuat 6 Balai Nusantara...' },
  { name: 'hall-windmill-house.glb', kind: 'static', stage: 'Memuat 6 Balai Nusantara...' },
  { name: 'hall-observatory-house.glb', kind: 'static', stage: 'Memuat 6 Balai Nusantara...' },
  { name: 'hall-harbor-house.glb', kind: 'static', stage: 'Memuat 6 Balai Nusantara...' },
  { name: 'asia-split-gate.glb', kind: 'static', stage: 'Memuat Candi Bentar & Pendopo Joglo...' },
  { name: 'asia-joglo.glb', kind: 'static', stage: 'Memuat Candi Bentar & Pendopo Joglo...' },
  { name: 'asia-gong.glb', kind: 'static', stage: 'Memuat gamelan, becak & kios boba...' },
  { name: 'asia-gambang.glb', kind: 'static', stage: 'Memuat gamelan, becak & kios boba...' },
  { name: 'asia-saron.glb', kind: 'static', stage: 'Memuat gamelan, becak & kios boba...' },
  { name: 'asia-bubble-tea.glb', kind: 'static', stage: 'Memuat gamelan, becak & kios boba...' },
  { name: 'asia-becak.glb', kind: 'static', stage: 'Memuat gamelan, becak & kios boba...' },
  { name: 'asia-mango-tree.glb', kind: 'static', stage: 'Memuat pepohonan bertekstur Asia...' },
  { name: 'asia-rain-tree.glb', kind: 'static', stage: 'Memuat pepohonan bertekstur Asia...' },
  { name: 'asia-sakura-tree.glb', kind: 'static', stage: 'Memuat pepohonan bertekstur Asia...' },
  { name: 'asia-coconut-palm.glb', kind: 'static', stage: 'Memuat pepohonan bertekstur Asia...' },
  { name: 'asia-bamboo-clump.glb', kind: 'static', stage: 'Memuat pepohonan bertekstur Asia...' },
  { name: 'pf-five-storey-pagoda.glb', kind: 'static', stage: 'Memuat pagoda, kuil & lentera Polyfork...' },
  { name: 'pf-octagonal-pagoda.glb', kind: 'static', stage: 'Memuat pagoda, kuil & lentera Polyfork...' },
  { name: 'pf-jing-an-temple.glb', kind: 'static', stage: 'Memuat pagoda, kuil & lentera Polyfork...' },
  { name: 'pf-mumbai-chai-kiosk.glb', kind: 'static', stage: 'Memuat pagoda, kuil & lentera Polyfork...' },
  { name: 'pf-flower-planter.glb', kind: 'static', stage: 'Memuat pagoda, kuil & lentera Polyfork...' },
  { name: 'pf-azalea-hedge.glb', kind: 'static', stage: 'Memuat pagoda, kuil & lentera Polyfork...' },
  { name: 'pf-stone-lantern.glb', kind: 'static', stage: 'Memuat pagoda, kuil & lentera Polyfork...' },
  { name: 'pf-bangasa-umbrella.glb', kind: 'static', stage: 'Memuat payung Bangasa & aksesori...' },
  { name: 'pf-torii-gate.glb', kind: 'static', stage: 'Memuat pagoda, kuil & lentera Polyfork...' },
  { name: 'pf-pier-railing.glb', kind: 'static', stage: 'Memuat perahu & pagar dermaga...' },
  { name: 'pf-yakatabune-boat.glb', kind: 'static', stage: 'Memuat perahu & pagar dermaga...' },
  { name: 'pf-river-boat.glb', kind: 'static', stage: 'Memuat perahu & pagar dermaga...' },
  { name: 'pf-rowboat.glb', kind: 'static', stage: 'Memuat perahu & pagar dermaga...' },
  { name: 'pf-tiered-fountain.glb', kind: 'static', stage: 'Memuat air mancur, panji & area api unggun...' },
  { name: 'pf-nobori-banner.glb', kind: 'static', stage: 'Memuat air mancur, panji & area api unggun...' },
  { name: 'pf-faction-banner.glb', kind: 'static', stage: 'Memuat air mancur, panji & area api unggun...' },
  { name: 'pf-stone-ring-campfire.glb', kind: 'static', stage: 'Memuat air mancur, panji & area api unggun...' },
  { name: 'pf-hearth-log-bench.glb', kind: 'static', stage: 'Memuat air mancur, panji & area api unggun...' },
  { name: 'pf-canvas-tent.glb', kind: 'static', stage: 'Memuat air mancur, panji & area api unggun...' },
  { name: 'pf-khan-bazaar.glb', kind: 'static', stage: 'Memuat bazar lentera, gerbang & mercusuar...' },
  { name: 'pf-gateway-india.glb', kind: 'static', stage: 'Memuat bazar lentera, gerbang & mercusuar...' },
  { name: 'pf-cairo-cafe.glb', kind: 'static', stage: 'Memuat bazar lentera, gerbang & mercusuar...' },
  { name: 'pf-harbour-lighthouse.glb', kind: 'static', stage: 'Memuat bazar lentera, gerbang & mercusuar...' },
  { name: 'pf-round-bush.glb', kind: 'static', stage: 'Memuat semak, bunga liar & batu pijakan...' },
  { name: 'pf-white-clover.glb', kind: 'static', stage: 'Memuat semak, bunga liar & batu pijakan...' },
  { name: 'pf-common-daisy.glb', kind: 'static', stage: 'Memuat semak, bunga liar & batu pijakan...' },
  { name: 'pf-stepping-stone.glb', kind: 'static', stage: 'Memuat semak, bunga liar & batu pijakan...' },
  { name: 'pf-snowman.glb', kind: 'static', stage: 'Memuat properti salju musim dingin...' },
  { name: 'pf-snow-spruce.glb', kind: 'static', stage: 'Memuat properti salju musim dingin...' },
  { name: 'pf-snow-logs.glb', kind: 'static', stage: 'Memuat properti salju musim dingin...' },
  { name: 'pf-snow-fort.glb', kind: 'static', stage: 'Memuat properti salju musim dingin...' },
  { name: 'fountain.glb', kind: 'static', stage: 'Memuat air mancur alun-alun...' },
  { name: 'stall-red.glb', kind: 'static', stage: 'Memuat Kedai Ramen & Kios Suvenir...' },
  { name: 'stall-green.glb', kind: 'static', stage: 'Memuat Kedai Ramen & Kios Suvenir...' },
  { name: 'stall-bench.glb', kind: 'static', stage: 'Memuat bangku & kios pasar...' },
  { name: 'stall-stool.glb', kind: 'static', stage: 'Memuat bangku & kios pasar...' },
  { name: 'cash-register.glb', kind: 'static', stage: 'Memuat perlengkapan kasir & ramen...' },
  { name: 'bowl-broth.glb', kind: 'static', stage: 'Memuat perlengkapan kasir & ramen...' },
  { name: 'bowl-soup.glb', kind: 'static', stage: 'Memuat perlengkapan kasir & ramen...' },
  { name: 'chopsticks.glb', kind: 'static', stage: 'Memuat perlengkapan kasir & ramen...' },
  { name: 'egg-half.glb', kind: 'static', stage: 'Memuat perlengkapan kasir & ramen...' },
  { name: 'cup-tea.glb', kind: 'static', stage: 'Memuat perlengkapan kasir & ramen...' },
  { name: 'food-box.glb', kind: 'static', stage: 'Memuat perlengkapan kasir & ramen...' },
  { name: 'coin-gold.glb', kind: 'static', stage: 'Memuat koin suvenir & properti...' },
  { name: 'lantern.glb', kind: 'static', stage: 'Memuat 10 lentera & panji festival...' },
  { name: 'banner-red.glb', kind: 'static', stage: 'Memuat 10 lentera & panji festival...' },
  { name: 'banner-green.glb', kind: 'static', stage: 'Memuat 10 lentera & panji festival...' },
  { name: 'hedge.glb', kind: 'static', stage: 'Memuat taman, pagar & pepohonan...' },
  { name: 'fence.glb', kind: 'static', stage: 'Memuat taman, pagar & pepohonan...' },
  { name: 'tree.glb', kind: 'static', stage: 'Memuat taman, pagar & pepohonan...' },
  { name: 'rock-small.glb', kind: 'static', stage: 'Memuat bebatuan & bunga pulau...' },
  { name: 'rock-wide.glb', kind: 'static', stage: 'Memuat bebatuan & bunga pulau...' },
  { name: 'flowers.glb', kind: 'static', stage: 'Memuat bebatuan & bunga pulau...' },
  { name: 'cart.glb', kind: 'static', stage: 'Memuat kapal, menara & peti artefak...' },
  { name: 'cart-high.glb', kind: 'static', stage: 'Memuat kapal, menara & peti artefak...' },
  { name: 'chest.glb', kind: 'static', stage: 'Memuat kapal & peti artefak...' },
  { name: 'crate.glb', kind: 'static', stage: 'Memuat kapal, menara & peti artefak...' },
  { name: 'barrel.glb', kind: 'static', stage: 'Memuat kapal, menara & peti artefak...' },
  { name: 'char-player.glb', kind: 'char', stage: 'Memuat karakter penjelajah 3D...' },
  { name: 'char-nara.glb', kind: 'char', stage: 'Memuat Nara & 4 saksi detektif...' },
  { name: 'char-witness-0.glb', kind: 'char', stage: 'Memuat Nara & 4 saksi detektif...' },
  { name: 'char-witness-1.glb', kind: 'char', stage: 'Memuat Nara & 4 saksi detektif...' },
  { name: 'char-witness-2.glb', kind: 'char', stage: 'Memuat Nara & 4 saksi detektif...' },
  { name: 'char-witness-3.glb', kind: 'char', stage: 'Memuat Nara & 4 saksi detektif...' },
];

const TEXTURE_KEYS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap', 'bumpMap', 'lightMap'];

function getLoader() {
  if (!loader) loader = new GLTFLoader();
  return loader;
}

function glbUrl(name) {
  const folder = PACK_MAP[name];
  const rel = folder ? `../media/minigame/${folder}/${name}` : `../media/minigame/${name}`;
  return new URL(rel, import.meta.url).href;
}

function disposeMaterial(mat) {
  if (!mat) return;
  for (const key of TEXTURE_KEYS) {
    if (mat[key]?.dispose) mat[key].dispose();
  }
  if (mat.dispose) mat.dispose();
}

export function disposeObject3D(root) {
  if (!root?.traverse) return;
  root.traverse(obj => {
    if (obj.geometry?.dispose) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach(disposeMaterial);
      else disposeMaterial(obj.material);
    }
  });
}

function enableShadowsAndQuality(root, { cast = true, receive = true, tint = null, tintStrength = 0.35 } = {}) {
  root.traverse(obj => {
    if (!obj.isMesh) return;
    obj.castShadow = cast;
    obj.receiveShadow = receive;
    if (tint !== null && obj.material) {
      const cloned = Array.isArray(obj.material)
        ? obj.material.map(m => m.clone())
        : obj.material.clone();
      const list = Array.isArray(cloned) ? cloned : [cloned];
      for (const mat of list) {
        if (mat.color) mat.color.lerp(new THREE.Color(tint), tintStrength);
      }
      obj.material = cloned;
    }
  });
}

function groundAndScale(root, { targetHeight = null, scale = null, centerXZ = true } = {}) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (!box.isEmpty()) {
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const s = scale !== null ? scale : (targetHeight && size.y > 0.001 ? targetHeight / size.y : 1);
    const holder = new THREE.Group();
    root.scale.multiplyScalar(s);
    root.position.set(
      centerXZ ? -center.x * s : 0,
      -box.min.y * s,
      centerXZ ? -center.z * s : 0,
    );
    holder.add(root);
    return holder;
  }
  return root;
}

async function fetchGlbBuffer(name) {
  const session = assetSessionId;
  const url = glbUrl(name);
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buffer = await res.arrayBuffer();
      if (session !== assetSessionId) throw new Error('Asset session disposed');
      return { buffer, url };
    } catch (error) {
      lastError = error;
      if (session !== assetSessionId) break;
    }
  }
  throw lastError;
}

export function preloadStaticTemplate(name) {
  const session = assetSessionId;
  if (!templateCache.has(name)) {
    // Fetch the buffer ourselves: three's FileLoader streaming fetch gets aborted intermittently in Chromium.
    const promise = fetchGlbBuffer(name)
      .then(({ buffer, url }) => getLoader().parseAsync(buffer, url.slice(0, url.lastIndexOf('/') + 1)))
      .then(gltf => {
        if (session !== assetSessionId) {
          disposeObject3D(gltf.scene);
          throw new Error('Asset session disposed');
        }
        return gltf.scene;
      });
    templateCache.set(name, promise);
  }
  return templateCache.get(name);
}

async function preloadCharBuffer(name) {
  const session = assetSessionId;
  if (!charBufferCache.has(name)) {
    const promise = fetchGlbBuffer(name).then(({ buffer }) => {
      if (session !== assetSessionId) throw new Error('Asset session disposed');
      return buffer;
    });
    charBufferCache.set(name, promise);
  }
  return charBufferCache.get(name);
}

export async function preloadMinigameAssets({ onProgress, isCancelled } = {}) {
  const total = MINIGAME_PRELOAD_LIST.length;
  let loaded = 0;
  let failed = 0;
  let cursor = 0;
  const session = assetSessionId;
  onProgress?.({ loaded: 0, total, percent: 0, stage: MINIGAME_PRELOAD_LIST[0]?.stage || 'Memuat aset 3D...' });

  async function worker() {
    while (cursor < total) {
      if (session !== assetSessionId || isCancelled?.()) return;
      const item = MINIGAME_PRELOAD_LIST[cursor++];
      try {
        if (item.kind === 'char') await preloadCharBuffer(item.name);
        else await preloadStaticTemplate(item.name);
      } catch {
        // Individual asset fallback handled gracefully when spawning.
        failed += 1;
      }
      if (session !== assetSessionId || isCancelled?.()) return;
      loaded += 1;
      onProgress?.({
        loaded,
        total,
        failed,
        percent: Math.round((loaded / total) * 100),
        stage: item.stage,
      });
    }
  }

  const concurrency = Math.min(6, total);
  await Promise.all(Array.from({ length: concurrency }, () => worker()));
}

export async function spawnGlbProp(name, { targetHeight = null, scale = null, tint = null, tintStrength = 0.35, cast = true, receive = true } = {}) {
  const template = await preloadStaticTemplate(name);
  const clone = template.clone(true);
  enableShadowsAndQuality(clone, { cast, receive, tint, tintStrength });
  return groundAndScale(clone, { targetHeight, scale });
}

export async function spawnWorldGlbScene(name) {
  const template = await preloadStaticTemplate(name);
  const clone = template.clone(true);
  clone.traverse(obj => {
    if (!obj.isMesh) return;
    const isTerrain = obj.name.includes('Terrain_Archipelago');
    obj.castShadow = !isTerrain;
    obj.receiveShadow = true;
  });
  return clone;
}

export async function loadAnimatedGlbCharacter(name, { targetHeight = 2.05 } = {}) {
  const session = assetSessionId;
  const url = glbUrl(name);
  const resourcePath = url.slice(0, url.lastIndexOf('/') + 1);
  const buffer = charBufferCache.has(name)
    ? await charBufferCache.get(name)
    : (await fetchGlbBuffer(name)).buffer;
  if (session !== assetSessionId) throw new Error('Asset session disposed');
  const gltf = await getLoader().parseAsync(buffer.slice(0), resourcePath);
  if (session !== assetSessionId) {
    disposeObject3D(gltf.scene);
    throw new Error('Asset session disposed');
  }
  const scene = gltf.scene;
  enableShadowsAndQuality(scene, { cast: true, receive: true });
  const holder = groundAndScale(scene, { targetHeight });
  const mixer = new THREE.AnimationMixer(scene);
  const actions = new Map();
  for (const clip of gltf.animations || []) {
    actions.set(clip.name, mixer.clipAction(clip));
  }
  let currentName = '';
  const play = (clipName, fadeSec = 0.16, { warp = false } = {}) => {
    const chosen = actions.has(clipName) ? clipName : (actions.has('idle') ? 'idle' : null);
    if (!chosen || chosen === currentName) return;
    const next = actions.get(chosen);
    const prev = currentName ? actions.get(currentName) : null;
    next.reset();
    next.setEffectiveTimeScale(1);
    next.setEffectiveWeight(1);
    next.play();
    if (prev && prev !== next) prev.crossFadeTo(next, fadeSec, Boolean(warp));
    currentName = chosen;
  };
  const setTimeScale = scale => {
    const active = currentName ? actions.get(currentName) : null;
    if (active) active.setEffectiveTimeScale(Math.max(0.25, Math.min(2.0, Number(scale) || 1)));
  };
  play('idle', 0);
  return { holder, mixer, actions, play, setTimeScale };
}

export function clearMinigameAssetCache() {
  assetSessionId += 1;
  for (const promise of templateCache.values()) {
    void promise.then(scene => disposeObject3D(scene)).catch(() => undefined);
  }
  templateCache.clear();
  charBufferCache.clear();
  loader = null;
}

export function getCachedMinigameAssetCount() {
  return templateCache.size + charBufferCache.size;
}
