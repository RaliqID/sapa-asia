import * as THREE from '../vendor/three.module.js';
import { AVATAR_CHARACTERS, AVATAR_CLOAKS } from './mg-storage.mjs';
import { loadAnimatedGlbCharacter } from './mg-assets.mjs';

const GRAVITY = -26;
const GLIDE_MAX_FALL = -3.0;
const CATAPULT_GLIDE_FALL = -2.0;
const JUMP_VELOCITY = 10.8;
const DOUBLE_JUMP_VELOCITY = 9.6;
const WALK_SPEED = 13.5;
const SPRINT_SPEED = 23.5;
const SWIM_SPEED = 11.5;
const SWIM_SPRINT_SPEED = 16.0;
const WATER_SURFACE_Y = -0.34;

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
    scaleX: gliding ? 1.45 : 0.72,
    scaleY: gliding ? 1.25 : 0.72,
    offsetY: 0,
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
    new THREE.ConeGeometry(0.68, 0.36, 16),
    new THREE.MeshStandardMaterial({ color: 0xd9b36c, roughness: 0.85 }),
  );
  capCone.position.y = 0.164;
  const capTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.66, 0.035, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0x1b4336, roughness: 0.6 }),
  );
  capTrim.rotation.x = Math.PI / 2;
  capTrim.position.y = 0.004;
  caping.add(capCone, capTrim);
  caping.visible = false;
  slot.add(caping);
  map.set('caping', caping);

  // 2. Topi Kasa Sakura (wide red-gold rimmed traveler hat + pink blossom)
  const sakuraHat = new THREE.Group();
  const kasaCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.76, 0.26, 18),
    new THREE.MeshStandardMaterial({ color: 0x4b2f23, roughness: 0.75 }),
  );
  kasaCone.position.y = 0.144;
  const blossom = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.11, 0),
    new THREE.MeshStandardMaterial({ color: 0xffa8c8, emissive: 0xd65a8a, emissiveIntensity: 0.35 }),
  );
  blossom.position.set(0.36, 0.144, 0.28);
  sakuraHat.add(kasaCone, blossom);
  sakuraHat.visible = false;
  slot.add(sakuraHat);
  map.set('sakura-hat', sakuraHat);

  // 3. Lentera Pinggang Emas (radiant ornate golden lantern crown + halo)
  const goldLantern = new THREE.Group();
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.035, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xffd566, emissive: 0xffae2b, emissiveIntensity: 1.2, metalness: 0.65, roughness: 0.2 }),
  );
  halo.position.set(0.46, -0.006, 0.05);
  goldLantern.add(halo);
  goldLantern.visible = false;
  slot.add(goldLantern);
  map.set('gold-lantern', goldLantern);

  // 4. Sayap Glider Layang-Layang Asia (back wooden-cloth kite glider)
  const kiteGlider = new THREE.Group();
  const wingGeo = new THREE.BoxGeometry(1.55, 0.62, 0.05);
  const wingMat = new THREE.MeshStandardMaterial({ color: 0xebad57, roughness: 0.55 });
  const wing = new THREE.Mesh(wingGeo, wingMat);
  wing.position.set(0, -0.032, -0.21);
  wing.rotation.x = 0.22;
  const spar = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.06, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x5c361e, roughness: 0.8 }),
  );
  spar.position.set(0, 0.008, -0.22);
  kiteGlider.add(wing, spar);
  kiteGlider.visible = false;
  slot.add(kiteGlider);
  map.set('kite-glider', kiteGlider);

  // 5. Mantel Kurator Sapa Asia (emerald-brass shoulder cape)
  const curatorCape = new THREE.Group();
  const capeBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.64, 1.08, 10, 1, true, Math.PI * 0.65, Math.PI * 0.7),
    new THREE.MeshStandardMaterial({ color: 0x163d31, side: THREE.DoubleSide, roughness: 0.72 }),
  );
  capeBody.position.set(0, -0.392, 0.13);
  const clasp = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.045, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xeab654, metalness: 0.55, roughness: 0.35 }),
  );
  clasp.rotation.x = Math.PI / 2;
  clasp.position.set(0, 0.128, 0.23);
  curatorCape.add(capeBody, clasp);
  curatorCape.visible = false;
  slot.add(curatorCape);
  map.set('curator-cape', curatorCape);

  return { slot, map };
}

export function buildStylizedExplorer(characterOrTone = 'explorer', accessoryKey = 'none') {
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

  const modelSlot = new THREE.Group();
  root.add(modelSlot);

  const accessories = buildAvatarAccessories();
  modelSlot.add(accessories.slot);
  const anchorGroups = {
    head: [accessories.map.get('caping'), accessories.map.get('sakura-hat')],
    upperBack: [accessories.map.get('kite-glider'), accessories.map.get('curator-cape')],
    hip: [accessories.map.get('gold-lantern')],
  };
  let anchors = computeAccessoryAnchors({});
  function applyAnchors(nextAnchors) {
    anchors = nextAnchors;
    for (const [key, groups] of Object.entries(anchorGroups)) {
      for (const g of groups) {
        if (!g) continue;
        g.position.set(anchors[key].x, anchors[key].y, anchors[key].z);
      }
    }
  }
  applyAnchors(anchors);

  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffd278,
    emissive: 0xffa633,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const hipLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), lanternMat);
  hipLantern.position.set(0.46, anchors.hip.y, -0.18);
  modelSlot.add(hipLantern);

  const lanternLight = new THREE.PointLight(0xffb84d, 0.9, 10, 1.8);
  lanternLight.position.set(0.46, 1.05, -0.2);
  root.add(lanternLight);

  let currentChar = null;
  let currentCharKey = characterOrTone || 'explorer';
  let loadSeq = 0;
  let activeAccessory = 'none';
  let photoPose = 'normal';
  let seated = false;
  let emoteTimer = 0;

  function setAccessory(nextAcc = 'none') {
    activeAccessory = nextAcc || 'none';
    for (const [key, grp] of accessories.map.entries()) {
      grp.visible = key === activeAccessory;
    }
    const isGold = activeAccessory === 'gold-lantern';
    hipLantern.scale.setScalar(isGold ? 1.45 : 1.0);
  }

  function setPose(nextPose = 'normal') {
    photoPose = ['normal', 'wave', 'sit', 'lantern'].includes(nextPose) ? nextPose : 'normal';
    if (photoPose === 'wave') currentChar?.play('emote-yes', 0.12);
    else if (photoPose === 'sit') currentChar?.play('sit', 0.12);
    else if (photoPose === 'lantern') currentChar?.play('interact-right', 0.12);
  }

  function setSeated(flag) {
    seated = Boolean(flag);
    if (seated) currentChar?.play('sit', 0.14);
    else if (photoPose === 'normal') currentChar?.play('idle', 0.14);
  }

  async function applyModel(nextKey) {
    const seq = ++loadSeq;
    currentCharKey = nextKey || 'explorer';
    const file = resolveCharacterFile(currentCharKey);
    try {
      const loaded = await loadAnimatedGlbCharacter(file, { targetHeight: 2.1 });
      if (seq !== loadSeq) return;
      while (modelSlot.children.length) modelSlot.remove(modelSlot.children[0]);
      loaded.holder.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(loaded.holder);
      if (Number.isFinite(box.min.y) && Number.isFinite(box.max.y)) {
        applyAnchors(computeAccessoryAnchors({
          minY: box.min.y, maxY: box.max.y, minZ: box.min.z, maxZ: box.max.z,
        }));
      }
      modelSlot.add(loaded.holder);
      modelSlot.add(accessories.slot);
      modelSlot.add(hipLantern);
      currentChar = loaded;
      if (seated) currentChar.play('sit', 0.08);
      else if (photoPose === 'wave') currentChar.play('emote-yes', 0.08);
      else if (photoPose === 'sit') currentChar.play('sit', 0.08);
      else if (photoPose === 'lantern') currentChar.play('interact-right', 0.08);
    } catch {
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
  const ready = applyModel(currentCharKey);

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
    setPose,
    getPose: () => photoPose,
    setSeated,
    isSeated: () => seated,
    setLanternIntensity(nightFactor) {
      const goldBoost = activeAccessory === 'gold-lantern' ? 1.45 : 1.0;
      lanternLight.intensity = (0.55 + nightFactor * 2.4) * goldBoost;
      lanternMat.emissiveIntensity = (0.45 + nightFactor * 1.5) * goldBoost;
    },
    updateAnim(dt, elapsed, { horizSpeed, grounded, gliding, swimming, vy, reduced }) {
      const raiseLantern = photoPose === 'lantern';
      hipLantern.rotation.y = elapsed * 1.6;
      hipLantern.position.set(
        raiseLantern ? 0.56 : 0.46,
        anchors.hip.y + (raiseLantern ? 0.72 : 0) + Math.sin(elapsed * 3.2) * 0.05,
        raiseLantern ? 0.34 : -0.18,
      );
      lanternLight.position.set(hipLantern.position.x, hipLantern.position.y + 0.1, hipLantern.position.z);
      swimRing.visible = Boolean(swimming);
      shadowDisc.visible = !swimming;
      if (swimming) {
        const pulse = 0.92 + Math.sin(elapsed * 5.2) * 0.18;
        swimRing.scale.setScalar(pulse);
        swimRing.material.opacity = 0.42 + Math.sin(elapsed * 4.0) * 0.16;
      }
      const gliderGrp = accessories.map.get('kite-glider');
      if (gliderGrp && gliderGrp.visible) {
        const glider = computeGliderTransform({ gliding });
        gliderGrp.scale.set(glider.scaleX, glider.scaleY, 1);
        gliderGrp.position.set(anchors.upperBack.x, anchors.upperBack.y + glider.offsetY, anchors.upperBack.z);
      }
      if (!currentChar) return;
      if (!reduced) currentChar.mixer.update(dt);
      if (seated) {
        modelSlot.position.y = 0;
        modelSlot.rotation.x = 0;
        currentChar.play('sit', 0.14);
        return;
      }
      if (swimming) {
        modelSlot.position.y = -0.28 + Math.sin(elapsed * 4.5) * 0.05;
        modelSlot.rotation.x = horizSpeed > 0.6 ? 0.42 : 0.12;
        currentChar.play(horizSpeed > 0.6 ? 'walk' : 'idle', 0.16);
        return;
      }
      if (emoteTimer > 0 && horizSpeed < 0.4 && grounded) {
        emoteTimer = Math.max(0, emoteTimer - dt);
        modelSlot.position.y = 0;
        modelSlot.rotation.x = 0;
        return;
      }
      if (photoPose !== 'normal' && horizSpeed < 0.4 && grounded) {
        modelSlot.position.y = photoPose === 'sit' ? -0.28 : 0;
        modelSlot.rotation.x = 0;
        return;
      }
      modelSlot.position.y = 0;
      if (!grounded) {
        currentChar.play(vy > 0.5 ? 'jump' : 'fall', 0.12);
        modelSlot.rotation.x = gliding ? 0.22 : 0;
      } else if (horizSpeed > 10.6) {
        currentChar.play('sprint', 0.14);
        modelSlot.rotation.x = 0.06;
      } else if (horizSpeed > 0.5) {
        currentChar.play('walk', 0.14);
        modelSlot.rotation.x = 0.02;
      } else {
        currentChar.play('idle', 0.18);
        modelSlot.rotation.x = 0;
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
  oceanBoundaryRadius = 372,
  onStep,
  onJump,
  onLand,
  onSwimStart,
  onBoundaryHit,
}) {
  const pos = new THREE.Vector3(0, 2.0, 22.0);
  const vel = new THREE.Vector3(0, 0, 0);
  const moveInput = { x: 0, z: 0, sprint: false, jumpPressed: false, jumpHeld: false };
  const camState = { yaw: 0, pitch: 0.31, dist: 12.8, targetYaw: 0, targetPitch: 0.31 };
  const smoothLook = new THREE.Vector3(0, 2, 22);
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
  let stepAccum = 0;
  let boundaryToastCooldown = 0;
  let cameraOverride = null;
  let showcaseActive = false;
  let showcaseBaseYaw = 0;
  let showcaseSpin = 0;
  let showcaseOffsetRight = 0.68;
  let showcaseOffsetY = 0;
  let locked = false;
  let currentSeat = null;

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
    avatar.setSeated?.(true);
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
    grounded = g.walkable;
    swimming = !g.walkable;
    catapultFlight = false;
    jumpsLeft = 2;
    gliding = false;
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
      // Hop upward from water surface so player can climb beaches or leap onto low docks
      vel.y = JUMP_VELOCITY * 0.86;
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

  function step(dt, elapsed) {
    const stepDt = Math.min(dt, 0.05);
    if (boundaryToastCooldown > 0) boundaryToastCooldown = Math.max(0, boundaryToastCooldown - stepDt);
    let horizSpeed = 0;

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
        const groundSwim = sampleGround(pos.x, pos.z);
        if (groundSwim.walkable && groundSwim.height >= 0.28) {
          // Walk smoothly back onto beach/shore!
          swimming = false;
          grounded = true;
          pos.y = groundSwim.height;
          jumpsLeft = 2;
        } else {
          pos.y = WATER_SURFACE_Y + Math.sin(elapsed * 4.2) * 0.06;
        }
      } else {
        gliding = !grounded && vel.y < -0.4 && moveInput.jumpHeld;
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
        const groundHere = sampleGround(pos.x, pos.z);
        const snapTol = wasGrounded ? 0.48 : 0.12;

        if (groundHere.walkable && pos.y <= groundHere.height + snapTol && vel.y <= 0) {
          if (!wasGrounded && vel.y < -4.5) onLand?.();
          pos.y = groundHere.height;
          vel.y = 0;
          grounded = true;
          catapultFlight = false;
          coyoteTime = 0.14;
          jumpsLeft = 2;
          gliding = false;
        } else if (!groundHere.walkable && pos.y <= WATER_SURFACE_Y + 0.18) {
          // Splash into ocean water — swim freely instead of dying!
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
      if (grounded && horizSpeed > 1.4) {
        stepAccum += stepDt;
        const interval = moveInput.sprint ? 0.25 : 0.37;
        if (stepAccum >= interval) {
          stepAccum = 0;
          onStep?.(moveInput.sprint);
        }
      } else {
        stepAccum = 0.2;
      }
      if (wishMag > 0.35) {
        const targetFace = Math.atan2(wishX, wishZ);
        let diff = targetFace - facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        facingYaw += diff * Math.min(1, stepDt * 12);
      } else if (catapultFlight && horizSpeed > 2.0) {
        const targetFace = Math.atan2(vel.x, vel.z);
        let diff = targetFace - facingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        facingYaw += diff * Math.min(1, stepDt * 6);
      }
    } else if (!currentSeat) {
      vel.set(0, 0, 0);
    }

    if (showcaseActive) {
      facingYaw = showcaseBaseYaw + showcaseSpin;
    }

    avatar.updateAnim(stepDt, elapsed, { horizSpeed: showcaseActive ? 0 : horizSpeed, grounded, gliding, swimming, vy: vel.y, reduced: reducedMotion });
    avatar.root.position.copy(pos);
    avatar.root.rotation.y = facingYaw;

    const gShadow = sampleGround(pos.x, pos.z);
    const heightAbove = Math.max(0, pos.y - gShadow.height);
    avatar.parts.shadowDisc.position.y = Math.max(-heightAbove + 0.04, -6);
    avatar.parts.shadowDisc.scale.setScalar(Math.max(0.35, 1 - heightAbove * 0.11));

    camState.yaw += (camState.targetYaw - camState.yaw) * Math.min(1, stepDt * 10);
    camState.pitch += (camState.targetPitch - camState.pitch) * Math.min(1, stepDt * 10);

    if (showcaseActive) {
      const dist = 3.85;
      const fx = Math.sin(showcaseBaseYaw);
      const fz = Math.cos(showcaseBaseYaw);
      const rx = Math.cos(showcaseBaseYaw);
      const rz = -Math.sin(showcaseBaseYaw);
      const shiftRight = showcaseOffsetRight;
      desiredCam.set(
        pos.x + fx * dist + rx * shiftRight,
        pos.y + 1.48 + showcaseOffsetY,
        pos.z + fz * dist + rz * shiftRight,
      );
      desiredLook.set(
        pos.x + rx * shiftRight,
        pos.y + 1.12 + showcaseOffsetY,
        pos.z + rz * shiftRight,
      );
    } else if (cameraOverride) {
      desiredCam.copy(cameraOverride.position);
      desiredLook.copy(cameraOverride.lookAt);
    } else {
      const dynamicDist = catapultFlight ? camState.dist * 1.25 : camState.dist;
      const horizDist = dynamicDist * Math.cos(camState.pitch);
      const vertDist = dynamicDist * Math.sin(camState.pitch);
      desiredCam.set(
        pos.x + Math.sin(camState.yaw) * horizDist,
        pos.y + 1.9 + vertDist,
        pos.z + Math.cos(camState.yaw) * horizDist,
      );
      const camGround = Math.max(0.2, sampleGround(desiredCam.x, desiredCam.z).height);
      if (desiredCam.y < camGround + 1.4) desiredCam.y = camGround + 1.4;
      desiredLook.set(pos.x, pos.y + (currentSeat ? 1.25 : 1.65), pos.z);
    }

    const camAlpha = reducedMotion ? 1 : 1 - Math.exp(-((cameraOverride || showcaseActive) ? 7.5 : 8.5) * stepDt);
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
      camState.targetPitch = Math.max(0.24, Math.min(0.88, camState.targetPitch + dPitch));
    },
    resetCamera() {
      camState.targetYaw = 0;
      camState.targetPitch = 0.31;
      cameraOverride = null;
      showcaseActive = false;
    },
  };
}

const portraitCache = new Map();

export async function renderCharacterPortraits(renderer) {
  if (!renderer || typeof document === 'undefined') return portraitCache;
  if (portraitCache.size >= AVATAR_CHARACTERS.length) return portraitCache;

  const size = 160;
  const rt = new THREE.WebGLRenderTarget(size, size, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
  });
  const studio = new THREE.Scene();
  const keyLight = new THREE.DirectionalLight(0xfff4df, 2.3);
  keyLight.position.set(2.2, 3.4, 3.2);
  const fillLight = new THREE.HemisphereLight(0xd9ecff, 0x5c4c3a, 1.35);
  const rimLight = new THREE.DirectionalLight(0xffcf82, 1.1);
  rimLight.position.set(-2.5, 2.6, -2.2);
  studio.add(keyLight, fillLight, rimLight);

  const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
  cam.position.set(0.16, 1.56, 2.85);
  cam.lookAt(0, 1.24, 0);

  const pixels = new Uint8Array(size * size * 4);
  const outCanvas = document.createElement('canvas');
  outCanvas.width = size;
  outCanvas.height = size;
  const ctx = outCanvas.getContext('2d');
  const prevTarget = renderer.getRenderTarget();
  const prevClearColor = new THREE.Color();
  renderer.getClearColor(prevClearColor);
  const prevClearAlpha = renderer.getClearAlpha();

  try {
    for (const ch of AVATAR_CHARACTERS) {
      if (portraitCache.has(ch.id)) continue;
      let loaded = null;
      try {
        loaded = await loadAnimatedGlbCharacter(ch.file, { targetHeight: 2.1 });
        loaded.holder.rotation.y = 0.24;
        loaded.play('idle', 0);
        loaded.mixer?.update(0.05);
        studio.add(loaded.holder);

        renderer.setRenderTarget(rt);
        renderer.setClearColor(0x000000, 0);
        renderer.clear(true, true, true);
        renderer.render(studio, cam);
        renderer.readRenderTargetPixels(rt, 0, 0, size, size, pixels);

        if (ctx) {
          const imgData = ctx.createImageData(size, size);
          for (let y = 0; y < size; y++) {
            const srcRow = (size - 1 - y) * size * 4;
            const dstRow = y * size * 4;
            imgData.data.set(pixels.subarray(srcRow, srcRow + size * 4), dstRow);
          }
          ctx.putImageData(imgData, 0, 0);
          portraitCache.set(ch.id, outCanvas.toDataURL('image/png'));
        }
      } catch {
        // Fallback initials badge is used if portrait render fails
      } finally {
        if (loaded?.holder) studio.remove(loaded.holder);
      }
    }
  } finally {
    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(prevClearColor, prevClearAlpha);
    rt.dispose();
  }
  return portraitCache;
}
