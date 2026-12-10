import * as THREE from 'three';
import { BotanicalTextureSet } from './botanicalTextures';
import { createSculptedPetalGeometry } from './sceneMacroModels';

export interface SeedComparisonRig {
  group: THREE.Group;
  endospermicGroup: THREE.Group;
  nonEndospermicGroup: THREE.Group;
  updateSeeds: (progress: number, time: number) => void;
}

export function buildSeedComparisonRig(textures: BotanicalTextureSet): SeedComparisonRig {
  const group = new THREE.Group();

  // ============================================================================
  // LEFT: ENDOSPERMIC SEEDS (Corn Kernel & Wheat Grain Cutaways)
  // ============================================================================
  const endospermicGroup = new THREE.Group();
  endospermicGroup.position.set(-1.65, 0.1, 0);
  group.add(endospermicGroup);

  // 1. Hero Corn (Maize) Kernel Longitudinal Cutaway
  const cornShape = new THREE.Shape();
  cornShape.moveTo(-0.32, -0.95);
  cornShape.bezierCurveTo(-0.78, -0.55, -0.92, 0.45, -0.68, 0.95);
  cornShape.bezierCurveTo(-0.25, 1.15, 0.25, 1.15, 0.68, 0.95);
  cornShape.bezierCurveTo(0.92, 0.45, 0.78, -0.55, 0.32, -0.95);
  cornShape.quadraticCurveTo(0, -1.12, -0.32, -0.95);

  // Pericarp / Seed Coat Shell (golden-amber outer wall)
  const cornOuterGeo = new THREE.ExtrudeGeometry(cornShape, {
    depth: 0.45,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 4,
    curveSegments: 24,
  });
  cornOuterGeo.translate(0, 0, -0.46);
  const cornCoatMat = new THREE.MeshPhysicalMaterial({
    color: 0xe69f00,
    roughness: 0.35,
    clearcoat: 0.45,
  });
  const cornShell = new THREE.Mesh(cornOuterGeo, cornCoatMat);
  cornShell.castShadow = true;
  endospermicGroup.add(cornShell);

  // Abundant Stored Endosperm (fills ~80% of the cutaway face)
  const endoFaceGeo = new THREE.ShapeGeometry(cornShape, 24);
  const endoFaceMat = new THREE.MeshStandardMaterial({
    map: textures.cornCutawayAlbedo,
    color: 0xfff0b3,
    roughness: 0.55,
  });
  const endoFace = new THREE.Mesh(endoFaceGeo, endoFaceMat);
  endoFace.scale.set(0.91, 0.92, 1);
  endoFace.position.z = 0.075;
  endospermicGroup.add(endoFace);

  // Aleurone golden-orange inner rim highlight
  const aleuroneRing = new THREE.Mesh(
    endoFaceGeo,
    new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.5 })
  );
  aleuroneRing.scale.set(0.95, 0.96, 1);
  aleuroneRing.position.z = 0.072;
  endospermicGroup.add(aleuroneRing);

  // Small Lateral Embryo (Scutellum + Plumule + Radicle nestled at bottom-left!)
  const smallEmbryo = new THREE.Group();
  smallEmbryo.position.set(-0.22, -0.45, 0.1);
  const scutellum = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 16, 14),
    new THREE.MeshStandardMaterial({ color: 0xe9d8a6, roughness: 0.45 })
  );
  scutellum.scale.set(0.75, 1.45, 0.35);
  scutellum.rotation.z = 0.25;
  smallEmbryo.add(scutellum);

  // Embryonic Axis (green-cream plumule & radicle)
  const embryoAxisMat = new THREE.MeshStandardMaterial({
    color: 0x74c69d,
    emissive: 0x1b4332,
    emissiveIntensity: 0.2,
    roughness: 0.4,
  });
  const plumule = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 10), embryoAxisMat);
  plumule.position.set(0.02, 0.12, 0.05);
  plumule.rotation.z = -0.2;
  const radicle = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 10), embryoAxisMat);
  radicle.position.set(-0.04, -0.14, 0.05);
  radicle.rotation.z = Math.PI - 0.18;
  smallEmbryo.add(plumule, radicle);
  endospermicGroup.add(smallEmbryo);

  // 2. Companion Wheat Grain Cutaway (smaller beside corn kernel)
  const wheatGroup = new THREE.Group();
  wheatGroup.position.set(1.05, -0.28, 0.15);
  wheatGroup.scale.setScalar(0.68);
  endospermicGroup.add(wheatGroup);

  const wheatCoat = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 20, 16, 0, Math.PI * 2, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xc88d32, roughness: 0.55 })
  );
  wheatCoat.scale.set(0.68, 1.35, 0.45);
  wheatCoat.position.z = -0.05;
  wheatGroup.add(wheatCoat);

  const wheatEndo = new THREE.Mesh(
    new THREE.CircleGeometry(0.58, 20),
    new THREE.MeshStandardMaterial({ map: textures.cornCutawayAlbedo, color: 0xfefae0, roughness: 0.55 })
  );
  wheatEndo.scale.set(0.65, 1.32, 1);
  wheatEndo.position.z = 0.08;
  wheatGroup.add(wheatEndo);

  const wheatEmbryo = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 10),
    embryoAxisMat
  );
  wheatEmbryo.scale.set(0.85, 1.25, 0.45);
  wheatEmbryo.position.set(-0.1, -0.45, 0.11);
  wheatGroup.add(wheatEmbryo);

  // ============================================================================
  // RIGHT: NON-ENDOSPERMIC SEEDS (Bean & Pea Cutaways — Twin Large Cotyledons)
  // ============================================================================
  const nonEndospermicGroup = new THREE.Group();
  nonEndospermicGroup.position.set(1.65, 0.1, 0);
  group.add(nonEndospermicGroup);

  // 1. Kidney Bean Cutaway (opened to show two plump cotyledons + large curved embryo)
  const beanShape = new THREE.Shape();
  beanShape.moveTo(0.0, 1.05);
  beanShape.bezierCurveTo(0.85, 1.05, 0.95, 0.15, 0.65, -0.55);
  beanShape.bezierCurveTo(0.42, -1.08, -0.35, -1.12, -0.58, -0.62);
  beanShape.bezierCurveTo(-0.72, -0.32, -0.35, -0.08, -0.35, 0.15);
  beanShape.bezierCurveTo(-0.35, 0.42, -0.7, 0.72, -0.48, 0.92);
  beanShape.bezierCurveTo(-0.32, 1.06, -0.15, 1.05, 0.0, 1.05);

  const beanCoatGeo = new THREE.ExtrudeGeometry(beanShape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.05,
    bevelSegments: 4,
    curveSegments: 24,
  });
  beanCoatGeo.translate(0, 0, -0.36);

  const beanTestaMat = new THREE.MeshPhysicalMaterial({
    color: 0x8b2635,
    roughness: 0.28,
    clearcoat: 0.55,
  });
  const cotyledonMat = new THREE.MeshStandardMaterial({
    map: textures.beanCotyledonAlbedo,
    roughness: 0.5,
  });

  // Back Cotyledon Half
  const beanBack = new THREE.Mesh(beanCoatGeo, beanTestaMat);
  beanBack.castShadow = true;
  nonEndospermicGroup.add(beanBack);

  const cotyledonBack = new THREE.Mesh(new THREE.ShapeGeometry(beanShape, 24), cotyledonMat);
  cotyledonBack.scale.set(0.92, 0.93, 1);
  cotyledonBack.position.z = 0.072;
  nonEndospermicGroup.add(cotyledonBack);

  // Second Cotyledon hinged open to the right like an open book!
  const secondCotyledon = new THREE.Group();
  secondCotyledon.position.set(0.65, 0, 0.05);
  secondCotyledon.rotation.y = -0.55;
  const cot2Inner = new THREE.Mesh(new THREE.ShapeGeometry(beanShape, 24), cotyledonMat);
  cot2Inner.scale.set(-0.9, 0.91, 1);
  cot2Inner.position.set(-0.55, 0, 0.03);
  const cot2Outer = new THREE.Mesh(beanCoatGeo, beanTestaMat);
  cot2Outer.scale.set(-0.95, 0.95, 0.5);
  cot2Outer.position.set(-0.55, 0, 0.01);
  secondCotyledon.add(cot2Outer, cot2Inner);
  nonEndospermicGroup.add(secondCotyledon);

  // Large Articulated Dicot Embryo (Curved Radicle + Hypocotyl + Two Folded True Leaves / Plumule)
  const largeEmbryo = new THREE.Group();
  largeEmbryo.position.set(-0.32, 0.12, 0.12);
  const radCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, -0.55, 0),
    new THREE.Vector3(-0.18, -0.22, 0.02),
    new THREE.Vector3(-0.04, 0.12, 0.02),
    new THREE.Vector3(0.14, 0.35, 0.03),
  ]);
  const radMesh = new THREE.Mesh(
    new THREE.TubeGeometry(radCurve, 20, 0.075, 10, false),
    embryoAxisMat
  );
  largeEmbryo.add(radMesh);

  // Miniature folded primary leaves (plumule)
  const miniLeafGeo = createSculptedPetalGeometry(0.18, 0.34, 0.04, 0.05, 6, 8);
  const miniLeafMat = new THREE.MeshStandardMaterial({
    color: 0x52b788,
    roughness: 0.42,
    side: THREE.DoubleSide,
  });
  const pLeaf1 = new THREE.Mesh(miniLeafGeo, miniLeafMat);
  pLeaf1.position.set(0.12, 0.32, 0.03);
  pLeaf1.rotation.set(0.1, 0.3, -0.45);
  const pLeaf2 = pLeaf1.clone();
  pLeaf2.rotation.z = -0.15;
  pLeaf2.scale.setScalar(0.85);
  largeEmbryo.add(pLeaf1, pLeaf2);
  nonEndospermicGroup.add(largeEmbryo);

  // 2. Companion Open Pea Pod & Seed at lower right
  const peaPodGroup = new THREE.Group();
  peaPodGroup.position.set(-0.95, -0.78, 0.45);
  peaPodGroup.rotation.z = -0.22;
  peaPodGroup.scale.setScalar(0.75);
  nonEndospermicGroup.add(peaPodGroup);

  const podShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.2, 1.85, 16, 1, false, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x55a630, roughness: 0.45, side: THREE.DoubleSide })
  );
  podShell.rotation.z = Math.PI / 2;
  podShell.rotation.x = Math.PI * 0.35;
  peaPodGroup.add(podShell);

  const peaMat = new THREE.MeshPhysicalMaterial({
    color: 0xaacc00,
    roughness: 0.3,
    clearcoat: 0.4,
  });
  for (let p = 0; p < 4; p++) {
    const pea = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), peaMat);
    pea.position.set(-0.55 + p * 0.37, 0.05, 0.04);
    peaPodGroup.add(pea);
  }

  return {
    group,
    endospermicGroup,
    nonEndospermicGroup,
    updateSeeds: (progress: number, time: number) => {
      const openCot = THREE.MathUtils.smoothstep(progress, 0.2, 0.65);
      secondCotyledon.rotation.y = -0.15 - openCot * 0.65;
      endospermicGroup.rotation.y = Math.sin(time * 0.6) * 0.12;
      nonEndospermicGroup.rotation.y = -Math.sin(time * 0.6) * 0.1;
    },
  };
}

// ============================================================================
// PARTHENOCARPIC FRUIT DEVELOPMENT (Banana & Pineapple — Seedless Fruits)
// ============================================================================
export interface ParthenocarpyRig {
  group: THREE.Group;
  updateParthenocarpy: (progress: number, time: number) => void;
}

export function buildParthenocarpyRig(textures: BotanicalTextureSet): ParthenocarpyRig {
  const group = new THREE.Group();

  // 1. Left: Unfertilized Ovary Swelling Directly Without Seeds
  const ovaryStage = new THREE.Group();
  ovaryStage.position.set(-2.2, 0, 0);
  group.add(ovaryStage);

  const parthenoOvaryMat = new THREE.MeshPhysicalMaterial({
    color: 0x99d98c,
    roughness: 0.38,
    clearcoat: 0.35,
    side: THREE.DoubleSide,
  });
  const pOvaryShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 24, 18, Math.PI * 0.5, Math.PI),
    parthenoOvaryMat
  );
  pOvaryShell.scale.set(0.85, 1.35, 0.9);
  ovaryStage.add(pOvaryShell);

  const pOvaryFlesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 24),
    new THREE.MeshStandardMaterial({ color: 0xe9f5db, roughness: 0.55 })
  );
  pOvaryFlesh.scale.set(0.85, 1.35, 1);
  ovaryStage.add(pOvaryFlesh);

  // Tiny vestigial unfertilized ovule specks (shrinking!)
  const vestigialSpecks: THREE.Mesh[] = [];
  const speckMat = new THREE.MeshStandardMaterial({ color: 0x7f5539, roughness: 0.8 });
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), speckMat);
    sp.position.set((i % 2 === 0 ? -1 : 1) * 0.14, (Math.floor(i / 2) - 1) * 0.24, 0.04);
    ovaryStage.add(sp);
    vestigialSpecks.push(sp);
  }

  // 2. Center: Banana Cutaway (Seedless Creamy Flesh with Vestigial Specks)
  const bananaGroup = new THREE.Group();
  bananaGroup.position.set(0.0, 0.05, 0.1);
  group.add(bananaGroup);

  const bananaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.35, -1.15, 0),
    new THREE.Vector3(-0.08, -0.45, 0),
    new THREE.Vector3(0.05, 0.35, 0),
    new THREE.Vector3(-0.18, 1.15, 0),
  ]);
  const bananaPeelMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4d03f,
    roughness: 0.36,
    clearcoat: 0.25,
    side: THREE.DoubleSide,
  });
  // Half-cylinder cutaway along banana curve (create full tube + flat cutaway core plane)
  const bananaBody = new THREE.Mesh(
    new THREE.TubeGeometry(bananaCurve, 32, 0.32, 16, false),
    bananaPeelMat
  );
  bananaBody.scale.set(1, 1, 0.55);
  bananaBody.position.z = -0.1;
  bananaBody.castShadow = true;
  bananaGroup.add(bananaBody);

  // Exposed creamy seedless banana flesh slice in front
  const bananaSliceGeo = new THREE.TubeGeometry(bananaCurve, 32, 0.27, 16, false);
  const bananaFleshMat = new THREE.MeshStandardMaterial({
    map: textures.bananaFleshAlbedo,
    roughness: 0.45,
  });
  const bananaFlesh = new THREE.Mesh(bananaSliceGeo, bananaFleshMat);
  bananaFlesh.scale.set(0.96, 0.98, 0.32);
  bananaFlesh.position.z = 0.06;
  bananaGroup.add(bananaFlesh);

  // Banana pedicel tip
  const bananaTip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.09, 0.24, 8),
    new THREE.MeshStandardMaterial({ color: 0x7a6a2a, roughness: 0.7 })
  );
  bananaTip.position.set(-0.22, 1.24, 0);
  bananaTip.rotation.z = 0.35;
  bananaGroup.add(bananaTip);

  // 3. Right: Pineapple Cutaway (Diamond Skin + Crown Leaves + Golden Seedless Flesh)
  const pineappleGroup = new THREE.Group();
  pineappleGroup.position.set(2.15, -0.1, 0);
  group.add(pineappleGroup);

  // Back half of Pineapple body
  const pineSkinMat = new THREE.MeshStandardMaterial({
    map: textures.pineappleSkinAlbedo,
    bumpMap: textures.pineappleSkinBump,
    bumpScale: 0.06,
    roughness: 0.52,
  });
  const pineBodyBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 28, 22, Math.PI * 0.5, Math.PI),
    pineSkinMat
  );
  pineBodyBack.scale.set(0.88, 1.32, 0.88);
  pineBodyBack.castShadow = true;
  pineappleGroup.add(pineBodyBack);

  // Exposed juicy golden seedless pineapple flesh cutaway
  const pineFlesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.72, 28),
    new THREE.MeshPhysicalMaterial({
      map: textures.pineappleFleshAlbedo,
      roughness: 0.22,
      clearcoat: 0.7,
    })
  );
  pineFlesh.scale.set(0.84, 1.28, 1);
  pineFlesh.position.z = 0.01;
  pineappleGroup.add(pineFlesh);

  // Central fibrous core (paler gold, zero seeds!)
  const pineCore = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.11, 1.35, 6, 10),
    new THREE.MeshStandardMaterial({ color: 0xfbe588, roughness: 0.42 })
  );
  pineCore.position.z = 0.03;
  pineappleGroup.add(pineCore);

  // Front half that opens cleanly to reveal seedless interior
  const pineFrontHalf = new THREE.Group();
  const pineBodyFront = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 28, 22, -Math.PI * 0.5, Math.PI),
    pineSkinMat
  );
  pineBodyFront.scale.set(0.88, 1.32, 0.88);
  pineFrontHalf.add(pineBodyFront);
  pineappleGroup.add(pineFrontHalf);

  // Spiky Crown Rosette of Leaves
  const crownGeo = createSculptedPetalGeometry(0.24, 0.95, 0.08, 0.2, 6, 10);
  const crownMat = new THREE.MeshStandardMaterial({
    map: textures.leafAlbedo,
    color: 0x3b873e,
    roughness: 0.52,
    side: THREE.DoubleSide,
  });
  const crownGroup = new THREE.Group();
  crownGroup.position.y = 0.95;
  for (let i = 0; i < 14; i++) {
    const tier = i < 7 ? 0 : 1;
    const angle = (i / 7) * Math.PI * 2 + tier * 0.4;
    const leaf = new THREE.Mesh(crownGeo, crownMat);
    leaf.rotation.y = angle;
    leaf.rotation.x = tier === 0 ? 0.55 : 0.25;
    leaf.scale.setScalar(tier === 0 ? 0.95 : 0.72);
    crownGroup.add(leaf);
  }
  pineappleGroup.add(crownGroup);

  const _greenOvary = new THREE.Color(0x99d98c);
  const _goldFruit = new THREE.Color(0xf4c430);

  return {
    group,
    updateParthenocarpy: (progress: number, time: number) => {
      // 0..0.45: Ovary swells directly without fertilization while ovules shrink to tiny specks
      const swellP = THREE.MathUtils.smoothstep(progress, 0.05, 0.55);
      ovaryStage.scale.setScalar(0.65 + swellP * 0.55);
      parthenoOvaryMat.color.copy(_greenOvary).lerp(_goldFruit, swellP);
      vestigialSpecks.forEach((sp) => {
        sp.scale.setScalar(Math.max(0.25, 1 - swellP * 0.75));
      });

      // 0.35..0.85: Pineapple front half glides open to expose seedless flesh
      const openPine = THREE.MathUtils.smoothstep(progress, 0.35, 0.75);
      pineFrontHalf.position.x = openPine * 1.15;
      pineFrontHalf.rotation.y = openPine * 0.75;
      pineFrontHalf.visible = openPine < 0.88;

      bananaGroup.rotation.y = Math.sin(time * 0.7) * 0.14;
      pineappleGroup.rotation.y = -0.15 + Math.cos(time * 0.5) * 0.08;
    },
  };
}

// ============================================================================
// FINAL SHOT: FULLY DEVELOPED FRUIT OPENING TO REVEAL MATURE SEEDS
// ============================================================================
export interface FinalFruitRevealRig {
  group: THREE.Group;
  updateFinalFruit: (openProgress: number, time: number) => void;
}

export function buildFinalFruitRevealRig(textures: BotanicalTextureSet): FinalFruitRevealRig {
  const group = new THREE.Group();

  // Lush Botanical Pod / Fleshy Capsule Opening to Reveal Gleaming Mature Seeds
  const valveMat = new THREE.MeshPhysicalMaterial({
    map: textures.peachSkinAlbedo,
    roughness: 0.38,
    clearcoat: 0.35,
    side: THREE.DoubleSide,
  });
  const innerMat = new THREE.MeshPhysicalMaterial({
    map: textures.peachFleshAlbedo,
    roughness: 0.25,
    clearcoat: 0.65,
    side: THREE.DoubleSide,
  });

  const leftValve = new THREE.Group();
  const rightValve = new THREE.Group();
  leftValve.position.set(0, -0.8, 0);
  rightValve.position.set(0, -0.8, 0);
  group.add(leftValve, rightValve);

  const buildHalfFruit = (isLeft: boolean) => {
    const holder = new THREE.Group();
    const outer = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 28, 22, isLeft ? Math.PI * 0.5 : -Math.PI * 0.5, Math.PI),
      valveMat
    );
    outer.scale.set(0.95, 1.25, 0.95);
    outer.position.y = 0.85;
    outer.castShadow = true;

    const cutFace = new THREE.Mesh(new THREE.CircleGeometry(0.92, 28), innerMat);
    cutFace.scale.set(0.95, 1.25, 1);
    cutFace.position.y = 0.85;
    cutFace.rotation.y = isLeft ? 0 : Math.PI;
    holder.add(outer, cutFace);
    return holder;
  };

  leftValve.add(buildHalfFruit(true));
  rightValve.add(buildHalfFruit(false));

  // Cluster of Gleaming Mature Seeds Nestled Inside
  const seedGroup = new THREE.Group();
  seedGroup.position.set(0, 0.05, 0.05);
  group.add(seedGroup);

  const matureSeedMat = new THREE.MeshPhysicalMaterial({
    color: 0xa44a3f,
    roughness: 0.22,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  const seedPositions: [number, number, number][] = [
    [0, 0.32, 0.08],
    [-0.18, 0.0, 0.14],
    [0.18, -0.02, 0.14],
    [0, -0.32, 0.08],
  ];
  seedPositions.forEach(([sx, sy, sz], idx) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), matureSeedMat);
    s.scale.set(0.82, 1.25, 0.78);
    s.position.set(sx, sy, sz);
    s.rotation.z = (idx - 1.5) * 0.18;
    seedGroup.add(s);
  });

  // Calyx sepals at base of fruit
  const sepalGeo = createSculptedPetalGeometry(0.32, 0.65, 0.08, 0.35, 6, 8);
  const sepalMat = new THREE.MeshStandardMaterial({
    map: textures.leafAlbedo,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 5; i++) {
    const sp = new THREE.Mesh(sepalGeo, sepalMat);
    sp.position.y = -0.95;
    sp.rotation.y = (i / 5) * Math.PI * 2;
    sp.rotation.x = Math.PI * 0.62;
    group.add(sp);
  }

  return {
    group,
    updateFinalFruit: (openProgress: number, time: number) => {
      const openAngle = THREE.MathUtils.smoothstep(openProgress, 0.05, 0.85) * 0.62;
      leftValve.rotation.z = openAngle;
      rightValve.rotation.z = -openAngle;
      leftValve.rotation.y = -openAngle * 0.35;
      rightValve.rotation.y = openAngle * 0.35;
      seedGroup.scale.setScalar(0.75 + openProgress * 0.35);
      group.rotation.y = Math.sin(time * 0.45) * 0.18;
    },
  };
}
