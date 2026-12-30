import * as THREE from '../vendor/three.module.js';
import { AVATAR_CHARACTERS, AVATAR_CLOAKS } from './mg-storage.mjs';
import { loadAnimatedGlbCharacter, spawnGlbProp } from './mg-assets.mjs';

const GRAVITY = -26;
const GLIDE_MAX_FALL = -3.0;
const CATAPULT_GLIDE_FALL = -2.0;
const JUMP_VELOCITY = 10.8;
const DOUBLE_JUMP_VELOCITY = 9.6;
const WALK_SPEED = 10.5;
const SPRINT_SPEED = 14.2;
const SWIM_SPEED = 9.2;
const SWIM_SPRINT_SPEED = 11.6;
const WATER_SURFACE_Y = -0.24;

const CHARACTER_MODELS = {
  forest: 'char-player.glb',
  amber: 'char-nara.glb',
  crimson: 'char-witness-2.glb',
  indigo: 'char-witness-0.glb',
  explorer: 'char-player.glb',
  nara: 'char-nara.glb',
  merchant: 'char-witness-0.glb',
  captain: 'char-witness-1.glb',
  guardian: 'char-witness-2.glb',
  curator: 'char-witness-3.glb',
};

function resolveCharacterFile(key) {
  const found = AVATAR_CHARACTERS.find(c => c.id === key);
  if (found) return found.file;
  return CHARACTER_MODELS[key] || CHARACTER_MODELS.explorer;
}

export function computeAccessoryAnchors(bounds = {}) {
  const minY = Number.isFinite(bounds.minY) ? bounds.minY : 0;
  const height = Math.max(0.5, (Number.isFinite(bounds.maxY) ? bounds.maxY : minY + (Number.isFinite(bounds.height) ? bounds.height : 2.1)) - minY);
  const minZ = Number.isFinite(bounds.minZ) ? bounds.minZ : -0.35;
  const maxZ = Number.isFinite(bounds.maxZ) ? bounds.maxZ : 0.35;
  const centerZ = (minZ + maxZ) * 0.5;
  return {
    head: { x: 0, y: minY + height * 0.96, z: centerZ },
    upperBack: { x: 0, y: minY + height * 0.72, z: minZ + 0.12 },
    hip: { x: 0, y: minY + height * 0.46, z: minZ + 0.12 },
  };
}

export function computeGliderTransform({ gliding = false } = {}) {
  return {
    scaleX: gliding ? 1.55 : 0.48,
    scaleY: gliding ? 1.35 : 0.48,
    offsetY: gliding ? 0.96 : 0,
  };
}

// Calibrated from the seated pose: root position surfaceY - hip height matches old
// calibrated seat look (surface - 0.085 cushion offset - 0.34 model drop).
export const SIT_HIP_LOCAL_Y = 0.425;
export const SIT_BACK_OFFSET = 0.1;

function buildAvatarAccessories() {
  const slot = new THREE.Group();
  slot.name = 'AvatarAccessories';
  const map = new Map();

  // 1. Caping Nusantara (woven bamboo conical hat)
  const caping = new THREE.Group();
  const capCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.74, 0.36, 18),
    new THREE.MeshStandardMaterial({ color: 0xd9b36c, roughness: 0.85 }),
  );
  capCone.position.y = 0.16;
  const capTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.036, 8, 22),
    new THREE.MeshStandardMaterial({ color: 0x1b4336, roughness: 0.6 }),
  );
  capTrim.rotation.x = Math.PI / 2;
  capTrim.position.y = 0;
  caping.add(capCone, capTrim);
  caping.visible = false;
  slot.add(caping);
  map.set('caping', caping);

  // 2. Topi Kasa Sakura (wide red-gold rimmed traveler hat + pink blossom)
  const sakuraHat = new THREE.Group();
  const kasaCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.8, 0.26, 18),
    new THREE.MeshStandardMaterial({ color: 0x4b2f23, roughness: 0.75 }),
  );
  kasaCone.position.y = 0.12;
  const blossom = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.11, 0),
    new THREE.MeshStandardMaterial({ color: 0xffa8c8, emissive: 0xd65a8a, emissiveIntensity: 0.35 }),
  );
  blossom.position.set(0.38, 0.14, 0.3);
  sakuraHat.add(kasaCone, blossom);
  sakuraHat.visible = false;
  slot.add(sakuraHat);
  map.set('sakura-hat', sakuraHat);

  // 3. Lentera Pinggang Emas (radiant ornate golden lantern crown + halo around hip lantern)
  const goldLantern = new THREE.Group();
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.2, 0.032, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xffd566, emissive: 0xffae2b, emissiveIntensity: 1.2, metalness: 0.65, roughness: 0.2 }),
  );
  halo.position.set(0, 0, 0);
  goldLantern.add(halo);
  goldLantern.visible = false;
  slot.add(goldLantern);
  map.set('gold-lantern', goldLantern);

  // 4. Payung Bangasa Terbang (Polyfork traditional oiled-paper Asian umbrella GLB + gentle fallback)
  const kiteGlider = new THREE.Group();
  kiteGlider.name = 'BangasaGliderUmbrella';
  const umbrellaSpinPivot = new THREE.Group();
  umbrellaSpinPivot.name = 'BangasaSpinPivot';
  const fallbackCanopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, 0.42, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xf1e0be, roughness: 0.6, side: THREE.DoubleSide }),
  );
  fallbackCanopy.position.y = 1.85;
  const fallbackShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 1.95, 8),
    new THREE.MeshStandardMaterial({ color: 0x7c4e2a, roughness: 0.72 }),
  );
  fallbackShaft.position.y = 0.98;
  const fallbackGroup = new THREE.Group();
  fallbackGroup.add(fallbackCanopy, fallbackShaft);
  umbrellaSpinPivot.add(fallbackGroup);
  kiteGlider.add(umbrellaSpinPivot);
  kiteGlider.userData.spinPivot = umbrellaSpinPivot;
  kiteGlider.userData.ready = spawnGlbProp('pf-bangasa-umbrella.glb', { targetHeight: 2.45, cast: true, receive: false })
    .then(model => {
      model.traverse(o => {
        if (o.isMesh) {
          o.frustumCulled = false;
          if (o.material) o.material.side = THREE.DoubleSide;
        }
      });
      umbrellaSpinPivot.remove(fallbackGroup);
      umbrellaSpinPivot.add(model);
      kiteGlider.userData.glbModel = model;
    })
    .catch(() => {});
  kiteGlider.visible = false;
  slot.add(kiteGlider);
  map.set('kite-glider', kiteGlider);

  // 5. Mantel Kurator Sapa Asia (layered emerald-brass shoulder cape clearly draped behind chibi back)
  const curatorCape = new THREE.Group();
  const capeOuterMat = new THREE.MeshStandardMaterial({ color: 0x154336, side: THREE.DoubleSide, roughness: 0.68 });
  const capeInnerMat = new THREE.MeshStandardMaterial({ color: 0x8f2d2c, side: THREE.DoubleSide, roughness: 0.78 });
  const capeGoldMat = new THREE.MeshStandardMaterial({ color: 0xeab654, metalness: 0.62, roughness: 0.32 });
  const capeMantle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.48, 0.22, 16, 1, true, Math.PI * 0.42, Math.PI * 1.16),
    capeOuterMat,
  );
  capeMantle.position.set(0, -0.06, -0.04);
  const capeDrape = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.62, 0.76, 16, 1, true, Math.PI * 0.64, Math.PI * 0.72),
    capeOuterMat,
  );
  capeDrape.position.set(0, -0.44, -0.14);
  capeDrape.rotation.x = 0.26;
  const capeLining = new THREE.Mesh(
    new THREE.CylinderGeometry(0.365, 0.595, 0.72, 14, 1, true, Math.PI * 0.66, Math.PI * 0.68),
    capeInnerMat,
  );
  capeLining.position.set(0, -0.44, -0.12);
  capeLining.rotation.x = 0.26;
  const capeHem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.60, 0.635, 0.085, 16, 1, true, Math.PI * 0.64, Math.PI * 0.72),
    capeGoldMat,
  );
  capeHem.position.set(0, -0.78, -0.235);
  capeHem.rotation.x = 0.26;
  const clasp = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.042, 8, 20), capeGoldMat);
  clasp.rotation.x = Math.PI / 2;
  clasp.position.set(0, 0.04, -0.01);
  const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), capeGoldMat);
  brooch.scale.set(1.0, 1.2, 0.55);
  brooch.position.set(0, 0.02, 0.34);
  curatorCape.add(capeMantle, capeDrape, capeLining, capeHem, clasp, brooch);
  curatorCape.visible = false;
  slot.add(curatorCape);
  map.set('curator-cape', curatorCape);

  return { slot, map };
}

export function buildStylizedExplorer(characterOrTone = 'explorer', accessoryKey = 'none', gliderKey = 'kite-glider') {
  const root = new THREE.Group();
  root.name = 'ExplorerAvatar';

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.66, 20),
    new THREE.MeshBasicMaterial({ color: 0x0b1f19, transparent: true, opacity: 0.3, depthWrite: false }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.04;
  root.add(shadowDisc);

  const swimRing = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.92, 24),
    new THREE.MeshBasicMaterial({
      color: 0xbaf2ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  swimRing.rotation.x = -Math.PI / 2;
  swimRing.position.y = 0.36;
  swimRing.visible = false;
  root.add(swimRing);

  const swimRingOuter = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.18, 24),
    new THREE.MeshBasicMaterial({
      color: 0xe6fbff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  swimRingOuter.rotation.x = -Math.PI / 2;
  swimRingOuter.position.y = 0.35;
  swimRingOuter.visible = false;
  root.add(swimRingOuter);

  const modelSlot = new THREE.Group();
  root.add(modelSlot);

  const accessories = buildAvatarAccessories();
  modelSlot.add(accessories.slot);
  const headSocket = new THREE.Group();
  headSocket.name = 'HeadAccessorySocket';
  const torsoSocket = new THREE.Group();
  torsoSocket.name = 'TorsoAccessorySocket';
  let boneMounted = false;
  let neckDeltaY = 0.45;
  let headTopLocalY = 2.08;
  let headBoneLocalZ = 0;

  const anchorGroups = {
    head: [accessories.map.get('caping'), accessories.map.get('sakura-hat')],
    upperBack: [accessories.map.get('kite-glider'), accessories.map.get('curator-cape')],
    hip: [accessories.map.get('gold-lantern')],
  };
  let anchors = computeAccessoryAnchors({});
  function applyAnchors(nextAnchors) {
    anchors = nextAnchors;
    if (boneMounted) return;
    for (const [key, groups] of Object.entries(anchorGroups)) {
      for (const g of groups) {
        if (!g) continue;
        g.position.set(anchors[key].x, anchors[key].y, anchors[key].z);
      }
    }
  }
  applyAnchors(anchors);

  function detachBoneSockets() {
    headSocket.removeFromParent();
    torsoSocket.removeFromParent();
    boneMounted = false;
    for (const grp of accessories.map.values()) {
      if (grp.parent !== accessories.slot) accessories.slot.add(grp);
      grp.rotation.set(0, 0, 0);
      grp.scale.set(1, 1, 1);
    }
    if (hipLantern.parent !== modelSlot) modelSlot.add(hipLantern);
  }

  function mountAccessoriesToBones(holder, bones, box) {
    detachBoneSockets();
    if (!bones?.head || !bones?.torso) return;
    holder.updateMatrixWorld(true);
    const invHolder = new THREE.Matrix4().copy(holder.matrixWorld).invert();
    const headPos = new THREE.Vector3().setFromMatrixPosition(bones.head.matrixWorld).applyMatrix4(invHolder);
    const torsoPos = new THREE.Vector3().setFromMatrixPosition(bones.torso.matrixWorld).applyMatrix4(invHolder);
    const worldScale = new THREE.Vector3();
    bones.torso.getWorldScale(worldScale);
    const boneScale = Math.max(0.1, worldScale.y || 1);
    const invScale = 1 / boneScale;

    neckDeltaY = Math.max(0.32, headPos.y - torsoPos.y);
    headTopLocalY = Number.isFinite(box?.max?.y) ? box.max.y : 2.1;
    headBoneLocalZ = headPos.z;
    const headCrownOffset = Math.max(0.75, headTopLocalY - headPos.y - 0.14);

    headSocket.position.set(0, headCrownOffset * invScale, 0);
    headSocket.scale.setScalar(invScale);
    bones.head.add(headSocket);

    torsoSocket.position.set(0, 0, 0);
    torsoSocket.scale.setScalar(invScale);
    bones.torso.add(torsoSocket);

    const caping = accessories.map.get('caping');
    const sakuraHat = accessories.map.get('sakura-hat');
    const cape = accessories.map.get('curator-cape');
    const goldLantern = accessories.map.get('gold-lantern');
    const glider = accessories.map.get('kite-glider');
    if (caping) { headSocket.add(caping); caping.position.set(0, 0, 0); }
    if (sakuraHat) { headSocket.add(sakuraHat); sakuraHat.position.set(0, 0, 0); }
    if (cape) { torsoSocket.add(cape); cape.position.set(0, neckDeltaY - 0.04, 0); }
    if (goldLantern) { torsoSocket.add(goldLantern); goldLantern.position.set(0, 0.04, 0.34); }
    if (glider) { torsoSocket.add(glider); glider.position.set(0, neckDeltaY * 0.54, -0.38); }
    torsoSocket.add(hipLantern);
    boneMounted = true;
  }

  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffd278,
    emissive: 0xffa633,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const hipLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), lanternMat);
  hipLantern.position.set(0, anchors.hip.y, 0.38);
  modelSlot.add(hipLantern);

  const lanternLight = new THREE.PointLight(0xffb84d, 0.9, 10, 1.8);
  lanternLight.position.set(0, 1.05, 0.38);
  root.add(lanternLight);

  let currentChar = null;
  let currentCharKey = characterOrTone || 'explorer';
  let loadSeq = 0;
  const modelCache = new Map();
  let rigBones = null;
  let wasProceduralPose = false;
  let smoothPitch = 0;
  let smoothRoll = 0;
  let smoothSlotY = 0;
  let smoothSlotZ = 0;
  let gliderDeploy = 0;
  let locoState = 'idle';
  let activeAccessory = 'none';
  let activeGlider = 'kite-glider';
  let showcaseGlider = false;
  let photoPose = 'normal';
  let seated = false;
  let seatedMode = 'bench';
  let emoteTimer = 0;

  function cacheRigBones(holder) {
    const bones = {};
    holder?.traverse(obj => {
      if (obj.name === 'torso') bones.torso = obj;
      else if (obj.name === 'head') bones.head = obj;
      else if (obj.name === 'arm-left') bones.armL = obj;
      else if (obj.name === 'arm-right') bones.armR = obj;
      else if (obj.name === 'leg-left') bones.legL = obj;
      else if (obj.name === 'leg-right') bones.legR = obj;
    });
    return bones.armL && bones.armR ? bones : null;
  }

  function resetProceduralBones() {
    if (!wasProceduralPose || !rigBones) return;
    for (const b of Object.values(rigBones)) {
      if (b) b.rotation.set(0, 0, 0);
    }
    wasProceduralPose = false;
  }

  function applySwimPose(elapsed, horizSpeed) {
    if (!rigBones) return;
    wasProceduralPose = true;
    const moving = horizSpeed > 0.6;
    if (moving) {
      const freq = horizSpeed > 12 ? 9.5 : 6.8;
      const t = elapsed * freq;
      if (rigBones.torso) {
        rigBones.torso.rotation.set(0, 0, Math.sin(t) * 0.16);
      }
      if (rigBones.head) {
        rigBones.head.rotation.set(-0.64, Math.sin(t) * 0.12, 0);
      }
      // Alternating front-crawl arm strokes
      rigBones.armL.rotation.set(-Math.PI * 0.5 + Math.sin(t) * 1.45, 0, 0.28 + Math.max(0, Math.cos(t)) * 0.35);
      rigBones.armR.rotation.set(-Math.PI * 0.5 - Math.sin(t) * 1.45, 0, -0.28 - Math.max(0, -Math.cos(t)) * 0.35);
      // Fast alternating flutter kick
      if (rigBones.legL) rigBones.legL.rotation.set(Math.sin(t * 1.8) * 0.55, 0, 0);
      if (rigBones.legR) rigBones.legR.rotation.set(-Math.sin(t * 1.8) * 0.55, 0, 0);
    } else {
      const t = elapsed * 3.6;
      if (rigBones.torso) rigBones.torso.rotation.set(0, 0, Math.sin(t) * 0.04);
      if (rigBones.head) rigBones.head.rotation.set(-0.14, 0, 0);
      // Gentle breaststroke water-treading
      rigBones.armL.rotation.set(-0.55 + Math.sin(t) * 0.35, 0, 0.65 + Math.cos(t) * 0.38);
      rigBones.armR.rotation.set(-0.55 + Math.sin(t) * 0.35, 0, -0.65 - Math.cos(t) * 0.38);
      if (rigBones.legL) rigBones.legL.rotation.set(Math.sin(t * 1.2) * 0.35, 0, 0.12);
      if (rigBones.legR) rigBones.legR.rotation.set(-Math.sin(t * 1.2) * 0.35, 0, -0.12);
    }
  }

  function applyGliderGripPose(elapsed, deploy = 1, bank = 0) {
    if (!rigBones) return;
    wasProceduralPose = true;
    const d = Math.max(0, Math.min(1, deploy));
    const sway = Math.sin(elapsed * 3.0) * 0.05 * d;
    if (rigBones.torso) rigBones.torso.rotation.set(0.05 * d, 0, sway * 0.4 + bank * 0.28);
    if (rigBones.head) rigBones.head.rotation.set(-0.08 * d, -bank * 0.22, 0);
    // In Kenney T-pose rig (arms along ±X): XYZ order applies Z (up/down) then Y (forward/back)
    // Right arm (-X) raised up & forward to grip the Bangasa bamboo handle cleanly beside/in front of head
    rigBones.armR.rotation.set(0, 1.15 * d, -0.68 * d);
    // Left arm (+X) relaxed gracefully out-down for airy balance
    rigBones.armL.rotation.set(0, -0.22 * d, (-0.42 + Math.sin(elapsed * 2.6) * 0.1) * d);
    if (rigBones.legL) rigBones.legL.rotation.set((0.30 + Math.sin(elapsed * 3.6) * 0.10) * d, 0, 0.06 * d);
    if (rigBones.legR) rigBones.legR.rotation.set((-0.14 - Math.sin(elapsed * 3.6) * 0.10) * d, 0, -0.06 * d);
  }

  function applySeatedChillPose(elapsed, isCampfire = false) {
    if (!rigBones) return;
    wasProceduralPose = true;
    const breath = Math.sin(elapsed * 2.0);
    if (rigBones.torso) {
      rigBones.torso.rotation.set(
        (isCampfire ? 0.11 : -0.04) + breath * 0.028,
        0,
        Math.sin(elapsed * 1.0) * 0.025,
      );
    }
    if (rigBones.head) {
      rigBones.head.rotation.set(
        (isCampfire ? 0.06 : -0.01) + Math.sin(elapsed * 1.35) * 0.03,
        Math.sin(elapsed * 0.68) * (isCampfire ? 0.14 : 0.24),
        Math.sin(elapsed * 0.85) * 0.03,
      );
    }
    if (isCampfire) {
      // Cozy warming-hands-by-the-campfire gesture (absolute bone angles, zero drift)
      const rub = Math.sin(elapsed * 4.2) * 0.06;
      const lift = Math.sin(elapsed * 2.4) * 0.05;
      rigBones.armL.rotation.set(0, -0.98 + rub, -0.58 + lift);
      rigBones.armR.rotation.set(0, 0.98 - rub, 0.58 - lift);
    } else {
      const sway = Math.sin(elapsed * 1.4) * 0.035;
      rigBones.armL.rotation.set(0, -0.24, -0.96 + sway);
      rigBones.armR.rotation.set(0, 0.24, 0.96 - sway);
    }
    const legAmp = isCampfire ? 0.08 : 0.14;
    const legFreq = isCampfire ? 1.6 : 1.85;
    if (rigBones.legL) rigBones.legL.rotation.set(-1.30 + Math.sin(elapsed * legFreq) * legAmp, 0, 0);
    if (rigBones.legR) rigBones.legR.rotation.set(-1.30 + Math.sin(elapsed * legFreq + Math.PI) * legAmp, 0, 0);
  }

  function setAccessory(nextAcc = 'none') {
    if (nextAcc === 'kite-glider') {
      activeGlider = 'kite-glider';
      activeAccessory = 'none';
    } else {
      activeAccessory = nextAcc || 'none';
    }
    for (const [key, grp] of accessories.map.entries()) {
      if (key === 'kite-glider') continue;
      grp.visible = key === activeAccessory;
    }
    const isGold = activeAccessory === 'gold-lantern';
    hipLantern.scale.setScalar(isGold ? 1.45 : 1.0);
  }

  function setGlider(nextGlider = 'kite-glider') {
    activeGlider = nextGlider || 'none';
    if (activeGlider === 'none') {
      gliderDeploy = 0;
      const gliderGrp = accessories.map.get('kite-glider');
      if (gliderGrp) gliderGrp.visible = false;
    }
  }

  function setPose(nextPose = 'normal') {
    photoPose = ['normal', 'wave', 'sit', 'lantern'].includes(nextPose) ? nextPose : 'normal';
    if (photoPose === 'wave') currentChar?.play('emote-yes', 0.12);
    else if (photoPose === 'sit') currentChar?.play('sit', 0.12);
    else if (photoPose === 'lantern') currentChar?.play('interact-right', 0.12);
  }

  function setSeated(flag, mode = 'bench') {
    seated = Boolean(flag);
    seatedMode = mode === 'campfire' ? 'campfire' : 'bench';
    if (seated) currentChar?.play('sit', 0.14);
    else {
      resetProceduralBones();
      if (photoPose === 'normal') currentChar?.play('idle', 0.14);
    }
  }

  async function applyModel(nextKey) {
    const seq = ++loadSeq;
    currentCharKey = nextKey || 'explorer';
    const file = resolveCharacterFile(currentCharKey);
    try {
      let loaded = modelCache.get(file);
      if (!loaded) {
        loaded = await loadAnimatedGlbCharacter(file, { targetHeight: 2.1 });
        modelCache.set(file, loaded);
      }
      if (seq !== loadSeq) return;
      while (modelSlot.children.length) modelSlot.remove(modelSlot.children[0]);
      detachBoneSockets();
      loaded.holder.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(loaded.holder);
      if (Number.isFinite(box.min.y) && Number.isFinite(box.max.y)) {
        applyAnchors(computeAccessoryAnchors({
          minY: box.min.y, maxY: box.max.y, minZ: box.min.z, maxZ: box.max.z,
        }));
      }
      modelSlot.add(loaded.holder);
      loaded.holder.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
      modelSlot.add(accessories.slot);
      modelSlot.add(hipLantern);
      currentChar = loaded;
      rigBones = cacheRigBones(loaded.holder);
      mountAccessoriesToBones(loaded.holder, rigBones, box);
      wasProceduralPose = false;
      if (seated) currentChar.play('sit', 0.08);
      else if (photoPose === 'wave') currentChar.play('emote-yes', 0.08);
      else if (photoPose === 'sit') currentChar.play('sit', 0.08);
      else if (photoPose === 'lantern') currentChar.play('interact-right', 0.08);
    } catch {
      detachBoneSockets();
      const palette = AVATAR_CLOAKS[nextKey] || AVATAR_CLOAKS.forest;
      const fallback = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.38, 1.1, 6, 12),
        new THREE.MeshStandardMaterial({ color: palette.body, roughness: 0.7 }),
      );
      fallback.position.y = 0.95;
      fallback.castShadow = true;
      applyAnchors(computeAccessoryAnchors({ minY: 0, maxY: 2.0, minZ: -0.38, maxZ: 0.38 }));
      modelSlot.add(fallback);
      modelSlot.add(accessories.slot);
      modelSlot.add(hipLantern);
    }
  }

  setAccessory(accessoryKey);
  if (accessoryKey !== 'kite-glider') setGlider(gliderKey);
  const ready = Promise.allSettled([
    applyModel(currentCharKey),
    accessories.map.get('kite-glider')?.userData?.ready,
  ]);

  return {
    root,
    ready,
    parts: { shadowDisc, swimRing, hipLantern, modelSlot, accessories: accessories.slot },
    setTone(nextKey) {
      return applyModel(nextKey);
    },
    setCharacter(nextKey) {
      return applyModel(nextKey);
    },
    getCharacter: () => currentCharKey,
    setAccessory,
    getAccessory: () => activeAccessory,
    setGlider,
    getGlider: () => activeGlider,
    setShowcaseGlider(flag) {
      showcaseGlider = Boolean(flag);
    },
    setPose,
    getPose: () => photoPose,
    setSeated,
    isSeated: () => seated,
    setLanternIntensity(nightFactor) {
      const goldBoost = activeAccessory === 'gold-lantern' ? 1.45 : 1.0;
      lanternLight.intensity = (0.55 + nightFactor * 2.4) * goldBoost;
      lanternMat.emissiveIntensity = (0.45 + nightFactor * 1.5) * goldBoost;
    },
    updateAnim(dt, elapsed, { horizSpeed, grounded, gliding, swimming, vy, reduced, turnBank = 0, showcase = false }) {
      const raiseLantern = photoPose === 'lantern';
      hipLantern.rotation.y = elapsed * 1.6;
      const goldLanternGrp = accessories.map.get('gold-lantern');
      if (boneMounted) {
        const lx = raiseLantern ? 0.46 : 0;
        const ly = (raiseLantern ? 0.56 : 0.04) + Math.sin(elapsed * 3.2) * 0.025;
        const lz = raiseLantern ? 0.34 : 0.34;
        hipLantern.position.set(lx, ly, lz);
        if (goldLanternGrp) goldLanternGrp.position.set(lx, ly, lz);
        lanternLight.position.set(lx, 0.55 + ly, lz);
      } else {
        hipLantern.position.set(
          raiseLantern ? 0.56 : 0,
          anchors.hip.y + (raiseLantern ? 0.72 : 0) + Math.sin(elapsed * 3.2) * 0.05,
          raiseLantern ? 0.34 : 0.38,
        );
        lanternLight.position.set(hipLantern.position.x, hipLantern.position.y + 0.1, hipLantern.position.z);
      }
      swimRing.visible = Boolean(swimming);
      swimRingOuter.visible = Boolean(swimming);
      shadowDisc.visible = !swimming;
      if (swimming) {
        const speedBoost = horizSpeed > 0.6 ? 1.55 : 1.0;
        const pulse = 0.9 + Math.sin(elapsed * 5.2 * speedBoost) * 0.16;
        swimRing.scale.setScalar(pulse);
        swimRing.material.opacity = 0.44 + Math.sin(elapsed * 4.0 * speedBoost) * 0.16;
        const outerPhase = (elapsed * (horizSpeed > 0.6 ? 1.35 : 0.75)) % 1;
        swimRingOuter.scale.setScalar(0.85 + outerPhase * 0.85);
        swimRingOuter.material.opacity = (1 - outerPhase) * 0.48;
      }
      const gliderEquipped = activeGlider !== 'none';
      const activeGlide = Boolean(gliderEquipped && gliding && !grounded && !swimming);
      const previewGlider = Boolean(gliderEquipped && showcase && showcaseGlider);
      const deployRate = activeGlide ? 14 : 16;
      const deployAlpha = reduced ? 1 : (1 - Math.exp(-deployRate * Math.min(dt, 0.05)));
      gliderDeploy += ((activeGlide ? 1 : 0) - gliderDeploy) * deployAlpha;
      if (!activeGlide && gliderDeploy < 0.02) gliderDeploy = 0;

      const gliderGrp = accessories.map.get('kite-glider');
      if (gliderGrp) {
        const spinPivot = gliderGrp.userData.spinPivot;
        if (gliderEquipped && gliderDeploy > 0.02) {
          gliderGrp.visible = true;
          const ease = 1 - Math.pow(1 - gliderDeploy, 3);
          const s = 0.22 + 0.78 * ease;
          if (gliderGrp.parent !== accessories.slot) accessories.slot.add(gliderGrp);
          // Bamboo handle passes dead-center through the raised right hand (-0.42, 1.08, 0.50) clear in front of face;
          // slight backward tilt centers the wide 2.8m oiled-paper Bangasa canopy gracefully overhead (zero head clipping)
          gliderGrp.scale.set(s, s, s);
          gliderGrp.position.set(-0.42, 0.94 + 0.04 * ease, 0.50);
          gliderGrp.rotation.set(
            -0.14 * ease + Math.sin(elapsed * 2.6) * 0.03 * ease,
            0,
            -0.06 * ease + Math.sin(elapsed * 2.0) * 0.04 * ease + smoothRoll * 0.85,
          );
          if (spinPivot) spinPivot.rotation.y = elapsed * 0.45;
        } else if (previewGlider) {
          // Open Bangasa preview when browsing the Alat Terbang tab in Wardrobe
          gliderGrp.visible = true;
          if (gliderGrp.parent !== accessories.slot) accessories.slot.add(gliderGrp);
          gliderGrp.scale.setScalar(0.86);
          gliderGrp.position.set(-0.42, 0.96, 0.50);
          gliderGrp.rotation.set(-0.14, 0, -0.06);
          if (spinPivot) spinPivot.rotation.y = elapsed * 0.35;
        } else {
          gliderGrp.visible = false;
        }
      }
      if (!currentChar) return;
      if (!reduced) currentChar.mixer.update(dt);
      const poseBlend = reduced ? 1 : (1 - Math.exp(-14 * Math.min(dt, 0.05)));
      const applySlotPose = (targetY, targetPitch, targetZ = 0, targetRoll = 0) => {
        smoothSlotY += (targetY - smoothSlotY) * poseBlend;
        smoothPitch += (targetPitch - smoothPitch) * poseBlend;
        smoothSlotZ += (targetZ - smoothSlotZ) * poseBlend;
        smoothRoll += (targetRoll - smoothRoll) * poseBlend;
        modelSlot.position.y = smoothSlotY;
        modelSlot.position.z = smoothSlotZ;
        modelSlot.rotation.x = smoothPitch;
        modelSlot.rotation.z = smoothRoll;
      };
      if (seated) {
        smoothSlotY = 0.44;
        smoothPitch = 0;
        smoothRoll = 0;
        smoothSlotZ = 0;
        modelSlot.position.set(0, 0.44, 0);
        modelSlot.rotation.set(0, 0, 0);
        currentChar.setTimeScale?.(1);
        currentChar.play('sit', 0.14);
        if (!reduced) applySeatedChillPose(elapsed, seatedMode === 'campfire');
        return;
      }
      if (swimming) {
        const strokeFreq = horizSpeed > 12 ? 9.5 : 6.8;
        const movingSwim = horizSpeed > 0.6;
        const bob = Math.sin(elapsed * (movingSwim ? strokeFreq : 3.6)) * 0.04;
        applySlotPose(
          (movingSwim ? -0.1 : -0.26) + bob,
          movingSwim ? 0.85 : 0.14,
          movingSwim ? -0.42 : 0,
          0,
        );
        currentChar.setTimeScale?.(1);
        currentChar.play('static', 0.12);
        applySwimPose(elapsed, horizSpeed);
        return;
      }
      if (activeGlide) {
        applySlotPose(0, 0.22 * gliderDeploy, 0, turnBank * 0.26);
        currentChar.setTimeScale?.(1);
        currentChar.play('static', 0.14);
        applyGliderGripPose(elapsed, gliderDeploy, smoothRoll);
        return;
      }
      if (previewGlider) {
        applySlotPose(0, 0, 0, 0);
        currentChar.setTimeScale?.(1);
        currentChar.play('static', 0.14);
        applyGliderGripPose(elapsed, 0.92, 0);
        return;
      }
      resetProceduralBones();
      if (emoteTimer > 0 && horizSpeed < 0.4 && grounded) {
        emoteTimer = Math.max(0, emoteTimer - dt);
        currentChar.setTimeScale?.(1);
        applySlotPose(0, 0, 0, 0);
        return;
      }
      if (photoPose !== 'normal' && horizSpeed < 0.4 && grounded) {
        currentChar.setTimeScale?.(1);
        applySlotPose(photoPose === 'sit' ? -0.28 : 0, 0, 0, 0);
        return;
      }
      if (!grounded) {
        locoState = 'air';
        currentChar.setTimeScale?.(1);
        currentChar.play(vy > 0.5 ? 'jump' : 'fall', 0.12);
        applySlotPose(0, 0, 0, 0);
        return;
      }
      // Hysteresis aligned with WALK_SPEED (10.5) and SPRINT_SPEED (14.2) for calm relaxed sprint
      const prevLoco = locoState;
      if (locoState === 'sprint') {
        if (horizSpeed < 0.35) locoState = 'idle';
        else if (horizSpeed < 11.4) locoState = 'walk';
      } else if (locoState === 'walk') {
        if (horizSpeed > 12.2) locoState = 'sprint';
        else if (horizSpeed < 0.35) locoState = 'idle';
      } else {
        if (horizSpeed > 12.2) locoState = 'sprint';
        else if (horizSpeed > 0.55) locoState = 'walk';
        else locoState = 'idle';
      }
      if (locoState === 'sprint') {
        currentChar.play('sprint', 0.16, { warp: prevLoco === 'walk' });
        const sprintRatio = Math.max(0, Math.min(1, (horizSpeed - WALK_SPEED) / (SPRINT_SPEED - WALK_SPEED)));
        currentChar.setTimeScale?.(0.82 + sprintRatio * 0.18);
        applySlotPose(0, 0.035, 0, turnBank * 0.05);
      } else if (locoState === 'walk') {
        currentChar.play('walk', 0.16, { warp: prevLoco === 'sprint' });
        const walkRatio = Math.max(0, Math.min(1, horizSpeed / WALK_SPEED));
        currentChar.setTimeScale?.(0.76 + walkRatio * 0.44);
        applySlotPose(0, 0.02, 0, turnBank * 0.05);
      } else {
        currentChar.play('idle', 0.2);
        currentChar.setTimeScale?.(1);
        applySlotPose(0, 0, 0, 0);
      }
    },
    playEmote(clipName = 'emote-yes', duration = 1.35) {
      emoteTimer = Math.max(0, Number(duration) || 1.35);
      currentChar?.play(clipName, 0.12);
    },
  };
}

export function createThirdPersonController({
  avatar,
  camera,
  sampleGround,
  checkObstacle,
  resolveObstacles,
  reducedMotion,
  oceanBoundaryRadius = 192,
  onStep,
  onSprintStart,
  onJump,
  onLand,
  onSwimStart,
  onSwimStroke,
  onGlideOpen,
  onGlideClose,
  onBoundaryHit,
}) {
  const pos = new THREE.Vector3(0, 2.0, 12.0);
  const vel = new THREE.Vector3(0, 0, 0);
  const moveInput = { x: 0, z: 0, sprint: false, jumpPressed: false, jumpHeld: false };
  const camState = { yaw: 0, pitch: 0.16, dist: 12.8, targetYaw: 0, targetPitch: 0.16 };
  const smoothLook = new THREE.Vector3(0, 2, 12);
  const smoothCam = new THREE.Vector3(0, 8, 34);
  const desiredCam = new THREE.Vector3();
  const desiredLook = new THREE.Vector3();

  let facingYaw = Math.PI;
  let grounded = true;
  let swimming = false;
  let catapultFlight = false;
  let coyoteTime = 0;
  let jumpsLeft = 2;
  let gliding = false;
  let wasSprinting = false;
  let stepAccum = 0;
  let swimStrokeAccum = 0;
  let boundaryToastCooldown = 0;
  let cameraOverride = null;
  let showcaseActive = false;
  let showcaseBaseYaw = 0;
  let showcaseSpin = 0;
  let showcaseOffsetRight = 0.68;
  let showcaseOffsetY = 0;
  let locked = false;
  let currentSeat = null;
  let snapCameraNext = false;

  avatar.root.position.copy(pos);

  function standUp() {
    if (!currentSeat) return false;
    const seat = currentSeat;
    currentSeat = null;
    avatar.setSeated?.(false);
    const sx = seat.standX ?? (seat.x + Math.sin(seat.ry || 0) * 1.45);
    const sz = seat.standZ ?? (seat.z + Math.cos(seat.ry || 0) * 1.45);
    const g = sampleGround(sx, sz);
    pos.set(sx, Math.max(WATER_SURFACE_Y, g.height), sz);
    moveInput.x = 0;
    moveInput.z = 0;
    moveInput.sprint = false;
    moveInput.jumpHeld = false;
    vel.set(0, 0, 0);
    grounded = g.walkable;
    swimming = !g.walkable;
    jumpsLeft = 2;
    gliding = false;
    catapultFlight = false;
    avatar.root.position.copy(pos);
    return true;
  }

  function sitOn(seat) {
    if (!seat) return false;
    currentSeat = seat;
    vel.set(0, 0, 0);
    grounded = true;
    swimming = false;
    gliding = false;
    catapultFlight = false;
    jumpsLeft = 2;
    facingYaw = seat.ry ?? facingYaw;
    moveInput.x = 0;
    moveInput.z = 0;
    moveInput.sprint = false;
    moveInput.jumpPressed = false;
    moveInput.jumpHeld = false;
    const surfaceY = seat.seatSurfaceY != null
      ? seat.seatSurfaceY
      : (seat.seatY != null ? seat.seatY + 0.085 : (sampleGround(seat.x, seat.z).height + 0.565));
    pos.set(
      seat.x - Math.sin(facingYaw) * SIT_BACK_OFFSET,
      surfaceY - SIT_HIP_LOCAL_Y,
      seat.z - Math.cos(facingYaw) * SIT_BACK_OFFSET,
    );
    avatar.setSeated?.(true, seat.campfire ? 'campfire' : 'bench');
    avatar.root.position.copy(pos);
    avatar.root.rotation.y = facingYaw;
    return true;
  }

  function launchCatapult({ vx = 0, vy = 26, vz = 0 } = {}) {
    if (currentSeat) {
      currentSeat = null;
      avatar.setSeated?.(false);
    }
    swimming = false;
    grounded = false;
    catapultFlight = true;
    gliding = false;
    jumpsLeft = 1;
    pos.y += 1.4;
    vel.set(vx, vy, vz);
    if (Math.hypot(vx, vz) > 0.5) facingYaw = Math.atan2(vx, vz);
  }

  function teleport(x, z, yaw = Math.PI) {
    if (currentSeat) {
      currentSeat = null;
      avatar.setSeated?.(false);
    }
    const g = sampleGround(x, z);
    pos.set(x, g.walkable ? g.height : WATER_SURFACE_Y, z);
    vel.set(0, 0, 0);
    facingYaw = yaw;
    camState.yaw = yaw - Math.PI;
    camState.targetYaw = yaw - Math.PI;
    snapCameraNext = true;
    grounded = g.walkable;
    swimming = !g.walkable;
    catapultFlight = false;
    jumpsLeft = 2;
    gliding = false;
    avatar.root.position.copy(pos);
    avatar.root.rotation.y = facingYaw;
  }

  function stageFaceToFace(px, pz, targetX, targetZ) {
    if (currentSeat) {
      currentSeat = null;
      avatar.setSeated?.(false);
    }
    const g = sampleGround(px, pz);
    pos.set(px, g.walkable ? g.height : WATER_SURFACE_Y, pz);
    vel.set(0, 0, 0);
    const yaw = Math.atan2(targetX - px, targetZ - pz);
    if (Number.isFinite(yaw)) facingYaw = yaw;
    grounded = g.walkable;
    swimming = !g.walkable;
    catapultFlight = false;
    gliding = false;
    avatar.root.position.copy(pos);
    avatar.root.rotation.y = facingYaw;
  }

  function facePoint(targetX, targetZ) {
    const dx = targetX - pos.x;
    const dz = targetZ - pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1.35) {
      const ux = dist > 0.05 ? -dx / dist : 0;
      const uz = dist > 0.05 ? -dz / dist : 1;
      const nx = targetX + ux * 2.05;
      const nz = targetZ + uz * 2.05;
      const g = sampleGround(nx, nz);
      if (g.walkable) pos.set(nx, g.height, nz);
    }
    vel.set(0, 0, 0);
    const yaw = Math.atan2(targetX - pos.x, targetZ - pos.z);
    if (Number.isFinite(yaw)) facingYaw = yaw;
    avatar.root.position.copy(pos);
    avatar.root.rotation.y = facingYaw;
  }

  function triggerJump() {
    if (locked) return false;
    if (currentSeat) {
      standUp();
      return true;
    }
    if (swimming) {
      // Hop upward from water surface so player can climb beaches or leap onto docks
      vel.y = JUMP_VELOCITY * 1.05;
      swimming = false;
      grounded = false;
      jumpsLeft = 1;
      onJump?.(false);
      return true;
    }
    if (grounded || coyoteTime > 0) {
      vel.y = JUMP_VELOCITY;
      grounded = false;
      coyoteTime = 0;
      jumpsLeft = 1;
      onJump?.(false);
      return true;
    }
    if (jumpsLeft > 0) {
      vel.y = DOUBLE_JUMP_VELOCITY;
      jumpsLeft = 0;
      onJump?.(true);
      return true;
    }
    return false;
  }

  function step(dt, elapsed, { skipCamera = false } = {}) {
    const stepDt = Math.min(dt, 0.05);
    if (boundaryToastCooldown > 0) boundaryToastCooldown = Math.max(0, boundaryToastCooldown - stepDt);
    let horizSpeed = 0;
    let stepTurnBank = 0;

    if (currentSeat) {
      const moveLen = Math.hypot(moveInput.x, moveInput.z);
      if (!locked && moveLen > 0.15) {
        standUp();
      } else {
        vel.set(0, 0, 0);
        facingYaw = currentSeat.ry ?? facingYaw;
      }
    }

    if (!locked && !currentSeat) {
      const len = Math.hypot(moveInput.x, moveInput.z);
      const speed = swimming
        ? (moveInput.sprint ? SWIM_SPRINT_SPEED : SWIM_SPEED)
        : (moveInput.sprint ? SPRINT_SPEED : WALK_SPEED);
      const sinY = Math.sin(camState.yaw);
      const cosY = Math.cos(camState.yaw);
      let wishX = 0;
      let wishZ = 0;
      if (len > 0.04) {
        const nx = moveInput.x / Math.max(1, len);
        const nz = moveInput.z / Math.max(1, len);
        wishX = (nx * cosY + nz * sinY) * speed;
        wishZ = (-nx * sinY + nz * cosY) * speed;
      }

      if (catapultFlight) {
        // Preserve strong forward catapult arc while allowing smooth steering when holding Space to glide
        const steerRate = gliding ? 2.6 : 1.1;
        const steerBlend = 1 - Math.exp(-steerRate * stepDt);
        if (len > 0.04) {
          vel.x += (wishX * 1.15 - vel.x) * steerBlend;
          vel.z += (wishZ * 1.15 - vel.z) * steerBlend;
        } else {
          const drag = Math.exp(-0.18 * stepDt);
          vel.x *= drag;
          vel.z *= drag;
        }
      } else {
        const accel = grounded ? 14 : (swimming ? 7.5 : 6.5);
        const blend = 1 - Math.exp(-accel * stepDt);
        vel.x += (wishX - vel.x) * blend;
        vel.z += (wishZ - vel.z) * blend;
      }

      if (swimming) {
        gliding = false;
        vel.y = 0;
        pos.x += vel.x * stepDt;
        pos.z += vel.z * stepDt;
        if (resolveObstacles) resolveObstacles(pos, vel);
        const groundSwim = sampleGround(pos.x, pos.z, pos.y);
        const aheadX = pos.x + Math.sin(facingYaw) * 0.72;
        const aheadZ = pos.z + Math.cos(facingYaw) * 0.72;
        const groundAhead = sampleGround(aheadX, aheadZ, pos.y);
        const reachedShore = (groundSwim.walkable && groundSwim.height >= -0.18)
          || (groundAhead.walkable && groundAhead.height >= 0.12 && groundSwim.height >= -0.34);
        if (reachedShore) {
          // Smoothly transition from swimming to wading/walking without snapping or burying into sand
          swimming = false;
          grounded = true;
          pos.y = Math.max(WATER_SURFACE_Y, groundSwim.height);
          jumpsLeft = 2;
        } else {
          const shallowFloor = Number.isFinite(groundSwim.height) ? groundSwim.height + 0.06 : WATER_SURFACE_Y;
          pos.y = Math.max(WATER_SURFACE_Y, shallowFloor) + Math.sin(elapsed * 4.2) * 0.04;
        }
      } else {
        const hasGlider = avatar.getGlider ? avatar.getGlider() !== 'none' : avatar.getAccessory?.() === 'kite-glider';
        const wasGliding = gliding;
        gliding = hasGlider && !grounded && vel.y < -0.25 && moveInput.jumpHeld;
        if (gliding && !wasGliding) onGlideOpen?.();
        else if (!gliding && wasGliding && !grounded && !swimming) onGlideClose?.();
        const gravScale = gliding ? (catapultFlight ? 0.14 : 0.24) : (catapultFlight ? 0.82 : 1.0);
        vel.y += GRAVITY * gravScale * stepDt;
        const fallCap = catapultFlight ? CATAPULT_GLIDE_FALL : GLIDE_MAX_FALL;
        if (gliding && vel.y < fallCap) vel.y = fallCap;

        pos.x += vel.x * stepDt;
        pos.z += vel.z * stepDt;
        pos.y += vel.y * stepDt;

        if (resolveObstacles) resolveObstacles(pos, vel);
        else if (checkObstacle?.(pos.x, pos.z, pos.y)) {
          pos.x -= vel.x * stepDt;
          pos.z -= vel.z * stepDt;
        }

        const wasGrounded = grounded;
        const groundHere = sampleGround(pos.x, pos.z, pos.y);
        const snapTol = wasGrounded ? 0.62 : 0.24;

        if (groundHere.ceilingY && vel.y > 0 && pos.y + 1.85 > groundHere.ceilingY) {
          pos.y = groundHere.ceilingY - 1.85;
          vel.y = 0;
        }

        if (groundHere.walkable && pos.y <= groundHere.height + snapTol && vel.y <= 0) {
          if (!wasGrounded && vel.y < -4.5) onLand?.(vel.y < -13.5);
          pos.y = groundHere.height;
          vel.y = 0;
          grounded = true;
          catapultFlight = false;
          coyoteTime = 0.14;
          jumpsLeft = 2;
          gliding = false;
        } else if (!groundHere.walkable && pos.y <= WATER_SURFACE_Y + 0.08) {
          // Splash seamlessly into swimming once wading past knee-deep water
          const enteredWater = !swimming;
          swimming = true;
          grounded = false;
          catapultFlight = false;
          gliding = false;
          vel.y = 0;
          pos.y = WATER_SURFACE_Y;
          jumpsLeft = 2;
          if (enteredWater) onSwimStart?.();
        } else {
          grounded = false;
          coyoteTime = Math.max(0, coyoteTime - stepDt);
        }
      }

      // Enforce outer ocean swim/flight boundary (keeps player within the archipelago waters)
      const radialDist = Math.hypot(pos.x, pos.z);
      if (radialDist > oceanBoundaryRadius) {
        const nx = pos.x / radialDist;
        const nz = pos.z / radialDist;
        pos.x = nx * oceanBoundaryRadius;
        pos.z = nz * oceanBoundaryRadius;
        const outDot = vel.x * nx + vel.z * nz;
        if (outDot > 0) {
          vel.x -= nx * outDot * 1.25;
          vel.z -= nz * outDot * 1.25;
        }
        if (boundaryToastCooldown <= 0) {
          boundaryToastCooldown = 3.5;
          onBoundaryHit?.();
        }
      }

      const wishMag = Math.hypot(wishX, wishZ);
      horizSpeed = Math.hypot(vel.x, vel.z);
      const isSprintingNow = Boolean(grounded && moveInput.sprint && horizSpeed > 1.5);
      if (isSprintingNow && !wasSprinting) onSprintStart?.();
      wasSprinting = isSprintingNow;
      if (grounded && horizSpeed > 1.4) {
        stepAccum += stepDt;
        const interval = moveInput.sprint ? 0.29 : 0.39;
        if (stepAccum >= interval) {
          stepAccum = 0;
          const onBridge = (Math.abs(pos.x) < 4.0 && Math.abs(pos.z) > 19.5 && Math.abs(pos.z) < 47.5)
            || (Math.abs(pos.z) < 4.0 && Math.abs(pos.x) > 19.5 && Math.abs(pos.x) < 47.5)
            || (Math.abs(pos.x) < 4.0 && pos.z > 131.0 && pos.z < 163.0);
          const surface = onBridge ? 'wood' : (radialDist < 20.5 ? 'stone' : 'grass');
          onStep?.(moveInput.sprint, surface);
        }
      } else {
        stepAccum = 0.2;
      }
      if (swimming && horizSpeed > 1.0) {
        swimStrokeAccum += stepDt;
        const swimInterval = moveInput.sprint ? 0.42 : 0.56;
        if (swimStrokeAccum >= swimInterval) {
          swimStrokeAccum = 0;
          onSwimStroke?.(moveInput.sprint);
        }
      } else {
        swimStrokeAccum = 0.2;
      }
      let turnBank = 0;
      if (wishMag > 0.35) {
        const targetFace = Math.atan2(wishX, wishZ);
        let diff = targetFace - facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const turnAlpha = 1 - Math.exp(-12 * stepDt);
        facingYaw += diff * turnAlpha;
        turnBank = Math.max(-1, Math.min(1, -diff * 0.9));
      } else if (catapultFlight && horizSpeed > 2.0) {
        const targetFace = Math.atan2(vel.x, vel.z);
        let diff = targetFace - facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const turnAlpha = 1 - Math.exp(-6 * stepDt);
        facingYaw += diff * turnAlpha;
        turnBank = Math.max(-1, Math.min(1, -diff * 0.6));
      }
      stepTurnBank = turnBank;
    } else if (!currentSeat) {
      vel.set(0, 0, 0);
      stepTurnBank = 0;
    }

    if (showcaseActive) {
      facingYaw = showcaseBaseYaw + showcaseSpin;
    }

    avatar.updateAnim(stepDt, elapsed, {
      horizSpeed: showcaseActive ? 0 : horizSpeed,
      grounded,
      gliding,
      swimming,
      vy: vel.y,
      reduced: reducedMotion,
      turnBank: showcaseActive ? 0 : stepTurnBank,
      showcase: showcaseActive,
    });
    avatar.root.position.copy(pos);
    avatar.root.rotation.y = facingYaw;

    const gShadow = sampleGround(pos.x, pos.z, pos.y);
    const heightAbove = Math.max(0, pos.y - gShadow.height);
    avatar.parts.shadowDisc.position.y = Math.max(-heightAbove + 0.04, -6);
    avatar.parts.shadowDisc.scale.setScalar(Math.max(0.35, 1 - heightAbove * 0.11));
    if (skipCamera) return;

    const orbitAlpha = 1 - Math.exp(-11 * stepDt);
    camState.yaw += (camState.targetYaw - camState.yaw) * orbitAlpha;
    camState.pitch += (camState.targetPitch - camState.pitch) * orbitAlpha;

    if (showcaseActive) {
      const dist = 4.65;
      const fx = Math.sin(showcaseBaseYaw);
      const fz = Math.cos(showcaseBaseYaw);
      const rx = Math.cos(showcaseBaseYaw);
      const rz = -Math.sin(showcaseBaseYaw);
      const shiftRight = showcaseOffsetRight;
      desiredCam.set(
        pos.x + fx * dist + rx * shiftRight,
        pos.y + 1.58 + showcaseOffsetY,
        pos.z + fz * dist + rz * shiftRight,
      );
      desiredLook.set(
        pos.x + rx * shiftRight,
        pos.y + 1.05 + showcaseOffsetY,
        pos.z + rz * shiftRight,
      );
    } else if (cameraOverride) {
      desiredCam.copy(cameraOverride.position);
      desiredLook.copy(cameraOverride.lookAt);
    } else {
      const dynamicDist = catapultFlight
        ? camState.dist * 1.25
        : (currentSeat ? Math.min(camState.dist, 5.1) : camState.dist);
      const horizDist = dynamicDist * Math.cos(camState.pitch);
      const vertDist = dynamicDist * Math.sin(camState.pitch);
      desiredCam.set(
        pos.x + Math.sin(camState.yaw) * horizDist,
        pos.y + (currentSeat ? 1.55 : 1.9) + vertDist,
        pos.z + Math.cos(camState.yaw) * horizDist,
      );
      const camGround = Math.max(0.2, sampleGround(desiredCam.x, desiredCam.z, swimming ? pos.y : null).height);
      if (desiredCam.y < camGround + 1.4) desiredCam.y = camGround + 1.4;
      const skyLift = Math.max(0, -camState.pitch) * dynamicDist * 0.78;
      if (currentSeat?.campfire && Number.isFinite(currentSeat.fireX) && Number.isFinite(currentSeat.fireZ)) {
        desiredLook.set(
          pos.x * 0.65 + currentSeat.fireX * 0.35,
          pos.y + 1.12 + skyLift,
          pos.z * 0.65 + currentSeat.fireZ * 0.35,
        );
      } else {
        desiredLook.set(pos.x, pos.y + (currentSeat ? 1.22 : 1.65) + skyLift, pos.z);
      }
    }

    const camAlpha = (reducedMotion || snapCameraNext) ? 1 : 1 - Math.exp(-((cameraOverride || showcaseActive) ? 7.5 : 8.5) * stepDt);
    snapCameraNext = false;
    smoothCam.lerp(desiredCam, camAlpha);
    smoothLook.lerp(desiredLook, camAlpha);
    camera.position.copy(smoothCam);
    camera.lookAt(smoothLook);
  }

  return {
    pos,
    vel,
    moveInput,
    camState,
    step,
    teleport,
    stageFaceToFace,
    facePoint,
    sitOn,
    standUp,
    launchCatapult,
    isSeated: () => Boolean(currentSeat),
    isSwimming: () => swimming,
    isCatapultFlight: () => catapultFlight,
    getCurrentSeat: () => currentSeat,
    triggerJump,
    getFacingYaw: () => facingYaw,
    getSpeed: () => Math.hypot(vel.x, vel.z),
    isGliding: () => gliding,
    isGrounded: () => grounded,
    setLocked(flag) { locked = Boolean(flag); },
    setCameraOverride(override) { cameraOverride = override; },
    setShowcaseMode(flag, { offsetRight = 0.68, offsetY = 0 } = {}) {
      const next = Boolean(flag);
      if (next && !showcaseActive) {
        showcaseBaseYaw = camState.yaw;
        showcaseSpin = 0;
      }
      showcaseActive = next;
      showcaseOffsetRight = Number.isFinite(offsetRight) ? offsetRight : 0.68;
      showcaseOffsetY = Number.isFinite(offsetY) ? offsetY : 0;
      if (next) locked = true;
    },
    isShowcaseMode: () => showcaseActive,
    spinShowcase(deltaRad) {
      showcaseSpin += Number(deltaRad) || 0;
    },
    resetShowcaseSpin() {
      showcaseSpin = 0;
    },
    orbitBy(dYaw, dPitch = 0) {
      if (showcaseActive) {
        showcaseSpin -= dYaw * 1.35;
        return;
      }
      camState.targetYaw += dYaw;
      camState.targetPitch = Math.max(-0.22, Math.min(0.88, camState.targetPitch + dPitch));
    },
    resetCamera() {
      camState.targetYaw = 0;
      camState.targetPitch = 0.16;
      cameraOverride = null;
      showcaseActive = false;
    },
  };
}

export function getStaticCharacterPortraits() {
  const map = new Map();
  for (const ch of AVATAR_CHARACTERS) {
    map.set(ch.id, new URL(`../media/minigame/portraits/${ch.id}.png`, import.meta.url).href);
  }
  return map;
}

const portraitCache = getStaticCharacterPortraits();

export async function renderCharacterPortraits() {
  return portraitCache;
}

const SRGB_LUT = new Uint8Array(256);
for (let i = 0; i < 256; i += 1) {
  const lin = i / 255;
  const srgb = lin <= 0.0031308 ? lin * 12.92 : 1.055 * Math.pow(lin, 1 / 2.4) - 0.055;
  SRGB_LUT[i] = Math.max(0, Math.min(255, Math.round(srgb * 255)));
}

let bangasaPreviewCache = '';
let bangasaPreviewPromise = null;

export function getCachedBangasaPreviewUrl() {
  return bangasaPreviewCache;
}

export function renderBangasaPreviewDataUrl(renderer) {
  if (bangasaPreviewCache) return Promise.resolve(bangasaPreviewCache);
  if (!renderer || typeof document === 'undefined') return Promise.resolve('');
  if (bangasaPreviewPromise) return bangasaPreviewPromise;

  bangasaPreviewPromise = (async () => {
    const captureSize = 384;
    const outSize = 224;
    let rt = null;
    try {
      const model = await spawnGlbProp('pf-bangasa-umbrella.glb', { targetHeight: 1.72, cast: false, receive: false });
      model.traverse(o => {
        if (o.isMesh) {
          o.frustumCulled = false;
          if (o.material) o.material.side = THREE.DoubleSide;
        }
      });

      const pivot = new THREE.Group();
      const rawBox = new THREE.Box3().setFromObject(model);
      const rawCenter = rawBox.getCenter(new THREE.Vector3());
      model.position.sub(rawCenter);
      pivot.add(model);
      // 3/4 hero angle showcasing the crimson-cream oiled-paper canopy & bamboo handle cleanly
      pivot.rotation.set(0.32, 0.52, -0.34);
      pivot.updateMatrixWorld(true);

      const studioScene = new THREE.Scene();
      studioScene.background = null;
      const hemi = new THREE.HemisphereLight(0xfff8ea, 0x423022, 1.45);
      const key = new THREE.DirectionalLight(0xfff3d8, 1.9);
      key.position.set(2.4, 3.8, 3.4);
      const rim = new THREE.DirectionalLight(0xffd79b, 0.95);
      rim.position.set(-2.6, 1.4, -2.2);
      const under = new THREE.DirectionalLight(0xffe9c8, 0.65);
      under.position.set(0, -2.4, 2.2);
      studioScene.add(hemi, key, rim, under, pivot);

      const box = new THREE.Box3().setFromObject(pivot);
      const sphere = box.getBoundingSphere(new THREE.Sphere());
      const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
      const fovRad = THREE.MathUtils.degToRad(30);
      const dist = (Math.max(0.5, sphere.radius) / Math.sin(fovRad / 2)) * 1.12;
      cam.position.set(sphere.center.x, sphere.center.y + sphere.radius * 0.14, sphere.center.z + dist);
      cam.lookAt(sphere.center);
      cam.updateProjectionMatrix();

      rt = new THREE.WebGLRenderTarget(captureSize, captureSize, {
        type: THREE.UnsignedByteType,
        format: THREE.RGBAFormat,
        depthBuffer: true,
        stencilBuffer: false,
      });

      const prevTarget = renderer.getRenderTarget();
      const prevClearColor = new THREE.Color();
      renderer.getClearColor(prevClearColor);
      const prevClearAlpha = renderer.getClearAlpha();
      const prevAutoClear = renderer.autoClear;
      const prevShadow = renderer.shadowMap.enabled;
      const pixels = new Uint8Array(captureSize * captureSize * 4);

      try {
        renderer.shadowMap.enabled = false;
        renderer.autoClear = true;
        renderer.setRenderTarget(rt);
        renderer.setClearColor(0x000000, 0);
        renderer.clear(true, true, true);
        renderer.render(studioScene, cam);
        renderer.readRenderTargetPixels(rt, 0, 0, captureSize, captureSize, pixels);
      } finally {
        renderer.setRenderTarget(prevTarget);
        renderer.setClearColor(prevClearColor, prevClearAlpha);
        renderer.autoClear = prevAutoClear;
        renderer.shadowMap.enabled = prevShadow;
        studioScene.clear();
        rt.dispose();
        rt = null;
      }

      const hiCanvas = document.createElement('canvas');
      hiCanvas.width = captureSize;
      hiCanvas.height = captureSize;
      const hiCtx = hiCanvas.getContext('2d');
      if (!hiCtx) return '';
      const imgData = hiCtx.createImageData(captureSize, captureSize);
      const dst = imgData.data;
      const rowBytes = captureSize * 4;
      for (let y = 0; y < captureSize; y += 1) {
        const srcRow = (captureSize - 1 - y) * rowBytes;
        const dstRow = y * rowBytes;
        for (let x = 0; x < rowBytes; x += 4) {
          dst[dstRow + x] = SRGB_LUT[pixels[srcRow + x]];
          dst[dstRow + x + 1] = SRGB_LUT[pixels[srcRow + x + 1]];
          dst[dstRow + x + 2] = SRGB_LUT[pixels[srcRow + x + 2]];
          dst[dstRow + x + 3] = pixels[srcRow + x + 3];
        }
      }
      hiCtx.putImageData(imgData, 0, 0);

      const outCanvas = document.createElement('canvas');
      outCanvas.width = outSize;
      outCanvas.height = outSize;
      const outCtx = outCanvas.getContext('2d');
      if (!outCtx) return hiCanvas.toDataURL('image/png');
      outCtx.imageSmoothingEnabled = true;
      outCtx.imageSmoothingQuality = 'high';
      outCtx.drawImage(hiCanvas, 0, 0, outSize, outSize);
      bangasaPreviewCache = outCanvas.toDataURL('image/png');
      return bangasaPreviewCache;
    } catch {
      rt?.dispose?.();
      return '';
    } finally {
      bangasaPreviewPromise = null;
    }
  })();

  return bangasaPreviewPromise;
}
