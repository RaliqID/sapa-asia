const WALNUT_MAPS = Object.freeze({
  diff: './media/desk/wood/walnut_diff_1k.jpg',
  nor: './media/desk/wood/walnut_nor_1k.jpg',
  rough: './media/desk/wood/walnut_rough_1k.jpg',
});

const DESK_GLTF_PROPS = Object.freeze([
  {
    id: 'lantern',
    url: './media/desk/Lantern_01/Lantern_01_1k.gltf',
    targetHeight: 1.78,
    pos: [-4.88, 0, -2.25],
    rotY: 0.45,
    deskTarget: 'journal',
    hasLampGlow: true,
  },
  {
    id: 'magnifier',
    url: './media/desk/magnifying_glass_01/magnifying_glass_01_1k.gltf',
    targetSpan: 1.48,
    pos: [2.05, 0, -2.18],
    rotX: Math.PI / 2,
    rotY: 0,
    rotZ: -0.62,
    deskTarget: 'mission',
  },
  {
    id: 'compass',
    url: './media/desk/seadogs_compass/seadogs_compass_1k.gltf',
    targetSpan: 0.92,
    pos: [1.92, 0, 2.02],
    rotY: -0.42,
    deskTarget: 'mission',
  },
]);

export function buildExplorerStudioEnvironment(three, renderer) {
  const { BackSide, BoxGeometry, Color, Mesh, MeshBasicMaterial, PMREMGenerator, PlaneGeometry, Scene } = three;
  const envScene = new Scene();
  envScene.background = new Color('#1c1712');

  const roomGeo = new BoxGeometry(18, 12, 18);
  const roomMat = new MeshBasicMaterial({ color: '#262018', side: BackSide });
  const room = new Mesh(roomGeo, roomMat);
  envScene.add(room);

  const panels = [
    { pos: [0, 5.6, 0], rot: [Math.PI / 2, 0, 0], size: [10, 7], color: '#fff3dc' },
    { pos: [-6.8, 2.2, -3.5], rot: [0, Math.PI / 2.6, 0], size: [4.2, 4.2], color: '#ffcb7e' },
    { pos: [7.2, 2.6, 4.2], rot: [0, -Math.PI / 2.4, 0], size: [5.5, 4.5], color: '#cfe7df' },
    { pos: [0, -5.6, 0], rot: [-Math.PI / 2, 0, 0], size: [12, 12], color: '#3b2617' },
  ];
  const extras = [];
  for (const p of panels) {
    const g = new PlaneGeometry(p.size[0], p.size[1]);
    const m = new MeshBasicMaterial({ color: p.color });
    const mesh = new Mesh(g, m);
    mesh.position.set(...p.pos);
    mesh.rotation.set(...p.rot);
    envScene.add(mesh);
    extras.push([g, m]);
  }

  const pmrem = new PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  roomGeo.dispose();
  roomMat.dispose();
  for (const [g, m] of extras) { g.dispose(); m.dispose(); }
  return {
    texture: envRT.texture,
    dispose() { envRT.dispose(); },
  };
}

export function applyWalnutDeskPbr(three, model, renderer, { cinema = false, onReady } = {}) {
  const woodMesh = model.getObjectByName('wood');
  if (!woodMesh?.isMesh) return { dispose() {} };
  const { MeshStandardMaterial, NoColorSpace, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector2 } = three;
  const loader = new TextureLoader();
  const repeatX = cinema ? 4.4 : 2.8;
  const repeatY = cinema ? 3.2 : 2.2;
  const maxAniso = Math.min(8, renderer.capabilities?.getMaxAnisotropy?.() || 4);
  const loaded = [];
  let disposed = false;

  const configureTex = (tex, isColor) => {
    tex.wrapS = RepeatWrapping;
    tex.wrapT = RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAniso;
    tex.colorSpace = isColor ? SRGBColorSpace : NoColorSpace;
    tex.needsUpdate = true;
    loaded.push(tex);
    return tex;
  };

  const loadTex = (rel, isColor) => new Promise((resolve, reject) => {
    const url = new URL(rel, import.meta.url).href;
    loader.load(url, tex => resolve(configureTex(tex, isColor)), undefined, reject);
  });

  Promise.all([
    loadTex(WALNUT_MAPS.diff, true),
    loadTex(WALNUT_MAPS.nor, false),
    loadTex(WALNUT_MAPS.rough, false),
  ]).then(([diffMap, normalMap, roughnessMap]) => {
    if (disposed) {
      for (const t of loaded) t.dispose();
      return;
    }
    const prevMat = woodMesh.material;
    woodMesh.material = new MeshStandardMaterial({
      map: diffMap,
      normalMap,
      normalScale: new Vector2(0.72, 0.72),
      roughnessMap,
      roughness: 0.78,
      metalness: 0.04,
      color: cinema ? '#d9bfa3' : '#e6ccb0',
      envMapIntensity: 0.85,
    });
    if (Array.isArray(prevMat)) prevMat.forEach(m => m?.dispose?.());
    else prevMat?.dispose?.();
    onReady?.();
  }).catch(() => {
    // Keep built-in desk wood material if offline or blocked.
  });

  return {
    dispose() {
      disposed = true;
      for (const t of loaded) t.dispose();
    },
  };
}

function groundAndScaleProp(three, root, spec, deskTopY) {
  const { Box3, Vector3 } = three;
  root.updateMatrixWorld(true);
  const box = new Box3().setFromObject(root);
  const size = box.getSize(new Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = spec.targetHeight
    ? spec.targetHeight / Math.max(size.y, 0.001)
    : (spec.targetSpan || 1) / maxDim;
  root.scale.setScalar(scale);
  root.rotation.set(spec.rotX || 0, spec.rotY || 0, spec.rotZ || 0);
  root.updateMatrixWorld(true);

  const scaledBox = new Box3().setFromObject(root);
  const center = scaledBox.getCenter(new Vector3());
  root.position.set(
    spec.pos[0] - center.x,
    deskTopY - scaledBox.min.y,
    spec.pos[2] - center.z,
  );
  root.updateMatrixWorld(true);
  return new Box3().setFromObject(root);
}

export function mountPolyhavenDeskProps({ three, scene, model, interactiveMeshes, cinema = false, onUpdated }) {
  const { Box3, Group, Mesh, MeshBasicMaterial, PointLight, SphereGeometry, Vector3 } = three;
  const wood = model.getObjectByName('wood');
  model.updateMatrixWorld(true);
  const deskTopY = wood ? new Box3().setFromObject(wood).max.y : 0;

  const propsGroup = new Group();
  propsGroup.name = 'polyhaven-explorer-props';
  scene.add(propsGroup);

  let disposed = false;
  let lanternLight = null;
  let lanternCore = null;
  const baseLanternIntensity = cinema ? 14 : 18;

  import('./vendor/expedition-gltf.mjs').then(async ({ GLTFLoader }) => {
    if (disposed) return;
    const loader = new GLTFLoader();
    await Promise.all(DESK_GLTF_PROPS.map(async spec => {
      try {
        const gltfUrl = new URL(spec.url, import.meta.url).href;
        const res = await fetch(gltfUrl);
        if (!res.ok) return;
        const jsonText = await res.text();
        if (disposed) return;
        const baseUrl = gltfUrl.slice(0, gltfUrl.lastIndexOf('/') + 1);
        const gltf = await loader.parseAsync(jsonText, baseUrl);
        if (disposed) return;

        const wrap = new Group();
        wrap.name = `desk-prop-${spec.id}`;
        wrap.add(gltf.scene);
        const placedBox = groundAndScaleProp(three, wrap, spec, deskTopY);

        wrap.traverse(obj => {
          if (!obj.isMesh) return;
          obj.castShadow = true;
          obj.receiveShadow = true;
          if (spec.deskTarget) {
            obj.userData.deskTarget = spec.deskTarget;
            interactiveMeshes.push(obj);
          }
        });

        if (spec.hasLampGlow) {
          const center = placedBox.getCenter(new Vector3());
          const flameY = placedBox.min.y + (placedBox.max.y - placedBox.min.y) * 0.44;
          lanternCore = new Mesh(
            new SphereGeometry(0.11, 14, 10),
            new MeshBasicMaterial({ color: '#ffdf9a' }),
          );
          lanternCore.position.set(center.x, flameY, center.z);
          propsGroup.add(lanternCore);

          lanternLight = new PointLight('#ffb957', baseLanternIntensity, 12.5, 1.55);
          lanternLight.position.set(center.x, flameY + 0.14, center.z);
          propsGroup.add(lanternLight);
        }

        propsGroup.add(wrap);
        onUpdated?.();
      } catch {
        // Non-fatal: desk remains fully usable if an optional prop fails to load.
      }
    }));
  }).catch(() => {
    // Loader unavailable; skip optional props cleanly.
  });

  return {
    update(nowSec, reducedMotion) {
      if (!lanternLight || reducedMotion) return;
      const flicker = Math.sin(nowSec * 3.1) * 0.65 + Math.sin(nowSec * 6.7) * 0.35;
      lanternLight.intensity = baseLanternIntensity + flicker;
      if (lanternCore) {
        const s = 0.96 + flicker * 0.04;
        lanternCore.scale.setScalar(s);
      }
    },
    dispose() {
      disposed = true;
    },
  };
}
