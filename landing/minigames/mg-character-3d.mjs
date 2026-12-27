import * as THREE from '../vendor/three.module.js';
import { AVATAR_CLOAKS } from './mg-storage.mjs';
import { loadAnimatedGlbCharacter } from './mg-assets.mjs';

const GRAVITY = -26;
const GLIDE_MAX_FALL = -3.4;
const JUMP_VELOCITY = 10.8;
const DOUBLE_JUMP_VELOCITY = 9.6;
const WALK_SPEED = 13.5;
const SPRINT_SPEED = 23.5;

const CHARACTER_MODELS = {
  forest: 'char-player.glb',
  amber: 'char-nara.glb',
  crimson: 'char-witness-2.glb',
  indigo: 'char-witness-0.glb',
};

export function buildStylizedExplorer(toneKey = 'forest') {
  const root = new THREE.Group();
  root.name = 'ExplorerAvatar';

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.66, 20),
    new THREE.MeshBasicMaterial({ color: 0x0b1f19, transparent: true, opacity: 0.3, depthWrite: false }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.04;
  root.add(shadowDisc);

  const modelSlot = new THREE.Group();
  root.add(modelSlot);

  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffd278,
    emissive: 0xffa633,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const hipLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), lanternMat);
  hipLantern.position.set(0.46, 0.95, -0.18);
  root.add(hipLantern);

  const lanternLight = new THREE.PointLight(0xffb84d, 0.9, 10, 1.8);
  lanternLight.position.set(0.46, 1.05, -0.2);
  root.add(lanternLight);

  let currentChar = null;
  let loadSeq = 0;

  async function applyModel(nextKey) {
    const seq = ++loadSeq;
    const file = CHARACTER_MODELS[nextKey] || CHARACTER_MODELS.forest;
    try {
      const loaded = await loadAnimatedGlbCharacter(file, { targetHeight: 2.1 });
      if (seq !== loadSeq) return;
      while (modelSlot.children.length) modelSlot.remove(modelSlot.children[0]);
      modelSlot.add(loaded.holder);
      currentChar = loaded;
    } catch {
      const palette = AVATAR_CLOAKS[nextKey] || AVATAR_CLOAKS.forest;
      const fallback = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.38, 1.1, 6, 12),
        new THREE.MeshStandardMaterial({ color: palette.body, roughness: 0.7 }),
      );
      fallback.position.y = 0.95;
      fallback.castShadow = true;
      modelSlot.add(fallback);
    }
  }

  const ready = applyModel(toneKey);

  return {
    root,
    ready,
    parts: { shadowDisc, hipLantern, modelSlot },
    setTone(nextKey) {
      void applyModel(nextKey);
    },
    setLanternIntensity(nightFactor) {
      lanternLight.intensity = 0.55 + nightFactor * 2.4;
      lanternMat.emissiveIntensity = 0.45 + nightFactor * 1.5;
    },
    updateAnim(dt, elapsed, { horizSpeed, grounded, gliding, vy, reduced }) {
      hipLantern.rotation.y = elapsed * 1.6;
      hipLantern.position.y = 0.95 + Math.sin(elapsed * 3.2) * 0.05;
      if (!currentChar) return;
      if (!reduced) currentChar.mixer.update(dt);
      if (!grounded) {
        currentChar.play(vy > 0.5 ? 'jump' : 'fall', 0.12);
        modelSlot.rotation.x = gliding ? 0.18 : 0;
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
    playEmote(clipName = 'emote-yes') {
      currentChar?.play(clipName, 0.12);
    },
  };
}

export function createThirdPersonController({ avatar, camera, sampleGround, checkObstacle, resolveObstacles, reducedMotion, onStep, onJump, onLand }) {
  const pos = new THREE.Vector3(0, 1.8, 8.0);
  const vel = new THREE.Vector3(0, 0, 0);
  const moveInput = { x: 0, z: 0, sprint: false, jumpPressed: false, jumpHeld: false };
  const camState = { yaw: 0, pitch: 0.31, dist: 12.8, targetYaw: 0, targetPitch: 0.31 };
  const smoothLook = new THREE.Vector3(0, 2, 8);
  const smoothCam = new THREE.Vector3(0, 8, 20);
  const desiredCam = new THREE.Vector3();
  const desiredLook = new THREE.Vector3();

  let facingYaw = Math.PI;
  let grounded = true;
  let coyoteTime = 0;
  let jumpsLeft = 2;
  let gliding = false;
  let stepAccum = 0;
  let cameraOverride = null;
  let locked = false;

  avatar.root.position.copy(pos);

  function teleport(x, z, yaw = Math.PI) {
    const g = sampleGround(x, z);
    pos.set(x, g.height, z);
    vel.set(0, 0, 0);
    facingYaw = yaw;
    grounded = true;
    jumpsLeft = 2;
    gliding = false;
    avatar.root.position.copy(pos);
    avatar.root.rotation.y = facingYaw;
  }

  function triggerJump() {
    if (locked) return false;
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
    let horizSpeed = 0;

    if (!locked) {
      const len = Math.hypot(moveInput.x, moveInput.z);
      const speed = moveInput.sprint ? SPRINT_SPEED : WALK_SPEED;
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

      const accel = grounded ? 14 : 6.5;
      const blend = 1 - Math.exp(-accel * stepDt);
      vel.x += (wishX - vel.x) * blend;
      vel.z += (wishZ - vel.z) * blend;

      gliding = !grounded && vel.y < -0.5 && moveInput.jumpHeld;
      vel.y += GRAVITY * (gliding ? 0.24 : 1) * stepDt;
      if (gliding && vel.y < GLIDE_MAX_FALL) vel.y = GLIDE_MAX_FALL;

      const nextX = pos.x + vel.x * stepDt;
      const nextZ = pos.z + vel.z * stepDt;
      const nextGround = sampleGround(nextX, nextZ);

      if (nextGround.walkable || pos.y > 0.55) {
        pos.x = nextX;
        pos.z = nextZ;
      } else {
        const tryX = sampleGround(nextX, pos.z);
        const tryZ = sampleGround(pos.x, nextZ);
        if (tryX.walkable) pos.x = nextX;
        else vel.x = 0;
        if (tryZ.walkable) pos.z = nextZ;
        else vel.z = 0;
      }

      pos.y += vel.y * stepDt;
      if (resolveObstacles) resolveObstacles(pos, vel);
      else if (checkObstacle?.(pos.x, pos.z, pos.y)) {
        pos.x -= vel.x * stepDt;
        pos.z -= vel.z * stepDt;
      }
      const wasGrounded = grounded;
      const groundHere = sampleGround(pos.x, pos.z);
      const snapTol = wasGrounded ? 0.48 : 0.08;

      if (groundHere.walkable && pos.y <= groundHere.height + snapTol && vel.y <= 0) {
        if (!wasGrounded && vel.y < -4.5) onLand?.();
        pos.y = groundHere.height;
        vel.y = 0;
        grounded = true;
        coyoteTime = 0.14;
        jumpsLeft = 2;
        gliding = false;
      } else {
        grounded = false;
        coyoteTime = Math.max(0, coyoteTime - stepDt);
      }

      if (pos.y < -1.4) teleport(0, 8.0, Math.PI);

      // Drive facing strictly from intended input (wishX/wishZ) so solid obstacle sliding NEVER spins the character!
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
      }
    } else {
      vel.set(0, 0, 0);
    }

    avatar.updateAnim(stepDt, elapsed, { horizSpeed, grounded, gliding, vy: vel.y, reduced: reducedMotion });
    avatar.root.position.copy(pos);
    avatar.root.rotation.y = facingYaw;

    const gShadow = sampleGround(pos.x, pos.z);
    const heightAbove = Math.max(0, pos.y - gShadow.height);
    avatar.parts.shadowDisc.position.y = Math.max(-heightAbove + 0.04, -6);
    avatar.parts.shadowDisc.scale.setScalar(Math.max(0.35, 1 - heightAbove * 0.11));

    camState.yaw += (camState.targetYaw - camState.yaw) * Math.min(1, stepDt * 10);
    camState.pitch += (camState.targetPitch - camState.pitch) * Math.min(1, stepDt * 10);

    if (cameraOverride) {
      desiredCam.copy(cameraOverride.position);
      desiredLook.copy(cameraOverride.lookAt);
    } else {
      const horizDist = camState.dist * Math.cos(camState.pitch);
      const vertDist = camState.dist * Math.sin(camState.pitch);
      desiredCam.set(
        pos.x + Math.sin(camState.yaw) * horizDist,
        pos.y + 1.9 + vertDist,
        pos.z + Math.cos(camState.yaw) * horizDist,
      );
      const camGround = sampleGround(desiredCam.x, desiredCam.z).height;
      if (desiredCam.y < camGround + 1.4) desiredCam.y = camGround + 1.4;
      desiredLook.set(pos.x, pos.y + 1.65, pos.z);
    }

    const camAlpha = reducedMotion ? 1 : 1 - Math.exp(-(cameraOverride ? 5.2 : 8.5) * stepDt);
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
    triggerJump,
    getSpeed: () => Math.hypot(vel.x, vel.z),
    isGliding: () => gliding,
    isGrounded: () => grounded,
    setLocked(flag) { locked = Boolean(flag); },
    setCameraOverride(override) { cameraOverride = override; },
    orbitBy(dYaw, dPitch = 0) {
      camState.targetYaw += dYaw;
      camState.targetPitch = Math.max(0.24, Math.min(0.88, camState.targetPitch + dPitch));
    },
    resetCamera() {
      camState.targetYaw = 0;
      camState.targetPitch = 0.31;
      cameraOverride = null;
    },
  };
}
