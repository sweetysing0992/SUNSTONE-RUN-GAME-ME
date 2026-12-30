import * as THREE from 'three';
import { TempleTextures } from './textures';
import { GAME_CONFIG, ObstacleKind } from './types';

export interface MaterialLibrary {
  road: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  stoneDark: THREE.MeshStandardMaterial;
  stoneTrimGold: THREE.MeshStandardMaterial;
  moss: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  warningAmber: THREE.MeshStandardMaterial;
  goldCoin: THREE.MeshPhysicalMaterial;
  goldInner: THREE.MeshStandardMaterial;
  flameOuter: THREE.MeshBasicMaterial;
  flameCore: THREE.MeshBasicMaterial;
  trunk: THREE.MeshStandardMaterial;
  foliageA: THREE.MeshStandardMaterial;
  foliageB: THREE.MeshStandardMaterial;
  distantHill: THREE.MeshStandardMaterial;
  pyramidStone: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createMaterials(tex: TempleTextures): MaterialLibrary {
  const road = new THREE.MeshStandardMaterial({
    map: tex.roadColor,
    bumpMap: tex.roadBump,
    bumpScale: 0.04,
    roughness: 0.86,
    metalness: 0.04,
  });

  const stone = new THREE.MeshStandardMaterial({
    map: tex.stoneColor,
    roughness: 0.88,
    metalness: 0.04,
  });

  const stoneDark = new THREE.MeshStandardMaterial({
    color: 0x5c4f3d,
    roughness: 0.92,
    metalness: 0.05,
  });

  const stoneTrimGold = new THREE.MeshStandardMaterial({
    color: 0xd9a83c,
    roughness: 0.34,
    metalness: 0.78,
  });

  const moss = new THREE.MeshStandardMaterial({
    color: 0x456e32,
    roughness: 0.96,
    metalness: 0.0,
  });

  const wood = new THREE.MeshStandardMaterial({
    map: tex.woodColor,
    roughness: 0.85,
    metalness: 0.03,
  });

  const warningAmber = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.45,
    roughness: 0.4,
    metalness: 0.3,
  });

  const goldCoin = new THREE.MeshPhysicalMaterial({
    color: 0xf5c542,
    emissive: 0x7c4a03,
    emissiveIntensity: 0.25,
    metalness: 0.92,
    roughness: 0.16,
    clearcoat: 0.5,
    clearcoatRoughness: 0.18,
  });

  const goldInner = new THREE.MeshStandardMaterial({
    color: 0xd98a16,
    emissive: 0x5c3200,
    emissiveIntensity: 0.3,
    metalness: 0.86,
    roughness: 0.32,
  });

  const flameOuter = new THREE.MeshBasicMaterial({
    color: 0xff7b1c,
    transparent: true,
    opacity: 0.92,
  });

  const flameCore = new THREE.MeshBasicMaterial({
    color: 0xfff3b0,
  });

  const trunk = new THREE.MeshStandardMaterial({
    color: 0x593d28,
    roughness: 0.94,
    metalness: 0.0,
  });

  const foliageA = new THREE.MeshStandardMaterial({
    color: 0x2e6432,
    roughness: 0.88,
    metalness: 0.0,
  });

  const foliageB = new THREE.MeshStandardMaterial({
    color: 0x457f37,
    roughness: 0.86,
    metalness: 0.0,
  });

  const distantHill = new THREE.MeshStandardMaterial({
    color: 0x3b6355,
    roughness: 0.96,
    metalness: 0.0,
  });

  const pyramidStone = new THREE.MeshStandardMaterial({
    color: 0x7e6d50,
    roughness: 0.9,
    metalness: 0.02,
  });

  const all = [
    road,
    stone,
    stoneDark,
    stoneTrimGold,
    moss,
    wood,
    warningAmber,
    goldCoin,
    goldInner,
    flameOuter,
    flameCore,
    trunk,
    foliageA,
    foliageB,
    distantHill,
    pyramidStone,
  ];

  return {
    road,
    stone,
    stoneDark,
    stoneTrimGold,
    moss,
    wood,
    warningAmber,
    goldCoin,
    goldInner,
    flameOuter,
    flameCore,
    trunk,
    foliageA,
    foliageB,
    distantHill,
    pyramidStone,
    dispose: () => {
      all.forEach((m) => m.dispose());
    },
  };
}

export interface ExplorerRig {
  root: THREE.Group;
  body: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  scarfA: THREE.Mesh;
  scarfB: THREE.Mesh;
  dispose: () => void;
}

export function buildExplorer(): ExplorerRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const jacketMat = new THREE.MeshStandardMaterial({ color: 0xc99c63, roughness: 0.78, metalness: 0.04 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf4ead5, roughness: 0.85, metalness: 0.0 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x3b4440, roughness: 0.86, metalness: 0.02 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x452a16, roughness: 0.62, metalness: 0.1 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xdba57e, roughness: 0.72, metalness: 0.0 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x6b472a, roughness: 0.76, metalness: 0.04 });
  const hatBandMat = new THREE.MeshStandardMaterial({ color: 0xd9a83c, roughness: 0.32, metalness: 0.72 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xcf4529, roughness: 0.82, metalness: 0.0 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x5c3c22, roughness: 0.78, metalness: 0.06 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.25, metalness: 0.9 });

  const geos: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  // Torso group pivoted at waist (y = 0.88)
  const torso = new THREE.Group();
  torso.position.y = 0.88;
  body.add(torso);

  const chestMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.62, 0.34)), jacketMat);
  chestMesh.position.y = 0.26;
  chestMesh.castShadow = true;
  torso.add(chestMesh);

  const beltMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.59, 0.09, 0.37)), bootMat);
  beltMesh.position.y = -0.02;
  torso.add(beltMesh);

  const buckleMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.1, 0.06)), buckleMat);
  buckleMesh.position.set(0, -0.02, -0.19);
  torso.add(buckleMesh);

  // Back satchel / expedition backpack (visible from chase cam!)
  const packMain = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.5, 0.24)), packMat);
  packMain.position.set(0, 0.27, 0.25);
  packMain.castShadow = true;
  torso.add(packMain);

  const packBedroll = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 10)), shirtMat);
  packBedroll.rotation.z = Math.PI / 2;
  packBedroll.position.set(0, 0.56, 0.25);
  packBedroll.castShadow = true;
  torso.add(packBedroll);

  const packStrapL = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.52, 0.06)), bootMat);
  packStrapL.position.set(-0.18, 0.27, 0.37);
  torso.add(packStrapL);

  const packStrapR = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.52, 0.06)), bootMat);
  packStrapR.position.set(0.18, 0.27, 0.37);
  torso.add(packStrapR);

  const packClasp = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.07, 0.04)), buckleMat);
  packClasp.position.set(0, 0.34, 0.38);
  torso.add(packClasp);

  // Fluttering red terracotta scarf (classic Temple Run chase readability!)
  const scarfWrap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.19, 0.21, 0.11, 12)), scarfMat);
  scarfWrap.position.y = 0.59;
  torso.add(scarfWrap);

  const scarfA = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.05, 0.52)), scarfMat);
  scarfA.position.set(0.08, 0.55, 0.36);
  scarfA.geometry.translate(0, 0, 0.24);
  torso.add(scarfA);

  const scarfB = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.045, 0.42)), scarfMat);
  scarfB.position.set(-0.08, 0.53, 0.34);
  scarfB.geometry.translate(0, 0, 0.19);
  torso.add(scarfB);

  // Head & Adventurer Hat
  const head = new THREE.Group();
  head.position.y = 0.65;
  torso.add(head);

  const skull = new THREE.Mesh(track(new THREE.SphereGeometry(0.22, 14, 12)), skinMat);
  skull.position.y = 0.16;
  skull.castShadow = true;
  head.add(skull);

  const hatBrim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.41, 0.44, 0.045, 16)), hatMat);
  hatBrim.position.y = 0.29;
  hatBrim.castShadow = true;
  head.add(hatBrim);

  const hatCrown = new THREE.Mesh(track(new THREE.CylinderGeometry(0.21, 0.25, 0.21, 14)), hatMat);
  hatCrown.position.y = 0.4;
  hatCrown.castShadow = true;
  head.add(hatCrown);

  const hatBand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.242, 0.254, 0.05, 14)), hatBandMat);
  hatBand.position.y = 0.33;
  head.add(hatBand);

  // Arms
  const buildArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.36, 0.5, 0);
    const upper = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.38, 0.16)), jacketMat);
    upper.position.y = -0.16;
    upper.castShadow = true;
    pivot.add(upper);

    const forearm = new THREE.Mesh(track(new THREE.BoxGeometry(0.13, 0.26, 0.13)), skinMat);
    forearm.position.set(0, -0.44, -0.02);
    pivot.add(forearm);

    const hand = new THREE.Mesh(track(new THREE.SphereGeometry(0.075, 8, 8)), skinMat);
    hand.position.set(0, -0.58, -0.03);
    pivot.add(hand);

    return pivot;
  };

  const armL = buildArm(-1);
  const armR = buildArm(1);
  torso.add(armL, armR);

  // Legs (hip pivot at y = 0.86)
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.16, 0.86, 0);

    const thigh = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.46, 0.21)), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    pivot.add(thigh);

    const calf = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.34, 0.19)), pantsMat);
    calf.position.y = -0.58;
    calf.castShadow = true;
    pivot.add(calf);

    const boot = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.16, 0.32)), bootMat);
    boot.position.set(0, -0.78, -0.05);
    boot.castShadow = true;
    pivot.add(boot);

    return pivot;
  };

  const legL = buildLeg(-1);
  const legR = buildLeg(1);
  body.add(legL, legR);

  const mats = [
    jacketMat,
    shirtMat,
    pantsMat,
    bootMat,
    skinMat,
    hatMat,
    hatBandMat,
    scarfMat,
    packMat,
    buckleMat,
  ];

  return {
    root,
    body,
    torso,
    head,
    armL,
    armR,
    legL,
    legR,
    scarfA,
    scarfB,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export interface SharedGeometries {
  coinRim: THREE.CylinderGeometry;
  coinFace: THREE.CylinderGeometry;
  coinCore: THREE.OctahedronGeometry;
  flameCone: THREE.ConeGeometry;
  flameInner: THREE.ConeGeometry;
  // Barrier
  barrierBase: THREE.BoxGeometry;
  barrierBar: THREE.BoxGeometry;
  barrierTrim: THREE.BoxGeometry;
  barrierCap: THREE.BoxGeometry;
  // Log
  logTrunk: THREE.CylinderGeometry;
  logMoss: THREE.BoxGeometry;
  logBand: THREE.CylinderGeometry;
  logStub: THREE.CylinderGeometry;
  // Brazier
  brazierTrough: THREE.BoxGeometry;
  brazierRim: THREE.BoxGeometry;
  brazierCoal: THREE.BoxGeometry;
  // Pillar
  pillarPlinth: THREE.BoxGeometry;
  pillarShaft: THREE.BoxGeometry;
  pillarFrieze: THREE.BoxGeometry;
  pillarCrown: THREE.BoxGeometry;
  pillarMoss: THREE.BoxGeometry;
  pillarEye: THREE.BoxGeometry;
  pillarMouth: THREE.BoxGeometry;
  dispose: () => void;
}

export function createSharedGeometries(): SharedGeometries {
  const coinRim = new THREE.CylinderGeometry(0.46, 0.46, 0.12, 20);
  coinRim.rotateX(Math.PI / 2);

  const coinFace = new THREE.CylinderGeometry(0.32, 0.32, 0.14, 16);
  coinFace.rotateX(Math.PI / 2);

  const coinCore = new THREE.OctahedronGeometry(0.14, 0);

  const flameCone = new THREE.ConeGeometry(0.22, 0.62, 7);
  const flameInner = new THREE.ConeGeometry(0.11, 0.36, 6);

  const barrierBase = new THREE.BoxGeometry(0.42, 1.05, 0.62);
  const barrierBar = new THREE.BoxGeometry(2.15, 0.52, 0.44);
  const barrierTrim = new THREE.BoxGeometry(2.2, 0.14, 0.48);
  const barrierCap = new THREE.BoxGeometry(0.5, 0.14, 0.7);

  const logTrunk = new THREE.CylinderGeometry(0.44, 0.48, 2.25, 12);
  logTrunk.rotateZ(Math.PI / 2);
  const logMoss = new THREE.BoxGeometry(1.1, 0.14, 0.5);
  const logBand = new THREE.CylinderGeometry(0.48, 0.48, 0.14, 12);
  logBand.rotateZ(Math.PI / 2);
  const logStub = new THREE.CylinderGeometry(0.11, 0.16, 0.42, 8);

  const brazierTrough = new THREE.BoxGeometry(2.05, 0.58, 0.82);
  const brazierRim = new THREE.BoxGeometry(2.18, 0.12, 0.94);
  const brazierCoal = new THREE.BoxGeometry(1.86, 0.1, 0.66);

  const pillarPlinth = new THREE.BoxGeometry(2.06, 0.55, 1.55);
  const pillarShaft = new THREE.BoxGeometry(1.74, 3.2, 1.25);
  const pillarFrieze = new THREE.BoxGeometry(1.88, 0.26, 1.38);
  const pillarCrown = new THREE.BoxGeometry(2.04, 0.44, 1.48);
  const pillarMoss = new THREE.BoxGeometry(1.72, 0.2, 1.18);
  const pillarEye = new THREE.BoxGeometry(0.28, 0.18, 0.12);
  const pillarMouth = new THREE.BoxGeometry(0.76, 0.14, 0.1);

  const all: THREE.BufferGeometry[] = [
    coinRim,
    coinFace,
    coinCore,
    flameCone,
    flameInner,
    barrierBase,
    barrierBar,
    barrierTrim,
    barrierCap,
    logTrunk,
    logMoss,
    logBand,
    logStub,
    brazierTrough,
    brazierRim,
    brazierCoal,
    pillarPlinth,
    pillarShaft,
    pillarFrieze,
    pillarCrown,
    pillarMoss,
    pillarEye,
    pillarMouth,
  ];

  return {
    coinRim,
    coinFace,
    coinCore,
    flameCone,
    flameInner,
    barrierBase,
    barrierBar,
    barrierTrim,
    barrierCap,
    logTrunk,
    logMoss,
    logBand,
    logStub,
    brazierTrough,
    brazierRim,
    brazierCoal,
    pillarPlinth,
    pillarShaft,
    pillarFrieze,
    pillarCrown,
    pillarMoss,
    pillarEye,
    pillarMouth,
    dispose: () => {
      all.forEach((g) => g.dispose());
    },
  };
}

export function buildCoin(mats: MaterialLibrary, shared: SharedGeometries): THREE.Group {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(shared.coinRim, mats.goldCoin);
  const face = new THREE.Mesh(shared.coinFace, mats.goldInner);
  const core = new THREE.Mesh(shared.coinCore, mats.goldCoin);
  g.add(rim, face, core);
  return g;
}

export interface ObstacleMeshBundle {
  group: THREE.Group;
  flames: THREE.Mesh[];
  height: number;
  halfWidth: number;
  halfDepth: number;
  jumpable: boolean;
}

export function buildObstacle(
  kind: ObstacleKind,
  mats: MaterialLibrary,
  shared: SharedGeometries,
): ObstacleMeshBundle {
  const group = new THREE.Group();
  const flames: THREE.Mesh[] = [];

  if (kind === 'barrier') {
    // Low carved stone & timber barricade (clear jump target!)
    const baseL = new THREE.Mesh(shared.barrierBase, mats.stone);
    baseL.position.set(-0.9, 0.525, 0);
    baseL.castShadow = true;
    baseL.receiveShadow = true;

    const baseR = new THREE.Mesh(shared.barrierBase, mats.stone);
    baseR.position.set(0.9, 0.525, 0);
    baseR.castShadow = true;
    baseR.receiveShadow = true;

    const bar = new THREE.Mesh(shared.barrierBar, mats.stoneDark);
    bar.position.set(0, 0.56, 0);
    bar.castShadow = true;

    const topTrim = new THREE.Mesh(shared.barrierTrim, mats.warningAmber);
    topTrim.position.set(0, 0.89, 0);

    const capL = new THREE.Mesh(shared.barrierCap, mats.moss);
    capL.position.set(-0.9, 1.08, 0);

    const capR = new THREE.Mesh(shared.barrierCap, mats.moss);
    capR.position.set(0.9, 1.08, 0);

    group.add(baseL, baseR, bar, topTrim, capL, capR);

    return { group, flames, height: 0.96, halfWidth: 0.96, halfDepth: 0.3, jumpable: true };
  }

  if (kind === 'log') {
    // Fallen mossy jungle log spanning one lane
    const trunk = new THREE.Mesh(shared.logTrunk, mats.wood);
    trunk.position.y = 0.48;
    trunk.castShadow = true;
    trunk.receiveShadow = true;

    const mossTop = new THREE.Mesh(shared.logMoss, mats.moss);
    mossTop.position.set(-0.25, 0.91, 0);

    const bandL = new THREE.Mesh(shared.logBand, mats.stoneTrimGold);
    bandL.position.set(-0.82, 0.48, 0);

    const bandR = new THREE.Mesh(shared.logBand, mats.stoneTrimGold);
    bandR.position.set(0.82, 0.48, 0);

    const stub = new THREE.Mesh(shared.logStub, mats.wood);
    stub.position.set(0.35, 0.85, 0.15);
    stub.rotation.set(0.3, 0, -0.45);

    group.add(trunk, mossTop, bandL, bandR, stub);

    return { group, flames, height: 0.92, halfWidth: 0.98, halfDepth: 0.38, jumpable: true };
  }

  if (kind === 'brazier') {
    // Wide low fire trough with flickering twin flames (jumpable!)
    const trough = new THREE.Mesh(shared.brazierTrough, mats.stoneDark);
    trough.position.y = 0.29;
    trough.castShadow = true;
    trough.receiveShadow = true;

    const rim = new THREE.Mesh(shared.brazierRim, mats.stoneTrimGold);
    rim.position.y = 0.62;

    const coalBed = new THREE.Mesh(shared.brazierCoal, mats.warningAmber);
    coalBed.position.y = 0.64;

    group.add(trough, rim, coalBed);

    for (const fx of [-0.56, 0, 0.56]) {
      const f = new THREE.Mesh(shared.flameCone, mats.flameOuter);
      f.position.set(fx, 0.94, 0);
      const fc = new THREE.Mesh(shared.flameInner, mats.flameCore);
      fc.position.set(fx, 0.84, 0);
      group.add(f, fc);
      flames.push(f, fc);
    }

    return { group, flames, height: 0.92, halfWidth: 0.95, halfDepth: 0.36, jumpable: true };
  }

  // Tall unjumpable monolith / temple idol pillar
  const plinth = new THREE.Mesh(shared.pillarPlinth, mats.stoneDark);
  plinth.position.y = 0.275;
  plinth.castShadow = true;
  plinth.receiveShadow = true;

  const shaft = new THREE.Mesh(shared.pillarShaft, mats.stone);
  shaft.position.y = 2.1;
  shaft.castShadow = true;
  shaft.receiveShadow = true;

  const frieze = new THREE.Mesh(shared.pillarFrieze, mats.stoneTrimGold);
  frieze.position.y = 1.65;

  const crown = new THREE.Mesh(shared.pillarCrown, mats.stoneDark);
  crown.position.y = 3.85;
  crown.castShadow = true;

  const mossCap = new THREE.Mesh(shared.pillarMoss, mats.moss);
  mossCap.position.y = 4.14;

  // Carved glowing amber idol eyes facing player (+Z)
  const eyeL = new THREE.Mesh(shared.pillarEye, mats.warningAmber);
  eyeL.position.set(-0.34, 2.55, 0.62);
  const eyeR = new THREE.Mesh(shared.pillarEye, mats.warningAmber);
  eyeR.position.set(0.34, 2.55, 0.62);
  const mouth = new THREE.Mesh(shared.pillarMouth, mats.stoneDark);
  mouth.position.set(0, 2.1, 0.62);

  group.add(plinth, shaft, frieze, crown, mossCap, eyeL, eyeR, mouth);

  return { group, flames, height: 4.3, halfWidth: 0.9, halfDepth: 0.62, jumpable: false };
}

export interface RoadSegmentBundle {
  group: THREE.Group;
  flames: THREE.Mesh[];
}

export function buildRoadSegment(
  index: number,
  mats: MaterialLibrary,
  shared: SharedGeometries,
): RoadSegmentBundle {
  const group = new THREE.Group();
  const flames: THREE.Mesh[] = [];
  const L = GAME_CONFIG.SEGMENT_LENGTH;
  const W = GAME_CONFIG.ROAD_WIDTH;

  // Main walkable carved sandstone deck
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(W, L), mats.road);
  deck.rotation.x = -Math.PI / 2;
  deck.position.y = 0;
  deck.receiveShadow = true;
  group.add(deck);

  // Solid underside viaduct slab
  const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 1.4, L + 0.08), mats.stoneDark);
  slab.position.y = -0.71;
  group.add(slab);

  // Left & Right raised carved stone parapets
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.9, L + 0.05), mats.stone);
    wall.position.set(side * (W * 0.5 + 0.25), 0.35, 0);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.14, L + 0.05), mats.stoneTrimGold);
    trim.position.set(side * (W * 0.5 + 0.25), 0.82, 0);
    group.add(trim);

    // Tall corner piers supporting the temple viaduct
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.4, 22, 1.4), mats.stoneDark);
    pier.position.set(side * (W * 0.5 + 0.5), -11.2, 0);
    group.add(pier);

    // Side torch brazier pedestals
    for (const pz of [-L * 0.25, L * 0.25]) {
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.95, 0.78), mats.stoneDark);
      ped.position.set(side * (W * 0.5 + 0.32), 1.32, pz);
      ped.castShadow = true;
      group.add(ped);

      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.26, 0.24, 8), mats.stoneTrimGold);
      bowl.position.set(side * (W * 0.5 + 0.32), 1.9, pz);
      group.add(bowl);

      const flame = new THREE.Mesh(shared.flameCone, mats.flameOuter);
      flame.position.set(side * (W * 0.5 + 0.32), 2.25, pz);
      const core = new THREE.Mesh(shared.flameInner, mats.flameCore);
      core.position.set(side * (W * 0.5 + 0.32), 2.16, pz);
      group.add(flame, core);
      flames.push(flame, core);
    }
  }

  // Every other segment gets a grand ancient temple archway gate overhead
  if (index % 2 === 0) {
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.15, 7.6, 1.15), mats.stone);
      col.position.set(side * (W * 0.5 + 0.52), 3.8, 0);
      col.castShadow = true;
      col.receiveShadow = true;
      group.add(col);

      const colCap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.45, 1.42), mats.stoneTrimGold);
      colCap.position.set(side * (W * 0.5 + 0.52), 7.65, 0);
      group.add(colCap);
    }

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(W + 3.2, 1.2, 1.35), mats.stoneDark);
    lintel.position.set(0, 8.2, 0);
    lintel.castShadow = true;
    group.add(lintel);

    const crest = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.75, 1.55), mats.stone);
    crest.position.set(0, 9.15, 0);
    group.add(crest);

    const sunEmblem = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.22, 16), mats.stoneTrimGold);
    sunEmblem.rotation.x = Math.PI / 2;
    sunEmblem.position.set(0, 9.15, 0.75);
    group.add(sunEmblem);

    // Hanging moss vines from lintel
    for (const vx of [-2.8, -1.2, 1.9, 3.1]) {
      const vine = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.4 + Math.abs(vx) * 0.22, 0.16), mats.moss);
      vine.position.set(vx, 7.1, 0.62);
      group.add(vine);
    }
  }

  // Lush jungle canopy & canyon ledges flanking the viaduct
  for (const side of [-1, 1]) {
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(14, 16, L + 0.4), mats.distantHill);
    ledge.position.set(side * (W * 0.5 + 11.2), -8.8, 0);
    group.add(ledge);

    for (let t = 0; t < 2; t++) {
      const tx = side * (W * 0.5 + 4.8 + ((index + t) % 3) * 2.1);
      const tz = (t === 0 ? -4.8 : 5.2) + ((index % 2) * 1.4 - 0.7);
      const tree = buildJungleTree(mats, (index + t) % 2 === 0);
      const s = 0.85 + ((index * 7 + t * 3) % 5) * 0.12;
      tree.scale.set(s, s, s);
      tree.position.set(tx, -1.0, tz);
      group.add(tree);
    }
  }

  return { group, flames };
}

function buildJungleTree(mats: MaterialLibrary, variant: boolean): THREE.Group {
  const tree = new THREE.Group();
  const trunkH = variant ? 6.8 : 5.4;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.58, trunkH, 7), mats.trunk);
  trunk.position.y = trunkH * 0.5;
  tree.add(trunk);

  const fMat = variant ? mats.foliageA : mats.foliageB;
  const altMat = variant ? mats.foliageB : mats.foliageA;

  const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 0), fMat);
  crown1.scale.set(1.25, 0.7, 1.25);
  crown1.position.y = trunkH + 0.4;
  tree.add(crown1);

  const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75, 0), altMat);
  crown2.scale.set(1.2, 0.72, 1.1);
  crown2.position.set(1.0, trunkH - 0.3, 0.7);
  tree.add(crown2);

  const crown3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 0), fMat);
  crown3.position.set(-1.1, trunkH - 0.1, -0.5);
  tree.add(crown3);

  return tree;
}

export function buildHorizonBackdrop(mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();

  // Iconic distant stepped temple pyramid centered on the horizon!
  const pyr = new THREE.Group();
  pyr.position.set(0, -14, -145);
  for (let tier = 0; tier < 6; tier++) {
    const w = 52 - tier * 7.2;
    const h = 5.6;
    const step = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mats.pyramidStone);
    step.position.y = tier * h + h * 0.5;
    pyr.add(step);
  }
  const shrine = new THREE.Mesh(new THREE.BoxGeometry(10, 7.5, 9), mats.stone);
  shrine.position.y = 6 * 5.6 + 3.75;
  pyr.add(shrine);

  const crownGlow = new THREE.Mesh(new THREE.BoxGeometry(11, 0.9, 10), mats.stoneTrimGold);
  crownGlow.position.y = 6 * 5.6 + 7.7;
  pyr.add(crownGlow);
  group.add(pyr);

  // Flanking misty jungle mountain ridges
  const ridgeConfigs = [
    { x: -62, z: -125, r: 42, h: 48 },
    { x: 65, z: -128, r: 46, h: 52 },
    { x: -115, z: -155, r: 58, h: 66 },
    { x: 118, z: -150, r: 55, h: 62 },
  ];
  for (const rc of ridgeConfigs) {
    const peak = new THREE.Mesh(new THREE.ConeGeometry(rc.r, rc.h, 7), mats.distantHill);
    peak.position.set(rc.x, rc.h * 0.3 - 14, rc.z);
    group.add(peak);
  }

  // Radiant golden sun disc on the upper horizon
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xffe49c, fog: false });
  const sun = new THREE.Mesh(new THREE.CircleGeometry(14, 32), sunMat);
  sun.position.set(22, 34, -170);
  group.add(sun);

  return group;
}
