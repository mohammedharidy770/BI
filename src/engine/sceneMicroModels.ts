import * as THREE from 'three';
import { BotanicalTextureSet } from './botanicalTextures';

/** Helper: create a smooth translucent biological cell with membrane + glowing nucleus. */
function createBioCell(
  radius: number,
  membraneColor: number,
  nucleusColor: number,
  textures: BotanicalTextureSet,
  isSoftwareGl: boolean,
  nucleusRadiusRatio = 0.36
): { group: THREE.Group; membrane: THREE.Mesh; nucleus: THREE.Mesh } {
  const group = new THREE.Group();
  const memMat = new THREE.MeshPhysicalMaterial({
    color: membraneColor,
    map: textures.cellMembraneAlbedo,
    bumpMap: textures.cellMembraneBump,
    bumpScale: 0.015,
    roughness: 0.25,
    clearcoat: 0.7,
    transparent: true,
    opacity: isSoftwareGl ? 0.52 : 0.45,
    depthWrite: false,
  });
  const membrane = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 18), memMat);
  membrane.renderOrder = 2;
  group.add(membrane);

  const nucMat = new THREE.MeshPhysicalMaterial({
    color: nucleusColor,
    emissive: nucleusColor,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    clearcoat: 0.5,
  });
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(radius * nucleusRadiusRatio, 18, 14),
    nucMat
  );
  nucleus.renderOrder = 1;
  group.add(nucleus);

  return { group, membrane, nucleus };
}

/** Create a sculpted spiny/reticulate pollen grain shell. */
function createPollenExineGeometry(radius = 0.55): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, 3);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = v.clone().normalize();
    // Create 3 smooth germ pores (colpi) + micro-echinate spines
    const pore1 = Math.max(0, 1 - Math.abs(n.x - 0.92) * 5.5);
    const pore2 = Math.max(0, 1 - Math.abs(n.x + 0.46) * 5.5 - Math.abs(n.z - 0.8) * 3);
    const pore3 = Math.max(0, 1 - Math.abs(n.x + 0.46) * 5.5 - Math.abs(n.z + 0.8) * 3);
    const poreIndent = Math.max(pore1, pore2, pore3) * 0.09;
    const spike =
      Math.pow(Math.abs(Math.sin(n.x * 16) * Math.sin(n.y * 16) * Math.sin(n.z * 16)), 1.5) *
      0.065;
    v.copy(n).multiplyScalar(radius + spike - poreIndent);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

// ============================================================================
// SCENE 2: ANTHER & POLLEN GRAIN FORMATION
// ============================================================================
export interface AntherPollenRig {
  group: THREE.Group;
  antherCrossSection: THREE.Group;
  meiosisChamberGroup: THREE.Group;
  pollenMitosisGroup: THREE.Group;
  releasedPollen: THREE.InstancedMesh;
  updateScene2: (progress: number, time: number) => void;
}

export function buildAntherPollenScene(
  textures: BotanicalTextureSet,
  isSoftwareGl: boolean
): AntherPollenRig {
  const group = new THREE.Group();

  // 1. Cutaway 4-Chambered Anther (Butterfly Cross-Section)
  const antherCrossSection = new THREE.Group();
  group.add(antherCrossSection);

  const antherShape = new THREE.Shape();
  // Four-lobed butterfly silhouette
  antherShape.moveTo(0, 0.42);
  antherShape.bezierCurveTo(0.45, 1.15, 1.55, 1.18, 1.65, 0.42);
  antherShape.bezierCurveTo(1.72, 0.08, 1.45, 0.04, 1.38, 0.0);
  antherShape.bezierCurveTo(1.45, -0.04, 1.72, -0.08, 1.65, -0.42);
  antherShape.bezierCurveTo(1.55, -1.18, 0.45, -1.15, 0, -0.42);
  antherShape.bezierCurveTo(-0.45, -1.15, -1.55, -1.18, -1.65, -0.42);
  antherShape.bezierCurveTo(-1.72, -0.08, -1.45, -0.04, -1.38, 0.0);
  antherShape.bezierCurveTo(-1.45, 0.04, -1.72, 0.08, -1.65, 0.42);
  antherShape.bezierCurveTo(-1.55, 1.18, -0.45, 1.15, 0, 0.42);

  // 4 Pollen Sac Holes (Microsporangia)
  const chamberPositions: [number, number][] = [
    [0.92, 0.52],
    [0.92, -0.52],
    [-0.92, 0.52],
    [-0.92, -0.52],
  ];
  for (const [cx, cy] of chamberPositions) {
    const hole = new THREE.Path();
    hole.absarc(cx, cy, 0.42, 0, Math.PI * 2, true);
    antherShape.holes.push(hole);
  }

  const antherWallGeo = new THREE.ExtrudeGeometry(antherShape, {
    depth: 1.8,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 4,
    curveSegments: 24,
  });
  antherWallGeo.translate(0, 0, -1.8);

  const antherWallMat = new THREE.MeshPhysicalMaterial({
    map: textures.pollenAlbedo,
    color: 0xe6b43c,
    roughness: 0.48,
    clearcoat: 0.2,
    side: THREE.DoubleSide,
  });
  const antherWallMesh = new THREE.Mesh(antherWallGeo, antherWallMat);
  antherWallMesh.castShadow = true;
  antherWallMesh.receiveShadow = true;
  antherCrossSection.add(antherWallMesh);

  // Central vascular bundle in connective
  const vascular = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 1.9, 14),
    new THREE.MeshStandardMaterial({ color: 0x6ba34d, roughness: 0.55 })
  );
  vascular.rotation.x = Math.PI / 2;
  vascular.position.z = -0.9;
  antherCrossSection.add(vascular);

  // Tapetum lining rings + ambient microspores inside the 4 pollen chambers
  const tapetumMat = new THREE.MeshStandardMaterial({
    color: 0xf4cf6b,
    emissive: 0x3b2600,
    roughness: 0.45,
  });
  const chamberGrainGeo = new THREE.IcosahedronGeometry(0.08, 1);
  const chamberGrainMat = new THREE.MeshStandardMaterial({
    map: textures.pollenAlbedo,
    color: 0xffc824,
    roughness: 0.5,
  });

  const leftWallFlap = new THREE.Group();
  const rightWallFlap = new THREE.Group();
  antherCrossSection.add(leftWallFlap, rightWallFlap);

  for (let c = 0; c < 4; c++) {
    const [cx, cy] = chamberPositions[c];
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 10, 28), tapetumMat);
    ring.position.set(cx, cy, 0.02);
    antherCrossSection.add(ring);

    // Populate background chambers (skip front-top-right c===0 which hosts the hero meiosis demo)
    if (c !== 0) {
      for (let g = 0; g < 10; g++) {
        const a = (g / 10) * Math.PI * 2;
        const r = 0.1 + (g % 3) * 0.09;
        const grain = new THREE.Mesh(chamberGrainGeo, chamberGrainMat);
        grain.position.set(cx + Math.cos(a) * r, cy + Math.sin(a) * r, -0.15 - (g % 4) * 0.25);
        antherCrossSection.add(grain);
      }
    }
  }

  // Dehiscence outer flaps on left and right sides that peel open at end of Scene 2
  const flapGeo = new THREE.CylinderGeometry(0.28, 0.28, 1.7, 12, 1, true, -0.7, 1.4);
  flapGeo.rotateX(Math.PI / 2);
  const rightFlapMesh = new THREE.Mesh(flapGeo, antherWallMat);
  rightFlapMesh.position.set(1.52, 0, -0.9);
  rightFlapMesh.rotation.z = Math.PI / 2;
  rightWallFlap.add(rightFlapMesh);

  const leftFlapMesh = new THREE.Mesh(flapGeo, antherWallMat);
  leftFlapMesh.position.set(-1.52, 0, -0.9);
  leftFlapMesh.rotation.z = -Math.PI / 2;
  leftWallFlap.add(leftFlapMesh);

  // 2. Meiosis Demo inside Focal Chamber (0.92, 0.52, 0.0)
  const meiosisChamberGroup = new THREE.Group();
  meiosisChamberGroup.position.set(0.92, 0.52, 0.05);
  group.add(meiosisChamberGroup);

  const motherCell = createBioCell(0.28, 0x8ae6c0, 0xf7b801, textures, isSoftwareGl, 0.4);
  meiosisChamberGroup.add(motherCell.group);

  // Chromosomes inside mother cell (visible condensing before Meiosis I)
  const chromoGroup = new THREE.Group();
  const chromoMat = new THREE.MeshStandardMaterial({
    color: 0xff595e,
    emissive: 0x440008,
    roughness: 0.35,
  });
  for (let i = 0; i < 4; i++) {
    const ch = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.06, 4, 6), chromoMat);
    ch.position.set((i - 1.5) * 0.03, (i % 2 === 0 ? 1 : -1) * 0.02, 0);
    ch.rotation.z = i * 0.5;
    chromoGroup.add(ch);
  }
  motherCell.group.add(chromoGroup);

  // Dyad (2 cells after Meiosis I)
  const dyadCells = [
    createBioCell(0.2, 0x8ae6c0, 0xf7b801, textures, isSoftwareGl, 0.38),
    createBioCell(0.2, 0x8ae6c0, 0xf7b801, textures, isSoftwareGl, 0.38),
  ];
  dyadCells.forEach((c) => meiosisChamberGroup.add(c.group));

  // Tetrad (4 haploid microspores after Meiosis II)
  const tetradOffsets: [number, number, number][] = [
    [-0.14, 0.14, 0.04],
    [0.14, 0.14, -0.04],
    [-0.14, -0.14, -0.04],
    [0.14, -0.14, 0.04],
  ];
  const tetradCells = tetradOffsets.map(() =>
    createBioCell(0.14, 0x9ef0cc, 0xffca3a, textures, isSoftwareGl, 0.38)
  );
  tetradCells.forEach((c) => meiosisChamberGroup.add(c.group));

  // 3. Maturing Pollen Grain (Mitosis -> Tube Nucleus + Generative Nucleus + Thick Exine Wall)
  const pollenMitosisGroup = new THREE.Group();
  pollenMitosisGroup.position.set(0.92, 0.52, 0.45);
  group.add(pollenMitosisGroup);

  const innerIntine = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 26, 20),
    new THREE.MeshPhysicalMaterial({
      color: 0xdff7ea,
      map: textures.cellMembraneAlbedo,
      roughness: 0.25,
      transparent: true,
      opacity: isSoftwareGl ? 0.55 : 0.42,
      depthWrite: false,
    })
  );
  innerIntine.renderOrder = 2;
  pollenMitosisGroup.add(innerIntine);

  // Tube Nucleus (larger, luminous cyan-teal)
  const tubeNucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.135, 20, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0x38d9a9,
      emissive: 0x0ca678,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      clearcoat: 0.6,
    })
  );
  pollenMitosisGroup.add(tubeNucleus);

  // Generative Cell / Nucleus (smaller, lens-shaped, luminous amber-gold)
  const generativeCell = new THREE.Group();
  const genMembrane = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 18, 14),
    new THREE.MeshPhysicalMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    })
  );
  genMembrane.scale.set(1.45, 0.8, 0.85);
  const genNucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 16, 12),
    new THREE.MeshPhysicalMaterial({
      color: 0xff9f1c,
      emissive: 0xe67700,
      emissiveIntensity: 0.65,
      roughness: 0.22,
    })
  );
  genNucleus.scale.set(1.3, 0.85, 0.85);
  generativeCell.add(genMembrane, genNucleus);
  pollenMitosisGroup.add(generativeCell);

  // Thick Sculpted Protective Exine Outer Wall (cutaway front hemisphere or progressive growth)
  const exineGeo = createPollenExineGeometry(0.55);
  const exineMat = new THREE.MeshStandardMaterial({
    map: textures.pollenAlbedo,
    bumpMap: textures.pollenBump,
    bumpScale: 0.045,
    color: 0xf2b705,
    roughness: 0.45,
    metalness: 0.05,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
  });
  const exineShell = new THREE.Mesh(exineGeo, exineMat);
  exineShell.renderOrder = 3;
  pollenMitosisGroup.add(exineShell);

  // 4. Released Airborne Pollen Grains (InstancedMesh of 64 grains)
  const releaseCount = 64;
  const releasedGeo = createPollenExineGeometry(0.085);
  const releasedMat = new THREE.MeshStandardMaterial({
    map: textures.pollenAlbedo,
    color: 0xffcb2b,
    roughness: 0.45,
  });
  const releasedPollen = new THREE.InstancedMesh(releasedGeo, releasedMat, releaseCount);
  releasedPollen.frustumCulled = false;

  const grainSeeds = Array.from({ length: releaseCount }, (_, i) => ({
    originX: i % 2 === 0 ? 1.45 : -1.45,
    originY: (i % 4 < 2 ? 0.5 : -0.5) + (Math.random() - 0.5) * 0.25,
    originZ: -0.2 - Math.random() * 0.6,
    vx: (i % 2 === 0 ? 1 : -1) * (0.8 + Math.random() * 1.9),
    vy: (Math.random() - 0.35) * 1.8,
    vz: 0.6 + Math.random() * 1.8,
    rotSpeed: (Math.random() - 0.5) * 3,
    scale: 0.75 + Math.random() * 0.65,
  }));
  group.add(releasedPollen);

  const _dummy = new THREE.Object3D();

  return {
    group,
    antherCrossSection,
    meiosisChamberGroup,
    pollenMitosisGroup,
    releasedPollen,
    updateScene2: (progress: number, time: number) => {
      // progress 0..1 across Scene 2 (24s..44s)
      // 0.00 - 0.18: Enter anther, show 4 chambers + mother cell
      // 0.18 - 0.32: Meiosis I -> 2 cells (dyad)
      // 0.32 - 0.46: Meiosis II -> 4 haploid cells (tetrad)
      // 0.46 - 0.72: Single grain Mitosis -> tube nucleus + generative nucleus + thick exine
      // 0.72 - 1.00: Dehiscence opens & releases pollen into air toward bee

      const pMeiosis1 = THREE.MathUtils.smoothstep(progress, 0.18, 0.3);
      const pMeiosis2 = THREE.MathUtils.smoothstep(progress, 0.32, 0.45);
      const pMitosisZoom = THREE.MathUtils.smoothstep(progress, 0.46, 0.58);
      const pNuclearSplit = THREE.MathUtils.smoothstep(progress, 0.54, 0.68);
      const pExineGrow = THREE.MathUtils.smoothstep(progress, 0.62, 0.78);
      const pRelease = THREE.MathUtils.smoothstep(progress, 0.76, 1.0);

      // Mother cell visible before Meiosis I completes
      motherCell.group.visible = pMeiosis1 < 0.95 && pMitosisZoom < 0.3;
      const mScale = 1 - pMeiosis1 * 0.45;
      motherCell.group.scale.set(mScale * (1 + pMeiosis1 * 0.35), mScale, mScale);
      chromoGroup.rotation.z = time * 1.2;

      // Dyad (2 cells)
      const showDyad = pMeiosis1 > 0.05 && pMeiosis2 < 0.95 && pMitosisZoom < 0.3;
      dyadCells.forEach((c, idx) => {
        c.group.visible = showDyad;
        const sep = pMeiosis1 * 0.16;
        c.group.position.set(idx === 0 ? -sep : sep, 0, 0);
        c.group.scale.setScalar(
          Math.max(0.001, THREE.MathUtils.clamp(pMeiosis1 * 1.3, 0, 1) * (1 - pMeiosis2 * 0.5))
        );
      });

      // Tetrad (4 haploid cells)
      const showTetrad = pMeiosis2 > 0.05 && pMitosisZoom < 0.85;
      tetradCells.forEach((c, idx) => {
        c.group.visible = showTetrad;
        const [ox, oy, oz] = tetradOffsets[idx];
        const spread = 0.65 + pMeiosis2 * 0.55;
        c.group.position.set(ox * spread, oy * spread, oz * spread);
        c.group.scale.setScalar(Math.max(0.001, pMeiosis2 * (1 - pMitosisZoom * 0.9)));
      });

      // Maturing Pollen Grain (Mitosis -> 2 nuclei + thick exine wall)
      pollenMitosisGroup.visible = pMitosisZoom > 0.05 && pRelease < 0.85;
      const pollenFadeOut = 1 - THREE.MathUtils.smoothstep(pRelease, 0.15, 0.7);
      const gScale = pMitosisZoom * 1.15 * pollenFadeOut;
      pollenMitosisGroup.scale.setScalar(Math.max(0.001, gScale));
      pollenMitosisGroup.rotation.y = time * 0.35;

      // Tube nucleus & generative nucleus separate during mitosis
      tubeNucleus.position.set(
        -0.13 * pNuclearSplit,
        0.04 * pNuclearSplit,
        0.03 * pNuclearSplit
      );
      generativeCell.position.set(
        0.18 * pNuclearSplit,
        -0.08 * pNuclearSplit,
        0.06 * pNuclearSplit
      );
      generativeCell.scale.setScalar(Math.max(0.001, pNuclearSplit));
      generativeCell.rotation.z = 0.4;

      // Exine outer wall thickens & becomes semi-cutaway translucent so 2 nuclei stay visible!
      exineMat.opacity = pExineGrow * 0.62 * pollenFadeOut;
      exineShell.scale.setScalar(0.84 + pExineGrow * 0.18);

      // Dehiscence flaps peel outward & airborne pollen grains release
      rightWallFlap.rotation.z = -pRelease * 0.75;
      rightWallFlap.position.x = pRelease * 0.25;
      leftWallFlap.rotation.z = pRelease * 0.75;
      leftWallFlap.position.x = -pRelease * 0.25;

      releasedPollen.visible = pRelease > 0.01;
      for (let i = 0; i < releaseCount; i++) {
        const s = grainSeeds[i];
        const t = Math.max(0, pRelease - (i % 8) * 0.03);
        _dummy.position.set(
          s.originX + s.vx * t * 1.4,
          s.originY + s.vy * t * 1.2 + Math.sin(time * 2 + i) * 0.06 * t,
          s.originZ + s.vz * t * 1.5
        );
        _dummy.rotation.set(time * s.rotSpeed, time * s.rotSpeed * 0.7, 0);
        _dummy.scale.setScalar(t > 0 ? s.scale * Math.min(1, t * 5) : 0.0001);
        _dummy.updateMatrix();
        releasedPollen.setMatrixAt(i, _dummy.matrix);
      }
      releasedPollen.instanceMatrix.needsUpdate = true;
    },
  };
}

// ============================================================================
// SCENE 3: EMBRYO SAC AND OVULE FORMATION
// ============================================================================
export interface OvuleEmbryoSacRig {
  group: THREE.Group;
  updateScene3: (progress: number, time: number) => void;
}

export function buildOvuleEmbryoSacScene(
  textures: BotanicalTextureSet,
  isSoftwareGl: boolean
): OvuleEmbryoSacRig {
  const group = new THREE.Group();

  // 1. Ovary Wall Placenta + Curved Funicle Stalk
  const ovaryWallMat = new THREE.MeshPhysicalMaterial({
    color: 0x62a856,
    roughness: 0.48,
    clearcoat: 0.25,
    side: THREE.DoubleSide,
  });
  const placentaWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 3.4, 1.4),
    ovaryWallMat
  );
  placentaWall.position.set(-1.55, 0, -0.2);
  group.add(placentaWall);

  // Funicle connecting ovary wall to anatropous ovule
  const funicleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.35, -0.45, 0),
    new THREE.Vector3(-0.92, -0.95, 0),
    new THREE.Vector3(-0.35, -0.9, 0),
    new THREE.Vector3(0.0, -0.35, 0),
  ]);
  const funicleMesh = new THREE.Mesh(
    new THREE.TubeGeometry(funicleCurve, 22, 0.14, 12, false),
    new THREE.MeshStandardMaterial({ color: 0x8bd46e, roughness: 0.45 })
  );
  group.add(funicleMesh);

  // 2. Protective Outer & Inner Integuments (Cutaway Cross-Section leaving Micropyle at bottom!)
  const ovuleCenter = new THREE.Group();
  ovuleCenter.position.set(0.25, 0.18, 0);
  group.add(ovuleCenter);

  // Outer Integument (U-shaped cross section with clear micropyle gap at bottom y = -1.15)
  const makeIntegumentArc = (rIn: number, rOut: number, color: number, depth: number) => {
    const shape = new THREE.Shape();
    const gapAngle = 0.26; // leaves crisp micropyle opening at bottom (-PI/2)
    const startA = -Math.PI / 2 + gapAngle;
    const endA = Math.PI * 1.5 - gapAngle;
    shape.absarc(0, 0, rOut, startA, endA, false);
    shape.absarc(0, 0, rIn, endA, startA, true);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 3,
      curveSegments: 36,
    });
    geo.translate(0, 0, -depth * 0.85);
    const mat = new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.42,
      clearcoat: 0.3,
      transparent: true,
      opacity: isSoftwareGl ? 0.78 : 0.72,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.set(0.86, 1.15, 1.0);
    return mesh;
  };

  const outerIntegument = makeIntegumentArc(0.95, 1.14, 0x5ca34b, 0.7);
  const innerIntegument = makeIntegumentArc(0.76, 0.92, 0x86c96c, 0.62);
  ovuleCenter.add(outerIntegument, innerIntegument);

  // Nucellus nourishing bed (soft translucent dome behind embryo sac)
  const nucellus = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 24, 18, 0, Math.PI * 2, 0, Math.PI),
    new THREE.MeshPhysicalMaterial({
      color: 0xc2eb9b,
      roughness: 0.45,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    })
  );
  nucellus.scale.set(0.84, 1.12, 0.42);
  nucellus.position.z = -0.18;
  ovuleCenter.add(nucellus);

  // 3. Megaspore Mother Cell -> 4 Linear Cells (3 dissolve, 1 survives)
  const megasporeMother = createBioCell(0.24, 0xa3f0c8, 0xf59f00, textures, isSoftwareGl, 0.4);
  ovuleCenter.add(megasporeMother.group);

  const linearFour = [0, 1, 2, 3].map((i) => {
    // Bottom 3 (i=0,1,2) dissolve; Top one (i=3) survives!
    const isSurvivor = i === 3;
    const cell = createBioCell(
      0.14,
      isSurvivor ? 0x9df5cb : 0x7aa38e,
      isSurvivor ? 0xf59f00 : 0x997a52,
      textures,
      isSoftwareGl,
      0.4
    );
    cell.group.position.set(0, -0.38 + i * 0.25, 0.05);
    ovuleCenter.add(cell.group);
    return cell;
  });

  // 4. Embryo Sac Shell + 8 Nuclei + Final 7-Celled Arrangement
  const embryoSacGroup = new THREE.Group();
  ovuleCenter.add(embryoSacGroup);

  const sacMembrane = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 28, 22),
    new THREE.MeshPhysicalMaterial({
      color: 0xbefae0,
      map: textures.cellMembraneAlbedo,
      roughness: 0.22,
      clearcoat: 0.6,
      transparent: true,
      opacity: isSoftwareGl ? 0.38 : 0.28,
      depthWrite: false,
    })
  );
  sacMembrane.scale.set(0.78, 1.18, 0.65);
  sacMembrane.renderOrder = 3;
  embryoSacGroup.add(sacMembrane);

  // 8 Distinct Cells / Nuclei with Clear Spatial Arrangement:
  // Upper Chalazal End: 3 Antipodal Cells
  const antipodals = [-0.18, 0, 0.18].map((x, idx) => {
    const c = createBioCell(0.115, 0x93d5ff, 0x3b82f6, textures, isSoftwareGl, 0.42);
    c.group.position.set(x, 0.46 + (idx === 1 ? 0.06 : 0), 0.05);
    embryoSacGroup.add(c.group);
    return c;
  });

  // Center: 2 Polar Nuclei inside Central Cell
  const polarNuclei = [-0.085, 0.085].map((x) => {
    const nuc = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 16, 14),
      new THREE.MeshPhysicalMaterial({
        color: 0xc084fc,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.5,
        roughness: 0.22,
      })
    );
    nuc.position.set(x, 0.0, 0.06);
    embryoSacGroup.add(nuc);
    return nuc;
  });

  // Lower Micropylar End: 1 Central Egg Cell + 2 Flanking Synergids
  const eggCell = createBioCell(0.145, 0x8ce99a, 0x2b8a3e, textures, isSoftwareGl, 0.44);
  eggCell.group.position.set(0, -0.34, 0.07);
  embryoSacGroup.add(eggCell.group);

  const synergids = [-0.18, 0.18].map((x) => {
    const s = createBioCell(0.115, 0xffe066, 0xe67700, textures, isSoftwareGl, 0.4);
    s.group.position.set(x, -0.48, 0.04);
    // Filiform apparatus ridges at base pointing toward micropyle
    const ridge = new THREE.Mesh(
      new THREE.ConeGeometry(0.055, 0.11, 8),
      new THREE.MeshStandardMaterial({ color: 0xfcc419, roughness: 0.4 })
    );
    ridge.rotation.x = Math.PI;
    ridge.position.y = -0.11;
    s.group.add(ridge);
    embryoSacGroup.add(s.group);
    return s;
  });

  return {
    group,
    updateScene3: (progress: number, time: number) => {
      // progress 0..1 across Scene 3 (44s..64s)
      // 0.00 - 0.18: Reveal ovary wall, funicle, integuments & micropyle
      // 0.18 - 0.34: Megaspore mother cell -> Meiosis into 4 linear cells
      // 0.34 - 0.50: 3 cells dissolve, 1 surviving megaspore swells into embryo sac
      // 0.50 - 0.78: 3 successive nuclear divisions (1 -> 2 -> 4 -> 8 nuclei)
      // 0.78 - 1.00: Spatial cellular arrangement (3 antipodals, 2 polar, 1 egg + 2 synergids)

      const pMeiosis4 = THREE.MathUtils.smoothstep(progress, 0.18, 0.33);
      const pDissolve3 = THREE.MathUtils.smoothstep(progress, 0.34, 0.5);
      const pSacSwell = THREE.MathUtils.smoothstep(progress, 0.42, 0.58);
      const pDiv1 = THREE.MathUtils.smoothstep(progress, 0.52, 0.6); // 1 -> 2
      const pDiv2 = THREE.MathUtils.smoothstep(progress, 0.6, 0.69); // 2 -> 4
      const pDiv3 = THREE.MathUtils.smoothstep(progress, 0.69, 0.78); // 4 -> 8
      const pArrange = THREE.MathUtils.smoothstep(progress, 0.78, 0.94);

      megasporeMother.group.visible = pMeiosis4 < 0.92;
      megasporeMother.group.scale.setScalar(1 - pMeiosis4 * 0.6);

      linearFour.forEach((cell, i) => {
        if (i < 3) {
          // 3 cells disappear
          const shrink = Math.max(0.001, pMeiosis4 * (1 - pDissolve3));
          cell.group.visible = pMeiosis4 > 0.05 && pDissolve3 < 0.95;
          cell.group.scale.setScalar(shrink);
        } else {
          // 1 surviving cell swells and transforms into embryo sac
          cell.group.visible = pMeiosis4 > 0.05 && pSacSwell < 0.92;
          const s = pMeiosis4 * (1 + pSacSwell * 1.4) * (1 - pSacSwell * 0.8);
          cell.group.scale.setScalar(Math.max(0.001, s));
          cell.group.position.y = THREE.MathUtils.lerp(0.37, 0.0, pSacSwell);
        }
      });

      embryoSacGroup.visible = pSacSwell > 0.15;
      embryoSacGroup.scale.setScalar(0.35 + pSacSwell * 0.65);

      // Animate 8 nuclei dividing from 1 -> 2 -> 4 -> 8 and settling into final 3+2+3 positions
      // Upper pole group: antipodals[0,1,2] + polarNuclei[0] (starts at top, migrates to center!)
      // Lower pole group: eggCell + synergids[0,1] + polarNuclei[1] (starts at bottom, migrates to center!)
      const gentleBob = Math.sin(time * 2.1) * 0.012;

      // Antipodal 0 (main top-pole seed nucleus visible from start of sac)
      antipodals[0].group.visible = true;
      antipodals[0].group.position.set(
        THREE.MathUtils.lerp(0, -0.18, pArrange),
        THREE.MathUtils.lerp(0.46 * pDiv1, 0.46, pArrange) + gentleBob,
        0.05
      );
      antipodals[0].membrane.scale.setScalar(Math.max(0.001, pArrange));

      // Antipodal 1 (appears on Div2)
      antipodals[1].group.visible = pDiv2 > 0.05;
      antipodals[1].group.scale.setScalar(Math.max(0.001, pDiv2));
      antipodals[1].group.position.set(
        THREE.MathUtils.lerp(0.08, 0, pArrange),
        THREE.MathUtils.lerp(0.42, 0.52, pArrange) + gentleBob,
        0.05
      );
      antipodals[1].membrane.scale.setScalar(Math.max(0.001, pArrange));

      // Antipodal 2 (appears on Div3)
      antipodals[2].group.visible = pDiv3 > 0.05;
      antipodals[2].group.scale.setScalar(Math.max(0.001, pDiv3));
      antipodals[2].group.position.set(
        THREE.MathUtils.lerp(0.14, 0.18, pArrange),
        0.46 + gentleBob,
        0.05
      );
      antipodals[2].membrane.scale.setScalar(Math.max(0.001, pArrange));

      // Polar Nucleus 0 (upper pole -> center)
      polarNuclei[0].visible = pDiv3 > 0.05;
      polarNuclei[0].scale.setScalar(Math.max(0.001, pDiv3));
      polarNuclei[0].position.set(
        THREE.MathUtils.lerp(-0.1, -0.085, pArrange),
        THREE.MathUtils.lerp(0.36, 0.0, pArrange) + gentleBob,
        0.06
      );

      // Lower pole: Egg Cell (appears on Div1)
      eggCell.group.visible = pDiv1 > 0.05;
      eggCell.group.scale.setScalar(Math.max(0.001, pDiv1));
      eggCell.group.position.set(
        0,
        THREE.MathUtils.lerp(-0.42, -0.34, pArrange) + gentleBob,
        0.07
      );
      eggCell.membrane.scale.setScalar(Math.max(0.001, pArrange));

      // Synergid 0 (appears on Div2)
      synergids[0].group.visible = pDiv2 > 0.05;
      synergids[0].group.scale.setScalar(Math.max(0.001, pDiv2));
      synergids[0].group.position.set(
        THREE.MathUtils.lerp(-0.1, -0.19, pArrange),
        THREE.MathUtils.lerp(-0.44, -0.48, pArrange) + gentleBob,
        0.04
      );
      synergids[0].membrane.scale.setScalar(Math.max(0.001, pArrange));

      // Synergid 1 (appears on Div3)
      synergids[1].group.visible = pDiv3 > 0.05;
      synergids[1].group.scale.setScalar(Math.max(0.001, pDiv3));
      synergids[1].group.position.set(
        THREE.MathUtils.lerp(0.1, 0.19, pArrange),
        THREE.MathUtils.lerp(-0.44, -0.48, pArrange) + gentleBob,
        0.04
      );
      synergids[1].membrane.scale.setScalar(Math.max(0.001, pArrange));

      // Polar Nucleus 1 (lower pole -> center)
      polarNuclei[1].visible = pDiv3 > 0.05;
      polarNuclei[1].scale.setScalar(Math.max(0.001, pDiv3));
      polarNuclei[1].position.set(
        THREE.MathUtils.lerp(0.1, 0.085, pArrange),
        THREE.MathUtils.lerp(-0.36, 0.0, pArrange) + gentleBob,
        0.06
      );
    },
  };
}

// ============================================================================
// SCENE 4: POLLINATION AND DOUBLE FERTILIZATION
// ============================================================================
export interface PollinationDoubleFertRig {
  group: THREE.Group;
  updateScene4: (progress: number, time: number) => void;
}

export function buildPollinationDoubleFertScene(
  textures: BotanicalTextureSet,
  isSoftwareGl: boolean
): PollinationDoubleFertRig {
  const group = new THREE.Group();

  // Translucent Cutaway Pistil (Stigma -> Style -> Swollen Ovary containing Anatropous Ovule)
  const pistilCutMat = new THREE.MeshPhysicalMaterial({
    color: 0x7fd463,
    roughness: 0.35,
    clearcoat: 0.35,
    transparent: true,
    opacity: isSoftwareGl ? 0.42 : 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Back cutaway shell of pistil (Stigma top at y=+2.6, Style shaft, Ovary bulb at y=-1.0)
  const pistilPts = [
    new THREE.Vector2(0.01, -2.3),
    new THREE.Vector2(1.05, -2.0),
    new THREE.Vector2(1.38, -1.1),
    new THREE.Vector2(1.1, -0.25),
    new THREE.Vector2(0.36, 0.25),
    new THREE.Vector2(0.28, 2.2),
    new THREE.Vector2(0.68, 2.55),
    new THREE.Vector2(0.01, 2.62),
  ];
  const pistilBack = new THREE.Mesh(
    new THREE.LatheGeometry(pistilPts, 28, Math.PI * 0.5, Math.PI),
    pistilCutMat
  );
  pistilBack.renderOrder = 4;
  group.add(pistilBack);

  // Sticky Stigma Papillae Beads on top
  const stigmaMat = new THREE.MeshPhysicalMaterial({
    color: 0xecf578,
    roughness: 0.2,
    clearcoat: 0.9,
  });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = 0.2 + (i % 3) * 0.16;
    const pap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), stigmaMat);
    pap.position.set(Math.cos(a) * r, 2.6 + (i % 2) * 0.04, Math.sin(a) * r * 0.6 - 0.05);
    group.add(pap);
  }

  // Landed Pollen Grain on Stigma
  const landedPollen = new THREE.Mesh(
    createPollenExineGeometry(0.16),
    new THREE.MeshStandardMaterial({
      map: textures.pollenAlbedo,
      bumpMap: textures.pollenBump,
      bumpScale: 0.03,
      color: 0xffc824,
      roughness: 0.45,
    })
  );
  landedPollen.position.set(0.06, 2.74, 0.02);
  group.add(landedPollen);

  // Ovule inside Ovary (anatomical integuments + micropyle facing downward-right so pollen tube curves cleanly in!)
  const ovuleGroup = new THREE.Group();
  ovuleGroup.position.set(0.0, -1.05, 0.0);
  group.add(ovuleGroup);

  const integMat = new THREE.MeshPhysicalMaterial({
    color: 0x6ab55a,
    roughness: 0.42,
    transparent: true,
    opacity: isSoftwareGl ? 0.55 : 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const integShape = new THREE.Shape();
  integShape.absarc(0, 0, 0.95, -Math.PI / 2 + 0.28, Math.PI * 1.5 - 0.28, false);
  integShape.absarc(0, 0, 0.72, Math.PI * 1.5 - 0.28, -Math.PI / 2 + 0.28, true);
  integShape.closePath();
  const integGeo = new THREE.ExtrudeGeometry(integShape, {
    depth: 0.45,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.02,
    curveSegments: 28,
  });
  integGeo.translate(0, 0, -0.35);
  const ovuleShell = new THREE.Mesh(integGeo, integMat);
  ovuleShell.scale.set(0.88, 1.12, 1.0);
  ovuleGroup.add(ovuleShell);

  // Embryo Sac Cavity inside Ovule
  const sacWall = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 24, 18),
    new THREE.MeshPhysicalMaterial({
      color: 0xbefae0,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    })
  );
  sacWall.scale.set(0.82, 1.15, 0.6);
  sacWall.renderOrder = 3;
  ovuleGroup.add(sacWall);

  // 3 Antipodals (top)
  [-0.18, 0, 0.18].forEach((x, idx) => {
    const a = createBioCell(0.1, 0x93d5ff, 0x3b82f6, textures, isSoftwareGl, 0.4);
    a.group.position.set(x, 0.46 + (idx === 1 ? 0.05 : 0), 0.04);
    ovuleGroup.add(a.group);
  });

  // 2 Synergids (flanking bottom micropyle)
  const synergids = [-0.2, 0.2].map((x) => {
    const s = createBioCell(0.11, 0xffe066, 0xe67700, textures, isSoftwareGl, 0.38);
    s.group.position.set(x, -0.45, 0.04);
    ovuleGroup.add(s.group);
    return s;
  });

  // Target 1: Egg Cell (near micropyle center) -> becomes Diploid Zygote -> Dividing Embryo
  const eggCell = createBioCell(0.145, 0x8ce99a, 0x2b8a3e, textures, isSoftwareGl, 0.44);
  eggCell.group.position.set(0.0, -0.32, 0.07);
  ovuleGroup.add(eggCell.group);

  // Pro-embryo multi-cell cluster (grows after Syngamy!)
  const embryoCluster = new THREE.Group();
  embryoCluster.position.set(0.0, -0.3, 0.08);
  const embryoMat = new THREE.MeshPhysicalMaterial({
    color: 0x38d9a9,
    emissive: 0x099268,
    emissiveIntensity: 0.4,
    roughness: 0.25,
  });
  const embryoOffsets: [number, number, number][] = [
    [-0.06, 0.06, 0.02],
    [0.06, 0.06, -0.02],
    [-0.06, -0.06, -0.02],
    [0.06, -0.06, 0.02],
    [0, 0.13, 0],
    [0, -0.14, 0],
  ];
  const embryoCells = embryoOffsets.map(([ex, ey, ez]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), embryoMat);
    m.position.set(ex, ey, ez);
    embryoCluster.add(m);
    return m;
  });
  ovuleGroup.add(embryoCluster);

  // Target 2: Two Polar Nuclei (center) -> becomes Triploid Endosperm Tissue
  const polar1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.072, 14, 12),
    new THREE.MeshPhysicalMaterial({ color: 0xc084fc, emissive: 0x7e22ce, emissiveIntensity: 0.5 })
  );
  polar1.position.set(-0.08, 0.05, 0.06);
  const polar2 = polar1.clone();
  polar2.position.set(0.08, 0.05, 0.06);
  ovuleGroup.add(polar1, polar2);

  // Proliferating Triploid Endosperm Tissue (golden-violet nutrient cells filling center)
  const endospermCluster = new THREE.Group();
  endospermCluster.position.set(0, 0.12, 0.05);
  const endoMat = new THREE.MeshPhysicalMaterial({
    color: 0xe599f7,
    emissive: 0x9c36b5,
    emissiveIntensity: 0.3,
    roughness: 0.3,
    transparent: true,
    opacity: 0.85,
  });
  const endoCells: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const r = 0.08 + (i % 3) * 0.1;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), endoMat);
    m.position.set(Math.cos(a) * r, Math.sin(a) * r * 1.1, (i % 2 === 0 ? 1 : -1) * 0.04);
    endospermCluster.add(m);
    endoCells.push(m);
  }
  ovuleGroup.add(endospermCluster);

  // Growing Pollen Tube Path (from Stigma down Style, around Ovule into Micropyle!)
  const tubeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.06, 2.72, 0.02),
    new THREE.Vector3(0.03, 1.8, 0.04),
    new THREE.Vector3(0.0, 0.6, 0.05),
    new THREE.Vector3(0.55, -0.3, 0.05),
    new THREE.Vector3(0.88, -1.2, 0.05),
    new THREE.Vector3(0.52, -2.18, 0.05),
    new THREE.Vector3(0.0, -2.25, 0.06), // Micropyle entrance
    new THREE.Vector3(0.0, -1.7, 0.07), // Inside embryo sac!
  ]);
  const tubeGeo = new THREE.TubeGeometry(tubeCurve, 120, 0.045, 10, false);
  const tubeMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff3bf,
    emissive: 0xf59f00,
    emissiveIntensity: 0.25,
    roughness: 0.2,
    transparent: true,
    opacity: 0.72,
  });
  const pollenTubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
  const totalTubeIndices = tubeGeo.index ? tubeGeo.index.count : tubeGeo.attributes.position.count;
  group.add(pollenTubeMesh);

  // Tube Nucleus (guides advancing tip)
  const tubeNucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 14, 12),
    new THREE.MeshPhysicalMaterial({
      color: 0x38d9a9,
      emissive: 0x12b886,
      emissiveIntensity: 0.8,
    })
  );
  group.add(tubeNucleus);

  // Generative Cell -> Divides into TWO Male Gametes traveling inside Pollen Tube
  const gameteMat = new THREE.MeshPhysicalMaterial({
    color: 0xffd43b,
    emissive: 0xf08c00,
    emissiveIntensity: 0.85,
  });
  const gamete1 = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 12), gameteMat);
  const gamete2 = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 12), gameteMat);
  group.add(gamete1, gamete2);

  // Two Distinct Visual Path Traces inside the Ovule for Double Fertilization
  const path1Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -1.7, 0.07),
    new THREE.Vector3(-0.08, -1.52, 0.08),
    new THREE.Vector3(0.0, -1.37, 0.08), // Egg cell world Y = -1.05 - 0.32 = -1.37
  ]);
  const path2Curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -1.7, 0.07),
    new THREE.Vector3(0.18, -1.36, 0.08),
    new THREE.Vector3(0.14, -1.12, 0.08),
    new THREE.Vector3(0.0, -1.0, 0.07), // Polar nuclei world Y = -1.05 + 0.05 = -1.0
  ]);

  const path1Ribbon = new THREE.Mesh(
    new THREE.TubeGeometry(path1Curve, 24, 0.016, 6, false),
    new THREE.MeshBasicMaterial({ color: 0x51cf66, transparent: true, opacity: 0.65 })
  );
  const path2Ribbon = new THREE.Mesh(
    new THREE.TubeGeometry(path2Curve, 28, 0.016, 6, false),
    new THREE.MeshBasicMaterial({ color: 0xda77f2, transparent: true, opacity: 0.65 })
  );
  group.add(path1Ribbon, path2Ribbon);

  const _pt = new THREE.Vector3();

  return {
    group,
    updateScene4: (progress: number, time: number) => {
      // progress 0..1 across Scene 4 (64s..86s)
      // 0.00 - 0.22: Bee pollination (handled by main timeline) & pollen lands on stigma
      // 0.22 - 0.56: Pollen tube grows down style + generative divides into 2 male gametes + tube nucleus leads
      // 0.56 - 0.68: Tube enters micropyle and releases 2 male gametes
      // 0.68 - 0.86: Double fertilization! Gamete 1 -> Egg (Syngamy), Gamete 2 -> 2 Polar Nuclei (Triple Fusion)
      // 0.86 - 1.00: Zygote divides into embryo & Triploid endosperm proliferates

      const pLand = THREE.MathUtils.smoothstep(progress, 0.14, 0.24);
      const pTubeGrow = THREE.MathUtils.smoothstep(progress, 0.24, 0.62);
      const pGameteSplit = THREE.MathUtils.smoothstep(progress, 0.34, 0.48);
      const pDualPaths = THREE.MathUtils.smoothstep(progress, 0.64, 0.82);
      const pEmbryoGrow = THREE.MathUtils.smoothstep(progress, 0.82, 1.0);

      landedPollen.scale.setScalar(Math.max(0.001, pLand));

      // Progressive pollen tube growth via drawRange (rounded to triangle multiple of 3!)
      const rawDraw = Math.floor(pTubeGrow * totalTubeIndices);
      const safeDraw = rawDraw - (rawDraw % 3);
      tubeGeo.setDrawRange(0, safeDraw);
      pollenTubeMesh.visible = pTubeGrow > 0.01;

      // Tube nucleus leads near tip, dissolves upon entry
      const tubeNucT = Math.min(0.96, pTubeGrow);
      tubeCurve.getPointAt(tubeNucT, _pt);
      tubeNucleus.position.copy(_pt);
      const tubeNucFade = 1 - THREE.MathUtils.smoothstep(progress, 0.62, 0.72);
      tubeNucleus.visible = pTubeGrow > 0.04 && tubeNucFade > 0.02;
      tubeNucleus.scale.setScalar(Math.max(0.001, tubeNucFade));

      // Two Male Gametes: travel down tube behind tip, then split onto Path 1 & Path 2!
      if (progress < 0.64) {
        const g1T = Math.max(0.02, pTubeGrow - 0.08);
        const g2T = Math.max(0.01, pTubeGrow - 0.08 - 0.05 * pGameteSplit);
        tubeCurve.getPointAt(g1T, _pt);
        gamete1.position.copy(_pt);
        tubeCurve.getPointAt(g2T, _pt);
        gamete2.position.copy(_pt);
        gamete1.visible = pTubeGrow > 0.1;
        gamete2.visible = pTubeGrow > 0.1 && pGameteSplit > 0.1;
        gamete1.scale.setScalar(1);
        gamete2.scale.setScalar(pGameteSplit);
      } else {
        // Distinct double fertilization trajectories inside the SAME ovule
        path1Curve.getPointAt(pDualPaths, _pt);
        gamete1.position.copy(_pt);
        path2Curve.getPointAt(pDualPaths, _pt);
        gamete2.position.copy(_pt);
        const fuseFade = 1 - THREE.MathUtils.smoothstep(pDualPaths, 0.88, 1.0);
        gamete1.visible = fuseFade > 0.02;
        gamete2.visible = fuseFade > 0.02;
        gamete1.scale.setScalar(Math.max(0.001, fuseFade));
        gamete2.scale.setScalar(Math.max(0.001, fuseFade));
      }

      // Highlight paths as gametes travel along them
      path1Ribbon.visible = progress >= 0.62;
      (path1Ribbon.material as THREE.MeshBasicMaterial).opacity =
        Math.sin(pDualPaths * Math.PI) * 0.75 + 0.15;
      path2Ribbon.visible = progress >= 0.62;
      (path2Ribbon.material as THREE.MeshBasicMaterial).opacity =
        Math.sin(pDualPaths * Math.PI) * 0.75 + 0.15;

      // Synergid reception pulse
      synergids[0].group.scale.setScalar(1 - pDualPaths * 0.25);

      // Syngamy -> Zygote divides into multi-cellular Embryo
      const zygoteScale = 1 + Math.sin(pDualPaths * Math.PI) * 0.25;
      eggCell.group.visible = pEmbryoGrow < 0.45;
      eggCell.group.scale.setScalar(zygoteScale * (1 - pEmbryoGrow * 0.8));

      embryoCluster.visible = pEmbryoGrow > 0.1;
      embryoCells.forEach((cell, idx) => {
        const threshold = idx * 0.14;
        const s = THREE.MathUtils.clamp((pEmbryoGrow - threshold) * 3, 0, 1);
        cell.scale.setScalar(Math.max(0.001, s));
      });

      // Triple Fusion -> Two Polar Nuclei merge & proliferate into Triploid Endosperm
      const mergeP = THREE.MathUtils.smoothstep(pDualPaths, 0.7, 1.0);
      polar1.position.x = THREE.MathUtils.lerp(-0.08, 0, mergeP);
      polar2.position.x = THREE.MathUtils.lerp(0.08, 0, mergeP);
      polar1.visible = pEmbryoGrow < 0.35;
      polar2.visible = pEmbryoGrow < 0.35;

      endospermCluster.visible = pEmbryoGrow > 0.12;
      endoCells.forEach((cell, idx) => {
        const s = THREE.MathUtils.clamp((pEmbryoGrow - idx * 0.04) * 2.5, 0, 1);
        cell.scale.setScalar(Math.max(0.001, s * (1 + Math.sin(time * 2 + idx) * 0.05)));
      });
    },
  };
}
