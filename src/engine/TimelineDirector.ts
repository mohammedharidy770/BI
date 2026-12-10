import * as THREE from 'three';
import { BotanicalTextureSet } from './botanicalTextures';
import {
  buildHeroFlower,
  buildHoneybee,
  buildMeadowEnvironment,
  buildTepalComparison,
  HeroFlowerRig,
  HoneybeeRig,
  MeadowEnvironmentRig,
  TepalComparisonRig,
} from './sceneMacroModels';
import {
  AntherPollenRig,
  buildAntherPollenScene,
  buildOvuleEmbryoSacScene,
  buildPollinationDoubleFertScene,
  OvuleEmbryoSacRig,
  PollinationDoubleFertRig,
} from './sceneMicroModels';
import {
  buildFinalFruitRevealRig,
  buildParthenocarpyRig,
  buildSeedComparisonRig,
  FinalFruitRevealRig,
  ParthenocarpyRig,
  SeedComparisonRig,
} from './sceneSeedFruitModels';

export const TOTAL_DURATION = 120; // seconds

export const CHAPTER_START_TIMES = [0, 24, 44, 64, 86, 110] as const;

export interface DirectorFrameOutput {
  cameraPos: THREE.Vector3;
  cameraTarget: THREE.Vector3;
  bgColor: THREE.Color;
  fogDensity: number;
  activeChapter: number;
}

export class BotanicalTimelineDirector {
  public readonly root = new THREE.Group();
  private meadow: MeadowEnvironmentRig;
  private heroFlower: HeroFlowerRig;
  private secondFlower: HeroFlowerRig;
  private bee: HoneybeeRig;
  private tepals: TepalComparisonRig;
  private antherScene: AntherPollenRig;
  private ovuleScene: OvuleEmbryoSacRig;
  private pollFertScene: PollinationDoubleFertRig;
  private seedCompScene: SeedComparisonRig;
  private parthenoScene: ParthenocarpyRig;
  private finalFruitScene: FinalFruitRevealRig;

  // Scratch objects (zero GC in loop)
  private readonly _camPos = new THREE.Vector3();
  private readonly _camTarget = new THREE.Vector3();
  private readonly _bgColor = new THREE.Color();
  private readonly _gardenSky = new THREE.Color(0xcde2d0);
  private readonly _goldenSky = new THREE.Color(0xdde3c8);
  private readonly _microBg = new THREE.Color(0x0c1a14);
  private readonly _studioDark = new THREE.Color(0x101c16);

  constructor(textures: BotanicalTextureSet, isSoftwareGl: boolean) {
    this.meadow = buildMeadowEnvironment(textures);
    this.root.add(this.meadow.group);

    this.heroFlower = buildHeroFlower(textures, isSoftwareGl);
    this.root.add(this.heroFlower.group);

    // Companion flower for Scene 4 bee cross-pollination
    this.secondFlower = buildHeroFlower(textures, isSoftwareGl);
    this.secondFlower.group.position.set(3.4, 0, -1.2);
    this.secondFlower.group.scale.setScalar(0.92);
    this.root.add(this.secondFlower.group);

    this.bee = buildHoneybee(textures);
    this.root.add(this.bee.group);

    this.tepals = buildTepalComparison(textures);
    this.tepals.group.position.set(0, 0, 0);
    this.root.add(this.tepals.group);

    // Microscopic & Showcase stages positioned cleanly at elevated Y=4.5 or studio stage
    this.antherScene = buildAntherPollenScene(textures, isSoftwareGl);
    this.antherScene.group.position.set(0, 4.5, 0);
    this.root.add(this.antherScene.group);

    this.ovuleScene = buildOvuleEmbryoSacScene(textures, isSoftwareGl);
    this.ovuleScene.group.position.set(0, 4.5, 0);
    this.root.add(this.ovuleScene.group);

    this.pollFertScene = buildPollinationDoubleFertScene(textures, isSoftwareGl);
    this.pollFertScene.group.position.set(0, 4.6, 0);
    this.root.add(this.pollFertScene.group);

    this.seedCompScene = buildSeedComparisonRig(textures);
    this.seedCompScene.group.position.set(0, 4.5, 0);
    this.root.add(this.seedCompScene.group);

    this.parthenoScene = buildParthenocarpyRig(textures);
    this.parthenoScene.group.position.set(0, 4.5, 0);
    this.root.add(this.parthenoScene.group);

    this.finalFruitScene = buildFinalFruitRevealRig(textures);
    this.finalFruitScene.group.position.set(0, 4.4, 0);
    this.root.add(this.finalFruitScene.group);
  }

  public evaluate(tRaw: number, elapsedRealTime: number): DirectorFrameOutput {
    const t = THREE.MathUtils.clamp(tRaw, 0, TOTAL_DURATION);

    // Determine active chapter index (0..5)
    let activeChapter = 0;
    for (let i = CHAPTER_START_TIMES.length - 1; i >= 0; i--) {
      if (t >= CHAPTER_START_TIMES[i]) {
        activeChapter = i;
        break;
      }
    }

    // Hide all optional stages by default, enable selectively per beat
    this.meadow.group.visible = false;
    this.heroFlower.group.visible = false;
    this.secondFlower.group.visible = false;
    this.bee.group.visible = false;
    this.tepals.group.visible = false;
    this.antherScene.group.visible = false;
    this.ovuleScene.group.visible = false;
    this.pollFertScene.group.visible = false;
    this.seedCompScene.group.visible = false;
    this.parthenoScene.group.visible = false;
    this.finalFruitScene.group.visible = false;

    this.meadow.updateWind(elapsedRealTime);
    let fogDensity = 0.018;

    // =========================================================================
    // SCENE 1 (0s - 24s): THE FLOWER STRUCTURE & TEPAL COMPARISON
    // =========================================================================
    if (t < 24) {
      this.meadow.group.visible = true;
      this._bgColor.copy(this._gardenSky);

      if (t < 18) {
        this.heroFlower.group.visible = true;
        // 0..5s: Garden establishing -> smooth zoom to flower
        // 5..14s: Cutaway reveal + highlight 4 floral whorls (0 sepals, 1 petals, 2 stamens, 3 pistil)
        const zoomP = THREE.MathUtils.smoothstep(t, 0, 5.2);
        const cutP = THREE.MathUtils.smoothstep(t, 4.8, 7.2);

        let whorl = -1;
        if (t >= 6.5 && t < 8.4) whorl = 0; // Sepals
        else if (t >= 8.4 && t < 10.3) whorl = 1; // Petals
        else if (t >= 10.3 && t < 12.2) whorl = 2; // Stamens
        else if (t >= 12.2 && t < 14.5) whorl = 3; // Pistil

        this.heroFlower.applyState({
          cutawayAmount: cutP * (1 - THREE.MathUtils.smoothstep(t, 14.0, 15.2) * 0.6),
          whorlHighlight: whorl,
          wiltProgress: 0,
          fruitProgress: 0,
          fruitCutOpen: 0,
        });

        // Camera glides smoothly from panoramic meadow to macro cutaway flower
        const camX = THREE.MathUtils.lerp(-2.5, 0.25, zoomP) + Math.sin(t * 0.25) * 0.25;
        const camY = THREE.MathUtils.lerp(4.2, 5.35, zoomP);
        const camZ = THREE.MathUtils.lerp(11.5, 4.1, zoomP);
        this._camPos.set(camX, camY, camZ);
        this._camTarget.set(0, THREE.MathUtils.lerp(2.4, 4.85, zoomP), 0);

        // 13.5..18s: Bee approaches & interacts with colorful petals
        if (t >= 13.0) {
          this.bee.group.visible = true;
          const beeP = THREE.MathUtils.smoothstep(t, 13.0, 17.8);
          const angle = beeP * Math.PI * 1.15;
          const rad = THREE.MathUtils.lerp(3.6, 0.65, Math.sin(beeP * Math.PI * 0.65));
          this.bee.group.position.set(
            Math.cos(angle) * rad,
            5.15 + Math.sin(beeP * Math.PI * 3) * 0.25,
            Math.sin(angle) * rad + 0.35
          );
          this.bee.group.lookAt(0, 4.85, 0.2);
          this.bee.group.scale.setScalar(0.85);
          this.bee.updateWingBeat(elapsedRealTime, beeP);
        }
      } else {
        // 18..24s: Tulip & Onion flower tepal comparison (uniform floral covering)
        this.tepals.group.visible = true;
        const p = (t - 18) / 6;
        this.tepals.setHighlightPulse(elapsedRealTime * 3.5);
        this._camPos.set(
          THREE.MathUtils.lerp(-0.4, 0.4, p),
          4.15,
          THREE.MathUtils.lerp(6.4, 5.6, p)
        );
        this._camTarget.set(0, 3.3, 0);
      }
    }

    // =========================================================================
    // SCENE 2 (24s - 44s): POLLEN GRAIN FORMATION (MICROSPOROGENESIS)
    // =========================================================================
    else if (t < 44) {
      const p = (t - 24) / 20;
      this.antherScene.group.visible = true;
      this.antherScene.updateScene2(p, elapsedRealTime);

      const fadeDark = THREE.MathUtils.smoothstep(p, 0, 0.12);
      const fadeLight = THREE.MathUtils.smoothstep(p, 0.82, 1.0);
      this._bgColor.copy(this._microBg).lerp(this._gardenSky, fadeLight * 0.6 + (1 - fadeDark) * 0.4);
      fogDensity = 0.012;

      // Camera: wide 4-chamber anther -> zoom into focal chamber meiosis -> zoom to maturing pollen -> pull back for dehiscence + bee catching pollen
      const zoomInChamber = THREE.MathUtils.smoothstep(p, 0.12, 0.3);
      const zoomOutRelease = THREE.MathUtils.smoothstep(p, 0.72, 0.92);

      this._camPos.set(
        THREE.MathUtils.lerp(0.0, 0.92, zoomInChamber * (1 - zoomOutRelease)),
        THREE.MathUtils.lerp(4.6, 5.02, zoomInChamber * (1 - zoomOutRelease)),
        THREE.MathUtils.lerp(4.8, 1.85, zoomInChamber * (1 - zoomOutRelease)) + zoomOutRelease * 1.6
      );
      this._camTarget.set(
        THREE.MathUtils.lerp(0, 0.92, zoomInChamber * (1 - zoomOutRelease)),
        THREE.MathUtils.lerp(4.5, 5.02, zoomInChamber * (1 - zoomOutRelease)),
        0.1
      );

      // Show bee catching released pollen grains at end of Scene 2!
      if (p > 0.74) {
        const beeCatch = THREE.MathUtils.smoothstep(p, 0.74, 0.98);
        this.bee.group.visible = true;
        this.bee.group.position.set(
          THREE.MathUtils.lerp(3.2, 1.7, beeCatch),
          4.95 + Math.sin(elapsedRealTime * 4) * 0.08,
          THREE.MathUtils.lerp(2.2, 1.25, beeCatch)
        );
        this.bee.group.lookAt(0, 4.5, 0);
        this.bee.group.scale.setScalar(0.95);
        this.bee.updateWingBeat(elapsedRealTime, beeCatch);
      }
    }

    // =========================================================================
    // SCENE 3 (44s - 64s): EMBRYO SAC AND OVULE FORMATION
    // =========================================================================
    else if (t < 64) {
      const p = (t - 44) / 20;
      this.ovuleScene.group.visible = true;
      this.ovuleScene.updateScene3(p, elapsedRealTime);
      this._bgColor.copy(this._microBg);
      fogDensity = 0.01;

      // Camera starts showing ovary wall + funicle + integuments + micropyle, then smoothly frames embryo sac 8-nuclei spatial layout
      const zoomSac = THREE.MathUtils.smoothstep(p, 0.2, 0.5);
      this._camPos.set(
        THREE.MathUtils.lerp(-0.35, 0.25, zoomSac),
        THREE.MathUtils.lerp(4.45, 4.68, zoomSac),
        THREE.MathUtils.lerp(4.35, 2.75, zoomSac)
      );
      this._camTarget.set(
        THREE.MathUtils.lerp(-0.15, 0.25, zoomSac),
        THREE.MathUtils.lerp(4.55, 4.68, zoomSac),
        0
      );
    }

    // =========================================================================
    // SCENE 4 (64s - 86s): POLLINATION AND DOUBLE FERTILIZATION
    // =========================================================================
    else if (t < 86) {
      const p = (t - 64) / 22;

      if (p < 0.2) {
        // 64..68.4s: Bee carries pollen from flower 1 to flower 2 stigma!
        const flyP = p / 0.2;
        this.meadow.group.visible = true;
        this.heroFlower.group.visible = true;
        this.secondFlower.group.visible = true;
        this.heroFlower.applyState({
          cutawayAmount: 0,
          whorlHighlight: -1,
          wiltProgress: 0,
          fruitProgress: 0,
          fruitCutOpen: 0,
        });
        this.secondFlower.applyState({
          cutawayAmount: 0,
          whorlHighlight: 3,
          wiltProgress: 0,
          fruitProgress: 0,
          fruitCutOpen: 0,
        });

        this.bee.group.visible = true;
        const bx = THREE.MathUtils.lerp(0.15, 3.4, flyP);
        const by = 5.95 + Math.sin(flyP * Math.PI) * 1.1;
        const bz = THREE.MathUtils.lerp(0.1, -1.15, flyP);
        this.bee.group.position.set(bx, by, bz);
        this.bee.group.lookAt(3.4, 5.7, -1.2);
        this.bee.group.scale.setScalar(0.95);
        this.bee.updateWingBeat(elapsedRealTime, 1 - flyP * 0.4);

        this._bgColor.copy(this._gardenSky);
        this._camPos.set(THREE.MathUtils.lerp(1.2, 3.2, flyP), 6.6, THREE.MathUtils.lerp(6.5, 4.8, flyP));
        this._camTarget.set(bx, 5.4, bz * 0.5);
      } else {
        // 68.4..86s: Cutaway Pistil -> Pollen Tube Growth -> Double Fertilization inside Ovule
        const microP = (p - 0.2) / 0.8;
        this.pollFertScene.group.visible = true;
        this.pollFertScene.updateScene4(p, elapsedRealTime);
        this._bgColor.copy(this._microBg);
        fogDensity = 0.01;

        // Track downward from stigma (y=7.2) along growing pollen tube down to ovule (y=3.55)!
        const followTube = THREE.MathUtils.smoothstep(microP, 0.05, 0.55);
        const focusOvule = THREE.MathUtils.smoothstep(microP, 0.5, 0.72);
        const yFocus = THREE.MathUtils.lerp(6.8, 3.55, followTube);
        const zDist = THREE.MathUtils.lerp(3.6, 2.35, focusOvule);

        this._camPos.set(0.15, yFocus, zDist);
        this._camTarget.set(0.0, yFocus, 0.05);
      }
    }

    // =========================================================================
    // SCENE 5 (86s - 110s): SEED AND FRUIT DEVELOPMENT + PARTHENOCARPY
    // =========================================================================
    else if (t < 110) {
      const p = (t - 86) / 24;

      if (p < 0.34) {
        // 86..94.2s: Post-fertilization flower wilting + ovary transforming into fleshy peach/mango cutaway
        const fp = p / 0.34;
        this.meadow.group.visible = true;
        this.heroFlower.group.visible = true;
        this._bgColor.copy(this._goldenSky);

        const wiltP = THREE.MathUtils.smoothstep(fp, 0.05, 0.5);
        const fruitP = THREE.MathUtils.smoothstep(fp, 0.25, 0.85);
        const cutOpenP = THREE.MathUtils.smoothstep(fp, 0.65, 0.96);

        this.heroFlower.applyState({
          cutawayAmount: 0.2,
          whorlHighlight: -1,
          wiltProgress: wiltP,
          fruitProgress: fruitP,
          fruitCutOpen: cutOpenP,
        });

        this._camPos.set(
          THREE.MathUtils.lerp(0.8, 0.4, fp),
          THREE.MathUtils.lerp(5.2, 4.75, fp),
          THREE.MathUtils.lerp(5.6, 3.3, fp)
        );
        this._camTarget.set(0, 4.65, 0);
      } else if (p < 0.68) {
        // 94.2..102.3s: Endospermic (Corn/Wheat) vs Non-Endospermic (Bean/Pea) Cutaways
        const sp = (p - 0.34) / 0.34;
        this.seedCompScene.group.visible = true;
        this.seedCompScene.updateSeeds(sp, elapsedRealTime);
        this._bgColor.copy(this._studioDark);
        fogDensity = 0.012;

        // Subtle pan from Endospermic (left) to Non-Endospermic (right) then centered comparison
        const panX = Math.sin(sp * Math.PI * 2) * 0.45;
        this._camPos.set(panX, 4.7, 5.4);
        this._camTarget.set(0, 4.55, 0);
      } else {
        // 102.3..110s: Parthenocarpic Fruit Development (Unfertilized ovary -> Banana & Pineapple)
        const pp = (p - 0.68) / 0.32;
        this.parthenoScene.group.visible = true;
        this.parthenoScene.updateParthenocarpy(pp, elapsedRealTime);
        this._bgColor.copy(this._studioDark);
        fogDensity = 0.012;

        this._camPos.set(THREE.MathUtils.lerp(-0.6, 0.35, pp), 4.75, 5.85);
        this._camTarget.set(0, 4.5, 0);
      }
    }

    // =========================================================================
    // FINAL SHOT (110s - 120s): RIPE FRUIT OPENING -> THRIVING PLANT IN GARDEN
    // =========================================================================
    else {
      const p = (t - 110) / 10;

      if (p < 0.52) {
        // 110..115.2s: Fully developed fruit opening to reveal gleaming seeds
        const fp = p / 0.52;
        this.finalFruitScene.group.visible = true;
        this.finalFruitScene.updateFinalFruit(fp, elapsedRealTime);
        this._bgColor.copy(this._studioDark).lerp(this._goldenSky, THREE.MathUtils.smoothstep(fp, 0.7, 1.0));
        fogDensity = 0.012;

        this._camPos.set(
          THREE.MathUtils.lerp(-0.3, 0.25, fp),
          4.55,
          THREE.MathUtils.lerp(3.4, 4.1, fp)
        );
        this._camTarget.set(0, 4.4, 0);
      } else {
        // 115.2..120s: Panoramic pullback to thriving flowering plant in sunlit natural garden
        const gp = (p - 0.52) / 0.48;
        this.meadow.group.visible = true;
        this.heroFlower.group.visible = true;
        this.heroFlower.applyState({
          cutawayAmount: 0,
          whorlHighlight: -1,
          wiltProgress: 0,
          fruitProgress: 0,
          fruitCutOpen: 0,
        });
        this.bee.group.visible = true;
        this.bee.group.position.set(Math.cos(elapsedRealTime * 1.4) * 1.2, 5.8, Math.sin(elapsedRealTime * 1.4) * 1.2);
        this.bee.group.lookAt(0, 5.2, 0);
        this.bee.group.scale.setScalar(0.8);
        this.bee.updateWingBeat(elapsedRealTime, 1);

        this._bgColor.copy(this._goldenSky);
        fogDensity = 0.018;

        this._camPos.set(
          THREE.MathUtils.lerp(0.6, -3.2, gp),
          THREE.MathUtils.lerp(5.1, 4.4, gp),
          THREE.MathUtils.lerp(4.2, 12.2, gp)
        );
        this._camTarget.set(0, THREE.MathUtils.lerp(4.6, 2.5, gp), 0);
      }
    }

    return {
      cameraPos: this._camPos,
      cameraTarget: this._camTarget,
      bgColor: this._bgColor,
      fogDensity,
      activeChapter,
    };
  }
}
