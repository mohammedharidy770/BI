import * as THREE from 'three';
import { BotanicalTextureSet } from './botanicalTextures';

/** Create a curved 3D petal/sepal geometry with natural spoon curvature and tapered tip. */
export function createSculptedPetalGeometry(
  width = 0.75,
  length = 1.65,
  cupDepth = 0.24,
  bendBack = 0.35,
  segW = 14,
  segL = 22
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(1, 1, segW, segL);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i); // 0..1 across width
    const v = uv.getY(i); // 0..1 from base (0) to tip (1)
    const xNorm = (u - 0.5) * 2; // -1..1

    // Botanical petal outline: narrow claw at base, broad belly around v=0.62, rounded/pointed tip
    const silhouette =
      Math.pow(Math.sin(Math.pow(v, 0.72) * Math.PI), 0.75) *
      (0.28 + 0.72 * Math.sin(v * Math.PI * 0.85 + 0.15));
    const x = xNorm * width * 0.5 * Math.max(0.08, silhouette);

    // Longitudinal graceful arch outward + upward
    const y = v * length;
    const archZ =
      Math.sin(v * Math.PI * 0.65) * 0.28 -
      Math.pow(v, 2.2) * bendBack;

    // Cross-sectional spoon cupping (concave inner face)
    const cupZ = (1 - xNorm * xNorm) * cupDepth * Math.sin(v * Math.PI);
    // Subtle central midrib crease
    const crease = Math.exp(-xNorm * xNorm * 18) * 0.03 * Math.sin(v * Math.PI);

    pos.setXYZ(i, x, y, archZ + cupZ - crease);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Create a curved botanical leaf geometry with serrated margin undulation. */
export function createLeafGeometry(length = 1.8, width = 0.72): THREE.BufferGeometry {
  const geo = createSculptedPetalGeometry(width, length, 0.08, 0.45, 12, 20);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i);
    const v = uv.getY(i);
    const edgeFactor = Math.abs(u - 0.5) * 2;
    if (edgeFactor > 0.75 && v > 0.15 && v < 0.92) {
      const serration = Math.sin(v * 38) * 0.025 * edgeFactor;
      pos.setX(i, pos.getX(i) + Math.sign(u - 0.5) * serration);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

export interface MeadowEnvironmentRig {
  group: THREE.Group;
  grassMesh: THREE.InstancedMesh;
  grassBaseMatrices: THREE.Matrix4[];
  motes: THREE.Points;
  updateWind: (time: number) => void;
}

export function buildMeadowEnvironment(textures: BotanicalTextureSet): MeadowEnvironmentRig {
  const group = new THREE.Group();

  // Rolling meadow terrain disc
  const groundGeo = new THREE.CircleGeometry(28, 72, 0, Math.PI * 2);
  groundGeo.rotateX(-Math.PI / 2);
  const gPos = groundGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const x = gPos.getX(i);
    const z = gPos.getZ(i);
    const r = Math.hypot(x, z);
    const hill =
      r > 2.2
        ? (Math.sin(x * 0.25) * Math.cos(z * 0.25) * 0.55 +
            Math.sin(r * 0.18) * 0.35) *
          Math.min(1, (r - 2.2) / 5)
        : 0;
    gPos.setY(i, hill - 0.02);
  }
  groundGeo.computeVertexNormals();

  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.meadowGroundAlbedo,
    roughness: 0.92,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  group.add(ground);

  // Soft contact shadow directly under hero plant
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.01;
  group.add(shadowPlane);

  // Instanced grass blades (> 320 blades with color variation)
  const bladeShape = new THREE.PlaneGeometry(0.08, 0.95, 1, 6);
  bladeShape.translate(0, 0.475, 0);
  const bPos = bladeShape.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const y = bPos.getY(i);
    const t = y / 0.95;
    bPos.setX(i, bPos.getX(i) * (1 - t * 0.88));
    bPos.setZ(i, Math.pow(t, 2) * 0.22);
  }
  bladeShape.computeVertexNormals();

  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.68,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const bladeCount = 360;
  const grassMesh = new THREE.InstancedMesh(bladeShape, bladeMat, bladeCount);
  grassMesh.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const grassBaseMatrices: THREE.Matrix4[] = [];

  for (let i = 0; i < bladeCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 1.1 + Math.pow(Math.random(), 0.7) * 14.5;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const r = Math.hypot(x, z);
    const groundY =
      r > 2.2
        ? (Math.sin(x * 0.25) * Math.cos(z * 0.25) * 0.55 +
            Math.sin(r * 0.18) * 0.35) *
          Math.min(1, (r - 2.2) / 5)
        : 0;

    dummy.position.set(x, groundY - 0.04, z);
    dummy.rotation.set(
      (Math.random() - 0.5) * 0.25,
      Math.random() * Math.PI * 2,
      (Math.random() - 0.5) * 0.2
    );
    const s = 0.65 + Math.random() * 1.15;
    dummy.scale.set(s, s * (0.8 + Math.random() * 0.6), s);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(i, dummy.matrix);
    grassBaseMatrices.push(dummy.matrix.clone());

    color.setHSL(0.26 + (Math.random() - 0.5) * 0.05, 0.52 + Math.random() * 0.18, 0.22 + Math.random() * 0.16);
    grassMesh.setColorAt(i, color);
  }
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  grassMesh.computeBoundingSphere();
  group.add(grassMesh);

  // Companion background meadow wildflowers
  const petalGeo = createSculptedPetalGeometry(0.28, 0.55, 0.08, 0.15, 6, 8);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x3b6e34, roughness: 0.75 });
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.55 });
  const flowerColors = [0xe86a82, 0xf2b538, 0xb892e6, 0xf4845f, 0xffffff];

  for (let f = 0; f < 18; f++) {
    const angle = (f / 18) * Math.PI * 2 + Math.random() * 0.3;
    const radius = 3.2 + Math.random() * 9.5;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const h = 1.4 + Math.random() * 1.6;
    const companion = new THREE.Group();
    companion.position.set(x, 0, z);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, h, 8), stemMat);
    stem.position.y = h / 2;
    companion.add(stem);

    const head = new THREE.Group();
    head.position.y = h;
    head.rotation.x = (Math.random() - 0.5) * 0.4;
    const pMat = new THREE.MeshStandardMaterial({
      color: flowerColors[f % flowerColors.length],
      roughness: 0.5,
      side: THREE.DoubleSide,
    });
    for (let p = 0; p < 5; p++) {
      const pm = new THREE.Mesh(petalGeo, pMat);
      pm.rotation.y = (p / 5) * Math.PI * 2;
      pm.rotation.x = Math.PI * 0.38;
      head.add(pm);
    }
    const disc = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), centerMat);
    head.add(disc);
    companion.add(head);
    group.add(companion);
  }

  // Sunlit floating meadow pollen/dust motes
  const moteCount = 160;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 16;
    motePos[i * 3 + 1] = 0.5 + Math.random() * 6.5;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 16;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    size: 0.14,
    map: textures.softParticle,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);

  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _scale = new THREE.Vector3();
  const _euler = new THREE.Euler();
  const _windQ = new THREE.Quaternion();
  const _mat = new THREE.Matrix4();

  return {
    group,
    grassMesh,
    grassBaseMatrices,
    motes,
    updateWind: (time: number) => {
      for (let i = 0; i < bladeCount; i += 2) {
        grassBaseMatrices[i].decompose(_pos, _quat, _scale);
        const sway = Math.sin(time * 1.4 + _pos.x * 0.6 + _pos.z * 0.4) * 0.12;
        _euler.set(sway, 0, sway * 0.5);
        _windQ.setFromEuler(_euler);
        _quat.multiply(_windQ);
        _mat.compose(_pos, _quat, _scale);
        grassMesh.setMatrixAt(i, _mat);
      }
      grassMesh.instanceMatrix.needsUpdate = true;
      motes.rotation.y = time * 0.03;
    },
  };
}

export interface HoneybeeRig {
  group: THREE.Group;
  leftForeWing: THREE.Mesh;
  rightForeWing: THREE.Mesh;
  leftHindWing: THREE.Mesh;
  rightHindWing: THREE.Mesh;
  pollenBaskets: THREE.Group;
  updateWingBeat: (time: number, pollenLoad?: number) => void;
}

export function buildHoneybee(textures: BotanicalTextureSet): HoneybeeRig {
  const group = new THREE.Group();

  const chitinDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1b1510,
    roughness: 0.35,
    metalness: 0.15,
  });
  const thoraxFuzzMat = new THREE.MeshStandardMaterial({
    color: 0x8c5a2b,
    roughness: 0.9,
    metalness: 0.0,
  });
  const amberBandMat = new THREE.MeshStandardMaterial({
    color: 0xe69f24,
    roughness: 0.45,
    metalness: 0.05,
  });
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x120b09,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const wingMat = new THREE.MeshPhysicalMaterial({
    color: 0xeff8ff,
    roughness: 0.15,
    metalness: 0.0,
    transparent: true,
    opacity: 0.48,
    iridescence: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), chitinDarkMat);
  head.position.set(0, 0.02, 0.34);
  head.scale.set(1.0, 0.92, 0.85);
  group.add(head);

  // Compound eyes
  const eyeGeo = new THREE.SphereGeometry(0.075, 12, 10);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.11, 0.04, 0.36);
  leftEye.scale.set(0.65, 1.15, 0.85);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.11;
  group.add(leftEye, rightEye);

  // Segmented Antennae
  for (const side of [-1, 1]) {
    const antCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.05, 0.08, 0.44),
      new THREE.Vector3(side * 0.12, 0.17, 0.54),
      new THREE.Vector3(side * 0.19, 0.14, 0.64),
    ]);
    const ant = new THREE.Mesh(new THREE.TubeGeometry(antCurve, 10, 0.012, 6, false), chitinDarkMat);
    group.add(ant);
  }

  // Thorax
  const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 16), thoraxFuzzMat);
  thorax.position.set(0, 0.03, 0.08);
  thorax.scale.set(0.95, 0.95, 1.15);
  thorax.castShadow = true;
  group.add(thorax);

  // Segmented Abdomen (striped amber & black)
  const abdomenGroup = new THREE.Group();
  abdomenGroup.position.set(0, -0.02, -0.34);
  abdomenGroup.rotation.x = -0.18;
  const bandRadii = [0.21, 0.24, 0.25, 0.22, 0.17, 0.1];
  const bandZ = [0.16, 0.07, -0.02, -0.11, -0.19, -0.26];
  for (let i = 0; i < bandRadii.length; i++) {
    const seg = new THREE.Mesh(
      new THREE.SphereGeometry(bandRadii[i], 16, 12),
      i % 2 === 0 ? amberBandMat : chitinDarkMat
    );
    seg.scale.set(1, 0.94, 0.62);
    seg.position.z = bandZ[i];
    seg.castShadow = true;
    abdomenGroup.add(seg);
  }
  group.add(abdomenGroup);

  // Translucent Wings
  const foreWingShape = new THREE.Shape();
  foreWingShape.moveTo(0, 0);
  foreWingShape.bezierCurveTo(0.25, 0.18, 0.56, 0.2, 0.68, 0.05);
  foreWingShape.bezierCurveTo(0.66, -0.1, 0.35, -0.14, 0, -0.02);
  const foreWingGeo = new THREE.ShapeGeometry(foreWingShape, 14);
  foreWingGeo.rotateX(-Math.PI / 2);

  const hindWingShape = new THREE.Shape();
  hindWingShape.moveTo(0, 0);
  hindWingShape.bezierCurveTo(0.18, 0.12, 0.38, 0.12, 0.45, 0.02);
  hindWingShape.bezierCurveTo(0.42, -0.08, 0.22, -0.1, 0, -0.02);
  const hindWingGeo = new THREE.ShapeGeometry(hindWingShape, 12);
  hindWingGeo.rotateX(-Math.PI / 2);

  const rightForeWing = new THREE.Mesh(foreWingGeo, wingMat);
  rightForeWing.position.set(0.12, 0.18, 0.12);
  rightForeWing.rotation.y = -0.35;

  const leftForeWing = new THREE.Mesh(foreWingGeo, wingMat);
  leftForeWing.scale.x = -1;
  leftForeWing.position.set(-0.12, 0.18, 0.12);
  leftForeWing.rotation.y = 0.35;

  const rightHindWing = new THREE.Mesh(hindWingGeo, wingMat);
  rightHindWing.position.set(0.11, 0.16, 0.01);
  rightHindWing.rotation.y = -0.55;

  const leftHindWing = new THREE.Mesh(hindWingGeo, wingMat);
  leftHindWing.scale.x = -1;
  leftHindWing.position.set(-0.11, 0.16, 0.01);
  leftHindWing.rotation.y = 0.55;

  group.add(rightForeWing, leftForeWing, rightHindWing, leftHindWing);

  // 6 Articulated Legs + Pollen Baskets
  const pollenBaskets = new THREE.Group();
  const pollenMat = new THREE.MeshStandardMaterial({
    map: textures.pollenAlbedo,
    bumpMap: textures.pollenBump,
    bumpScale: 0.02,
    roughness: 0.65,
    color: 0xf7b801,
  });

  for (const side of [-1, 1]) {
    for (let leg = 0; leg < 3; leg++) {
      const zOff = 0.16 - leg * 0.14;
      const legCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.1, -0.08, zOff),
        new THREE.Vector3(side * 0.22, -0.2, zOff - 0.03),
        new THREE.Vector3(side * 0.18, -0.34, zOff - 0.08),
      ]);
      const legMesh = new THREE.Mesh(
        new THREE.TubeGeometry(legCurve, 8, 0.016, 6, false),
        chitinDarkMat
      );
      group.add(legMesh);

      if (leg === 2) {
        // Hind leg pollen basket (corbicula)
        for (let p = 0; p < 5; p++) {
          const grain = new THREE.Mesh(new THREE.IcosahedronGeometry(0.034, 1), pollenMat);
          grain.position.set(
            side * (0.21 + (Math.random() - 0.5) * 0.04),
            -0.22 + (Math.random() - 0.5) * 0.05,
            zOff - 0.04 + (Math.random() - 0.5) * 0.04
          );
          pollenBaskets.add(grain);
        }
      }
    }
  }
  // Dusting of pollen grains on thorax
  for (let p = 0; p < 8; p++) {
    const grain = new THREE.Mesh(new THREE.IcosahedronGeometry(0.022, 1), pollenMat);
    grain.position.set(
      (Math.random() - 0.5) * 0.26,
      0.16 + Math.random() * 0.08,
      0.08 + (Math.random() - 0.5) * 0.2
    );
    pollenBaskets.add(grain);
  }
  group.add(pollenBaskets);

  return {
    group,
    leftForeWing,
    rightForeWing,
    leftHindWing,
    rightHindWing,
    pollenBaskets,
    updateWingBeat: (time: number, pollenLoad = 1) => {
      const beat = Math.sin(time * 52) * 0.52;
      rightForeWing.rotation.z = beat + 0.15;
      leftForeWing.rotation.z = -beat - 0.15;
      rightHindWing.rotation.z = beat * 0.85 + 0.1;
      leftHindWing.rotation.z = -beat * 0.85 - 0.1;
      pollenBaskets.visible = pollenLoad > 0.02;
      pollenBaskets.scale.setScalar(Math.max(0.001, pollenLoad));
    },
  };
}

export interface HeroFlowerRig {
  group: THREE.Group;
  flowerHead: THREE.Group;
  sepals: THREE.Mesh[];
  petals: THREE.Mesh[];
  stamens: THREE.Group[];
  pistilGroup: THREE.Group;
  stigmaMesh: THREE.Group;
  styleMesh: THREE.Mesh;
  ovaryBackShell: THREE.Mesh;
  ovaryFrontShell: THREE.Mesh;
  ovaryFleshMat: THREE.MeshPhysicalMaterial;
  internalOvules: THREE.Group;
  swollenFruitGroup: THREE.Group;
  fruitFrontHalf: THREE.Group;
  sepalMat: THREE.MeshStandardMaterial;
  petalMat: THREE.MeshPhysicalMaterial;
  antherMat: THREE.MeshStandardMaterial;
  pistilMat: THREE.MeshPhysicalMaterial;
  applyState: (opts: {
    cutawayAmount: number; // 0 = closed, 1 = front cutaway open
    whorlHighlight: number; // -1 none, 0 sepals, 1 petals, 2 stamens, 3 pistil
    wiltProgress: number; // 0 = fresh, 1 = wilted/fallen
    fruitProgress: number; // 0 = ovary, 1 = ripe peach/mango cutaway
    fruitCutOpen: number; // 0 = closed fruit, 1 = cutaway fruit revealing seed
  }) => void;
}

export function buildHeroFlower(textures: BotanicalTextureSet, isSoftwareGl: boolean): HeroFlowerRig {
  const group = new THREE.Group();

  // Stem & Leaves
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.08, 1.3, 0.05),
    new THREE.Vector3(0.05, 2.7, -0.04),
    new THREE.Vector3(0, 4.0, 0),
  ]);
  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x3b7a32,
    roughness: 0.72,
    metalness: 0.0,
  });
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 28, 0.12, 12, false), stemMat);
  stem.castShadow = true;
  stem.receiveShadow = true;
  group.add(stem);

  const leafGeo = createLeafGeometry(2.1, 0.95);
  const leafMat = new THREE.MeshStandardMaterial({
    map: textures.leafAlbedo,
    bumpMap: textures.leafBump,
    bumpScale: 0.03,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  const leaf1 = new THREE.Mesh(leafGeo, leafMat);
  leaf1.position.set(-0.04, 1.45, 0.05);
  leaf1.rotation.set(0.35, 0.5, 0.85);
  leaf1.castShadow = true;

  const leaf2 = new THREE.Mesh(leafGeo, leafMat);
  leaf2.position.set(0.04, 2.35, -0.02);
  leaf2.rotation.set(0.3, -2.4, -0.82);
  leaf2.scale.setScalar(0.85);
  leaf2.castShadow = true;
  group.add(leaf1, leaf2);

  // Flower Head rooted at top of stem
  const flowerHead = new THREE.Group();
  flowerHead.position.set(0, 4.0, 0);
  group.add(flowerHead);

  // Receptacle Cup (Lathe)
  const recPts = [
    new THREE.Vector2(0.01, -0.22),
    new THREE.Vector2(0.14, -0.18),
    new THREE.Vector2(0.34, 0.0),
    new THREE.Vector2(0.42, 0.14),
    new THREE.Vector2(0.32, 0.18),
  ];
  const receptacle = new THREE.Mesh(new THREE.LatheGeometry(recPts, 24), stemMat);
  flowerHead.add(receptacle);

  // Whorl 1: 5 Green Sepals
  const sepalGeo = createSculptedPetalGeometry(0.48, 1.35, 0.12, 0.42, 10, 16);
  const sepalMat = new THREE.MeshStandardMaterial({
    map: textures.leafAlbedo,
    bumpMap: textures.leafBump,
    bumpScale: 0.025,
    roughness: 0.58,
    emissive: new THREE.Color(0x000000),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 1,
  });
  const sepals: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + 0.3;
    const holder = new THREE.Group();
    holder.rotation.y = angle;
    const sepal = new THREE.Mesh(sepalGeo, sepalMat);
    sepal.position.set(0, 0.05, 0.32);
    sepal.rotation.x = Math.PI * 0.36;
    sepal.castShadow = true;
    sepal.userData.baseRotX = sepal.rotation.x;
    sepal.userData.basePosY = sepal.position.y;
    sepal.userData.isFront = Math.cos(angle) > 0.15; // facing camera (+Z)
    holder.add(sepal);
    flowerHead.add(holder);
    sepals.push(sepal);
  }

  // Whorl 2: 6 Velvety Petals
  const petalGeo = createSculptedPetalGeometry(1.15, 2.25, 0.28, 0.25, 14, 22);
  const petalMat = new THREE.MeshPhysicalMaterial({
    map: textures.petalAlbedo,
    bumpMap: textures.petalBump,
    bumpScale: 0.015,
    roughness: 0.48,
    sheen: 0.85,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color(0xffb3c6),
    emissive: new THREE.Color(0x000000),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 1,
  });
  const petals: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const holder = new THREE.Group();
    holder.rotation.y = angle;
    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.position.set(0, 0.12, 0.34);
    petal.rotation.x = Math.PI * 0.25 + (i % 2) * 0.06;
    petal.castShadow = true;
    petal.userData.baseRotX = petal.rotation.x;
    petal.userData.basePosY = petal.position.y;
    petal.userData.isFront = Math.cos(angle) > 0.25;
    holder.add(petal);
    flowerHead.add(holder);
    petals.push(petal);
  }

  // Whorl 3: 6 Stamens (filament + bilobed anther with pollen chambers)
  const filamentMat = new THREE.MeshStandardMaterial({
    color: 0xf4e8c1,
    roughness: 0.45,
    transparent: true,
    opacity: 1,
  });
  const antherMat = new THREE.MeshStandardMaterial({
    map: textures.pollenAlbedo,
    bumpMap: textures.pollenBump,
    bumpScale: 0.03,
    color: 0xffc833,
    roughness: 0.55,
    emissive: new THREE.Color(0x000000),
    transparent: true,
    opacity: 1,
  });
  const stamens: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const stGroup = new THREE.Group();
    stGroup.rotation.y = angle;

    const fCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.15, 0.32),
      new THREE.Vector3(0, 0.72, 0.56),
      new THREE.Vector3(0, 1.38, 0.48),
    ]);
    const filament = new THREE.Mesh(new THREE.TubeGeometry(fCurve, 16, 0.03, 8, false), filamentMat);
    filament.castShadow = true;
    stGroup.add(filament);

    // Bi-lobed Anther (4 microsporangia lobes visible!)
    const antherHead = new THREE.Group();
    antherHead.position.set(0, 1.42, 0.48);
    antherHead.rotation.x = 0.25;
    const lobeGeo = new THREE.CapsuleGeometry(0.055, 0.22, 6, 10);
    for (const sx of [-0.05, 0.05]) {
      for (const sz of [-0.035, 0.035]) {
        const lobe = new THREE.Mesh(lobeGeo, antherMat);
        lobe.position.set(sx, 0, sz);
        lobe.rotation.z = Math.PI / 2;
        antherHead.add(lobe);
      }
    }
    stGroup.add(antherHead);

    stGroup.userData.isFront = Math.cos(angle) > 0.2;
    stGroup.userData.baseRotX = 0;
    flowerHead.add(stGroup);
    stamens.push(stGroup);
  }

  // Whorl 4: Central Pistil (Stigma + Style + Cutaway-Capable Swollen Ovary)
  const pistilGroup = new THREE.Group();
  flowerHead.add(pistilGroup);

  const pistilMat = new THREE.MeshPhysicalMaterial({
    color: 0x8ad868,
    roughness: 0.38,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25,
    emissive: new THREE.Color(0x000000),
  });
  const ovaryFleshMat = new THREE.MeshPhysicalMaterial({
    color: 0xa6e37a,
    roughness: 0.42,
    clearcoat: 0.35,
    side: THREE.DoubleSide,
  });

  // Swollen Ovary: Back Shell (PI to 2*PI -> behind Z=0) & Front Cutaway Shell (0 to PI -> front +Z)
  const ovaryPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.32, 0.08),
    new THREE.Vector2(0.42, 0.34),
    new THREE.Vector2(0.36, 0.62),
    new THREE.Vector2(0.14, 0.82),
    new THREE.Vector2(0.08, 0.9),
  ];
  // Back half shell (always visible, hollowed inner wall)
  const ovaryBackGeo = new THREE.LatheGeometry(ovaryPts, 24, Math.PI * 0.5, Math.PI);
  const ovaryBackShell = new THREE.Mesh(ovaryBackGeo, ovaryFleshMat);
  ovaryBackShell.position.y = 0.12;
  ovaryBackShell.castShadow = true;
  pistilGroup.add(ovaryBackShell);

  // Inner cutaway rim/cavity wall for clean anatomical cross-section
  const innerCavity = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 20, 16, Math.PI * 0.5, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xdff5c4, roughness: 0.6, side: THREE.BackSide })
  );
  innerCavity.position.y = 0.48;
  innerCavity.scale.set(1, 1.25, 0.85);
  pistilGroup.add(innerCavity);

  // Front half shell (opens/fades during cutaway)
  const ovaryFrontGeo = new THREE.LatheGeometry(ovaryPts, 24, -Math.PI * 0.5, Math.PI);
  const frontMat = ovaryFleshMat.clone();
  frontMat.transparent = true;
  const ovaryFrontShell = new THREE.Mesh(ovaryFrontGeo, frontMat);
  ovaryFrontShell.position.y = 0.12;
  pistilGroup.add(ovaryFrontShell);

  // Internal Ovules inside Ovary cavity
  const internalOvules = new THREE.Group();
  internalOvules.position.y = 0.46;
  const placentaCol = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.055, 0.48, 12),
    new THREE.MeshStandardMaterial({ color: 0xb7e48b, roughness: 0.5 })
  );
  internalOvules.add(placentaCol);

  const ovuleMat = new THREE.MeshPhysicalMaterial({
    color: 0xf6f7d7,
    roughness: 0.25,
    clearcoat: 0.6,
  });
  for (let i = 0; i < 6; i++) {
    const row = Math.floor(i / 2) - 1;
    const side = i % 2 === 0 ? -1 : 1;
    const ov = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), ovuleMat);
    ov.scale.set(1.25, 0.9, 0.9);
    ov.position.set(side * 0.12, row * 0.15, 0.04);
    internalOvules.add(ov);
  }
  pistilGroup.add(internalOvules);

  // Long Style
  const styleMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.085, 0.95, 16),
    pistilMat
  );
  styleMesh.position.y = 1.42;
  styleMesh.castShadow = true;
  pistilGroup.add(styleMesh);

  // 3-Lobed Sticky Glistening Stigma
  const stigmaMesh = new THREE.Group();
  stigmaMesh.position.y = 1.92;
  const stigmaMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6f279,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
  });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), stigmaMat);
    lobe.scale.set(1.2, 0.72, 0.95);
    lobe.position.set(Math.cos(a) * 0.08, 0.02, Math.sin(a) * 0.08);
    stigmaMesh.add(lobe);
  }
  pistilGroup.add(stigmaMesh);

  // Swollen Ripe Fleshy Fruit (Scene 5 metamorphosis: peach/mango cutaway)
  const swollenFruitGroup = new THREE.Group();
  swollenFruitGroup.position.set(0, 0.62, 0);
  swollenFruitGroup.visible = false;
  flowerHead.add(swollenFruitGroup);

  const skinMat = new THREE.MeshPhysicalMaterial({
    map: textures.peachSkinAlbedo,
    roughness: 0.42,
    sheen: 0.65,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xffe5d9),
  });
  const fleshMat = new THREE.MeshPhysicalMaterial({
    map: textures.peachFleshAlbedo,
    roughness: 0.24,
    clearcoat: 0.75,
    clearcoatRoughness: 0.15,
    side: THREE.DoubleSide,
  });

  // Back half of peach
  const peachBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.88, 28, 22, Math.PI * 0.5, Math.PI),
    skinMat
  );
  peachBack.scale.set(1.0, 1.12, 0.96);
  peachBack.castShadow = true;
  swollenFruitGroup.add(peachBack);

  const peachFleshWall = new THREE.Mesh(
    new THREE.CircleGeometry(0.86, 28),
    fleshMat
  );
  peachFleshWall.scale.set(1.0, 1.12, 1.0);
  peachFleshWall.position.z = 0.005;
  swollenFruitGroup.add(peachFleshWall);

  // Central Developing Seed / Stone Pit inside Cutaway Peach
  const stonePit = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 20, 16),
    new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.78 })
  );
  stonePit.scale.set(0.85, 1.25, 0.7);
  stonePit.position.z = 0.06;
  swollenFruitGroup.add(stonePit);

  const seedKernel = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xf7e7b4, roughness: 0.45 })
  );
  seedKernel.scale.set(0.8, 1.2, 0.75);
  seedKernel.position.z = 0.14;
  swollenFruitGroup.add(seedKernel);

  // Front half of peach (slides/opens cleanly)
  const fruitFrontHalf = new THREE.Group();
  const peachFront = new THREE.Mesh(
    new THREE.SphereGeometry(0.88, 28, 22, -Math.PI * 0.5, Math.PI),
    skinMat
  );
  peachFront.scale.set(1.0, 1.12, 0.96);
  const peachFrontFlesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.86, 28),
    fleshMat
  );
  peachFrontFlesh.rotation.y = Math.PI;
  peachFrontFlesh.scale.set(1.0, 1.12, 1.0);
  fruitFrontHalf.add(peachFront, peachFrontFlesh);
  swollenFruitGroup.add(fruitFrontHalf);

  const _emissiveWarm = new THREE.Color(0x553800);
  const _emissiveLeaf = new THREE.Color(0x1f4d12);
  const _emissiveZero = new THREE.Color(0x000000);
  const _freshPetal = new THREE.Color(0xffffff);
  const _wiltPetal = new THREE.Color(0x6e4b3a);
  const _freshOvary = new THREE.Color(0xa6e37a);
  const _ripeOvary = new THREE.Color(0xe76f51);

  if (isSoftwareGl) {
    petalMat.sheen = 0;
  }

  return {
    group,
    flowerHead,
    sepals,
    petals,
    stamens,
    pistilGroup,
    stigmaMesh,
    styleMesh,
    ovaryBackShell,
    ovaryFrontShell,
    ovaryFleshMat,
    internalOvules,
    swollenFruitGroup,
    fruitFrontHalf,
    sepalMat,
    petalMat,
    antherMat,
    pistilMat,
    applyState: ({ cutawayAmount, whorlHighlight, wiltProgress, fruitProgress, fruitCutOpen }) => {
      // 1. Cutaway reveal on front-facing sepals, petals, stamens, ovary front wall
      sepals.forEach((s) => {
        const baseX = s.userData.baseRotX as number;
        const isFront = s.userData.isFront as boolean;
        const cutPull = isFront ? cutawayAmount * 0.72 : 0;
        s.rotation.x = baseX + cutPull;
        s.position.y = (s.userData.basePosY as number) - cutPull * 0.18;
      });
      sepalMat.opacity = 1 - cutawayAmount * 0.15;

      petals.forEach((p, idx) => {
        const baseX = p.userData.baseRotX as number;
        const isFront = p.userData.isFront as boolean;
        const cutPull = isFront ? cutawayAmount * 0.95 : 0;
        const wiltDrop = wiltProgress * (1.25 + (idx % 3) * 0.22);
        p.rotation.x = baseX + cutPull + wiltDrop;
        p.position.y = (p.userData.basePosY as number) - wiltProgress * 1.45;
        p.scale.setScalar(Math.max(0.001, 1 - wiltProgress * 0.45));
      });
      petalMat.color.copy(_freshPetal).lerp(_wiltPetal, wiltProgress);
      petalMat.opacity = Math.max(0, (1 - cutawayAmount * 0.25) * (1 - wiltProgress * 0.92));
      petalMat.visible = petalMat.opacity > 0.02;

      stamens.forEach((st, idx) => {
        const isFront = st.userData.isFront as boolean;
        const cutScale = isFront ? Math.max(0.05, 1 - cutawayAmount * 0.85) : 1;
        const wiltScale = Math.max(0.001, 1 - wiltProgress * 0.95);
        st.scale.setScalar(cutScale * wiltScale);
        st.rotation.x = wiltProgress * (0.9 + idx * 0.1);
        st.position.y = -wiltProgress * 0.6;
        st.visible = wiltProgress < 0.95;
      });

      // Style & Stigma wilt and drop away during fruit development
      const styleShrink = Math.max(0.001, 1 - wiltProgress);
      styleMesh.scale.set(styleShrink, styleShrink, styleShrink);
      styleMesh.position.y = 1.42 - wiltProgress * 0.55;
      styleMesh.visible = wiltProgress < 0.96;
      stigmaMesh.scale.setScalar(styleShrink);
      stigmaMesh.position.y = 1.92 - wiltProgress * 0.95;
      stigmaMesh.visible = wiltProgress < 0.96;

      // Ovary cutaway shell
      const frontOvaryMat = ovaryFrontShell.material as THREE.MeshPhysicalMaterial;
      frontOvaryMat.opacity = Math.max(0, 1 - cutawayAmount * 0.96);
      ovaryFrontShell.visible = frontOvaryMat.opacity > 0.04 && fruitProgress < 0.35;
      ovaryFrontShell.position.z = cutawayAmount * 0.32;

      // Ovary -> Fruit metamorphosis
      const ovaryScale = 1 + fruitProgress * 1.25;
      ovaryBackShell.scale.setScalar(ovaryScale);
      ovaryFleshMat.color.copy(_freshOvary).lerp(_ripeOvary, fruitProgress);

      if (fruitProgress > 0.35) {
        swollenFruitGroup.visible = true;
        const fS = Math.min(1, (fruitProgress - 0.35) / 0.65);
        swollenFruitGroup.scale.setScalar(0.45 + fS * 0.65);
        ovaryBackShell.visible = fS < 0.85;
        // Open front half cleanly to show peach/mango cutaway & stone pit
        fruitFrontHalf.position.x = -fruitCutOpen * 1.35;
        fruitFrontHalf.position.z = fruitCutOpen * 0.35;
        fruitFrontHalf.rotation.y = -fruitCutOpen * 0.65;
        fruitFrontHalf.visible = fruitCutOpen < 0.92;
      } else {
        swollenFruitGroup.visible = false;
        ovaryBackShell.visible = true;
      }

      // Whorl highlights (purely visual golden/emerald luminous accent, zero text)
      sepalMat.emissive.copy(whorlHighlight === 0 ? _emissiveLeaf : _emissiveZero);
      petalMat.emissive.copy(whorlHighlight === 1 ? _emissiveWarm : _emissiveZero);
      antherMat.emissive.copy(whorlHighlight === 2 ? _emissiveWarm : _emissiveZero);
      pistilMat.emissive.copy(whorlHighlight === 3 ? _emissiveLeaf : _emissiveZero);
      ovaryFleshMat.emissive.copy(whorlHighlight === 3 ? _emissiveLeaf : _emissiveZero);
    },
  };
}

export interface TepalComparisonRig {
  group: THREE.Group;
  tulipGroup: THREE.Group;
  onionGroup: THREE.Group;
  tulipOuterMat: THREE.MeshPhysicalMaterial;
  tulipInnerMat: THREE.MeshPhysicalMaterial;
  onionTepalMat: THREE.MeshStandardMaterial;
  setHighlightPulse: (phase: number) => void;
}

export function buildTepalComparison(textures: BotanicalTextureSet): TepalComparisonRig {
  const group = new THREE.Group();

  // 1. Left: Tulip Flower (6 uniform coral-crimson tepals: 3 outer + 3 inner)
  const tulipGroup = new THREE.Group();
  tulipGroup.position.set(-1.7, 0, 0);
  group.add(tulipGroup);

  const stemMat = new THREE.MeshStandardMaterial({ color: 0x457d3b, roughness: 0.68 });
  const tulipStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.2, 12), stemMat);
  tulipStem.position.y = 1.6;
  tulipStem.castShadow = true;
  tulipGroup.add(tulipStem);

  // Clasping broad tulip leaf
  const tulipLeafGeo = createSculptedPetalGeometry(0.85, 2.4, 0.18, 0.18, 10, 16);
  const tulipLeaf = new THREE.Mesh(
    tulipLeafGeo,
    new THREE.MeshStandardMaterial({ map: textures.leafAlbedo, roughness: 0.55, side: THREE.DoubleSide })
  );
  tulipLeaf.position.set(0.05, 0.4, 0.08);
  tulipLeaf.rotation.set(0.28, -0.4, 0);
  tulipGroup.add(tulipLeaf);

  const tepalGeo = createSculptedPetalGeometry(0.95, 1.85, 0.34, -0.05, 12, 18);
  const tulipOuterMat = new THREE.MeshPhysicalMaterial({
    map: textures.tulipTepalAlbedo,
    roughness: 0.42,
    clearcoat: 0.25,
    side: THREE.DoubleSide,
  });
  const tulipInnerMat = new THREE.MeshPhysicalMaterial({
    map: textures.tulipTepalAlbedo,
    roughness: 0.42,
    clearcoat: 0.25,
    side: THREE.DoubleSide,
  });

  // 3 outer tepals + 3 inner tepals (identical appearance!)
  for (let i = 0; i < 3; i++) {
    const outerAngle = (i / 3) * Math.PI * 2;
    const hOut = new THREE.Group();
    hOut.position.y = 3.2;
    hOut.rotation.y = outerAngle;
    const tOut = new THREE.Mesh(tepalGeo, tulipOuterMat);
    tOut.position.z = 0.22;
    tOut.rotation.x = 0.22;
    hOut.add(tOut);
    tulipGroup.add(hOut);

    const innerAngle = outerAngle + Math.PI / 3;
    const hIn = new THREE.Group();
    hIn.position.y = 3.22;
    hIn.rotation.y = innerAngle;
    const tIn = new THREE.Mesh(tepalGeo, tulipInnerMat);
    tIn.position.z = 0.15;
    tIn.rotation.x = 0.14;
    hIn.add(tIn);
    tulipGroup.add(hIn);
  }

  // Tulip stamens + central pistil
  const tulipPistil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.14, 0.9, 10),
    new THREE.MeshStandardMaterial({ color: 0xaacc44, roughness: 0.45 })
  );
  tulipPistil.position.y = 3.65;
  tulipGroup.add(tulipPistil);

  // 2. Right: Onion Flower (Allium Spherical Umbel of 26 uniform 6-tepal florets)
  const onionGroup = new THREE.Group();
  onionGroup.position.set(1.7, 0, 0);
  group.add(onionGroup);

  const scape = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.3, 14), stemMat);
  scape.position.y = 1.65;
  scape.castShadow = true;
  onionGroup.add(scape);

  const umbelCenter = new THREE.Group();
  umbelCenter.position.y = 3.65;
  onionGroup.add(umbelCenter);

  const onionTepalMat = new THREE.MeshStandardMaterial({
    map: textures.onionTepalAlbedo,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });
  const smallTepalGeo = createSculptedPetalGeometry(0.16, 0.38, 0.04, 0.05, 5, 8);
  const pedicelMat = new THREE.MeshStandardMaterial({ color: 0x6ea65b, roughness: 0.65 });
  const tinyAntherMat = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.5 });

  // Fibonacci sphere distribution for 26 florets
  const floretCount = 26;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < floretCount; i++) {
    const y = 1 - (i / (floretCount - 1)) * 2;
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const dir = new THREE.Vector3(Math.cos(theta) * radiusAtY, y, Math.sin(theta) * radiusAtY).normalize();

    const floret = new THREE.Group();
    floret.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

    const pedicel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.72, 6), pedicelMat);
    pedicel.position.y = 0.36;
    floret.add(pedicel);

    const floretHead = new THREE.Group();
    floretHead.position.y = 0.72;
    for (let t = 0; t < 6; t++) {
      const tp = new THREE.Mesh(smallTepalGeo, onionTepalMat);
      tp.rotation.y = (t / 6) * Math.PI * 2;
      tp.rotation.x = Math.PI * 0.42;
      floretHead.add(tp);
    }
    const centerOvary = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x99cc66, roughness: 0.45 })
    );
    floretHead.add(centerOvary);
    for (let s = 0; s < 6; s++) {
      const sa = (s / 6) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), tinyAntherMat);
      st.position.set(Math.cos(sa) * 0.09, 0.08, Math.sin(sa) * 0.09);
      floretHead.add(st);
    }
    floret.add(floretHead);
    umbelCenter.add(floret);
  }

  return {
    group,
    tulipGroup,
    onionGroup,
    tulipOuterMat,
    tulipInnerMat,
    onionTepalMat,
    setHighlightPulse: (phase: number) => {
      const pulse = (Math.sin(phase) * 0.5 + 0.5) * 0.35;
      tulipOuterMat.emissive.setRGB(pulse * 0.8, pulse * 0.35, pulse * 0.1);
      tulipInnerMat.emissive.setRGB(pulse * 0.8, pulse * 0.35, pulse * 0.1);
      onionTepalMat.emissive.setRGB(pulse * 0.45, pulse * 0.3, pulse * 0.6);
    },
  };
}
