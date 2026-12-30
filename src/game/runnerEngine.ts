import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import {
  buildCoin,
  buildExplorer,
  buildHorizonBackdrop,
  buildObstacle,
  buildRoadSegment,
  createMaterials,
  createSharedGeometries,
  ExplorerRig,
  MaterialLibrary,
  ObstacleMeshBundle,
  RoadSegmentBundle,
  SharedGeometries,
} from './models';
import { createTempleTextures, TempleTextures } from './textures';
import {
  GAME_CONFIG,
  GamePhase,
  HudSnapshot,
  loadPersistedStats,
  ObstacleKind,
  savePersistedStats,
} from './types';

interface ActiveObstacle {
  kind: ObstacleKind;
  bundle: ObstacleMeshBundle;
  lane: number; // -1, 0, 1
  z: number;
}

interface ActiveCoin {
  mesh: THREE.Group;
  lane: number;
  x: number;
  baseY: number;
  z: number;
  phase: number;
  collected: boolean;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
}

const _colorTemp = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class RunnerEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private sound: SoundEngine;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private keyLight!: THREE.DirectionalLight;
  private textures!: TempleTextures;
  private mats!: MaterialLibrary;
  private sharedGeos!: SharedGeometries;
  private explorer!: ExplorerRig;
  private contactShadow!: THREE.Mesh;
  private horizon!: THREE.Group;

  private roadSegments: RoadSegmentBundle[] = [];
  private activeObstacles: ActiveObstacle[] = [];
  private activeCoins: ActiveCoin[] = [];
  private particles: Particle[] = [];
  private dustMotes!: THREE.Points;

  private isSoftwareGl = false;
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private lastHudEmit = 0;

  // Game state
  private phase: GamePhase = 'title';
  private score = 0;
  private coins = 0;
  private distance = 0;
  private speed: number = GAME_CONFIG.START_SPEED;
  private bestScore = 0;
  private totalCoins = 0;
  private isNewBest = false;
  private streak = 0;
  private lastCoinTime = -10;
  private webglError = false;

  // Player kinematics
  private targetLane = 0; // -1, 0, 1
  private playerX = 0;
  private playerY = 0;
  private velY = 0;
  private grounded = true;
  private jumpBufferTimer = 0;
  private runCycle = 0;
  private squashY = 1;
  private bankAngle = 0;
  private crashTimer = 0;
  private crashVelY = 0;
  private shakeTime = 0;
  private shakeMagnitude = 0;

  // Spawner state
  private nextSpawnZ = -34;
  private patternIndex = 0;

  // Pointer/Touch tracking
  private activePointerId: number | null = null;
  private touchStartX = 0;
  private touchStartY = 0;
  private touchStartTime = 0;
  private swipeHandled = false;

  // Shared particle geometries & materials
  private sparkGeo!: THREE.OctahedronGeometry;
  private sparkMat!: THREE.MeshBasicMaterial;
  private dustGeo!: THREE.BoxGeometry;
  private dustMat!: THREE.MeshBasicMaterial;
  private rubbleMat!: THREE.MeshStandardMaterial;
  private shadowGeo!: THREE.PlaneGeometry;
  private shadowMat!: THREE.MeshBasicMaterial;

  // Bound event listeners
  private boundResize = () => this.handleResize();
  private boundKeyDown = (e: KeyboardEvent) => this.handleKeyDown(e);
  private boundPointerDown = (e: PointerEvent) => this.handlePointerDown(e);
  private boundPointerMove = (e: PointerEvent) => this.handlePointerMove(e);
  private boundPointerUp = (e: PointerEvent) => this.handlePointerUp(e);
  private boundPointerCancel = () => this.resetPointerState();
  private boundContextLost = (e: Event) => {
    e.preventDefault();
    this.webglError = true;
    this.emitHud(true);
  };
  private boundContextRestored = () => {
    this.webglError = false;
    this.emitHud(true);
  };

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    const stats = loadPersistedStats();
    this.bestScore = stats.bestScore;
    this.totalCoins = stats.totalCoins;
    this.sound = new SoundEngine(stats.muted);

    this.initScene();
    this.bindEvents();
    this.emitHud(true);

    this.lastTime = performance.now();
    this.startLoop();
  }

  private initScene(): void {
    this.isSoftwareGl = detectSoftwareGl();

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      this.webglError = true;
      this.emitHud(true);
      return;
    }

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    // Procedural textures & materials
    this.textures = createTempleTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.mats = createMaterials(this.textures);
    this.sharedGeos = createSharedGeometries();

    // Sky backdrop & matching warm golden-turquoise haze fog
    this.scene.background = this.textures.skyTex;
    this.scene.fog = new THREE.FogExp2(0xd8b279, 0.0085);

    // Studio environment map for gleaming gold coins & bronze trim
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Camera tuned for portrait mobile AND desktop viewports
    this.camera = new THREE.PerspectiveCamera(this.computeBaseFov(w, h), w / h, 0.2, 260);
    this.camera.position.set(0, 5.4, 9.6);
    this.camera.lookAt(0, 1.5, -10);

    // Warm golden sunlight key light + cool jungle-sky hemisphere fill
    const hemi = new THREE.HemisphereLight(0x9bd0db, 0x5c4a2d, 0.95);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xfff0c8, 2.25);
    this.keyLight.position.set(14, 24, 14);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 85;
    this.keyLight.shadow.camera.left = -16;
    this.keyLight.shadow.camera.right = 16;
    this.keyLight.shadow.camera.top = 28;
    this.keyLight.shadow.camera.bottom = -16;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);

    // Subtle warm backlight rim for player silhouette pop
    const rimLight = new THREE.DirectionalLight(0xffcb74, 0.65);
    rimLight.position.set(-10, 8, -22);
    this.scene.add(rimLight);

    // Horizon backdrop (distant pyramid, mountain ridges, sun disc)
    this.horizon = buildHorizonBackdrop(this.mats);
    this.scene.add(this.horizon);

    // Build initial seamless road segments
    for (let i = 0; i < GAME_CONFIG.SEGMENT_COUNT; i++) {
      const seg = buildRoadSegment(i, this.mats, this.sharedGeos);
      seg.group.position.z = -i * GAME_CONFIG.SEGMENT_LENGTH + 10;
      this.scene.add(seg.group);
      this.roadSegments.push(seg);
    }

    // Build Explorer character
    this.explorer = buildExplorer();
    this.scene.add(this.explorer.root);

    // Grounded contact shadow directly underneath player (scales/fades with jump height!)
    this.shadowGeo = new THREE.PlaneGeometry(1.45, 1.45);
    this.shadowGeo.rotateX(-Math.PI / 2);
    this.shadowMat = new THREE.MeshBasicMaterial({
      map: this.textures.shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.62,
    });
    this.contactShadow = new THREE.Mesh(this.shadowGeo, this.shadowMat);
    this.contactShadow.position.y = 0.025;
    this.scene.add(this.contactShadow);

    // Ambient floating golden jungle dust motes
    this.createDustMotes();

    // Shared particle assets
    this.sparkGeo = new THREE.OctahedronGeometry(0.11, 0);
    this.sparkMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
    this.dustGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    this.dustMat = new THREE.MeshBasicMaterial({ color: 0xe6d3aa, transparent: true, opacity: 0.72 });
    this.rubbleMat = new THREE.MeshStandardMaterial({ color: 0xa68d68, roughness: 0.9 });

    // Seed initial gentle coins visible on the title screen path!
    this.seedTitleCoins();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private computeBaseFov(width: number, height: number): number {
    const aspect = width / Math.max(1, height);
    // Slightly wider vertical FOV on narrow portrait phones so all 3 lanes stay unmistakably clear!
    if (aspect < 0.7) return 68;
    if (aspect < 1.0) return 62;
    return 54;
  }

  private createDustMotes(): void {
    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 28;
      positions[i * 3 + 1] = 0.8 + Math.random() * 8.5;
      positions[i * 3 + 2] = -Math.random() * 80 + 8;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffe7a8,
      size: 0.16,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    });
    this.dustMotes = new THREE.Points(geo, mat);
    this.scene.add(this.dustMotes);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.boundResize);
    window.addEventListener('keydown', this.boundKeyDown);
    const el = this.renderer?.domElement;
    if (el) {
      el.addEventListener('pointerdown', this.boundPointerDown);
      el.addEventListener('pointermove', this.boundPointerMove);
      el.addEventListener('pointerup', this.boundPointerUp);
      el.addEventListener('pointercancel', this.boundPointerCancel);
      el.addEventListener('webglcontextlost', this.boundContextLost);
      el.addEventListener('webglcontextrestored', this.boundContextRestored);
    }
  }

  private handleResize(): void {
    if (!this.renderer || !this.camera) return;
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.fov = this.computeBaseFov(w, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    this.sound.unlock();

    if (this.phase === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
      this.startRun();
      return;
    }
    if (this.phase === 'gameover' && (e.code === 'Space' || e.code === 'Enter')) {
      this.startRun();
      return;
    }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.phase === 'playing') this.pauseRun();
      else if (this.phase === 'paused') this.resumeRun();
      return;
    }
    if (this.phase !== 'playing') return;

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.switchLane(-1);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.switchLane(1);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') this.requestJump();
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') this.requestFastDrop();
  }

  private handlePointerDown(e: PointerEvent): void {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    if (this.activePointerId !== null) return;
    this.activePointerId = e.pointerId;
    this.touchStartX = e.clientX;
    this.touchStartY = e.clientY;
    this.touchStartTime = performance.now();
    this.swipeHandled = false;
  }

  private handlePointerMove(e: PointerEvent): void {
    if (this.phase !== 'playing') return;
    if (e.pointerId !== this.activePointerId || this.swipeHandled) return;

    const dx = e.clientX - this.touchStartX;
    const dy = e.clientY - this.touchStartY;
    const threshold = GAME_CONFIG.SWIPE_THRESHOLD_PX;

    if (Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy) * 0.9) {
      this.swipeHandled = true;
      this.switchLane(dx < 0 ? -1 : 1);
      // Allow chained rapid swipe without lifting finger
      this.touchStartX = e.clientX;
      this.touchStartY = e.clientY;
      this.swipeHandled = false;
    } else if (dy <= -threshold * 1.15 && Math.abs(dy) > Math.abs(dx) * 1.15) {
      this.swipeHandled = true;
      this.requestJump();
    } else if (dy >= threshold * 1.25 && Math.abs(dy) > Math.abs(dx) * 1.15) {
      this.swipeHandled = true;
      this.requestFastDrop();
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    if (e.pointerId !== this.activePointerId) return;
    if (this.phase === 'playing' && !this.swipeHandled) {
      const elapsedMs = performance.now() - this.touchStartTime;
      const dx = Math.abs(e.clientX - this.touchStartX);
      const dy = Math.abs(e.clientY - this.touchStartY);
      // Crisp tap anywhere on screen jumps!
      if (elapsedMs < 320 && dx < GAME_CONFIG.SWIPE_THRESHOLD_PX && dy < GAME_CONFIG.SWIPE_THRESHOLD_PX) {
        this.requestJump();
      }
    }
    this.resetPointerState();
  }

  private resetPointerState(): void {
    this.activePointerId = null;
    this.swipeHandled = false;
  }

  public startRun(): void {
    this.sound.unlock();
    this.clearDynamicEntities();

    this.phase = 'playing';
    this.score = 0;
    this.coins = 0;
    this.distance = 0;
    this.speed = GAME_CONFIG.START_SPEED;
    this.isNewBest = false;
    this.streak = 0;
    this.lastCoinTime = -10;

    this.targetLane = 0;
    this.playerX = 0;
    this.playerY = 0;
    this.velY = 0;
    this.grounded = true;
    this.jumpBufferTimer = 0;
    this.squashY = 1;
    this.bankAngle = 0;
    this.crashTimer = 0;
    this.crashVelY = 0;
    this.shakeTime = 0;

    this.explorer.root.position.set(0, 0, 0);
    this.explorer.root.rotation.set(0, 0, 0);
    this.explorer.body.rotation.set(0, 0, 0);
    this.explorer.body.position.set(0, 0, 0);

    // Friendly opening coin ribbon so the player feels rewarded immediately
    for (let i = 0; i < 4; i++) {
      this.spawnCoin(0, 1.05, -14 - i * 2.8);
    }

    this.nextSpawnZ = -34;
    this.patternIndex = 0;
    this.populateAhead();

    this.lastTime = performance.now();
    this.emitHud(true);
  }

  public pauseRun(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.resetPointerState();
    this.emitHud(true);
  }

  public resumeRun(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.lastTime = performance.now();
    this.emitHud(true);
  }

  public toggleMute(): void {
    this.sound.unlock();
    const next = !this.sound.isMuted();
    this.sound.setMuted(next);
    savePersistedStats({
      bestScore: this.bestScore,
      totalCoins: this.totalCoins,
      muted: next,
    });
    this.emitHud(true);
  }

  public switchLane(dir: -1 | 1): void {
    if (this.phase !== 'playing') return;
    const next = Math.max(-1, Math.min(1, this.targetLane + dir));
    if (next !== this.targetLane) {
      this.targetLane = next;
      this.sound.playLaneSwitch();
    }
  }

  public requestJump(): void {
    if (this.phase !== 'playing') return;
    if (this.grounded) {
      this.executeJump();
    } else {
      this.jumpBufferTimer = GAME_CONFIG.JUMP_BUFFER_SEC;
    }
  }

  public requestFastDrop(): void {
    if (this.phase !== 'playing' || this.grounded) return;
    if (this.velY > GAME_CONFIG.FAST_DROP_VELOCITY) {
      this.velY = GAME_CONFIG.FAST_DROP_VELOCITY;
    }
  }

  private executeJump(): void {
    this.grounded = false;
    this.velY = GAME_CONFIG.JUMP_VELOCITY;
    this.jumpBufferTimer = 0;
    this.squashY = 1.24;
    this.sound.playJump();
  }

  private clearDynamicEntities(): void {
    for (const obs of this.activeObstacles) {
      this.scene.remove(obs.bundle.group);
    }
    this.activeObstacles = [];

    for (const c of this.activeCoins) {
      this.scene.remove(c.mesh);
    }
    this.activeCoins = [];

    for (const p of this.particles) {
      this.scene.remove(p.mesh);
    }
    this.particles = [];
  }

  private seedTitleCoins(): void {
    // Show welcoming gleaming sun coins down the center path on title screen
    for (let i = 0; i < 6; i++) {
      this.spawnCoin(0, 1.05, -10 - i * 3.4);
    }
    for (let i = 0; i < 3; i++) {
      this.spawnCoin(-1, 1.05, -22 - i * 3.6);
      this.spawnCoin(1, 1.05, -22 - i * 3.6);
    }
  }

  private spawnObstacle(kind: ObstacleKind, lane: number, z: number): void {
    const bundle = buildObstacle(kind, this.mats, this.sharedGeos);
    bundle.group.position.set(lane * GAME_CONFIG.LANE_WIDTH, 0, z);
    this.scene.add(bundle.group);
    this.activeObstacles.push({ kind, bundle, lane, z });
  }

  private spawnCoin(lane: number, y: number, z: number): void {
    const mesh = buildCoin(this.mats, this.sharedGeos);
    const x = lane * GAME_CONFIG.LANE_WIDTH;
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.activeCoins.push({
      mesh,
      lane,
      x,
      baseY: y,
      z,
      phase: z * 0.25 + lane,
      collected: false,
    });
  }

  private spawnCoinArcOver(lane: number, z: number): void {
    const offsets = [-3.4, -1.7, 0, 1.7, 3.4];
    const heights = [1.25, 2.25, 2.75, 2.25, 1.25];
    for (let i = 0; i < offsets.length; i++) {
      this.spawnCoin(lane, heights[i], z + offsets[i]);
    }
  }

  private spawnCoinLine(lane: number, startZ: number, count: number, spacing = 2.6): void {
    for (let i = 0; i < count; i++) {
      this.spawnCoin(lane, 1.05, startZ - i * spacing);
    }
  }

  private populateAhead(): void {
    const horizonSpawnZ = -135;
    while (this.nextSpawnZ > horizonSpawnZ) {
      const z = this.nextSpawnZ;
      const progress = Math.min(1, this.distance / 1100);
      this.spawnPattern(z, progress);
      // Spacing scales slightly wider at top speeds so reactions remain fair & rhythmic
      const speedFactor = (this.speed - GAME_CONFIG.START_SPEED) / (GAME_CONFIG.MAX_SPEED - GAME_CONFIG.START_SPEED);
      const baseGap = 15.5 + speedFactor * 8.5 - progress * 2.2;
      const gap = baseGap + Math.random() * 4.5;
      this.nextSpawnZ -= Math.max(13.5, gap);
      this.patternIndex++;
    }
  }

  private spawnPattern(z: number, difficulty: number): void {
    const lanes = [-1, 0, 1];
    const jumpables: ObstacleKind[] = ['barrier', 'log', 'brazier'];
    const pickJumpable = () => jumpables[Math.floor(Math.random() * jumpables.length)];

    // Gentle ramp in first couple rows
    if (this.patternIndex < 2) {
      const lane = lanes[Math.floor(Math.random() * 3)];
      this.spawnObstacle(pickJumpable(), lane, z);
      this.spawnCoinArcOver(lane, z);
      return;
    }

    const roll = Math.random();

    if (roll < 0.28) {
      // Single jumpable obstacle with inviting coin arc over it
      const lane = lanes[Math.floor(Math.random() * 3)];
      this.spawnObstacle(pickJumpable(), lane, z);
      this.spawnCoinArcOver(lane, z);

      // Optional coin ribbon down another lane
      const sideLanes = lanes.filter((l) => l !== lane);
      if (Math.random() < 0.55) {
        this.spawnCoinLine(sideLanes[Math.floor(Math.random() * sideLanes.length)], z + 2, 4, 2.5);
      }
    } else if (roll < 0.52) {
      // Single tall monolith pillar blocking one lane, coin trail leading around it
      const blockLane = lanes[Math.floor(Math.random() * 3)];
      this.spawnObstacle('pillar', blockLane, z);
      const openLanes = lanes.filter((l) => l !== blockLane);
      const guideLane = openLanes[Math.floor(Math.random() * openLanes.length)];
      this.spawnCoinLine(guideLane, z + 3, 4, 2.6);
    } else if (roll < 0.78 || difficulty < 0.25) {
      // Two lanes blocked: 1 monolith + 1 jumpable (or 2 jumpables), 1 completely free lane
      const freeLane = lanes[Math.floor(Math.random() * 3)];
      const busyLanes = lanes.filter((l) => l !== freeLane);
      const obsA: ObstacleKind = Math.random() < 0.55 ? 'pillar' : pickJumpable();
      const obsB: ObstacleKind = pickJumpable();

      this.spawnObstacle(obsA, busyLanes[0], z);
      this.spawnObstacle(obsB, busyLanes[1], z);

      if (Math.random() < 0.55) {
        this.spawnCoinLine(freeLane, z + 3, 5, 2.5);
      } else {
        this.spawnCoinArcOver(busyLanes[1], z);
      }
    } else {
      // High-intensity temple gauntlet: two tall monoliths, one safe escape lane with coin line!
      const safeLane = lanes[Math.floor(Math.random() * 3)];
      const blockLanes = lanes.filter((l) => l !== safeLane);
      this.spawnObstacle('pillar', blockLanes[0], z);
      this.spawnObstacle(Math.random() < 0.72 ? 'pillar' : pickJumpable(), blockLanes[1], z);
      this.spawnCoinLine(safeLane, z + 4, 5, 2.5);
    }
  }

  private emitParticles(x: number, y: number, z: number, count: number, type: 'coin' | 'dust' | 'crash'): void {
    for (let i = 0; i < count; i++) {
      const geo = type === 'coin' ? this.sparkGeo : this.dustGeo;
      const mat = type === 'coin' ? this.sparkMat : type === 'dust' ? this.dustMat : this.rubbleMat;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);

      const angle = Math.random() * Math.PI * 2;
      const horiz = type === 'coin' ? 2.4 + Math.random() * 3.2 : type === 'dust' ? 1.8 + Math.random() * 2.2 : 3.5 + Math.random() * 5.0;
      const vy = type === 'coin' ? 3.5 + Math.random() * 4.0 : type === 'dust' ? 1.2 + Math.random() * 2.0 : 4.0 + Math.random() * 6.0;
      const scale = type === 'crash' ? 0.8 + Math.random() * 1.1 : 0.7 + Math.random() * 0.6;
      mesh.scale.setScalar(scale);

      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * horiz,
        vy,
        vz: Math.sin(angle) * horiz,
        life: 0,
        maxLife: type === 'coin' ? 0.42 : type === 'dust' ? 0.36 : 0.78,
        gravity: type === 'dust' ? 6 : 18,
      });
    }
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      if (this.renderer && this.scene && this.camera) {
        this.renderer.render(this.scene, this.camera);
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    this.frameId = requestAnimationFrame(tick);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer?.getContext() as WebGL2RenderingContext | null;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number): void {
    this.elapsed += dt;

    // Gentle living torch flames & dust motes on all screens
    this.animateEnvironment(dt);

    if (this.phase === 'title') {
      this.updateTitleShowcase(dt);
      return;
    }

    if (this.phase === 'paused') {
      return;
    }

    if (this.phase === 'gameover') {
      this.updateCrashState(dt);
      this.updateParticles(dt);
      return;
    }

    // Active gameplay update!
    this.speed = Math.min(GAME_CONFIG.MAX_SPEED, this.speed + GAME_CONFIG.SPEED_ACCEL_PER_SEC * dt);
    const dz = this.speed * dt;
    this.distance += dz;
    this.score = Math.floor(this.distance * 1.65) + this.coins * GAME_CONFIG.COIN_SCORE_VALUE;

    // Scroll world segments toward player (+Z) and recycle seamlessly
    this.scrollRoad(dz);
    this.nextSpawnZ += dz;
    this.populateAhead();

    // Update obstacles & check collisions
    for (let i = this.activeObstacles.length - 1; i >= 0; i--) {
      const obs = this.activeObstacles[i];
      obs.z += dz;
      obs.bundle.group.position.z = obs.z;

      // Flicker obstacle flames (brazier)
      for (let f = 0; f < obs.bundle.flames.length; f++) {
        const fl = obs.bundle.flames[f];
        const flicker = 0.88 + Math.sin(this.elapsed * 18 + f * 2.1 + obs.z) * 0.16;
        fl.scale.set(1, flicker, 1);
      }

      if (this.checkObstacleCollision(obs)) {
        this.triggerGameOver();
        return;
      }

      if (obs.z > 16) {
        this.scene.remove(obs.bundle.group);
        this.activeObstacles.splice(i, 1);
      }
    }

    // Update coins & check generous pickups
    for (let i = this.activeCoins.length - 1; i >= 0; i--) {
      const coin = this.activeCoins[i];
      coin.z += dz;
      coin.mesh.position.z = coin.z;
      coin.mesh.rotation.y += dt * 3.8;
      coin.mesh.position.y = coin.baseY + Math.sin(this.elapsed * 4.5 + coin.phase) * 0.12;

      if (!coin.collected) {
        const dx = Math.abs(this.playerX - coin.x);
        const dy = Math.abs(this.playerY + 0.9 - coin.mesh.position.y);
        const cdz = Math.abs(coin.z);
        if (dx < GAME_CONFIG.COIN_PICKUP_RADIUS && cdz < 1.15 && dy < 1.45) {
          coin.collected = true;
          this.coins += 1;
          if (this.elapsed - this.lastCoinTime < 0.75) {
            this.streak = Math.min(20, this.streak + 1);
          } else {
            this.streak = 1;
          }
          this.lastCoinTime = this.elapsed;
          this.sound.playCoin(this.streak);
          this.emitParticles(coin.x, coin.mesh.position.y, coin.z, 7, 'coin');
          this.scene.remove(coin.mesh);
          this.activeCoins.splice(i, 1);
          continue;
        }
      }

      if (coin.z > 14) {
        this.scene.remove(coin.mesh);
        this.activeCoins.splice(i, 1);
      }
    }

    // Player lateral damping & bank tilt
    const targetX = this.targetLane * GAME_CONFIG.LANE_WIDTH;
    const prevX = this.playerX;
    this.playerX = THREE.MathUtils.damp(this.playerX, targetX, GAME_CONFIG.LANE_SWITCH_DAMP, dt);
    const lateralVel = (this.playerX - prevX) / Math.max(0.001, dt);
    const targetBank = THREE.MathUtils.clamp(-lateralVel * 0.028, -0.32, 0.32);
    this.bankAngle = THREE.MathUtils.damp(this.bankAngle, targetBank, 14, dt);

    // Jump buffering & vertical physics
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dt;
      if (this.grounded) {
        this.executeJump();
      }
    }

    if (!this.grounded) {
      this.velY -= GAME_CONFIG.GRAVITY * dt;
      this.playerY += this.velY * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.velY = 0;
        this.grounded = true;
        this.squashY = 0.76;
        this.sound.playLand();
        this.emitParticles(this.playerX, 0.08, 0, 5, 'dust');
      }
    }

    // Recover squash-and-stretch smoothly
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 14, dt);

    // Animate explorer pose
    this.updateExplorerPose(dt, true);

    // Update contact shadow beneath player
    const heightRatio = THREE.MathUtils.clamp(this.playerY / 4.0, 0, 1);
    const shadowScale = 1.0 - heightRatio * 0.45;
    this.contactShadow.position.set(this.playerX, 0.025, 0);
    this.contactShadow.scale.set(shadowScale, 1, shadowScale);
    this.shadowMat.opacity = 0.62 * (1.0 - heightRatio * 0.65);

    // Update camera smoothly with speed FOV widening
    const baseFov = this.computeBaseFov(this.container.clientWidth || 1, this.container.clientHeight || 1);
    const speedRatio = (this.speed - GAME_CONFIG.START_SPEED) / (GAME_CONFIG.MAX_SPEED - GAME_CONFIG.START_SPEED);
    const targetFov = baseFov + speedRatio * 11;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 4, dt);
    this.camera.updateProjectionMatrix();

    const camTargetX = this.playerX * 0.68;
    const camTargetY = 5.3 + this.playerY * 0.28;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camTargetX, 7.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camTargetY, 7.0, dt);
    this.camera.position.z = 9.4;
    this.camera.lookAt(this.playerX * 0.35, 1.45 + this.playerY * 0.2, -11);

    // Update particles
    this.updateParticles(dt);

    // Throttled HUD updates (~20Hz) so React stays feather-light
    if (this.elapsed - this.lastHudEmit > 0.05) {
      this.emitHud(false);
    }
  }

  private updateTitleShowcase(dt: number): void {
    const idleSpeed = 8.5;
    this.scrollRoad(idleSpeed * dt);

    // Gently move title coins past and loop them
    for (const c of this.activeCoins) {
      c.z += idleSpeed * dt;
      if (c.z > 12) c.z -= 36;
      c.mesh.position.z = c.z;
      c.mesh.rotation.y += dt * 3.0;
      c.mesh.position.y = c.baseY + Math.sin(this.elapsed * 3.5 + c.phase) * 0.14;
    }

    this.updateExplorerPose(dt, false);

    // Smooth atmospheric hero camera angle slowly breathing
    const sway = Math.sin(this.elapsed * 0.45) * 1.1;
    this.camera.position.set(sway, 4.9 + Math.sin(this.elapsed * 0.6) * 0.18, 9.2);
    this.camera.lookAt(0, 1.75, -14);
  }

  private updateExplorerPose(dt: number, activeRun: boolean): void {
    const speedNorm = activeRun ? this.speed / GAME_CONFIG.START_SPEED : 0.72;
    this.runCycle += dt * 13.5 * speedNorm;

    const invXZ = 1 / Math.sqrt(Math.max(0.5, this.squashY));
    this.explorer.root.position.set(this.playerX, this.playerY, 0);
    this.explorer.body.scale.set(invXZ, this.squashY, invXZ);
    this.explorer.body.rotation.z = this.bankAngle;

    if (this.grounded) {
      const bob = Math.abs(Math.sin(this.runCycle)) * 0.14;
      this.explorer.body.position.y = bob;
      this.explorer.torso.rotation.x = 0.22 + (activeRun ? 0.06 : 0);
      this.explorer.torso.rotation.y = Math.sin(this.runCycle) * 0.09;

      const swing = Math.sin(this.runCycle) * 0.85;
      this.explorer.legL.rotation.x = swing;
      this.explorer.legR.rotation.x = -swing;
      this.explorer.armL.rotation.x = -swing * 0.82;
      this.explorer.armR.rotation.x = swing * 0.82;
    } else {
      // Dynamic mid-air tuck & reach pose
      this.explorer.body.position.y = 0;
      const rising = this.velY > 0;
      this.explorer.torso.rotation.x = rising ? 0.34 : 0.12;
      this.explorer.legL.rotation.x = rising ? 0.68 : -0.35;
      this.explorer.legR.rotation.x = rising ? -0.52 : 0.45;
      this.explorer.armL.rotation.x = rising ? -0.95 : -0.35;
      this.explorer.armR.rotation.x = rising ? -0.65 : 0.25;
    }

    // Lively fluttering terracotta scarf in the wind
    this.explorer.scarfA.rotation.x = 0.18 + Math.sin(this.elapsed * 18) * 0.16;
    this.explorer.scarfA.rotation.y = Math.cos(this.elapsed * 14) * 0.18 - this.bankAngle * 1.4;
    this.explorer.scarfB.rotation.x = 0.24 + Math.sin(this.elapsed * 19 + 1.2) * 0.2;
    this.explorer.scarfB.rotation.y = Math.sin(this.elapsed * 13 + 0.8) * 0.22 - this.bankAngle * 1.4;
  }

  private scrollRoad(dz: number): void {
    const totalLen = GAME_CONFIG.SEGMENT_COUNT * GAME_CONFIG.SEGMENT_LENGTH;
    for (const seg of this.roadSegments) {
      seg.group.position.z += dz;
      if (seg.group.position.z > 24) {
        seg.group.position.z -= totalLen;
      }
      for (let f = 0; f < seg.flames.length; f++) {
        const fl = seg.flames[f];
        const flicker = 0.84 + Math.sin(this.elapsed * 16 + f * 1.7 + seg.group.position.z * 0.3) * 0.2;
        fl.scale.set(1, flicker, 1);
      }
    }
  }

  private animateEnvironment(dt: number): void {
    if (!this.dustMotes) return;
    const pos = this.dustMotes.geometry.attributes.position as THREE.BufferAttribute;
    const driftSpeed = this.phase === 'playing' ? this.speed * 0.55 : 3.2;
    for (let i = 0; i < pos.count; i++) {
      let z = pos.getZ(i) + driftSpeed * dt;
      let y = pos.getY(i) + Math.sin(this.elapsed * 1.5 + i) * 0.004;
      if (z > 12) {
        z = -75;
        y = 0.8 + Math.random() * 8;
      }
      pos.setY(i, y);
      pos.setZ(i, z);
    }
    pos.needsUpdate = true;

    // Subtle golden sun breath
    const glow = 0.96 + Math.sin(this.elapsed * 0.8) * 0.04;
    _colorTemp.setRGB(1.0 * glow, 0.94 * glow, 0.78 * glow);
    this.keyLight.color.copy(_colorTemp);
  }

  private checkObstacleCollision(obs: ActiveObstacle): boolean {
    const dz = Math.abs(obs.z);
    if (dz > obs.bundle.halfDepth + 0.36) return false;

    const obsX = obs.lane * GAME_CONFIG.LANE_WIDTH;
    const dx = Math.abs(this.playerX - obsX);
    if (dx > obs.bundle.halfWidth + GAME_CONFIG.PLAYER_HIT_RADIUS_X - 0.14) return false;

    // Forgiving jump clearance over low obstacles
    if (obs.bundle.jumpable && this.playerY > obs.bundle.height - 0.14) {
      return false;
    }

    return true;
  }

  private triggerGameOver(): void {
    this.phase = 'gameover';
    this.sound.playCrash();
    this.emitParticles(this.playerX, this.playerY + 0.9, -0.3, 18, 'crash');
    this.shakeTime = 0.38;
    this.shakeMagnitude = 0.55;
    this.crashTimer = 0;
    this.crashVelY = 7.5;

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.isNewBest = true;
    }
    this.totalCoins += this.coins;
    savePersistedStats({
      bestScore: this.bestScore,
      totalCoins: this.totalCoins,
      muted: this.sound.isMuted(),
    });

    this.resetPointerState();
    this.emitHud(true);
  }

  private updateCrashState(dt: number): void {
    this.crashTimer += dt;
    if (this.crashTimer < 0.75) {
      this.crashVelY -= 26 * dt;
      this.playerY = Math.max(0, this.playerY + this.crashVelY * dt);
      this.explorer.root.position.set(this.playerX, this.playerY, this.crashTimer * 1.4);
      this.explorer.body.rotation.x = THREE.MathUtils.damp(this.explorer.body.rotation.x, -1.35, 8, dt);
      this.explorer.body.position.y = THREE.MathUtils.damp(this.explorer.body.position.y, 0.2, 8, dt);
    }

    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      const fade = Math.max(0, this.shakeTime / 0.38);
      const sx = (Math.random() - 0.5) * this.shakeMagnitude * fade;
      const sy = (Math.random() - 0.5) * this.shakeMagnitude * fade;
      this.camera.position.x = this.playerX * 0.6 + sx;
      this.camera.position.y = 5.2 + sy;
    }
    this.camera.lookAt(this.playerX * 0.35, 1.3, -10);
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 7;
      p.mesh.rotation.y += dt * 5;
      const s = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(Math.max(0.01, s));
    }
  }

  private emitHud(force: boolean): void {
    if (!force && this.elapsed - this.lastHudEmit < 0.045) return;
    this.lastHudEmit = this.elapsed;
    this.onHudUpdate({
      phase: this.phase,
      score: this.score,
      coins: this.coins,
      distance: Math.floor(this.distance),
      speed: Math.round(this.speed),
      bestScore: this.bestScore,
      totalCoins: this.totalCoins,
      isNewBest: this.isNewBest,
      muted: this.sound.isMuted(),
      streak: this.streak,
      webglError: this.webglError,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.boundResize);
    window.removeEventListener('keydown', this.boundKeyDown);
    const el = this.renderer?.domElement;
    if (el) {
      el.removeEventListener('pointerdown', this.boundPointerDown);
      el.removeEventListener('pointermove', this.boundPointerMove);
      el.removeEventListener('pointerup', this.boundPointerUp);
      el.removeEventListener('pointercancel', this.boundPointerCancel);
      el.removeEventListener('webglcontextlost', this.boundContextLost);
      el.removeEventListener('webglcontextrestored', this.boundContextRestored);
    }

    this.clearDynamicEntities();
    this.explorer?.dispose();
    this.sharedGeos?.dispose();
    this.mats?.dispose();
    this.textures?.dispose();
    this.sparkGeo?.dispose();
    this.sparkMat?.dispose();
    this.dustGeo?.dispose();
    this.dustMat?.dispose();
    this.rubbleMat?.dispose();
    this.shadowGeo?.dispose();
    this.shadowMat?.dispose();
    this.sound.dispose();

    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement.parentNode === this.container) {
        this.container.removeChild(this.renderer.domElement);
      }
    }
  }
}
