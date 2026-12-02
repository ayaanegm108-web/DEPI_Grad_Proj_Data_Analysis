import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass as DepthOfFieldPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import {
  BadgeId,
  DialogueState,
  GamePhase,
  HazardAlert,
  HudSnapshot,
  MinimapMarker,
  MinimapSnapshot,
  MissionId,
  MissionResult,
} from './types';
import { createProceduralTextures, ProceduralTextures } from './textures';
import {
  ArticulatedNPC,
  CivilianRig,
  ClonedSoldierNPC,
  LoadedSoldierRig,
  createArticulatedCivilian,
  createBrownstoneBuilding,
  createBusStop,
  createCallBox311,
  createCautionTapePost,
  createCautionTapeRoll,
  createCautionTapeStrip,
  createClonedSoldierNPC,
  createCloudCluster,
  createDumpster,
  createExtinguisher,
  createFallenBranchZone,
  createFireAlarmStation,
  createGasValve,
  createGlassSkyscraper,
  createHydrant,
  createManhole,
  createNYCTaxi,
  createParkBench,
  createParkedSedan,
  createPedestrianNPC,
  createRadiator,
  createReceiptTerminal,
  createScaffoldingShed,
  createSewerGrate,
  createSmartKiosk311,
  createSpaceHeaterTrap,
  createStreetlamp,
  createStreetTree,
  createTrafficCone,
  createTrashBags,
  createWaterBucket,
  createWireTrashCan,
  createWoodenStick,
  createWoodenUtilityPole,
  loadSoldierCharacter,
} from './models';
import { soundEngine } from './soundEngine';

const _moveVec = new THREE.Vector3();
const _forwardVec = new THREE.Vector3();
const _rightVec = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _tmpVec = new THREE.Vector3();

interface Interactable {
  id: string;
  position: THREE.Vector3;
  radius: number;
  promptKey: string;
  isTrap?: boolean;
  enabled: boolean;
  onInteract: () => void;
}

interface ObstacleBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface ParticleItem {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface StrollingNPC {
  npc: ArticulatedNPC;
  clonedSoldier?: ClonedSoldierNPC;
  sidewalkSide: -1 | 1;
  laneX: number;
  currentX: number;
  z: number;
  dir: 1 | -1;
  yaw: number;
  speed: number;
  phase: number;
  shirtHex: number;
  heightVar: number;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class GameEngine {
  private container: HTMLElement;
  private onHudUpdate: (hud: HudSnapshot) => void;
  private onMissionComplete: (res: MissionResult) => void;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private dofPass: DepthOfFieldPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private textures: ProceduralTextures;
  private clock = new THREE.Clock();

  private frameId = 0;
  private disposed = false;
  private contextLost = false;

  // Lighting & Sky
  private skyDome: THREE.Mesh;
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private alarmLight: THREE.PointLight;

  // Environments
  private outdoorGroup = new THREE.Group();
  private indoorGroup = new THREE.Group();
  private missionGroup = new THREE.Group();
  private clouds: THREE.Group[] = [];
  private movingTaxis: { mesh: THREE.Group; speed: number; dir: 1 | -1 }[] = [];
  private ambientPeds: StrollingNPC[] = [];

  // Articulated Civilian Citizen Actor + Official GLB Soldier Rig
  private citizen: CivilianRig;
  private soldierRig: LoadedSoldierRig | null = null;
  private soldierAnimState: 'idle' | 'walk' | 'run' = 'idle';
  private citizenPos = new THREE.Vector3(0, 0, 8);
  private citizenYaw = Math.PI;
  private walkPhase = 0;
  private lastStepPhase = 0;
  private isMoving = false;
  private isSprinting = false;
  private interactAnimTimer = 0;

  // PUBG Over-the-shoulder Camera
  private camYaw = 0.08;
  private camPitch = 0.18;
  private camDist = 3.65;
  private camCurrentPos = new THREE.Vector3(1.5, 2.3, 13);
  private camCurrentLook = new THREE.Vector3(0, 1.45, 8);
  private dragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Game Feel
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private photoFlash = 0;

  // Input
  private heldKeys = new Set<string>();
  private touchMove = { x: 0, y: 0 };
  private touchSprint = false;
  private interactQueued = false;

  // Game State
  private phase: GamePhase = 'title';
  private missionId: MissionId = 1;
  private score = 0;
  private missionScore = 0;
  private safetyIntegrity = 100;
  private readonly maxSafetyIntegrity = 100;
  private objectiveKey = 'm1_approach_4b';
  private stepIndex = 1;
  private totalSteps = 4;
  private heldItemKey: string | null = null;
  private earnedBadges = new Set<BadgeId>();
  private hazardAlert: HazardAlert | null = null;
  private alertSeq = 1;
  private alertTimer = 0;
  private dialogue: DialogueState | null = null;

  private interactables: Interactable[] = [];
  private obstacles: ObstacleBox[] = [];
  private nearestInteractable: Interactable | null = null;
  private highlightRing: THREE.Mesh;

  // FX Particle Pool
  private fxPoints: THREE.Points;
  private fxPosAttr: THREE.BufferAttribute;
  private fxColorAttr: THREE.BufferAttribute;
  private fxPool: ParticleItem[] = [];
  private fxCapacity = 300;
  private fxMode: 'sparks' | 'fire' | 'gas' | 'water' | 'none' = 'none';
  private fxOrigin = new THREE.Vector3();

  // Dynamic Procedural Weather System (Rain streaks, Ground splash ripples & Ambient fog variations)
  private rainIntensity = 0;
  private baseOutdoorFogDensity = 0.0045;
  private rainLines: THREE.LineSegments;
  private rainPosAttr: THREE.BufferAttribute;
  private rainDropSpeeds: Float32Array;
  private readonly rainCount = 420;
  private splashGroup = new THREE.Group();
  private splashRings: Array<{ mesh: THREE.Mesh; life: number; maxLife: number }> = [];
  private splashGeo: THREE.RingGeometry;
  private splashMat: THREE.MeshBasicMaterial;

  // Level-specific dynamic state
  private l1SoundRings: THREE.Mesh[] = [];
  private l1SoundPhase = 0;
  private l1BassTimer = 0;
  private l1SafeZoneRing: THREE.Mesh | null = null;
  private l1StepBackActive = false;
  private l1NoiseLevel = 88;

  private l2LidPivot: THREE.Group | null = null;
  private l2LidClosed = false;

  private l4PotholePos = new THREE.Vector3(1.2, 0.01, -2.0);
  private l4ConesPlaced = 0;
  private l4ConeSlots: THREE.Mesh[] = [];
  private l4SupplyCones: THREE.Group[] = [];
  private l4TripCooldown = 0;

  private l5TempF = 48;

  private l6GasDensity = 1.0;
  private l6Win1Sash: THREE.Mesh | null = null;
  private l6Win2Sash: THREE.Mesh | null = null;
  private l6Win1Open = false;
  private l6Win2Open = false;
  private l6ValveHandle: THREE.Mesh | null = null;
  private l6ValveClosed = false;
  private l6SwitchSparkLight: THREE.PointLight | null = null;

  private l7WireLine: THREE.Mesh | null = null;
  private l7PuddleCenter = new THREE.Vector3(2.0, 0.02, 1.5);
  private l7StickMesh: THREE.Group | null = null;
  private l7WireCleared = false;
  private l7ShockCooldown = 0;
  private l7SparkLight: THREE.PointLight | null = null;

  private l8TapeRoll: THREE.Group | null = null;
  private l8TapeStrip: THREE.Mesh | null = null;

  private l9MedallionChecked = false;
  private l9TerminalChecked = false;

  private l10ManholePos = new THREE.Vector3(1.5, 0.01, -2.5);
  private l10ConesPlaced = 0;
  private l10ConeSlots: THREE.Mesh[] = [];
  private l10SupplyCones: THREE.Group[] = [];
  private l10FallCooldown = 0;

  private l11Peds: ArticulatedNPC[] = [];
  private l11Escorting = false;

  private l12FireGroup: THREE.Group | null = null;
  private l12FireLight: THREE.PointLight | null = null;
  private l12AlarmPulled = false;
  private l12AlarmHandle: THREE.Mesh | null = null;
  private l12AlarmBeacon: THREE.Mesh | null = null;
  private l12FireOut = false;
  private l12ExtinguisherMesh: THREE.Group | null = null;

  private hudEmitTimer = 0;

  constructor(
    container: HTMLElement,
    onHudUpdate: (hud: HudSnapshot) => void,
    onMissionComplete: (res: MissionResult) => void,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onMissionComplete = onMissionComplete;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xcde0f2);
    // Subtle warm atmospheric distance haze (no milky fog washout)
    this.scene.fog = new THREE.FogExp2(0xdce6f0, 0.0045);

    // Sunlit Daytime Sky Dome with crisp blue zenith and golden afternoon horizon glow
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(148, 32, 20),
      new THREE.MeshBasicMaterial({
        map: this.textures.skyDomeMap,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    );
    this.scene.add(this.skyDome);

    const aspect =
      (container.clientWidth || window.innerWidth) /
      (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(54, aspect, 0.1, 220);
    this.camera.position.copy(this.camCurrentPos);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    pmrem.dispose();

    if (!this.isSoftwareGl) {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));

      // Subtle third-person Depth-of-Field preserving crisp distant brick & fire escapes
      this.dofPass = new DepthOfFieldPass(this.scene, this.camera, {
        focus: 3.85,
        aperture: 0.00011,
        maxblur: 0.0018,
      });
      this.composer.addPass(this.dofPass);

      // Tight bloom threshold (0.94) so sunlit concrete & asphalt stay razor-crisp and matte
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.12, 0.22, 0.94);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    // Cinematic Golden-Hour NYC Daylight Rig (sky-blue zenith + warm sunlit ground bounce)
    this.hemiLight = new THREE.HemisphereLight(0x8ec5fc, 0x7b634d, 0.78);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffdfaa, 2.65);
    this.sunLight.position.set(22, 24, -14);
    this.sunLight.castShadow = true;
    const shadowRes = this.isSoftwareGl ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(shadowRes, shadowRes);
    this.sunLight.shadow.radius = 2.5;
    this.sunLight.shadow.camera.left = -28;
    this.sunLight.shadow.camera.right = 28;
    this.sunLight.shadow.camera.top = 28;
    this.sunLight.shadow.camera.bottom = -28;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 96;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    this.alarmLight = new THREE.PointLight(0xff2222, 0, 16, 1.5);
    this.alarmLight.position.set(0, 3.1, 2);
    this.scene.add(this.alarmLight);

    this.buildOutdoorNYC();
    this.buildIndoorHallway();
    this.scene.add(this.outdoorGroup);
    this.scene.add(this.indoorGroup);
    this.scene.add(this.missionGroup);

    // Fallback articulated civilian visible immediately while official Soldier.glb streams in
    this.citizen = createArticulatedCivilian();
    // Subtle radial contact shadow grounding the character on sunlit pavement & indoor tiles
    const contactShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.46, 20),
      new THREE.MeshBasicMaterial({
        map: this.textures.softParticleMap,
        color: 0x0b1018,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.015;
    this.citizen.root.add(contactShadow);
    this.scene.add(this.citizen.root);

    loadSoldierCharacter()
      .then((rig) => {
        if (this.disposed) return;
        this.soldierRig = rig;
        this.soldierAnimState = 'idle';

        // Transfer any currently held tool into Soldier's right hand bone anchor
        while (this.citizen.handAnchor.children.length > 0) {
          rig.handAnchor.add(this.citizen.handAnchor.children[0]);
        }
        this.citizen.handAnchor = rig.handAnchor;
        this.citizen.hips.visible = false;
        this.citizen.root.add(rig.model);
        this.citizen.loaded = true;

        // Upgrade alternating ambient sidewalk pedestrians to cloned skeletal Soldier.glb civilians
        this.ambientPeds.forEach((ap, idx) => {
          if (idx % 2 === 0) {
            const cloned = createClonedSoldierNPC(
              rig.sourceScene,
              rig.clips,
              ap.shirtHex,
              ap.heightVar,
            );
            cloned.group.position.copy(ap.npc.group.position);
            cloned.group.rotation.y = ap.yaw;
            this.outdoorGroup.remove(ap.npc.group);
            this.outdoorGroup.add(cloned.group);
            ap.clonedSoldier = cloned;
          }
        });

        this.emitHud();
      })
      .catch(() => {
        // Fallback articulated civilian stays active if CDN is unreachable
        if (!this.disposed) {
          this.citizen.loaded = true;
          this.emitHud();
        }
      });

    this.highlightRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.56, 28),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
      }),
    );
    this.highlightRing.rotation.x = -Math.PI / 2;
    this.highlightRing.position.y = 0.04;
    this.highlightRing.visible = false;
    this.scene.add(this.highlightRing);

    // Shared FX particle pool
    const fxGeo = new THREE.BufferGeometry();
    const fxPositions = new Float32Array(this.fxCapacity * 3);
    const fxColors = new Float32Array(this.fxCapacity * 3);
    for (let i = 0; i < this.fxCapacity; i++) {
      fxPositions[i * 3 + 1] = -999;
      this.fxPool.push({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
    }
    this.fxPosAttr = new THREE.BufferAttribute(fxPositions, 3);
    this.fxColorAttr = new THREE.BufferAttribute(fxColors, 3);
    fxGeo.setAttribute('position', this.fxPosAttr);
    fxGeo.setAttribute('color', this.fxColorAttr);
    const fxMat = new THREE.PointsMaterial({
      size: 0.34,
      map: this.textures.softParticleMap,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.fxPoints = new THREE.Points(fxGeo, fxMat);
    this.fxPoints.frustumCulled = false;
    this.scene.add(this.fxPoints);

    // Procedural Dynamic Weather System: pre-allocated slanted raindrop streaks + ground splash ripples
    const rainGeo = new THREE.BufferGeometry();
    const rainPositions = new Float32Array(this.rainCount * 6);
    this.rainDropSpeeds = new Float32Array(this.rainCount);
    for (let i = 0; i < this.rainCount; i++) {
      const rx = (Math.random() - 0.5) * 30;
      const ry = Math.random() * 16 + 0.5;
      const rz = (Math.random() - 0.5) * 30;
      this.rainDropSpeeds[i] = 13.5 + Math.random() * 6.5;
      rainPositions[i * 6] = rx;
      rainPositions[i * 6 + 1] = ry;
      rainPositions[i * 6 + 2] = rz;
      rainPositions[i * 6 + 3] = rx - 0.14;
      rainPositions[i * 6 + 4] = ry - 0.62;
      rainPositions[i * 6 + 5] = rz - 0.06;
    }
    this.rainPosAttr = new THREE.BufferAttribute(rainPositions, 3);
    rainGeo.setAttribute('position', this.rainPosAttr);
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xd2e8ff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);

    this.splashGeo = new THREE.RingGeometry(0.06, 0.13, 14);
    this.splashMat = new THREE.MeshBasicMaterial({
      color: 0xcbe4ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    for (let i = 0; i < 36; i++) {
      const ring = new THREE.Mesh(this.splashGeo, this.splashMat.clone());
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0, -10, 0);
      ring.visible = false;
      this.splashGroup.add(ring);
      this.splashRings.push({
        mesh: ring,
        life: Math.random() * 0.45,
        maxLife: 0.32 + Math.random() * 0.25,
      });
    }
    this.splashGroup.visible = false;
    this.scene.add(this.splashGroup);

    // Title screen showcase: Vibrant daytime NYC avenue view
    this.setupMission(4, true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.tick();
  }

  private buildOutdoorNYC(): void {
    // Weathered Matte NYC Asphalt Road (roughness 0.88, bumpMap + roughnessMap)
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.textures.asphaltMap,
      bumpMap: this.textures.asphaltBumpMap,
      bumpScale: 0.04,
      roughnessMap: this.textures.asphaltRoughnessMap,
      roughness: 0.88,
      metalness: 0.04,
    });
    const road = new THREE.Mesh(new THREE.PlaneGeometry(14, 120), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    this.outdoorGroup.add(road);

    // Crisp White Crosswalk Stripes & Stop Bars (with polygonOffset to prevent Z-fighting)
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xe2e7ee,
      roughness: 0.9,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    [-12, 10].forEach((cz) => {
      for (let sx = -4.8; sx <= 4.8; sx += 1.2) {
        const cw = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 2.65), stripeMat);
        cw.rotation.x = -Math.PI / 2;
        cw.position.set(sx, 0.015, cz);
        cw.receiveShadow = true;
        this.outdoorGroup.add(cw);
      }
      const stopBar = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 0.42), stripeMat);
      stopBar.rotation.x = -Math.PI / 2;
      stopBar.position.set(cz < 0 ? 2.75 : -2.75, 0.015, cz + (cz < 0 ? -2.2 : 2.2));
      stopBar.receiveShadow = true;
      this.outdoorGroup.add(stopBar);
    });

    // Cracked Textured Concrete Sidewalks
    const swMat = new THREE.MeshStandardMaterial({
      map: this.textures.sidewalkMap,
      bumpMap: this.textures.sidewalkBumpMap,
      bumpScale: 0.035,
      roughnessMap: this.textures.sidewalkRoughnessMap,
      roughness: 0.9,
      metalness: 0.02,
    });
    const swLeft = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.18, 120), swMat);
    swLeft.position.set(-9.6, 0.09, 0);
    swLeft.receiveShadow = true;
    this.outdoorGroup.add(swLeft);

    const swRight = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.18, 120), swMat);
    swRight.position.set(9.6, 0.09, 0);
    swRight.receiveShadow = true;
    this.outdoorGroup.add(swRight);

    // Granite Curbs & Storm Sewer Grates
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x67696d, roughness: 0.88 });
    const curbL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 120), curbMat);
    curbL.position.set(-6.0, 0.1, 0);
    curbL.receiveShadow = true;
    this.outdoorGroup.add(curbL);
    const curbR = curbL.clone();
    curbR.position.x = 6.0;
    this.outdoorGroup.add(curbR);

    [-15, 7].forEach((gz) => {
      const grateL = createSewerGrate(this.textures);
      grateL.position.set(-5.45, 0.014, gz);
      this.outdoorGroup.add(grateL);
      const grateR = createSewerGrate(this.textures);
      grateR.position.set(5.45, 0.014, gz - 4);
      this.outdoorGroup.add(grateR);
    });

    // Green NYC Park Lawn Zone on East Side (z: -24 to -6)
    const grassMat = new THREE.MeshStandardMaterial({ map: this.textures.parkGrassMap, roughness: 0.94 });
    const parkLawn = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 18.0), grassMat);
    parkLawn.rotation.x = -Math.PI / 2;
    parkLawn.position.set(11.2, 0.19, -15);
    parkLawn.receiveShadow = true;
    this.outdoorGroup.add(parkLawn);

    const bench1 = createParkBench();
    bench1.position.set(7.4, 0.18, -11.5);
    bench1.rotation.y = -Math.PI / 2;
    this.outdoorGroup.add(bench1);

    const bench2 = createParkBench();
    bench2.position.set(7.4, 0.18, -18.5);
    bench2.rotation.y = -Math.PI / 2;
    this.outdoorGroup.add(bench2);

    // Detailed Brick & Brownstone Buildings with Fire Escapes & Storefront Awnings
    const brownstoneColors = [0xc89d8b, 0xba8572, 0xd4a994, 0xb07c6b];
    const zPositions = [-24, -12, 0, 12, 24];
    zPositions.forEach((z, idx) => {
      const bLeft = createBrownstoneBuilding(
        this.textures,
        10.5,
        11.6 + (idx % 2) * 1.8,
        8.0,
        brownstoneColors[idx % brownstoneColors.length],
        idx + 1,
      );
      bLeft.rotation.y = Math.PI / 2;
      bLeft.position.set(-16.2, 0.18, z);
      this.outdoorGroup.add(bLeft);

      if (z >= -4) {
        const bRight = createBrownstoneBuilding(
          this.textures,
          10.5,
          12.2 + ((idx + 1) % 2) * 1.6,
          8.0,
          brownstoneColors[(idx + 2) % brownstoneColors.length],
          idx + 8,
        );
        bRight.rotation.y = -Math.PI / 2;
        bRight.position.set(16.2, 0.18, z);
        this.outdoorGroup.add(bRight);
      }
    });

    // Glass Skyscrapers in background
    const towerL = createGlassSkyscraper(this.textures, 12, 34, 12, 0xcbd5e1);
    towerL.position.set(-22, 0, -36);
    this.outdoorGroup.add(towerL);

    const towerR = createGlassSkyscraper(this.textures, 14, 40, 12, 0x94a3b8);
    towerR.position.set(22, 0, -34);
    this.outdoorGroup.add(towerR);

    // NYC Bus Stop Shelter on West Sidewalk
    const busStop = createBusStop(this.textures);
    busStop.position.set(-7.6, 0.18, 16.0);
    busStop.rotation.y = Math.PI / 2;
    this.outdoorGroup.add(busStop);

    // Leafy Green Street Trees
    const treeCoords: [number, number][] = [
      [-6.8, -16],
      [-6.8, 12],
      [6.8, -8],
      [10.2, -14],
      [6.8, 16],
    ];
    treeCoords.forEach(([tx, tz], i) => {
      const tree = createStreetTree(i + 1);
      tree.position.set(tx, 0.18, tz);
      this.outdoorGroup.add(tree);
    });

    // Wooden Utility Poles with Overhead Cables along East Curb
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x1a1e24 });
    const poleZs = [-22, -6, 10, 26];
    poleZs.forEach((pz, i) => {
      const pole = createWoodenUtilityPole();
      pole.position.set(6.35, 0.18, pz);
      this.outdoorGroup.add(pole);

      if (i > 0) {
        const prevZ = poleZs[i - 1];
        [-0.75, 0.75].forEach((ox) => {
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(6.35 + ox, 6.7, prevZ),
            new THREE.Vector3(6.35 + ox, 6.15, (prevZ + pz) / 2),
            new THREE.Vector3(6.35 + ox, 6.7, pz),
          ]);
          const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.018, 4, false), wireMat);
          this.outdoorGroup.add(cable);
        });
      }
    });

    // Sidewalk Wire Trash Cans & Curb Fire Hydrants
    [
      [-6.4, -4.5],
      [6.4, 3.8],
      [-6.4, 14.5],
    ].forEach(([tx, tz]) => {
      const trash = createWireTrashCan();
      trash.position.set(tx, 0.18, tz);
      this.outdoorGroup.add(trash);
    });

    const h1 = createHydrant();
    h1.position.set(-6.4, 0.18, 13.0);
    this.outdoorGroup.add(h1);
    const h2 = createHydrant();
    h2.position.set(6.4, 0.18, 11.2);
    this.outdoorGroup.add(h2);

    // Curbside DOT Orange Traffic Cones & Fire Hydrants for crisp urban detail
    [
      [-5.65, 11.4],
      [5.65, 9.6],
      [5.55, -13.6],
    ].forEach(([cx, cz]) => {
      const cone = createTrafficCone();
      cone.position.set(cx, 0.01, cz);
      this.outdoorGroup.add(cone);
    });

    // Parked Sedans & Yellow NYC Taxi along far curb pockets (clear of central mission zones)
    const parked1 = createParkedSedan(0x475569);
    parked1.position.set(-4.6, 0, -21);
    this.outdoorGroup.add(parked1);
    const parked2 = createParkedSedan(0x3f4e3c);
    parked2.position.set(-4.6, 0, -15.5);
    this.outdoorGroup.add(parked2);
    const parked3 = createParkedSedan(0x2d3a4b);
    parked3.position.set(4.6, 0, -20);
    this.outdoorGroup.add(parked3);
    const parkedTaxi = createNYCTaxi(this.textures, false);
    parkedTaxi.position.set(-4.6, 0, 17.5);
    this.outdoorGroup.add(parkedTaxi);

    // Overhead NYC Yellow Traffic Signal Gantry at north intersection
    const sigPoleMat = new THREE.MeshStandardMaterial({ color: 0x262f3b, roughness: 0.45, metalness: 0.78 });
    const sigHousingMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42, metalness: 0.25 });
    const sigPost = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 6.2, 10), sigPoleMat);
    sigPost.position.set(6.25, 3.1, -13.8);
    sigPost.castShadow = true;
    this.outdoorGroup.add(sigPost);
    const sigArm = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 7.6, 8), sigPoleMat);
    sigArm.rotation.z = Math.PI / 2;
    sigArm.position.set(2.5, 5.9, -13.8);
    this.outdoorGroup.add(sigArm);
    [0.6, 3.2].forEach((sx) => {
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.96, 0.34), sigHousingMat);
      head.position.set(sx, 5.4, -13.8);
      this.outdoorGroup.add(head);
      const greenLens = new THREE.Mesh(
        new THREE.CircleGeometry(0.1, 12),
        new THREE.MeshBasicMaterial({ color: 0x22c55e }),
      );
      greenLens.position.set(sx, 5.14, -13.62);
      this.outdoorGroup.add(greenLens);
    });

    // Cruising Yellow NYC Taxi Cabs
    const taxi1 = createNYCTaxi(this.textures, false);
    taxi1.position.set(2.8, 0, -28);
    this.outdoorGroup.add(taxi1);
    this.movingTaxis.push({ mesh: taxi1, speed: 5.4, dir: 1 });

    const taxi2 = createNYCTaxi(this.textures, false);
    taxi2.rotation.y = Math.PI;
    taxi2.position.set(-2.3, 0, 28);
    this.outdoorGroup.add(taxi2);
    this.movingTaxis.push({ mesh: taxi2, speed: 4.8, dir: -1 });

    // Ambient Walking Pedestrians along both NYC sidewalks
    const pedSpecs: {
      x: number;
      z: number;
      side: -1 | 1;
      dir: 1 | -1;
      shirt: number;
      pants: number;
      bag: boolean;
      speed: number;
      heightVar: number;
    }[] = [
      { x: -8.6, z: -19, side: -1, dir: 1, shirt: 0x3b4d63, pants: 0x1e293b, bag: true, speed: 1.32, heightVar: 0.98 },
      { x: -9.3, z: 12, side: -1, dir: -1, shirt: 0x4b5340, pants: 0x292524, bag: false, speed: 1.24, heightVar: 0.96 },
      { x: -8.0, z: -6, side: -1, dir: 1, shirt: 0x5c3a3a, pants: 0x1e293b, bag: true, speed: 1.4, heightVar: 1.01 },
      { x: -9.5, z: 21, side: -1, dir: -1, shirt: 0x3b424c, pants: 0x27272a, bag: false, speed: 1.18, heightVar: 0.95 },
      { x: 8.3, z: -4, side: 1, dir: 1, shirt: 0x6b443a, pants: 0x1f2937, bag: true, speed: 1.28, heightVar: 1.0 },
      { x: 9.2, z: 18, side: 1, dir: -1, shirt: 0x2d4a5e, pants: 0x334155, bag: false, speed: 1.38, heightVar: 0.97 },
      { x: 8.7, z: -20, side: 1, dir: 1, shirt: 0x524c42, pants: 0x1e293b, bag: true, speed: 1.22, heightVar: 1.02 },
      { x: 9.4, z: 6, side: 1, dir: -1, shirt: 0x3f4e3c, pants: 0x1c1917, bag: false, speed: 1.35, heightVar: 0.96 },
    ];
    pedSpecs.forEach((spec, idx) => {
      const npc = createPedestrianNPC(spec.shirt, spec.pants, spec.bag);
      const yaw = spec.dir === 1 ? 0 : Math.PI;
      npc.group.position.set(spec.x, 0.18, spec.z);
      npc.group.rotation.y = yaw;
      this.outdoorGroup.add(npc.group);
      this.ambientPeds.push({
        npc,
        sidewalkSide: spec.side,
        laneX: spec.x,
        currentX: spec.x,
        z: spec.z,
        dir: spec.dir,
        yaw,
        speed: spec.speed,
        phase: idx * 1.4,
        shirtHex: spec.shirt,
        heightVar: spec.heightVar,
      });
    });

    // Distant Manhattan Skyline Silhouettes in warm afternoon atmospheric haze
    const skyBlkMat = new THREE.MeshStandardMaterial({ color: 0x9aa9b8, roughness: 0.92 });
    const farOffsets = [
      [-20, -60, 14, 34, 12],
      [0, -68, 24, 42, 10],
      [20, -60, 14, 30, 12],
      [-20, 60, 14, 30, 12],
      [0, 68, 24, 38, 10],
      [20, 60, 14, 28, 12],
    ];
    farOffsets.forEach(([x, z, w, h, d]) => {
      const blk = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), skyBlkMat);
      blk.position.set(x, h / 2, z);
      this.outdoorGroup.add(blk);
    });

    // Soft Subtle Clouds
    const cloudSpecs: [number, number, number, number][] = [
      [-18, 26, -32, 1.3],
      [14, 28, -22, 1.5],
      [-8, 30, 16, 1.4],
      [22, 26, 28, 1.2],
    ];
    cloudSpecs.forEach(([cx, cy, cz, s]) => {
      const cloud = createCloudCluster(s);
      cloud.position.set(cx, cy, cz);
      this.outdoorGroup.add(cloud);
      this.clouds.push(cloud);
    });

    // Streetlamps
    const lampCoords: [number, number, number][] = [
      [-6.35, -14, Math.PI / 2],
      [-6.35, 2, Math.PI / 2],
      [-6.35, 18, Math.PI / 2],
      [6.35, -10, -Math.PI / 2],
      [6.35, 6, -Math.PI / 2],
      [6.35, 22, -Math.PI / 2],
    ];
    lampCoords.forEach(([x, z, ry]) => {
      const { group } = createStreetlamp();
      group.position.set(x, 0.18, z);
      group.rotation.y = ry;
      this.outdoorGroup.add(group);
    });

    // Street end bollards
    const bollardMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.7 });
    [-25, 25].forEach((bz) => {
      for (let bx = -5.2; bx <= 5.2; bx += 2.6) {
        const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.88, 10), bollardMat);
        bol.position.set(bx, 0.44, bz);
        this.outdoorGroup.add(bol);
      }
    });
  }

  private buildIndoorHallway(): void {
    // Realistic ceramic/marble tiled NYC apartment floor with subtle grout bump & sheen
    const floorMat = new THREE.MeshStandardMaterial({
      map: this.textures.hallwayFloorMap,
      bumpMap: this.textures.hallwayFloorBumpMap,
      bumpScale: 0.025,
      roughness: 0.42,
      metalness: 0.06,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 29), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.indoorGroup.add(floor);

    // Painted drywall with wainscot panels & baseboards
    const wallMat = new THREE.MeshStandardMaterial({
      map: this.textures.hallwayWallMap,
      bumpMap: this.textures.hallwayWallBumpMap,
      bumpScale: 0.022,
      roughness: 0.78,
      metalness: 0.02,
    });
    const wallLeft = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.8, 29), wallMat);
    wallLeft.position.set(-4.3, 1.9, 0);
    wallLeft.receiveShadow = true;
    this.indoorGroup.add(wallLeft);

    const wallRight = wallLeft.clone();
    wallRight.position.x = 4.3;
    this.indoorGroup.add(wallRight);

    const wallBack = new THREE.Mesh(new THREE.BoxGeometry(8.9, 3.8, 0.3), wallMat);
    wallBack.position.set(0, 1.9, 14.5);
    wallBack.receiveShadow = true;
    this.indoorGroup.add(wallBack);

    const wallFront = wallBack.clone();
    wallFront.position.z = -14.5;
    this.indoorGroup.add(wallFront);

    // 3D Wood Baseboards & Ceiling Crown Molding along hallway walls
    const baseboardMat = new THREE.MeshStandardMaterial({ color: 0x4a3423, roughness: 0.52, metalness: 0.05 });
    const crownMat = new THREE.MeshStandardMaterial({ color: 0xf1ece3, roughness: 0.72 });
    [-4.12, 4.12].forEach((wx) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 28.8), baseboardMat);
      base.position.set(wx, 0.11, 0);
      this.indoorGroup.add(base);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 28.8), crownMat);
      crown.position.set(wx, 3.72, 0);
      this.indoorGroup.add(crown);
    });

    const ceilMat = new THREE.MeshStandardMaterial({ color: 0xe6e2d8, roughness: 0.88 });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 29), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 3.8;
    this.indoorGroup.add(ceiling);

    // Clear indoor directional bounce light + warm brass ceiling globes
    const indoorKey = new THREE.DirectionalLight(0xfff5e4, 0.95);
    indoorKey.position.set(2.5, 3.6, 6);
    this.indoorGroup.add(indoorKey);

    const brassMat = new THREE.MeshStandardMaterial({ color: 0xb5893a, roughness: 0.32, metalness: 0.82 });
    const sconceMat = new THREE.MeshStandardMaterial({
      color: 0xfff7df,
      emissive: 0xffe4a3,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });
    [-10, -3.5, 3, 9.5].forEach((lz) => {
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.08, 14), brassMat);
      canopy.position.set(0, 3.76, lz);
      this.indoorGroup.add(canopy);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), sconceMat);
      globe.scale.set(1.15, 0.72, 1.15);
      globe.position.set(0, 3.64, lz);
      this.indoorGroup.add(globe);

      const pt = new THREE.PointLight(0xfff1d6, 9.5, 16, 1.55);
      pt.position.set(0, 3.25, lz);
      this.indoorGroup.add(pt);
    });

    // Detailed 6-panel mahogany apartment doors with molded frames, brass kickplates & knobs
    const doorMat = new THREE.MeshStandardMaterial({
      map: this.textures.woodDoorMap,
      roughness: 0.5,
      metalness: 0.06,
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xefeae0, roughness: 0.58 });
    const kickMat = new THREE.MeshStandardMaterial({ color: 0xc29848, roughness: 0.28, metalness: 0.85 });
    const doorSlots: [number, number, number][] = [
      [-4.1, -8, Math.PI / 2],
      [-4.1, -1.5, Math.PI / 2],
      [-4.1, 5.5, Math.PI / 2],
      [4.1, -5, -Math.PI / 2],
      [4.1, 3.5, -Math.PI / 2],
    ];
    doorSlots.forEach(([x, z, ry]) => {
      const dGroup = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.44, 2.58, 0.16), trimMat);
      frame.position.y = 1.29;
      dGroup.add(frame);
      const header = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 0.2), trimMat);
      header.position.y = 2.6;
      dGroup.add(header);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.4, 0.2), doorMat);
      panel.position.y = 1.2;
      panel.castShadow = true;
      panel.receiveShadow = true;
      dGroup.add(panel);
      const kickplate = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.2, 0.22), kickMat);
      kickplate.position.y = 0.12;
      dGroup.add(kickplate);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), kickMat);
      knob.position.set(0.44, 1.04, 0.14);
      dGroup.add(knob);
      dGroup.position.set(x, 0, z);
      dGroup.rotation.y = ry;
      this.indoorGroup.add(dGroup);
    });
  }

  private clearMissionObjects(): void {
    while (this.missionGroup.children.length > 0) {
      this.missionGroup.remove(this.missionGroup.children[0]);
    }
    while (this.citizen.handAnchor.children.length > 0) {
      this.citizen.handAnchor.remove(this.citizen.handAnchor.children[0]);
    }
    this.interactables = [];
    this.obstacles = [];
    this.nearestInteractable = null;
    this.heldItemKey = null;
    this.dialogue = null;
    this.alarmLight.intensity = 0;
    soundEngine.stopAlarmLoop();

    this.l1SoundRings = [];
    this.l1SafeZoneRing = null;
    this.l1StepBackActive = false;
    this.l1NoiseLevel = 88;

    this.l2LidPivot = null;
    this.l2LidClosed = false;

    this.l4ConesPlaced = 0;
    this.l4ConeSlots = [];
    this.l4SupplyCones = [];

    this.l5TempF = 48;

    this.l6GasDensity = 1.0;
    this.l6Win1Sash = null;
    this.l6Win2Sash = null;
    this.l6Win1Open = false;
    this.l6Win2Open = false;
    this.l6ValveHandle = null;
    this.l6ValveClosed = false;
    this.l6SwitchSparkLight = null;

    this.l7WireLine = null;
    this.l7StickMesh = null;
    this.l7WireCleared = false;
    this.l7SparkLight = null;

    this.l8TapeRoll = null;
    this.l8TapeStrip = null;

    this.l9MedallionChecked = false;
    this.l9TerminalChecked = false;

    this.l10ConesPlaced = 0;
    this.l10ConeSlots = [];
    this.l10SupplyCones = [];

    this.l11Peds = [];
    this.l11Escorting = false;

    this.l12FireGroup = null;
    this.l12FireLight = null;
    this.l12AlarmPulled = false;
    this.l12AlarmHandle = null;
    this.l12AlarmBeacon = null;
    this.l12FireOut = false;
    this.l12ExtinguisherMesh = null;

    for (let i = 0; i < this.fxCapacity; i++) {
      this.fxPool[i].life = 0;
      this.fxPosAttr.setXYZ(i, 0, -999, 0);
    }
    this.fxPosAttr.needsUpdate = true;
  }

  public startGame(missionId: MissionId, resetRunScore = false): void {
    soundEngine.unlock();
    if (resetRunScore) {
      this.score = 0;
    }
    this.phase = 'playing';
    this.setupMission(missionId, false);
    this.emitHud();
  }

  public syncEarnedBadges(badges: BadgeId[]): void {
    this.earnedBadges = new Set(badges);
    this.emitHud();
  }

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    if (phase === 'paused' || phase === 'title' || phase === 'mission_complete') {
      soundEngine.stopAlarmLoop();
    } else if (phase === 'playing' && this.missionId === 12 && this.l12AlarmPulled && !this.l12FireOut) {
      soundEngine.startAlarmLoop();
    }
    this.emitHud();
  }

  public setTouchMove(x: number, y: number): void {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  public setTouchSprint(active: boolean): void {
    this.touchSprint = active;
  }

  public triggerInteract(): void {
    this.interactQueued = true;
  }

  public selectDialogueChoice(choiceId: string): void {
    if (!this.dialogue || !this.dialogue.active) return;

    if (this.dialogue.step === 1) {
      if (choiceId === 'rude') {
        this.applyPenalty('yell_penalty', 35, 70);
        soundEngine.playKnock(true);
        this.shakeIntensity = 0.32;
        if (this.phase === 'game_over') {
          this.dialogue = null;
        } else {
          this.dialogue = {
            active: true,
            step: 1,
            speakerKey: 'speaker_4b',
            promptKey: 'rude_reply',
            choices: [
              { id: 'polite_a', labelKey: 'step1_polite_a', polite: true },
              { id: 'polite_b', labelKey: 'step1_polite_b', polite: true },
            ],
          };
        }
      } else {
        this.addPoints(90);
        soundEngine.playPickup();
        this.dialogue = {
          active: true,
          step: 2,
          speakerKey: 'speaker_4b',
          promptKey: 'step2_prompt',
          choices: [
            { id: 'polite_accept', labelKey: 'step2_polite_a', polite: true },
            { id: 'rude_demand', labelKey: 'step2_rude', polite: false },
          ],
        };
      }
    } else if (this.dialogue.step === 2) {
      if (choiceId === 'rude_demand') {
        this.applyPenalty('yell_penalty', 35, 70);
        soundEngine.playKnock(true);
        this.shakeIntensity = 0.32;
        if (this.phase === 'game_over') {
          this.dialogue = null;
        } else {
          this.dialogue = {
            active: true,
            step: 2,
            speakerKey: 'speaker_4b',
            promptKey: 'rude_reply',
            choices: [{ id: 'polite_accept', labelKey: 'step2_polite_a', polite: true }],
          };
        }
      } else {
        this.addPoints(110);
        soundEngine.playPickup();
        this.dialogue = null;
        this.phase = 'playing';
        this.objectiveKey = 'm1_step_back';
        this.stepIndex = 3;
        this.l1StepBackActive = true;
        if (this.l1SafeZoneRing) this.l1SafeZoneRing.visible = true;
        this.disableInteractable('l1_knock');
        this.disableInteractable('l1_yell');
      }
    }
    this.emitHud();
  }

  private setupMission(id: MissionId, isTitleShowcase: boolean): void {
    this.clearMissionObjects();
    this.missionId = id;
    this.missionScore = 0;
    this.safetyIntegrity = this.maxSafetyIntegrity;
    this.hazardAlert = null;
    this.alertTimer = 0;
    this.photoFlash = 0;

    const isIndoor = id === 1 || id === 5 || id === 6 || id === 12;
    const isOutdoor = !isIndoor;
    this.outdoorGroup.visible = isOutdoor;
    this.indoorGroup.visible = isIndoor;
    this.skyDome.visible = isOutdoor;
    soundEngine.startRainAmbience(false);

    if (isOutdoor) {
      const isStormMission = id === 7 || id === 10;
      const isDrizzleMission = id === 8 || id === 11;
      this.rainIntensity = isStormMission ? 1.0 : isDrizzleMission ? 0.42 : 0;
      this.rainLines.visible = this.rainIntensity > 0;
      this.splashGroup.visible = this.rainIntensity > 0;
      const rainMat = this.rainLines.material as THREE.LineBasicMaterial;
      rainMat.opacity = isStormMission ? 0.48 : 0.26;

      if (isStormMission) {
        soundEngine.startRainAmbience(true);
        this.scene.background = new THREE.Color(0x9ab0c4);
        this.baseOutdoorFogDensity = 0.0082;
        this.scene.fog = new THREE.FogExp2(0x9fb5c8, this.baseOutdoorFogDensity);
        this.hemiLight.color.setHex(0x88a9c8);
        this.hemiLight.groundColor.setHex(0x4b5563);
        this.hemiLight.intensity = 0.72;
        this.sunLight.color.setHex(0xdbe8f5);
        this.sunLight.intensity = 1.65;
        this.sunLight.castShadow = true;
      } else if (isDrizzleMission) {
        soundEngine.startRainAmbience(true);
        this.scene.background = new THREE.Color(0xb8cde0);
        this.baseOutdoorFogDensity = 0.0058;
        this.scene.fog = new THREE.FogExp2(0xc4d4e4, this.baseOutdoorFogDensity);
        this.hemiLight.color.setHex(0x9dc2e6);
        this.hemiLight.groundColor.setHex(0x646c75);
        this.hemiLight.intensity = 0.76;
        this.sunLight.color.setHex(0xffe9c7);
        this.sunLight.intensity = 2.05;
        this.sunLight.castShadow = true;
      } else {
        this.scene.background = new THREE.Color(0xcde0f2);
        // Crisp sunlit NYC street with only subtle warm atmospheric distance haze
        this.baseOutdoorFogDensity = 0.0045;
        this.scene.fog = new THREE.FogExp2(0xdce6f0, this.baseOutdoorFogDensity);
        this.hemiLight.color.setHex(0x8ec5fc);
        this.hemiLight.groundColor.setHex(0x7b634d);
        this.hemiLight.intensity = 0.78;
        this.sunLight.color.setHex(0xffdfaa);
        this.sunLight.intensity = 2.65;
        this.sunLight.castShadow = true;
      }
    } else if (id === 1) {
      this.rainIntensity = 0;
      this.rainLines.visible = false;
      this.splashGroup.visible = false;
      // Evening Manhattan apartment hallway — crisp architectural contrast, zero milky fog
      this.scene.background = new THREE.Color(0x1f2630);
      this.scene.fog = null;
      this.hemiLight.color.setHex(0xfde8c8);
      this.hemiLight.groundColor.setHex(0x473a2f);
      this.hemiLight.intensity = 0.62;
      this.sunLight.intensity = 0.28;
      this.sunLight.castShadow = false;
    } else {
      this.rainIntensity = 0;
      this.rainLines.visible = false;
      this.splashGroup.visible = false;
      // Indoor daytime rooms (Level 5 Winter Heat, Level 6 Gas Leak, Level 12 High-Rise Fire)
      // Zero white fog washout — clear directional & warm sconce illumination
      const isWinter = id === 5;
      this.scene.background = new THREE.Color(isWinter ? 0x2a3648 : 0x262d36);
      this.scene.fog = null;
      this.hemiLight.color.setHex(isWinter ? 0xd8ebff : 0xfff2dc);
      this.hemiLight.groundColor.setHex(0x57493d);
      this.hemiLight.intensity = 0.86;
      this.sunLight.color.setHex(0xffe9c8);
      this.sunLight.intensity = 0.45;
      this.sunLight.castShadow = false;
    }

    switch (id) {
      case 1:
        this.buildLevel1Noise();
        break;
      case 2:
        this.buildLevel2Sanitation();
        break;
      case 3:
        this.buildLevel3IllegalParking();
        break;
      case 4:
        this.buildLevel4Pothole();
        break;
      case 5:
        this.buildLevel5WinterHeat();
        break;
      case 6:
        this.buildLevel6GasLeak();
        break;
      case 7:
        this.buildLevel7DownedWire();
        break;
      case 8:
        this.buildLevel8ParkBranch();
        break;
      case 9:
        this.buildLevel9TaxiComplaint();
        break;
      case 10:
        this.buildLevel10SewerManhole();
        break;
      case 11:
        this.buildLevel11Scaffolding();
        break;
      case 12:
        this.buildLevel12HighRiseFire();
        break;
    }

    this.citizen.root.position.copy(this.citizenPos);
    this.citizen.root.rotation.y = this.citizenYaw;
    if (!isTitleShowcase) {
      this.camYaw = 0.08;
      this.camPitch = 0.18;
      this.camDist = isOutdoor ? 3.65 : 2.95;
    }
  }

  // LEVEL 1 [Manhattan • Noise - Residential | NYPD]
  private buildLevel1Noise(): void {
    this.citizenPos.set(0, 0, 10.0);
    this.citizenYaw = Math.PI;
    this.objectiveKey = 'm1_approach_4b';
    this.stepIndex = 1;
    this.totalSteps = 4;
    this.fxMode = 'none';

    this.obstacles.push({ minX: -5, maxX: -4.0, minZ: -15, maxZ: 15 });
    this.obstacles.push({ minX: 4.0, maxX: 5, minZ: -15, maxZ: 15 });

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.24),
      new THREE.MeshStandardMaterial({ map: this.textures.apt4bSignMap, roughness: 0.35, metalness: 0.7 }),
    );
    plaque.rotation.y = Math.PI / 2;
    plaque.position.set(-3.98, 1.68, -1.5);
    this.missionGroup.add(plaque);

    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.03, 8, 28),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x38bdf8 : 0xf43f5e,
          transparent: true,
          opacity: 0.72,
        }),
      );
      ring.rotation.y = Math.PI / 2;
      ring.position.set(-3.9, 1.25, -1.5);
      this.missionGroup.add(ring);
      this.l1SoundRings.push(ring);
    }

    this.l1SafeZoneRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.2, 32),
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      }),
    );
    this.l1SafeZoneRing.rotation.x = -Math.PI / 2;
    this.l1SafeZoneRing.position.set(2.0, 0.03, 3.8);
    this.l1SafeZoneRing.visible = false;
    this.missionGroup.add(this.l1SafeZoneRing);

    const { group: box311 } = createCallBox311(this.textures);
    box311.position.set(3.55, 0, 8.2);
    box311.rotation.y = -Math.PI / 2;
    this.missionGroup.add(box311);

    this.interactables.push({
      id: 'l1_knock',
      position: new THREE.Vector3(-3.3, 0, -1.5),
      radius: 1.9,
      promptKey: 'knock_calmly',
      enabled: true,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        soundEngine.playKnock(false);
        this.objectiveKey = 'm1_talk_4b';
        this.stepIndex = 2;
        this.phase = 'dialogue';
        this.dialogue = {
          active: true,
          step: 1,
          speakerKey: 'speaker_4b',
          promptKey: 'step1_prompt',
          choices: [
            { id: 'polite_a', labelKey: 'step1_polite_a', polite: true },
            { id: 'polite_b', labelKey: 'step1_polite_b', polite: true },
            { id: 'rude', labelKey: 'step1_rude', polite: false },
          ],
        };
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l1_yell',
      position: new THREE.Vector3(-3.3, 0, -3.5),
      radius: 1.65,
      promptKey: 'yell_door',
      isTrap: true,
      enabled: true,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        soundEngine.playKnock(true);
        this.applyPenalty('yell_penalty', 35, 70);
        this.shakeIntensity = 0.35;
      },
    });

    this.interactables.push({
      id: 'l1_311',
      position: new THREE.Vector3(3.3, 0, 8.2),
      radius: 2.1,
      promptKey: 'log_311_noise',
      enabled: false,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        soundEngine.play311Beep();
        this.addPoints(160);
        this.completeMission(1, 'peacekeeper');
      },
    });
  }

  // LEVEL 2 [Brooklyn • UNSANITARY CONDITION | DSNY]
  private buildLevel2Sanitation(): void {
    this.citizenPos.set(-7.5, 0.18, 9.5);
    this.citizenYaw = Math.PI;
    this.objectiveKey = 'm2_close_lid';
    this.stepIndex = 1;
    this.totalSteps = 3;
    this.fxMode = 'none';

    this.obstacles.push({ minX: -14, maxX: -11.0, minZ: -25, maxZ: 25 });
    this.obstacles.push({ minX: 11.0, maxX: 14, minZ: -25, maxZ: 25 });

    const { group: dumpster, lidPivot } = createDumpster();
    dumpster.position.set(-8.6, 0.18, 0.5);
    dumpster.rotation.y = Math.PI / 2;
    this.missionGroup.add(dumpster);
    this.l2LidPivot = lidPivot;

    const trash = createTrashBags();
    trash.position.set(-7.2, 0.18, -1.6);
    this.missionGroup.add(trash);

    const kiosk = createSmartKiosk311(this.textures);
    kiosk.position.set(-6.9, 0.18, -9.5);
    kiosk.rotation.y = Math.PI / 2;
    this.missionGroup.add(kiosk);

    this.interactables.push({
      id: 'l2_close_lid',
      position: new THREE.Vector3(-7.7, 0.18, 0.5),
      radius: 2.1,
      promptKey: 'close_dumpster',
      enabled: true,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        this.l2LidClosed = true;
        soundEngine.playPickup();
        this.addPoints(110);
        this.objectiveKey = 'm2_snap_dsny';
        this.stepIndex = 2;
        this.disableInteractable('l2_close_lid');
        this.enableInteractable('l2_snap');
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l2_bare_trap',
      position: new THREE.Vector3(-7.2, 0.18, -1.6),
      radius: 1.55,
      promptKey: 'touch_bare_waste',
      isTrap: true,
      enabled: true,
      onInteract: () => {
        this.applyPenalty('bare_waste_hit', 25, 60);
        soundEngine.playShock();
        this.hitstopTimer = 0.05;
        this.shakeIntensity = 0.35;
      },
    });

    this.interactables.push({
      id: 'l2_snap',
      position: new THREE.Vector3(-7.1, 0.18, -3.4),
      radius: 2.3,
      promptKey: 'snap_dsny_photo',
      enabled: false,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        this.photoFlash = 1.0;
        soundEngine.playShutter();
        this.addPoints(110);
        this.objectiveKey = 'm2_submit_dsny';
        this.stepIndex = 3;
        this.showAlert('dsny_photo_ok', 'info');
        this.disableInteractable('l2_snap');
        this.disableInteractable('l2_bare_trap');
        this.enableInteractable('l2_kiosk');
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l2_kiosk',
      position: new THREE.Vector3(-6.9, 0.18, -9.5),
      radius: 2.3,
      promptKey: 'submit_dsny_311',
      enabled: false,
      onInteract: () => {
        soundEngine.play311Beep();
        this.addPoints(150);
        this.completeMission(2, 'sanitation_watch');
      },
    });
  }

  // LEVEL 3 [Queens • Illegal Parking & Blocked Driveway | NYPD]
  private buildLevel3IllegalParking(): void {
    this.citizenPos.set(-7.6, 0.18, 10.5);
    this.citizenYaw = Math.PI;
    this.objectiveKey = 'm3_photo_plate';
    this.stepIndex = 1;
    this.totalSteps = 2;
    this.fxMode = 'none';

    this.obstacles.push({ minX: -14, maxX: -11.0, minZ: -25, maxZ: 25 });
    this.obstacles.push({ minX: 11.0, maxX: 14, minZ: -25, maxZ: 25 });

    const ramp = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.14, 1.5),
      new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.78 }),
    );
    ramp.position.set(-6.5, 0.14, 0.5);
    ramp.rotation.z = -0.1;
    this.missionGroup.add(ramp);

    const hydrant = createHydrant();
    hydrant.position.set(-6.35, 0.18, 2.3);
    this.missionGroup.add(hydrant);

    const signPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 2.4, 8),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8 }),
    );
    signPost.position.set(-6.45, 1.38, 3.7);
    this.missionGroup.add(signPost);

    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(0.65, 0.8),
      new THREE.MeshStandardMaterial({ map: this.textures.hydrantSignMap, side: THREE.DoubleSide }),
    );
    signBoard.position.set(-6.45, 2.3, 3.7);
    signBoard.rotation.y = Math.PI / 2;
    this.missionGroup.add(signBoard);

    const illegalCar = createParkedSedan(0x1d4ed8, this.textures.licensePlateMap);
    illegalCar.position.set(-4.65, 0, 1.4);
    this.missionGroup.add(illegalCar);

    const driver = createPedestrianNPC(0xbe123c, 0x1e293b);
    driver.group.position.set(-6.8, 0.18, -1.8);
    this.missionGroup.add(driver.group);

    const kiosk = createSmartKiosk311(this.textures);
    kiosk.position.set(-6.9, 0.18, -9.5);
    kiosk.rotation.y = Math.PI / 2;
    this.missionGroup.add(kiosk);

    this.interactables.push({
      id: 'l3_photo_plate',
      position: new THREE.Vector3(-6.4, 0.18, 3.2),
      radius: 2.3,
      promptKey: 'photo_plate',
      enabled: true,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        this.photoFlash = 1.0;
        soundEngine.playShutter();
        this.addPoints(150);
        this.objectiveKey = 'm3_submit_nypd';
        this.stepIndex = 2;
        this.disableInteractable('l3_photo_plate');
        this.disableInteractable('l3_driver_trap');
        this.enableInteractable('l3_kiosk');
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l3_driver_trap',
      position: new THREE.Vector3(-6.8, 0.18, -1.8),
      radius: 1.75,
      promptKey: 'argue_driver',
      isTrap: true,
      enabled: true,
      onInteract: () => {
        this.applyPenalty('argue_driver_hit', 25, 60);
        soundEngine.playShock();
        this.shakeIntensity = 0.3;
      },
    });

    this.interactables.push({
      id: 'l3_kiosk',
      position: new THREE.Vector3(-6.9, 0.18, -9.5),
      radius: 2.3,
      promptKey: 'submit_nypd_parking',
      enabled: false,
      onInteract: () => {
        soundEngine.play311Beep();
        this.addPoints(180);
        this.completeMission(3, 'parking_enforcer');
      },
    });
  }

  // LEVEL 4 [The Bronx • Street Condition & Pothole | DOT]
  private buildLevel4Pothole(): void {
    this.citizenPos.set(-1.4, 0.0, 9.2);
    this.citizenYaw = Math.PI;
    this.objectiveKey = 'm4_place_cones';
    this.stepIndex = 1;
    this.totalSteps = 2;
    this.fxMode = 'none';

    this.obstacles.push({ minX: -14, maxX: -11.0, minZ: -25, maxZ: 25 });
    this.obstacles.push({ minX: 11.0, maxX: 14, minZ: -25, maxZ: 25 });

    const craterRim = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.35, 18),
      new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.95 }),
    );
    craterRim.rotation.x = -Math.PI / 2;
    craterRim.position.set(this.l4PotholePos.x, 0.015, this.l4PotholePos.z);
    this.missionGroup.add(craterRim);

    const pothole = new THREE.Mesh(
      new THREE.CircleGeometry(0.95, 18),
      new THREE.MeshStandardMaterial({ color: 0x090d14, roughness: 0.98 }),
    );
    pothole.rotation.x = -Math.PI / 2;
    pothole.position.set(this.l4PotholePos.x, 0.02, this.l4PotholePos.z);
    this.missionGroup.add(pothole);

    const slotOffsets: [number, number][] = [
      [1.2, -3.9],
      [-0.5, -1.2],
      [3.0, -1.2],
    ];
    slotOffsets.forEach(([sx, sz], idx) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.34, 0.48, 20),
        new THREE.MeshBasicMaterial({ color: 0xea580c, side: THREE.DoubleSide, transparent: true, opacity: 0.88 }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(sx, 0.025, sz);
      this.missionGroup.add(ring);
      this.l4ConeSlots.push(ring);

      this.interactables.push({
        id: `l4_slot_${idx}`,
        position: new THREE.Vector3(sx, 0.02, sz),
        radius: 1.85,
        promptKey: 'place_cone',
        enabled: false,
        onInteract: () => {
          if (this.heldItemKey !== 'traffic_cone') return;
          this.interactAnimTimer = 0.3;
          while (this.citizen.handAnchor.children.length > 0) {
            this.citizen.handAnchor.remove(this.citizen.handAnchor.children[0]);
          }
          this.heldItemKey = null;
          const placed = createTrafficCone();
          placed.position.set(sx, 0.01, sz);
          this.missionGroup.add(placed);
          ring.visible = false;
          this.disableInteractable(`l4_slot_${idx}`);
          this.l4ConesPlaced += 1;
          this.addPoints(85);
          soundEngine.playPickup();
          this.showAlert('cone_placed', 'info');

          if (this.l4ConesPlaced >= 3) {
            this.objectiveKey = 'm4_submit_dot';
            this.stepIndex = 2;
            this.enableInteractable('l4_kiosk');
          } else {
            this.enableInteractable('l4_cone_supply');
          }
          this.emitHud();
        },
      });
    });

    for (let i = 0; i < 3; i++) {
      const c = createTrafficCone();
      c.position.set(-6.6, 0.18, 2.2 + i * 0.7);
      this.missionGroup.add(c);
      this.l4SupplyCones.push(c);
    }

    const kiosk = createSmartKiosk311(this.textures);
    kiosk.position.set(-6.9, 0.18, -8.5);
    kiosk.rotation.y = Math.PI / 2;
    this.missionGroup.add(kiosk);

    this.interactables.push({
      id: 'l4_cone_supply',
      position: new THREE.Vector3(-6.6, 0.18, 2.9),
      radius: 2.2,
      promptKey: 'pick_cone',
      enabled: true,
      onInteract: () => {
        if (this.heldItemKey === 'traffic_cone') return;
        this.interactAnimTimer = 0.3;
        const supplyCone = this.l4SupplyCones.pop();
        if (supplyCone) supplyCone.visible = false;
        const heldCone = createTrafficCone();
        heldCone.scale.setScalar(0.58);
        heldCone.position.set(0, -0.05, 0.18);
        this.citizen.handAnchor.add(heldCone);
        this.heldItemKey = 'traffic_cone';
        soundEngine.playPickup();
        this.disableInteractable('l4_cone_supply');
        this.l4ConeSlots.forEach((r, idx) => {
          if (r.visible) this.enableInteractable(`l4_slot_${idx}`);
        });
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l4_kiosk',
      position: new THREE.Vector3(-6.9, 0.18, -8.5),
      radius: 2.3,
      promptKey: 'submit_dot_311',
      enabled: false,
      onInteract: () => {
        this.photoFlash = 1.0;
        soundEngine.playShutter();
        soundEngine.play311Beep();
        this.addPoints(175);
        this.completeMission(4, 'dot_road_crew');
      },
    });
  }

  // LEVEL 5 [Manhattan • Heat/Hot Water Violation | HPD]
  private buildLevel5WinterHeat(): void {
    this.citizenPos.set(0, 0, 9.5);
    this.citizenYaw = Math.PI;
    this.objectiveKey = 'm5_check_thermo';
    this.stepIndex = 1;
    this.totalSteps = 3;
    this.fxMode = 'none';
    this.l5TempF = 48;

    this.obstacles.push({ minX: -5, maxX: -4.0, minZ: -15, maxZ: 15 });
    this.obstacles.push({ minX: 4.0, maxX: 5, minZ: -15, maxZ: 15 });

    const thermoBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.48, 0.48),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 }),
    );
    thermoBox.position.set(-4.08, 1.5, 2.0);
    this.missionGroup.add(thermoBox);

    const thermoFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.44, 0.44),
      new THREE.MeshStandardMaterial({ map: this.textures.thermostatMap, roughness: 0.2 }),
    );
    thermoFace.rotation.y = Math.PI / 2;
    thermoFace.position.set(-4.0, 1.5, 2.0);
    this.missionGroup.add(thermoFace);

    const radiator = createRadiator();
    radiator.position.set(3.4, 0, -2.0);
    radiator.rotation.y = -Math.PI / 2;
    this.missionGroup.add(radiator);

    const curtain = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 2.6, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.9 }),
    );
    curtain.position.set(3.98, 1.4, 4.5);
    this.missionGroup.add(curtain);

    const heater = createSpaceHeaterTrap();
    heater.position.set(3.45, 0, 4.5);
    heater.rotation.y = -Math.PI / 2;
    this.missionGroup.add(heater);

    const { group: box311 } = createCallBox311(this.textures);
    box311.position.set(0, 0, -10.5);
    this.missionGroup.add(box311);

    this.interactables.push({
      id: 'l5_inspect',
      position: new THREE.Vector3(-3.5, 0, 2.0),
      radius: 2.0,
      promptKey: 'inspect_thermo',
      enabled: true,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        soundEngine.playPickup();
        this.addPoints(90);
        this.objectiveKey = 'm5_photo_thermo';
        this.stepIndex = 2;
        this.disableInteractable('l5_inspect');
        this.enableInteractable('l5_photo');
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l5_photo',
      position: new THREE.Vector3(-3.5, 0, 2.0),
      radius: 2.0,
      promptKey: 'photo_thermo',
      enabled: false,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        this.photoFlash = 1.0;
        soundEngine.playShutter();
        this.heldItemKey = 'thermostat_photo';
        this.addPoints(120);
        this.objectiveKey = 'm5_file_hpd';
        this.stepIndex = 3;
        this.showAlert('thermo_photo_ok', 'info');
        this.disableInteractable('l5_photo');
        this.enableInteractable('l5_hpd');
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l5_heater_trap',
      position: new THREE.Vector3(3.3, 0, 4.5),
      radius: 1.85,
      promptKey: 'heater_trap',
      isTrap: true,
      enabled: true,
      onInteract: () => {
        this.applyPenalty('heater_trap_hit', 25, 60);
        soundEngine.playShock();
        this.hitstopTimer = 0.06;
        this.shakeIntensity = 0.4;
      },
    });

    this.interactables.push({
      id: 'l5_hpd',
      position: new THREE.Vector3(0, 0, -10.5),
      radius: 2.2,
      promptKey: 'file_hpd_311',
      enabled: false,
      onInteract: () => {
        soundEngine.play311Beep();
        this.addPoints(170);
        this.completeMission(5, 'housing_advocate');
      },
    });
  }

  // LEVEL 6 [Brooklyn • Indoor Gas Leak Emergency | FDNY/ConEd]
  private buildLevel6GasLeak(): void {
    this.citizenPos.set(0, 0, 10.5);
    this.citizenYaw = Math.PI;
    this.objectiveKey = 'm6_open_windows';
    this.stepIndex = 1;
    this.totalSteps = 3;
    this.fxMode = 'gas';
    this.l6GasDensity = 1.0;

    this.obstacles.push({ minX: -5, maxX: -4.0, minZ: -15, maxZ: 15 });
    this.obstacles.push({ minX: 4.0, maxX: 5, minZ: -15, maxZ: 15 });

    const makeWin = (x: number, z: number, ry: number) => {
      const g = new THREE.Group();
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 1.8, 0.14),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 }),
      );
      g.add(frame);
      const sash = new THREE.Mesh(
        new THREE.PlaneGeometry(1.3, 1.5),
        new THREE.MeshStandardMaterial({ map: this.textures.windowRecessedMap, roughness: 0.18 }),
      );
      sash.position.set(0, 0, 0.09);
      g.add(sash);
      g.position.set(x, 1.5, z);
      g.rotation.y = ry;
      this.missionGroup.add(g);
      return sash;
    };

    this.l6Win1Sash = makeWin(-4.06, 2.0, Math.PI / 2);
    this.l6Win2Sash = makeWin(4.06, -3.5, -Math.PI / 2);

    const switchPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.34, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, emissive: 0x38bdf8, emissiveIntensity: 0.8 }),
    );
    switchPlate.position.set(-4.08, 1.35, 6.2);
    this.missionGroup.add(switchPlate);

    this.l6SwitchSparkLight = new THREE.PointLight(0x38bdf8, 3, 4.5, 2);
    this.l6SwitchSparkLight.position.set(-3.7, 1.35, 6.2);
    this.missionGroup.add(this.l6SwitchSparkLight);

    const valve = createGasValve();
    valve.group.position.set(0, 0, -4.5);
    this.missionGroup.add(valve.group);
    this.l6ValveHandle = valve.handle;

    const { group: box311 } = createCallBox311(this.textures);
    box311.position.set(0, 0, -11.0);
    this.missionGroup.add(box311);

    const checkBothWindows = () => {
      this.l6GasDensity = this.l6Win1Open && this.l6Win2Open ? 0 : 0.5;
      if (this.l6Win1Open && this.l6Win2Open) {
        this.fxMode = 'none';
        if (this.l6SwitchSparkLight) this.l6SwitchSparkLight.intensity = 0;
        this.objectiveKey = 'm6_shut_valve';
        this.stepIndex = 2;
        this.showAlert('gas_cleared', 'success');
        this.disableInteractable('l6_switch_trap');
        this.enableInteractable('l6_valve');
      }
      this.emitHud();
    };

    this.interactables.push({
      id: 'l6_win1',
      position: new THREE.Vector3(-3.5, 0, 2.0),
      radius: 2.0,
      promptKey: 'open_win_1',
      enabled: true,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        this.l6Win1Open = true;
        this.addPoints(90);
        soundEngine.playPickup();
        this.disableInteractable('l6_win1');
        checkBothWindows();
      },
    });

    this.interactables.push({
      id: 'l6_win2',
      position: new THREE.Vector3(3.5, 0, -3.5),
      radius: 2.0,
      promptKey: 'open_win_2',
      enabled: true,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        this.l6Win2Open = true;
        this.addPoints(90);
        soundEngine.playPickup();
        this.disableInteractable('l6_win2');
        checkBothWindows();
      },
    });

    this.interactables.push({
      id: 'l6_switch_trap',
      position: new THREE.Vector3(-3.6, 0, 6.2),
      radius: 1.75,
      promptKey: 'switch_trap',
      isTrap: true,
      enabled: true,
      onInteract: () => {
        soundEngine.playShock();
        this.hitstopTimer = 0.08;
        this.shakeIntensity = 0.65;
        this.setupMission(6, false);
        this.showAlert('gas_explosion_reset', 'danger');
      },
    });

    this.interactables.push({
      id: 'l6_valve',
      position: new THREE.Vector3(0, 0, -4.5),
      radius: 2.1,
      promptKey: 'shut_gas_valve',
      enabled: false,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        this.l6ValveClosed = true;
        this.addPoints(130);
        soundEngine.playPickup();
        this.objectiveKey = 'm6_exit_call';
        this.stepIndex = 3;
        this.disableInteractable('l6_valve');
        this.enableInteractable('l6_call_311');
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l6_call_311',
      position: new THREE.Vector3(0, 0, -11.0),
      radius: 2.2,
      promptKey: 'call_gas_311',
      enabled: false,
      onInteract: () => {
        soundEngine.play311Beep();
        this.addPoints(140);
        this.completeMission(6, 'gas_guardian');
      },
    });
  }

  // LEVEL 7 [Queens • Downed Streetlight Wire & Puddle | DOT/ConEd]
  private buildLevel7DownedWire(): void {
    this.citizenPos.set(-7.2, 0.18, 11.5);
    this.citizenYaw = Math.PI;
    this.objectiveKey = 'm7_find_stick';
    this.stepIndex = 1;
    this.totalSteps = 3;
    this.fxMode = 'sparks';
    this.fxOrigin.set(2.1, 0.14, 1.5);

    this.obstacles.push({ minX: -14, maxX: -11.0, minZ: -25, maxZ: 25 });
    this.obstacles.push({ minX: 11.0, maxX: 14, minZ: -25, maxZ: 25 });

    const puddle = new THREE.Mesh(
      new THREE.CircleGeometry(2.35, 32),
      new THREE.MeshPhysicalMaterial({
        color: 0x0c4a6e,
        roughness: 0.08,
        metalness: 0.15,
        clearcoat: 0.9,
        transparent: true,
        opacity: 0.72,
      }),
    );
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.copy(this.l7PuddleCenter);
    this.missionGroup.add(puddle);

    const elecRing = new THREE.Mesh(
      new THREE.RingGeometry(2.18, 2.35, 32),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.78 }),
    );
    elecRing.rotation.x = -Math.PI / 2;
    elecRing.position.set(this.l7PuddleCenter.x, 0.03, this.l7PuddleCenter.z);
    this.missionGroup.add(elecRing);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(6.2, 4.7, 2.0),
      new THREE.Vector3(5.2, 2.2, 1.9),
      new THREE.Vector3(3.6, 0.3, 1.7),
      new THREE.Vector3(2.1, 0.05, 1.5),
    ]);
    this.l7WireLine = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, 0.045, 8, false),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 }),
    );
    this.missionGroup.add(this.l7WireLine);

    this.l7SparkLight = new THREE.PointLight(0x38bdf8, 12, 11, 1.6);
    this.l7SparkLight.position.set(2.1, 0.35, 1.5);
    this.missionGroup.add(this.l7SparkLight);

    this.l7StickMesh = createWoodenStick();
    this.l7StickMesh.position.set(-7.5, 0.2, 4.5);
    this.l7StickMesh.rotation.y = 0.5;
    this.missionGroup.add(this.l7StickMesh);

    const dryRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.95, 28),
      new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }),
    );
    dryRing.rotation.x = -Math.PI / 2;
    dryRing.position.set(7.4, 0.21, 3.8);
    this.missionGroup.add(dryRing);

    const { group: callBox } = createCallBox311(this.textures);
    callBox.position.set(-6.8, 0.18, -6.5);
    callBox.rotation.y = Math.PI / 2;
    this.missionGroup.add(callBox);

    this.interactables.push({
      id: 'l7_stick',
      position: new THREE.Vector3(-7.5, 0.2, 4.5),
      radius: 1.9,
      promptKey: 'pick_stick',
      enabled: true,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        if (this.l7StickMesh) this.l7StickMesh.visible = false;
        const heldStick = createWoodenStick();
        heldStick.scale.setScalar(0.78);
        heldStick.rotation.set(0.2, 0, Math.PI / 2);
        heldStick.position.set(0, -0.04, 0.28);
        this.citizen.handAnchor.add(heldStick);
        this.heldItemKey = 'wooden_stick';
        this.objectiveKey = 'm7_move_wire';
        this.stepIndex = 2;
        this.addPoints(100);
        soundEngine.playPickup();
        this.disableInteractable('l7_stick');
        this.enableInteractable('l7_move_wire');
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l7_move_wire',
      position: new THREE.Vector3(2.8, 0.05, 1.5),
      radius: 2.5,
      promptKey: 'move_wire',
      enabled: false,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        if (this.l7WireLine) {
          this.missionGroup.remove(this.l7WireLine);
          const safeCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(6.2, 4.7, 2.0),
            new THREE.Vector3(6.5, 2.4, 2.9),
            new THREE.Vector3(7.1, 0.4, 3.4),
            new THREE.Vector3(7.4, 0.2, 3.8),
          ]);
          this.l7WireLine = new THREE.Mesh(
            new THREE.TubeGeometry(safeCurve, 22, 0.045, 8, false),
            new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 }),
          );
          this.missionGroup.add(this.l7WireLine);
        }
        this.l7WireCleared = true;
        this.fxMode = 'none';
        if (this.l7SparkLight) this.l7SparkLight.intensity = 0;
        elecRing.visible = false;
        dryRing.visible = false;
        this.objectiveKey = 'm7_call_311';
        this.stepIndex = 3;
        this.addPoints(150);
        soundEngine.playPickup();
        this.showAlert('wire_moved', 'success');
        this.disableInteractable('l7_move_wire');
        this.enableInteractable('l7_311');
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l7_311',
      position: new THREE.Vector3(-6.8, 0.18, -6.5),
      radius: 2.2,
      promptKey: 'call_wire_311',
      enabled: false,
      onInteract: () => {
        soundEngine.play311Beep();
        this.addPoints(140);
        this.completeMission(7, 'grid_guardian');
      },
    });
  }

  // LEVEL 8 [Manhattan • Park Facility & Fallen Tree Branch | DPR]
  private buildLevel8ParkBranch(): void {
    this.citizenPos.set(6.8, 0.18, -3.5);
    this.citizenYaw = Math.PI;
    this.objectiveKey = 'm8_get_tape';
    this.stepIndex = 1;
    this.totalSteps = 3;
    this.fxMode = 'none';

    this.obstacles.push({ minX: -14, maxX: -11.0, minZ: -25, maxZ: 25 });
    this.obstacles.push({ minX: 11.8, maxX: 15, minZ: -25, maxZ: 25 });

    const branchZone = createFallenBranchZone();
    branchZone.position.set(8.2, 0.18, -14.0);
    this.missionGroup.add(branchZone);

    const postA = createCautionTapePost();
    postA.position.set(6.5, 0.18, -11.6);
    this.missionGroup.add(postA);

    const postB = createCautionTapePost();
    postB.position.set(10.2, 0.18, -11.6);
    this.missionGroup.add(postB);

    this.l8TapeStrip = createCautionTapeStrip(this.textures, 3.8);
    this.l8TapeStrip.position.set(8.35, 0.95, -11.6);
    this.l8TapeStrip.visible = false;
    this.missionGroup.add(this.l8TapeStrip);

    this.l8TapeRoll = createCautionTapeRoll(this.textures);
    this.l8TapeRoll.position.set(7.1, 0.18, -7.2);
    this.missionGroup.add(this.l8TapeRoll);

    const kiosk = createSmartKiosk311(this.textures);
    kiosk.position.set(6.8, 0.18, -21.0);
    kiosk.rotation.y = -Math.PI / 2;
    this.missionGroup.add(kiosk);

    this.interactables.push({
      id: 'l8_pick_tape',
      position: new THREE.Vector3(7.1, 0.18, -7.2),
      radius: 2.0,
      promptKey: 'pick_tape',
      enabled: true,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        if (this.l8TapeRoll) this.l8TapeRoll.visible = false;
        const heldRoll = createCautionTapeRoll(this.textures);
        heldRoll.scale.setScalar(0.85);
        this.citizen.handAnchor.add(heldRoll);
        this.heldItemKey = 'caution_tape';
        soundEngine.playPickup();
        this.addPoints(90);
        this.objectiveKey = 'm8_cordon_tree';
        this.stepIndex = 2;
        this.disableInteractable('l8_pick_tape');
        this.enableInteractable('l8_place_tape');
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l8_place_tape',
      position: new THREE.Vector3(8.3, 0.18, -11.6),
      radius: 2.3,
      promptKey: 'place_tape_post',
      enabled: false,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        while (this.citizen.handAnchor.children.length > 0) {
          this.citizen.handAnchor.remove(this.citizen.handAnchor.children[0]);
        }
        this.heldItemKey = null;
        if (this.l8TapeStrip) this.l8TapeStrip.visible = true;
        soundEngine.playPickup();
        this.addPoints(130);
        this.objectiveKey = 'm8_submit_dpr';
        this.stepIndex = 3;
        this.disableInteractable('l8_place_tape');
        this.disableInteractable('l8_branch_trap');
        this.enableInteractable('l8_kiosk');
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l8_branch_trap',
      position: new THREE.Vector3(8.2, 0.18, -14.0),
      radius: 1.7,
      promptKey: 'branch_trap',
      isTrap: true,
      enabled: true,
      onInteract: () => {
        this.applyPenalty('branch_trap_hit', 25, 60);
        soundEngine.playShock();
        this.hitstopTimer = 0.05;
        this.shakeIntensity = 0.35;
      },
    });

    this.interactables.push({
      id: 'l8_kiosk',
      position: new THREE.Vector3(6.8, 0.18, -21.0),
      radius: 2.3,
      promptKey: 'submit_dpr_311',
      enabled: false,
      onInteract: () => {
        soundEngine.play311Beep();
        this.addPoints(160);
        this.completeMission(8, 'park_steward');
      },
    });
  }

  // LEVEL 9 [Manhattan • Taxi Complaint & Lost Property | TLC]
  private buildLevel9TaxiComplaint(): void {
    this.citizenPos.set(-7.6, 0.18, 9.5);
    this.citizenYaw = Math.PI;
    this.objectiveKey = 'm9_check_medallion';
    this.stepIndex = 1;
    this.totalSteps = 3;
    this.fxMode = 'none';

    this.obstacles.push({ minX: -14, maxX: -11.0, minZ: -25, maxZ: 25 });
    this.obstacles.push({ minX: 11.0, maxX: 14, minZ: -25, maxZ: 25 });

    const taxi = createNYCTaxi(this.textures, true);
    taxi.position.set(-4.6, 0, 1.5);
    this.missionGroup.add(taxi);

    const terminal = createReceiptTerminal();
    terminal.position.set(-6.4, 0.18, -1.2);
    terminal.rotation.y = Math.PI / 2;
    this.missionGroup.add(terminal);

    const trafficRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.35, 24),
      new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }),
    );
    trafficRing.rotation.x = -Math.PI / 2;
    trafficRing.position.set(1.5, 0.02, 1.5);
    this.missionGroup.add(trafficRing);

    const kiosk = createSmartKiosk311(this.textures);
    kiosk.position.set(-6.9, 0.18, -9.5);
    kiosk.rotation.y = Math.PI / 2;
    this.missionGroup.add(kiosk);

    this.interactables.push({
      id: 'l9_medallion',
      position: new THREE.Vector3(-6.3, 0.18, 1.5),
      radius: 2.2,
      promptKey: 'inspect_medallion',
      enabled: true,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        this.l9MedallionChecked = true;
        this.photoFlash = 1.0;
        soundEngine.playShutter();
        this.addPoints(110);
        this.objectiveKey = 'm9_check_terminal';
        this.stepIndex = 2;
        this.disableInteractable('l9_medallion');
        this.enableInteractable('l9_terminal');
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l9_terminal',
      position: new THREE.Vector3(-6.4, 0.18, -1.2),
      radius: 2.0,
      promptKey: 'inspect_receipt',
      enabled: false,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        this.l9TerminalChecked = true;
        soundEngine.playPickup();
        this.addPoints(110);
        this.objectiveKey = 'm9_submit_tlc';
        this.stepIndex = 3;
        this.disableInteractable('l9_terminal');
        this.disableInteractable('l9_traffic_trap');
        this.enableInteractable('l9_kiosk');
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l9_traffic_trap',
      position: new THREE.Vector3(1.5, 0.02, 1.5),
      radius: 1.8,
      promptKey: 'traffic_trap',
      isTrap: true,
      enabled: true,
      onInteract: () => {
        this.applyPenalty('traffic_trap_hit', 25, 60);
        soundEngine.playShock();
        this.shakeIntensity = 0.35;
      },
    });

    this.interactables.push({
      id: 'l9_kiosk',
      position: new THREE.Vector3(-6.9, 0.18, -9.5),
      radius: 2.3,
      promptKey: 'submit_tlc_311',
      enabled: false,
      onInteract: () => {
        if (!this.l9MedallionChecked || !this.l9TerminalChecked) return;
        soundEngine.play311Beep();
        this.addPoints(160);
        this.completeMission(9, 'tlc_inspector');
      },
    });
  }

  // LEVEL 10 [The Bronx • Water System & Sewer Backup | DEP]
  private buildLevel10SewerManhole(): void {
    this.citizenPos.set(-7.5, 0.18, 9.0);
    this.citizenYaw = Math.PI;
    this.objectiveKey = 'm10_place_barricades';
    this.stepIndex = 1;
    this.totalSteps = 2;
    this.fxMode = 'water';
    this.fxOrigin.copy(this.l10ManholePos);

    this.obstacles.push({ minX: -14, maxX: -11.0, minZ: -25, maxZ: 25 });
    this.obstacles.push({ minX: 11.0, maxX: 14, minZ: -25, maxZ: 25 });

    const manhole = createManhole();
    manhole.position.copy(this.l10ManholePos);
    this.missionGroup.add(manhole);

    const slotOffsets: [number, number][] = [
      [1.5, -4.3],
      [-0.3, -1.6],
      [3.3, -1.6],
    ];
    slotOffsets.forEach(([sx, sz], idx) => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.34, 0.46, 20),
        new THREE.MeshBasicMaterial({ color: 0xea580c, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(sx, 0.025, sz);
      this.missionGroup.add(ring);
      this.l10ConeSlots.push(ring);

      this.interactables.push({
        id: `l10_slot_${idx}`,
        position: new THREE.Vector3(sx, 0.02, sz),
        radius: 1.85,
        promptKey: 'place_barricade',
        enabled: false,
        onInteract: () => {
          if (this.heldItemKey !== 'barricade_cone') return;
          this.interactAnimTimer = 0.3;
          while (this.citizen.handAnchor.children.length > 0) {
            this.citizen.handAnchor.remove(this.citizen.handAnchor.children[0]);
          }
          this.heldItemKey = null;
          const placed = createTrafficCone();
          placed.position.set(sx, 0.01, sz);
          this.missionGroup.add(placed);
          ring.visible = false;
          this.disableInteractable(`l10_slot_${idx}`);
          this.l10ConesPlaced += 1;
          this.addPoints(90);
          soundEngine.playPickup();
          this.showAlert('cone_placed', 'info');

          if (this.l10ConesPlaced >= 3) {
            this.fxMode = 'none';
            this.objectiveKey = 'm10_submit_dep';
            this.stepIndex = 2;
            this.enableInteractable('l10_kiosk');
          } else {
            this.enableInteractable('l10_supply');
          }
          this.emitHud();
        },
      });
    });

    for (let i = 0; i < 3; i++) {
      const c = createTrafficCone();
      c.position.set(-6.6, 0.18, 2.0 + i * 0.7);
      this.missionGroup.add(c);
      this.l10SupplyCones.push(c);
    }

    const kiosk = createSmartKiosk311(this.textures);
    kiosk.position.set(-6.9, 0.18, -8.5);
    kiosk.rotation.y = Math.PI / 2;
    this.missionGroup.add(kiosk);

    this.interactables.push({
      id: 'l10_supply',
      position: new THREE.Vector3(-6.6, 0.18, 2.7),
      radius: 2.2,
      promptKey: 'pick_barricade',
      enabled: true,
      onInteract: () => {
        if (this.heldItemKey === 'barricade_cone') return;
        this.interactAnimTimer = 0.3;
        const supplyCone = this.l10SupplyCones.pop();
        if (supplyCone) supplyCone.visible = false;
        const heldCone = createTrafficCone();
        heldCone.scale.setScalar(0.58);
        heldCone.position.set(0, -0.05, 0.18);
        this.citizen.handAnchor.add(heldCone);
        this.heldItemKey = 'barricade_cone';
        soundEngine.playPickup();
        this.disableInteractable('l10_supply');
        this.l10ConeSlots.forEach((r, idx) => {
          if (r.visible) this.enableInteractable(`l10_slot_${idx}`);
        });
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l10_kiosk',
      position: new THREE.Vector3(-6.9, 0.18, -8.5),
      radius: 2.3,
      promptKey: 'submit_dep_311',
      enabled: false,
      onInteract: () => {
        soundEngine.play311Beep();
        this.addPoints(175);
        this.completeMission(10, 'dep_sentinel');
      },
    });
  }

  // LEVEL 11 [Brooklyn • Construction Safety & Scaffolding | DOB]
  private buildLevel11Scaffolding(): void {
    this.citizenPos.set(-7.6, 0.18, 13.0);
    this.citizenYaw = Math.PI;
    this.objectiveKey = 'm11_photo_scaffold';
    this.stepIndex = 1;
    this.totalSteps = 3;
    this.fxMode = 'none';

    this.obstacles.push({ minX: -14, maxX: -11.0, minZ: -25, maxZ: 25 });
    this.obstacles.push({ minX: 11.0, maxX: 14, minZ: -25, maxZ: 25 });

    const shed = createScaffoldingShed();
    shed.position.set(-8.6, 0.18, -1.0);
    this.missionGroup.add(shed);

    const pedA = createPedestrianNPC(0x0284c7, 0x1e293b);
    pedA.group.position.set(-7.2, 0.18, 5.2);
    this.missionGroup.add(pedA.group);
    const pedB = createPedestrianNPC(0x059669, 0x334155);
    pedB.group.position.set(-8.2, 0.18, 5.6);
    this.missionGroup.add(pedB.group);
    this.l11Peds = [pedA, pedB];

    const safeDropRing = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.15, 28),
      new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
    );
    safeDropRing.rotation.x = -Math.PI / 2;
    safeDropRing.position.set(7.2, 0.2, 9.8);
    safeDropRing.visible = false;
    this.missionGroup.add(safeDropRing);

    const kiosk = createSmartKiosk311(this.textures);
    kiosk.position.set(7.2, 0.18, -4.5);
    kiosk.rotation.y = -Math.PI / 2;
    this.missionGroup.add(kiosk);

    this.interactables.push({
      id: 'l11_photo',
      position: new THREE.Vector3(-7.4, 0.18, 3.6),
      radius: 2.3,
      promptKey: 'photo_scaffold',
      enabled: true,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        this.photoFlash = 1.0;
        soundEngine.playShutter();
        this.addPoints(115);
        this.objectiveKey = 'm11_guide_peds';
        this.stepIndex = 2;
        this.disableInteractable('l11_photo');
        this.enableInteractable('l11_escort');
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l11_scaffold_trap',
      position: new THREE.Vector3(-8.6, 0.18, -1.0),
      radius: 1.9,
      promptKey: 'scaffold_trap',
      isTrap: true,
      enabled: true,
      onInteract: () => {
        this.applyPenalty('scaffold_debris_hit', 25, 60);
        soundEngine.playShock();
        this.hitstopTimer = 0.05;
        this.shakeIntensity = 0.42;
      },
    });

    this.interactables.push({
      id: 'l11_escort',
      position: new THREE.Vector3(-7.4, 0.18, 5.4),
      radius: 2.2,
      promptKey: 'escort_peds',
      enabled: false,
      onInteract: () => {
        this.l11Escorting = true;
        this.heldItemKey = 'escort_peds';
        soundEngine.playPickup();
        this.addPoints(105);
        safeDropRing.visible = true;
        this.disableInteractable('l11_escort');
        this.enableInteractable('l11_dropoff');
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l11_dropoff',
      position: new THREE.Vector3(7.2, 0.18, 9.8),
      radius: 2.4,
      promptKey: 'crosswalk_dropoff',
      enabled: false,
      onInteract: () => {
        this.l11Escorting = false;
        this.heldItemKey = null;
        safeDropRing.visible = false;
        this.addPoints(120);
        soundEngine.playPickup();
        this.objectiveKey = 'm11_submit_dob';
        this.stepIndex = 3;
        this.disableInteractable('l11_dropoff');
        this.disableInteractable('l11_scaffold_trap');
        this.enableInteractable('l11_kiosk');
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l11_kiosk',
      position: new THREE.Vector3(7.2, 0.18, -4.5),
      radius: 2.3,
      promptKey: 'submit_dob_311',
      enabled: false,
      onInteract: () => {
        soundEngine.play311Beep();
        this.addPoints(160);
        this.completeMission(11, 'dob_watchdog');
      },
    });
  }

  // LEVEL 12 [Manhattan • High-Rise Kitchen/Electrical Fire | FDNY]
  private buildLevel12HighRiseFire(): void {
    this.citizenPos.set(0, 0, 10.5);
    this.citizenYaw = Math.PI;
    this.objectiveKey = 'm12_pull_alarm';
    this.stepIndex = 1;
    this.totalSteps = 4;
    this.fxMode = 'fire';
    this.fxOrigin.set(1.5, 0.7, -2.5);

    this.obstacles.push({ minX: -5, maxX: -4.0, minZ: -15, maxZ: 15 });
    this.obstacles.push({ minX: 4.0, maxX: 5, minZ: -15, maxZ: 15 });

    const alarm = createFireAlarmStation();
    alarm.group.position.set(-4.05, 1.3, 6.2);
    alarm.group.rotation.y = Math.PI / 2;
    this.missionGroup.add(alarm.group);
    this.l12AlarmHandle = alarm.handle;
    this.l12AlarmBeacon = alarm.beacon;

    this.l12ExtinguisherMesh = createExtinguisher();
    this.l12ExtinguisherMesh.position.set(3.55, 0, 4.0);
    this.missionGroup.add(this.l12ExtinguisherMesh);

    const bucket = createWaterBucket();
    bucket.position.set(-3.45, 0, 1.2);
    this.missionGroup.add(bucket);

    const fireGroup = new THREE.Group();
    const stove = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.88, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.6 }),
    );
    stove.position.y = 0.44;
    fireGroup.add(stove);

    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff6b1a, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 4; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22 + i * 0.04, 0.8 + i * 0.14, 8), flameMat);
      cone.position.set((i - 1.5) * 0.16, 1.22, (i % 2 - 0.5) * 0.15);
      fireGroup.add(cone);
    }
    fireGroup.position.set(1.5, 0, -2.5);
    this.missionGroup.add(fireGroup);
    this.l12FireGroup = fireGroup;

    this.l12FireLight = new THREE.PointLight(0xff5500, 14, 15, 1.4);
    this.l12FireLight.position.set(1.5, 1.8, -2.5);
    this.missionGroup.add(this.l12FireLight);

    const exitFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 2.65, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.4 }),
    );
    exitFrame.position.set(-1.6, 1.325, -14.15);
    this.missionGroup.add(exitFrame);

    const exitSign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.45),
      new THREE.MeshStandardMaterial({
        map: this.textures.exitSignMap,
        emissive: 0x10b981,
        emissiveIntensity: 1.0,
      }),
    );
    exitSign.position.set(-1.6, 2.95, -14.08);
    this.missionGroup.add(exitSign);

    const elevDoors = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 2.6, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.25, metalness: 0.85 }),
    );
    elevDoors.position.set(2.1, 1.3, -14.15);
    this.missionGroup.add(elevDoors);

    this.interactables.push({
      id: 'l12_alarm',
      position: new THREE.Vector3(-3.6, 0, 6.2),
      radius: 2.0,
      promptKey: 'pull_alarm',
      enabled: true,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        this.l12AlarmPulled = true;
        if (this.l12AlarmHandle) this.l12AlarmHandle.position.y = 0.08;
        soundEngine.startAlarmLoop();
        this.addPoints(110);
        this.objectiveKey = 'm12_get_abc';
        this.stepIndex = 2;
        this.showAlert('alarm_pulled', 'warning');
        this.disableInteractable('l12_alarm');
        this.enableInteractable('l12_abc');
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l12_abc',
      position: new THREE.Vector3(3.55, 0, 4.0),
      radius: 1.9,
      promptKey: 'pick_abc',
      enabled: false,
      onInteract: () => {
        this.interactAnimTimer = 0.35;
        if (this.l12ExtinguisherMesh) this.l12ExtinguisherMesh.visible = false;
        const heldExt = createExtinguisher();
        heldExt.scale.setScalar(0.68);
        heldExt.position.set(0, -0.05, 0.2);
        this.citizen.handAnchor.add(heldExt);
        this.heldItemKey = 'abc_extinguisher';
        this.addPoints(95);
        soundEngine.playPickup();
        this.objectiveKey = 'm12_put_out_fire';
        this.stepIndex = 3;
        this.disableInteractable('l12_abc');
        this.enableInteractable('l12_fire');
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l12_water_trap',
      position: new THREE.Vector3(-3.45, 0, 1.2),
      radius: 1.7,
      promptKey: 'water_trap',
      isTrap: true,
      enabled: true,
      onInteract: () => {
        this.applyPenalty('water_trap_hit', 25, 60);
        soundEngine.playShock();
        this.hitstopTimer = 0.06;
        this.shakeIntensity = 0.45;
      },
    });

    this.interactables.push({
      id: 'l12_fire',
      position: new THREE.Vector3(1.5, 0, -2.5),
      radius: 2.5,
      promptKey: 'spray_fire',
      enabled: false,
      onInteract: () => {
        if (!this.l12AlarmPulled) {
          this.showAlert('need_alarm_first', 'warning');
          return;
        }
        this.interactAnimTimer = 0.35;
        soundEngine.playSpray();
        this.l12FireOut = true;
        this.fxMode = 'none';
        if (this.l12FireLight) this.l12FireLight.intensity = 0;
        if (this.l12FireGroup) {
          this.l12FireGroup.children.forEach((c, idx) => {
            if (idx > 0) c.visible = false;
          });
        }
        this.addPoints(175);
        this.objectiveKey = 'm12_exit_stairs';
        this.stepIndex = 4;
        this.showAlert('fire_out', 'success');
        this.disableInteractable('l12_fire');
        this.disableInteractable('l12_water_trap');
        this.enableInteractable('l12_stairs');
        this.enableInteractable('l12_elevator_trap');
        this.emitHud();
      },
    });

    this.interactables.push({
      id: 'l12_stairs',
      position: new THREE.Vector3(-1.6, 0, -13.2),
      radius: 2.1,
      promptKey: 'exit_stairs',
      enabled: false,
      onInteract: () => {
        soundEngine.play311Beep();
        this.addPoints(180);
        this.completeMission(12, 'master_responder');
      },
    });

    this.interactables.push({
      id: 'l12_elevator_trap',
      position: new THREE.Vector3(2.1, 0, -13.2),
      radius: 1.9,
      promptKey: 'elevator_trap',
      isTrap: true,
      enabled: false,
      onInteract: () => {
        this.applyPenalty('elevator_trap_hit', 25, 60);
        soundEngine.playShock();
        this.shakeIntensity = 0.4;
      },
    });
  }

  private enableInteractable(id: string): void {
    const it = this.interactables.find((x) => x.id === id);
    if (it) it.enabled = true;
  }

  private disableInteractable(id: string): void {
    const it = this.interactables.find((x) => x.id === id);
    if (it) it.enabled = false;
  }

  private addPoints(pts: number): void {
    this.missionScore += pts;
    this.score += pts;
  }

  private applyPenalty(alertKey: string, integrityLoss: number, pointLoss: number): void {
    this.safetyIntegrity = Math.max(0, this.safetyIntegrity - integrityLoss);
    this.missionScore = Math.max(0, this.missionScore - pointLoss);
    this.score = Math.max(0, this.score - pointLoss);
    this.showAlert(alertKey, 'danger');
    if (this.safetyIntegrity <= 0) {
      this.phase = 'game_over';
      soundEngine.stopAlarmLoop();
    }
    this.emitHud();
  }

  private showAlert(key: string, severity: HazardAlert['severity']): void {
    this.hazardAlert = {
      id: this.alertSeq++,
      titleKey: key,
      bodyKey: key,
      severity,
    };
    this.alertTimer = 4.2;
    this.emitHud();
  }

  private completeMission(missionId: MissionId, badgeId: BadgeId): void {
    const safetyBonus = Math.round(this.safetyIntegrity * 1.5);
    const starsEarned: 1 | 2 | 3 =
      this.safetyIntegrity >= 90 ? 3 : this.safetyIntegrity >= 60 ? 2 : 1;
    this.missionScore += safetyBonus;
    this.score += safetyBonus;
    this.earnedBadges.add(badgeId);
    this.phase = 'mission_complete';
    soundEngine.stopAlarmLoop();
    soundEngine.playBadgeFanfare();
    this.emitHud();
    this.onMissionComplete({
      missionId,
      badgeId,
      missionScore: this.missionScore,
      safetyBonus,
      totalScore: this.score,
      starsEarned,
    });
  }

  private updateParticlesAndScenery(dt: number, elapsed: number): void {
    if (this.outdoorGroup.visible) {
      this.clouds.forEach((c, idx) => {
        c.position.x += dt * (0.35 + idx * 0.06);
        if (c.position.x > 36) c.position.x = -36;
      });
      this.movingTaxis.forEach((t) => {
        t.mesh.position.z += dt * t.speed * t.dir;
        if (t.dir === 1 && t.mesh.position.z > 38) t.mesh.position.z = -38;
        if (t.dir === -1 && t.mesh.position.z < -38) t.mesh.position.z = 38;
      });

      // Ambient NYC sidewalk pedestrians: steer around active hazards and reverse cleanly at street ends
      const hazards = this.getActiveSidewalkHazards();
      this.ambientPeds.forEach((ap) => {
        // Clean street-end reversal without teleporting
        if (ap.dir === 1 && ap.z >= 23.5) {
          ap.dir = -1;
        } else if (ap.dir === -1 && ap.z <= -23.5) {
          ap.dir = 1;
        }

        let targetX = ap.laneX;
        for (const hz of hazards) {
          const dz = hz.z - ap.z;
          const ahead = dz * ap.dir;
          const dx = ap.currentX - hz.x;
          const dist = Math.hypot(dx, dz);

          // Turn back cleanly before walking into full-sidewalk hazards (e.g. fallen branch / unsafe scaffolding)
          if (hz.fullBlock && ahead > 0 && ahead < hz.radius + 1.1 && Math.abs(dx) < hz.radius + 1.4) {
            ap.dir = (ap.dir === 1 ? -1 : 1) as 1 | -1;
            break;
          }

          // Smooth lateral sidestep around curb hazards, bus stops, hydrants, and the player
          if (dist < hz.radius + 1.2) {
            const push = (dx >= 0 ? 1 : -1) * (hz.radius + 1.2 - dist) * 0.9;
            targetX += push;
          }
        }

        const minX = ap.sidewalkSide === -1 ? -10.1 : 7.8;
        const maxX = ap.sidewalkSide === -1 ? -7.7 : 9.8;
        targetX = THREE.MathUtils.clamp(targetX, minX, maxX);

        ap.z += dt * ap.speed * ap.dir;
        ap.currentX = THREE.MathUtils.damp(ap.currentX, targetX, 4.5, dt);

        const targetYaw = ap.dir === 1 ? 0 : Math.PI;
        let yawDiff = targetYaw - ap.yaw;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        ap.yaw += yawDiff * Math.min(1, dt * 8.5);

        if (ap.clonedSoldier) {
          ap.clonedSoldier.group.position.set(ap.currentX, 0.18, ap.z);
          ap.clonedSoldier.group.rotation.y = ap.yaw;
          ap.clonedSoldier.mixer.update(dt * (ap.speed / 1.3));
        } else {
          ap.npc.group.position.set(ap.currentX, 0.18, ap.z);
          ap.npc.group.rotation.y = ap.yaw;
          ap.phase += dt * 7.2 * (ap.speed / 1.3);
          const swing = Math.sin(ap.phase) * 0.42;
          ap.npc.leftLeg.rotation.x = swing;
          ap.npc.rightLeg.rotation.x = -swing;
          ap.npc.leftArm.rotation.x = -swing * 0.65;
          ap.npc.rightArm.rotation.x = swing * 0.65;
        }
      });

      // Dynamic Weather Update: Ambient fog breathing + procedural falling rain streaks + ground splash ripples
      if (this.scene.fog instanceof THREE.FogExp2) {
        const gustWave = Math.sin(elapsed * 0.42) * 0.09 + Math.cos(elapsed * 0.19) * 0.05;
        this.scene.fog.density = this.baseOutdoorFogDensity * (1 + gustWave);
      }

      if (this.rainIntensity > 0) {
        const rainArr = this.rainPosAttr.array as Float32Array;
        const activeDrops = Math.floor(this.rainCount * this.rainIntensity);
        const px = this.citizenPos.x;
        const pz = this.citizenPos.z;
        const windX = -1.8 * this.rainIntensity;
        const windZ = -0.7 * this.rainIntensity;
        const streakLen = 0.55 + this.rainIntensity * 0.25;

        for (let i = 0; i < this.rainCount; i++) {
          const base = i * 6;
          if (i >= activeDrops) {
            rainArr[base + 1] = -999;
            rainArr[base + 4] = -999;
            continue;
          }
          let x = rainArr[base] + windX * dt;
          let y = rainArr[base + 1] - this.rainDropSpeeds[i] * dt;
          let z = rainArr[base + 2] + windZ * dt;

          if (y < 0.08 || Math.abs(x - px) > 16 || Math.abs(z - pz) > 16) {
            x = px + (Math.random() - 0.5) * 28;
            y = 12.5 + Math.random() * 5.5;
            z = pz + (Math.random() - 0.5) * 28;
          }
          rainArr[base] = x;
          rainArr[base + 1] = y;
          rainArr[base + 2] = z;
          rainArr[base + 3] = x - 0.14 * this.rainIntensity;
          rainArr[base + 4] = y - streakLen;
          rainArr[base + 5] = z - 0.06 * this.rainIntensity;
        }
        this.rainPosAttr.needsUpdate = true;

        // Expanding ground puddle splash rings around the street & sidewalk
        const activeSplashes = Math.floor(this.splashRings.length * this.rainIntensity);
        for (let i = 0; i < this.splashRings.length; i++) {
          const sp = this.splashRings[i];
          if (i >= activeSplashes) {
            sp.mesh.visible = false;
            continue;
          }
          sp.life -= dt;
          if (sp.life <= 0) {
            sp.maxLife = 0.28 + Math.random() * 0.24;
            sp.life = sp.maxLife;
            const sx = px + (Math.random() - 0.5) * 18;
            const sz = pz + (Math.random() - 0.5) * 18;
            const isSidewalk = Math.abs(sx) > 7.2;
            sp.mesh.position.set(sx, isSidewalk ? 0.205 : 0.025, sz);
            sp.mesh.scale.setScalar(0.35);
            sp.mesh.visible = true;
          } else {
            const progress = 1 - sp.life / sp.maxLife;
            const scale = 0.35 + progress * 2.15;
            sp.mesh.scale.setScalar(scale);
            const mat = sp.mesh.material as THREE.MeshBasicMaterial;
            mat.opacity = (1 - progress) * 0.42 * this.rainIntensity;
          }
        }
      }
    }

    const posArr = this.fxPosAttr.array as Float32Array;
    const colArr = this.fxColorAttr.array as Float32Array;

    for (let i = 0; i < this.fxCapacity; i++) {
      const p = this.fxPool[i];
      if (p.life > 0) {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        if (this.fxMode === 'sparks' || this.fxMode === 'water') p.vy -= 9.5 * dt;
        if (p.life <= 0) {
          posArr[i * 3 + 1] = -999;
        } else {
          posArr[i * 3] = p.x;
          posArr[i * 3 + 1] = p.y;
          posArr[i * 3 + 2] = p.z;
        }
      } else if (this.fxMode !== 'none') {
        if (this.fxMode === 'sparks' && Math.random() < 0.35) {
          p.x = this.fxOrigin.x + (Math.random() - 0.5) * 0.3;
          p.y = this.fxOrigin.y;
          p.z = this.fxOrigin.z + (Math.random() - 0.5) * 0.3;
          p.vx = (Math.random() - 0.5) * 3.8;
          p.vy = 1.5 + Math.random() * 3.2;
          p.vz = (Math.random() - 0.5) * 3.8;
          p.maxLife = 0.35 + Math.random() * 0.25;
          p.life = p.maxLife;
          colArr[i * 3] = 0.45;
          colArr[i * 3 + 1] = 0.85;
          colArr[i * 3 + 2] = 1.0;
        } else if (this.fxMode === 'water' && Math.random() < 0.3) {
          p.x = this.fxOrigin.x + (Math.random() - 0.5) * 0.6;
          p.y = 0.08;
          p.z = this.fxOrigin.z + (Math.random() - 0.5) * 0.6;
          p.vx = (Math.random() - 0.5) * 1.4;
          p.vy = 1.8 + Math.random() * 1.4;
          p.vz = (Math.random() - 0.5) * 1.4;
          p.maxLife = 0.45;
          p.life = p.maxLife;
          colArr[i * 3] = 0.25;
          colArr[i * 3 + 1] = 0.72;
          colArr[i * 3 + 2] = 0.98;
        } else if (this.fxMode === 'fire' && Math.random() < 0.45) {
          const isSmoke = Math.random() < 0.62;
          p.x = this.fxOrigin.x + (Math.random() - 0.5) * 0.6;
          p.y = isSmoke ? 1.3 : 0.7;
          p.z = this.fxOrigin.z + (Math.random() - 0.5) * 0.6;
          p.vx = (Math.random() - 0.5) * 0.45;
          p.vy = isSmoke ? 1.1 + Math.random() * 0.8 : 1.6 + Math.random() * 1.1;
          p.vz = (Math.random() - 0.5) * 0.45;
          p.maxLife = isSmoke ? 1.6 : 0.6;
          p.life = p.maxLife;
          if (isSmoke) {
            colArr[i * 3] = 0.35;
            colArr[i * 3 + 1] = 0.38;
            colArr[i * 3 + 2] = 0.42;
          } else {
            colArr[i * 3] = 1.0;
            colArr[i * 3 + 1] = 0.48;
            colArr[i * 3 + 2] = 0.12;
          }
        } else if (this.fxMode === 'gas' && Math.random() < 0.35) {
          p.x = (Math.random() - 0.5) * 6.5;
          p.y = 0.4 + Math.random() * 1.9;
          p.z = (Math.random() - 0.5) * 12;
          p.vx = (Math.random() - 0.5) * 0.3;
          p.vy = 0.25 + Math.random() * 0.25;
          p.vz = (Math.random() - 0.5) * 0.3;
          p.maxLife = 1.8;
          p.life = p.maxLife;
          colArr[i * 3] = 0.35;
          colArr[i * 3 + 1] = 0.88;
          colArr[i * 3 + 2] = 0.48;
        }
      }
    }
    this.fxPosAttr.needsUpdate = true;
    this.fxColorAttr.needsUpdate = true;

    if (this.l7SparkLight && !this.l7WireCleared) {
      this.l7SparkLight.intensity = 7 + Math.sin(elapsed * 37) * 5 + Math.random() * 6;
    }
    if (this.l12FireLight && !this.l12FireOut) {
      this.l12FireLight.intensity = 12 + Math.sin(elapsed * 19) * 3.5;
    }
    if (this.l12AlarmPulled && !this.l12FireOut) {
      const pulse = Math.max(0, Math.sin(elapsed * 7));
      this.alarmLight.intensity = pulse * 14;
      if (this.l12AlarmBeacon) {
        (this.l12AlarmBeacon.material as THREE.MeshStandardMaterial).emissiveIntensity =
          1.2 + pulse * 3.5;
      }
    }
    if (this.l6SwitchSparkLight && !(this.l6Win1Open && this.l6Win2Open)) {
      this.l6SwitchSparkLight.intensity = Math.random() < 0.14 ? 9 : 0.8;
    }
  }

  private updateMissionDynamics(dt: number, elapsed: number): void {
    if (this.missionId === 1) {
      this.l1SoundPhase += dt * 1.45;
      this.l1SoundRings.forEach((ring, idx) => {
        const p = (this.l1SoundPhase + idx / 3) % 1;
        ring.scale.setScalar(0.7 + p * 3.1);
        ring.position.x = -3.9 + p * 2.2;
        (ring.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.72;
      });
      const dist4B = Math.hypot(this.citizenPos.x + 3.9, this.citizenPos.z + 1.5);
      this.l1NoiseLevel = Math.round(THREE.MathUtils.clamp(94 - dist4B * 4.5, 52, 92));
      this.l1BassTimer -= dt;
      if (dist4B < 5.5 && this.l1BassTimer <= 0) {
        soundEngine.playBassThump();
        this.l1BassTimer = 0.58;
      }

      if (this.l1StepBackActive) {
        const distSafe = Math.hypot(this.citizenPos.x - 2.0, this.citizenPos.z - 3.8);
        if (distSafe < 1.35) {
          this.l1StepBackActive = false;
          if (this.l1SafeZoneRing) this.l1SafeZoneRing.visible = false;
          this.addPoints(100);
          soundEngine.playPickup();
          this.objectiveKey = 'm1_report_311';
          this.stepIndex = 4;
          this.showAlert('step_back_good', 'success');
          this.enableInteractable('l1_311');
          this.emitHud();
        }
      }
    }

    if (this.missionId === 2 && this.l2LidPivot) {
      this.l2LidPivot.rotation.x = THREE.MathUtils.damp(
        this.l2LidPivot.rotation.x,
        this.l2LidClosed ? 0 : -1.42,
        10,
        dt,
      );
    }

    if (this.missionId === 4 && this.l4ConesPlaced < 3) {
      if (this.l4TripCooldown > 0) this.l4TripCooldown -= dt;
      const dx = this.citizenPos.x - this.l4PotholePos.x;
      const dz = this.citizenPos.z - this.l4PotholePos.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.88 && this.l4TripCooldown <= 0) {
        this.l4TripCooldown = 1.4;
        this.applyPenalty('pothole_fall', 20, 50);
        soundEngine.playShock();
        this.shakeIntensity = 0.36;
        this.citizenPos.x = this.l4PotholePos.x + (dx / (d || 1)) * 1.5;
        this.citizenPos.z = this.l4PotholePos.z + (dz / (d || 1)) * 1.5;
      }
    }

    if (this.missionId === 6) {
      if (this.l6Win1Sash) {
        this.l6Win1Sash.position.y = THREE.MathUtils.damp(
          this.l6Win1Sash.position.y,
          this.l6Win1Open ? 0.65 : 0,
          8,
          dt,
        );
      }
      if (this.l6Win2Sash) {
        this.l6Win2Sash.position.y = THREE.MathUtils.damp(
          this.l6Win2Sash.position.y,
          this.l6Win2Open ? 0.65 : 0,
          8,
          dt,
        );
      }
      if (this.l6ValveHandle) {
        this.l6ValveHandle.rotation.z = THREE.MathUtils.damp(
          this.l6ValveHandle.rotation.z,
          this.l6ValveClosed ? Math.PI / 2 : 0,
          10,
          dt,
        );
      }
    }

    if (this.missionId === 7 && !this.l7WireCleared) {
      if (this.l7ShockCooldown > 0) this.l7ShockCooldown -= dt;
      const dx = this.citizenPos.x - this.l7PuddleCenter.x;
      const dz = this.citizenPos.z - this.l7PuddleCenter.z;
      const distPuddle = Math.hypot(dx, dz);
      if (this.heldItemKey !== 'wooden_stick' && distPuddle < 2.25 && this.l7ShockCooldown <= 0) {
        this.l7ShockCooldown = 1.4;
        this.applyPenalty(distPuddle < 1.0 ? 'shock_wire' : 'shock_puddle', 20, 50);
        soundEngine.playShock();
        this.hitstopTimer = 0.06;
        this.shakeIntensity = 0.48;
        this.citizenPos.x = this.l7PuddleCenter.x + (dx / (distPuddle || 1)) * 2.75;
        this.citizenPos.z = this.l7PuddleCenter.z + (dz / (distPuddle || 1)) * 2.75;
      }
    }

    if (this.missionId === 10 && this.l10ConesPlaced < 3) {
      if (this.l10FallCooldown > 0) this.l10FallCooldown -= dt;
      const dx = this.citizenPos.x - this.l10ManholePos.x;
      const dz = this.citizenPos.z - this.l10ManholePos.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.72 && this.l10FallCooldown <= 0) {
        this.l10FallCooldown = 1.4;
        this.applyPenalty('sewer_fall', 20, 50);
        soundEngine.playShock();
        this.shakeIntensity = 0.38;
        this.citizenPos.x = this.l10ManholePos.x + (dx / (d || 1)) * 1.45;
        this.citizenPos.z = this.l10ManholePos.z + (dz / (d || 1)) * 1.45;
      }
    }

    if (this.missionId === 11 && this.l11Escorting && this.l11Peds.length > 0) {
      this.l11Peds.forEach((ped, idx) => {
        const offset = idx === 0 ? 0.85 : 1.55;
        const targetX = this.citizenPos.x - Math.cos(this.citizenYaw) * offset;
        const targetZ = this.citizenPos.z + Math.sin(this.citizenYaw) * offset + idx * 0.4;
        ped.group.position.x = THREE.MathUtils.damp(ped.group.position.x, targetX, 6, dt);
        ped.group.position.z = THREE.MathUtils.damp(ped.group.position.z, targetZ, 6, dt);
        ped.group.position.y = Math.abs(ped.group.position.x) > 5.95 ? 0.18 : 0;
        const swing = Math.sin(this.walkPhase + idx) * 0.45;
        ped.leftLeg.rotation.x = this.isMoving ? swing : 0;
        ped.rightLeg.rotation.x = this.isMoving ? -swing : 0;
      });
    }

    if (this.missionId === 12 && this.l12FireGroup && !this.l12FireOut) {
      this.l12FireGroup.children.forEach((child, idx) => {
        if (idx > 0) {
          child.scale.y = 0.85 + Math.sin(elapsed * 14 + idx * 1.4) * 0.25;
        }
      });
    }
  }

  private getActiveSidewalkHazards(): { x: number; z: number; radius: number; fullBlock?: boolean }[] {
    const hazards: { x: number; z: number; radius: number; fullBlock?: boolean }[] = [
      // Static NYC sidewalk furniture
      { x: -7.6, z: 16.0, radius: 1.65 },
      { x: 7.4, z: -11.5, radius: 1.2 },
      { x: 7.4, z: -18.5, radius: 1.2 },
      { x: -6.8, z: -16.0, radius: 1.0 },
      { x: -6.8, z: 12.0, radius: 1.0 },
      { x: 6.8, z: -8.0, radius: 1.0 },
      { x: 10.2, z: -14.0, radius: 1.0 },
      { x: 6.8, z: 16.0, radius: 1.0 },
      // Respect player personal space
      { x: this.citizenPos.x, z: this.citizenPos.z, radius: 0.95 },
    ];

    if (this.phase === 'playing') {
      switch (this.missionId) {
        case 2:
          hazards.push({ x: -8.2, z: 0.5, radius: 2.0 });
          hazards.push({ x: -7.2, z: -1.6, radius: 1.8 });
          break;
        case 3:
          hazards.push({ x: -6.8, z: -1.8, radius: 1.9 });
          break;
        case 7:
          if (!this.l7WireCleared) {
            hazards.push({ x: this.l7PuddleCenter.x, z: this.l7PuddleCenter.z, radius: 3.1 });
          }
          break;
        case 8:
          hazards.push({ x: 8.4, z: -12.8, radius: 2.8, fullBlock: true });
          break;
        case 11:
          hazards.push({ x: -8.6, z: -1.0, radius: 3.0, fullBlock: true });
          break;
      }
    }
    return hazards;
  }

  private updateCivilianAnimations(dt: number, elapsed: number, state: 'idle' | 'walk' | 'run'): void {
    if (this.interactAnimTimer > 0) this.interactAnimTimer -= dt;

    if (this.soldierRig) {
      if (this.soldierAnimState !== state) {
        const fromAction = this.soldierRig.actions[this.soldierAnimState];
        const toAction = this.soldierRig.actions[state];
        toAction.enabled = true;
        toAction.setEffectiveTimeScale(state === 'run' ? 1.15 : 1.0);
        toAction.setEffectiveWeight(1);
        toAction.play();
        fromAction.crossFadeTo(toAction, 0.22, true);
        this.soldierAnimState = state;
      }
      this.soldierRig.mixer.update(dt);
      return;
    }

    const c = this.citizen;

    if (state === 'idle') {
      const breath = Math.sin(elapsed * 2.1) * 0.012;
      c.hips.position.y = THREE.MathUtils.damp(c.hips.position.y, 0.9 + breath, 10, dt);
      c.torso.rotation.x = THREE.MathUtils.damp(c.torso.rotation.x, 0.03, 10, dt);
      c.torso.rotation.y = THREE.MathUtils.damp(c.torso.rotation.y, 0, 10, dt);
      c.leftHip.rotation.x = THREE.MathUtils.damp(c.leftHip.rotation.x, 0.04, 10, dt);
      c.rightHip.rotation.x = THREE.MathUtils.damp(c.rightHip.rotation.x, -0.04, 10, dt);
      c.leftKnee.rotation.x = THREE.MathUtils.damp(c.leftKnee.rotation.x, 0.05, 10, dt);
      c.rightKnee.rotation.x = THREE.MathUtils.damp(c.rightKnee.rotation.x, 0.05, 10, dt);
      c.leftShoulder.rotation.x = THREE.MathUtils.damp(c.leftShoulder.rotation.x, 0.04, 10, dt);
      c.leftElbow.rotation.x = THREE.MathUtils.damp(c.leftElbow.rotation.x, -0.18, 10, dt);

      const targetRightShoulder =
        this.interactAnimTimer > 0 ? -0.95 : this.heldItemKey ? -0.45 : -0.02;
      const targetRightElbow =
        this.interactAnimTimer > 0 ? -0.55 : this.heldItemKey ? -0.65 : -0.18;
      c.rightShoulder.rotation.x = THREE.MathUtils.damp(c.rightShoulder.rotation.x, targetRightShoulder, 12, dt);
      c.rightElbow.rotation.x = THREE.MathUtils.damp(c.rightElbow.rotation.x, targetRightElbow, 12, dt);
    } else {
      const amp = state === 'run' ? 0.68 : 0.45;
      const swing = Math.sin(this.walkPhase) * amp;
      const swingCos = Math.cos(this.walkPhase);

      c.hips.position.y = 0.9 + Math.abs(swingCos) * (state === 'run' ? 0.055 : 0.032);
      c.torso.rotation.x = THREE.MathUtils.damp(c.torso.rotation.x, state === 'run' ? 0.16 : 0.07, 10, dt);
      c.torso.rotation.y = -swing * 0.16;

      c.leftHip.rotation.x = swing;
      c.rightHip.rotation.x = -swing;
      c.leftKnee.rotation.x = Math.max(0.06, -swing * 0.92 + 0.15);
      c.rightKnee.rotation.x = Math.max(0.06, swing * 0.92 + 0.15);

      c.leftShoulder.rotation.x = -swing * 0.78;
      c.leftElbow.rotation.x = state === 'run' ? -0.85 : -0.35;

      const rightTarget =
        this.interactAnimTimer > 0 ? -0.95 : this.heldItemKey ? -0.48 : swing * 0.78;
      c.rightShoulder.rotation.x = THREE.MathUtils.damp(c.rightShoulder.rotation.x, rightTarget, 14, dt);
      c.rightElbow.rotation.x = this.heldItemKey ? -0.68 : state === 'run' ? -0.85 : -0.35;
    }
  }

  private updateCitizenAndCamera(dt: number, elapsed: number): void {
    const isOutdoor = this.outdoorGroup.visible;

    if (this.phase === 'title') {
      this.updateCivilianAnimations(dt, elapsed, 'idle');
      this.camYaw += dt * 0.09;
      const lookX = 0;
      const lookY = 2.6;
      const lookZ = 1.0;
      const radius = 14.5;
      this.camera.position.set(
        lookX + Math.sin(this.camYaw) * radius,
        4.6 + Math.sin(this.camYaw * 0.6) * 0.45,
        lookZ + Math.cos(this.camYaw) * radius,
      );
      this.camera.lookAt(lookX, lookY, lookZ);
      if (this.dofPass) {
        _tmpVec.set(lookX, lookY, lookZ);
        const u = this.dofPass.materialBokeh.uniforms;
        u.focus.value = THREE.MathUtils.damp(u.focus.value, this.camera.position.distanceTo(_tmpVec), 8, dt);
        u.aperture.value = 0.00014;
        u.maxblur.value = 0.0032;
      }
      return;
    }

    let ix = this.touchMove.x;
    let iz = this.touchMove.y;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) iz -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) iz += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) ix -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) ix += 1;

    this.isMoving = Math.hypot(ix, iz) > 0.05 && this.phase === 'playing';
    this.isSprinting =
      this.isMoving &&
      (this.touchSprint || this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight'));
    const animState: 'idle' | 'walk' | 'run' = !this.isMoving
      ? 'idle'
      : this.isSprinting
      ? 'run'
      : 'walk';

    if (this.isMoving) {
      _forwardVec.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw)).normalize();
      _rightVec.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw)).normalize();
      _moveVec.set(0, 0, 0).addScaledVector(_forwardVec, -iz).addScaledVector(_rightVec, ix).normalize();

      const speed = this.isSprinting ? 6.2 : 3.6;
      const nextX = this.citizenPos.x + _moveVec.x * speed * dt;
      const nextZ = this.citizenPos.z + _moveVec.z * speed * dt;

      const boundX = isOutdoor ? 10.6 : 3.7;
      const boundZ = isOutdoor ? 22.5 : 13.4;
      const clampedX = THREE.MathUtils.clamp(nextX, -boundX, boundX);
      const clampedZ = THREE.MathUtils.clamp(nextZ, -boundZ, boundZ);

      let blocked = false;
      for (const box of this.obstacles) {
        if (clampedX > box.minX && clampedX < box.maxX && clampedZ > box.minZ && clampedZ < box.maxZ) {
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        this.citizenPos.x = clampedX;
        this.citizenPos.z = clampedZ;
      }

      const targetY = isOutdoor && Math.abs(this.citizenPos.x) > 5.95 ? 0.18 : 0.0;
      this.citizenPos.y = THREE.MathUtils.damp(this.citizenPos.y, targetY, 16, dt);

      const targetYaw = Math.atan2(_moveVec.x, _moveVec.z);
      let diff = targetYaw - this.citizenYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.citizenYaw += diff * Math.min(1, dt * 12);

      const freq = this.isSprinting ? 13.5 : 9.2;
      this.walkPhase += dt * freq;
      if (Math.floor(this.walkPhase / Math.PI) !== Math.floor(this.lastStepPhase / Math.PI)) {
        soundEngine.playFootstep(this.isSprinting, false);
      }
      this.lastStepPhase = this.walkPhase;
    }

    this.updateCivilianAnimations(dt, elapsed, animState);

    this.citizen.root.position.copy(this.citizenPos);
    this.citizen.root.rotation.y = this.citizenYaw;

    // Proximity interactable check
    let closest: Interactable | null = null;
    let bestDist = Infinity;
    if (this.phase === 'playing') {
      for (const it of this.interactables) {
        if (!it.enabled) continue;
        const d = Math.hypot(this.citizenPos.x - it.position.x, this.citizenPos.z - it.position.z);
        if (d <= it.radius && d < bestDist) {
          bestDist = d;
          closest = it;
        }
      }
    }
    this.nearestInteractable = closest;

    if (closest) {
      this.highlightRing.visible = true;
      this.highlightRing.position.set(closest.position.x, closest.position.y + 0.05, closest.position.z);
      (this.highlightRing.material as THREE.MeshBasicMaterial).color.setHex(
        closest.isTrap ? 0xef4444 : 0xf59e0b,
      );
      const s = 1 + Math.sin(elapsed * 5) * 0.08;
      this.highlightRing.scale.set(s, s, s);
    } else {
      this.highlightRing.visible = false;
    }

    if (this.interactQueued) {
      this.interactQueued = false;
      if (this.phase === 'playing' && closest) {
        closest.onInteract();
      }
    }

    // PUBG-Style Over-the-Shoulder Third-Person Camera
    const cosPitch = Math.cos(this.camPitch);
    const sinPitch = Math.sin(this.camPitch);
    _rightVec.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw)).normalize();
    const shoulderRight = isOutdoor ? 0.58 : 0.44;
    const footstepBob = this.isMoving
      ? Math.sin(this.walkPhase * 2) * (this.isSprinting ? 0.04 : 0.02)
      : 0;

    _camGoal
      .set(
        this.citizenPos.x + Math.sin(this.camYaw) * cosPitch * this.camDist,
        this.citizenPos.y + 1.52 + sinPitch * this.camDist + footstepBob,
        this.citizenPos.z + Math.cos(this.camYaw) * cosPitch * this.camDist,
      )
      .addScaledVector(_rightVec, shoulderRight);

    _camGoal.y = Math.max(0.55, _camGoal.y);
    if (!isOutdoor) {
      _camGoal.x = THREE.MathUtils.clamp(_camGoal.x, -3.75, 3.75);
      _camGoal.y = THREE.MathUtils.clamp(_camGoal.y, 1.35, 3.45);
      _camGoal.z = THREE.MathUtils.clamp(_camGoal.z, -13.7, 13.7);
    }

    _lookGoal
      .set(this.citizenPos.x, this.citizenPos.y + 1.46 + footstepBob * 0.5, this.citizenPos.z)
      .addScaledVector(_rightVec, shoulderRight * 0.88);

    this.camCurrentPos.lerp(_camGoal, 1 - Math.exp(-12 * dt));
    this.camCurrentLook.lerp(_lookGoal, 1 - Math.exp(-14 * dt));

    if (this.shakeIntensity > 0.005) {
      _tmpVec.set(
        (Math.random() - 0.5) * this.shakeIntensity,
        (Math.random() - 0.5) * this.shakeIntensity,
        (Math.random() - 0.5) * this.shakeIntensity,
      );
      this.camera.position.copy(this.camCurrentPos).add(_tmpVec);
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 8, dt);
    } else {
      this.camera.position.copy(this.camCurrentPos);
    }
    this.camera.lookAt(this.camCurrentLook);

    if (this.dofPass) {
      _tmpVec.set(this.citizenPos.x, this.citizenPos.y + 1.35, this.citizenPos.z);
      const targetFocus = this.camera.position.distanceTo(_tmpVec);
      const u = this.dofPass.materialBokeh.uniforms;
      u.focus.value = THREE.MathUtils.damp(u.focus.value, targetFocus, 10, dt);
      u.aperture.value = isOutdoor ? 0.00018 : 0.00011;
      u.maxblur.value = isOutdoor ? 0.0038 : 0.0024;
    }
  }

  private buildMinimapSnapshot(): MinimapSnapshot {
    const isOutdoor = this.outdoorGroup.visible;
    const markers: MinimapMarker[] = [];

    for (const it of this.interactables) {
      if (!it.enabled) continue;
      if (it.isTrap) {
        markers.push({ id: it.id, x: it.position.x, z: it.position.z, type: 'hazard' });
      } else if (
        it.id.includes('311') ||
        it.id.includes('kiosk') ||
        it.id.includes('hpd') ||
        it.id.includes('dropoff') ||
        it.id.includes('stairs')
      ) {
        markers.push({ id: it.id, x: it.position.x, z: it.position.z, type: 'goal' });
      } else if (
        it.id.includes('stick') ||
        it.id.includes('supply') ||
        it.id.includes('abc') ||
        it.id.includes('tape') ||
        it.id.includes('cone')
      ) {
        markers.push({ id: it.id, x: it.position.x, z: it.position.z, type: 'tool' });
      } else {
        markers.push({ id: it.id, x: it.position.x, z: it.position.z, type: 'step' });
      }
    }

    // Active spatial hazard & goal zones for radar clarity
    if (this.missionId === 1 && this.l1StepBackActive) {
      markers.push({ id: 'l1_safe_zone', x: 2.0, z: 3.8, type: 'goal' });
    } else if (this.missionId === 4 && this.l4ConesPlaced < 3) {
      markers.push({ id: 'l4_pothole', x: this.l4PotholePos.x, z: this.l4PotholePos.z, type: 'hazard' });
    } else if (this.missionId === 6 && this.l6GasDensity > 0.2) {
      markers.push({ id: 'l6_gas_zone', x: 0, z: 0, type: 'hazard' });
    } else if (this.missionId === 7 && !this.l7WireCleared) {
      markers.push({ id: 'l7_puddle', x: this.l7PuddleCenter.x, z: this.l7PuddleCenter.z, type: 'hazard' });
    } else if (this.missionId === 10 && this.l10ConesPlaced < 3) {
      markers.push({ id: 'l10_manhole', x: this.l10ManholePos.x, z: this.l10ManholePos.z, type: 'hazard' });
    } else if (this.missionId === 12 && !this.l12FireOut) {
      markers.push({ id: 'l12_fire_zone', x: 1.5, z: -2.5, type: 'hazard' });
    }

    if (isOutdoor) {
      this.ambientPeds.forEach((ap, idx) => {
        markers.push({ id: `npc_${idx}`, x: ap.currentX, z: ap.z, type: 'npc' });
      });
    }

    return {
      playerX: this.citizenPos.x,
      playerZ: this.citizenPos.z,
      playerYaw: this.citizenYaw,
      camYaw: this.camYaw,
      isOutdoor,
      markers,
    };
  }

  private emitHud(): void {
    this.onHudUpdate({
      phase: this.phase,
      missionId: this.missionId,
      score: this.score,
      safetyIntegrity: this.safetyIntegrity,
      maxSafetyIntegrity: this.maxSafetyIntegrity,
      objectiveKey: this.objectiveKey,
      stepIndex: this.stepIndex,
      totalSteps: this.totalSteps,
      heldItemKey: this.heldItemKey,
      nearbyPromptKey: this.nearestInteractable ? this.nearestInteractable.promptKey : null,
      nearbyPromptIsTrap: Boolean(this.nearestInteractable?.isTrap),
      hazardAlert: this.hazardAlert,
      dialogue: this.dialogue,
      earnedBadges: Array.from(this.earnedBadges),
      missionScore: this.missionScore,
      missionBonus: Math.round(this.safetyIntegrity * 1.5),
      photoFlash: this.photoFlash,
      noiseLevel: this.l1NoiseLevel,
      gasDensity: this.l6GasDensity,
      thermostatTempF: this.l5TempF,
      characterLoaded: this.citizen.loaded,
      minimap: this.buildMinimapSnapshot(),
    });
  }

  private tick = (): void => {
    if (this.disposed) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    const elapsed = this.clock.elapsedTime;

    if (!this.contextLost) {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= dt;
      } else {
        if (this.phase === 'playing' || this.phase === 'title') {
          this.updateParticlesAndScenery(dt, elapsed);
          if (this.phase === 'playing') {
            this.updateMissionDynamics(dt, elapsed);
          }
          this.updateCitizenAndCamera(dt, elapsed);
        }
      }

      if (this.alertTimer > 0) {
        this.alertTimer -= dt;
        if (this.alertTimer <= 0) {
          this.hazardAlert = null;
          this.emitHud();
        }
      }

      if (this.photoFlash > 0) {
        this.photoFlash = Math.max(0, this.photoFlash - dt * 2.2);
      }

      this.hudEmitTimer += dt;
      if (this.hudEmitTimer >= 0.09) {
        this.hudEmitTimer = 0;
        this.emitHud();
      }

      if (this.isSoftwareGl || !this.composer) {
        this.renderer.render(this.scene, this.camera);
      } else {
        this.composer.render();
      }
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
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

  private onKeyDown = (e: KeyboardEvent): void => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    this.heldKeys.add(e.code);
    if (e.repeat) return;

    if (e.code === 'Escape') {
      if (this.phase === 'playing') this.setPhase('paused');
      else if (this.phase === 'paused') this.setPhase('playing');
      return;
    }

    if (this.phase === 'playing' && (e.code === 'Space' || e.code === 'KeyE')) {
      this.interactQueued = true;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private onBlur = (): void => {
    this.heldKeys.clear();
    this.touchMove = { x: 0, y: 0 };
    this.touchSprint = false;
  };

  private onPointerDown = (e: PointerEvent): void => {
    soundEngine.unlock();
    this.dragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.dragging || this.phase !== 'playing') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camYaw -= dx * 0.0065;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0055, 0.06, 0.95);
  };

  private onPointerUp = (): void => {
    this.dragging = false;
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.phase !== 'playing') return;
    const isOutdoor = this.outdoorGroup.visible;
    const minD = isOutdoor ? 2.6 : 2.3;
    const maxD = isOutdoor ? 6.5 : 4.6;
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.003, minD, maxD);
  };

  private onResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer?.setSize(w, h);
    this.dofPass?.setSize(w, h);
    this.bloomPass?.resolution.set(w, h);
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
  };

  private onContextRestored = (): void => {
    this.contextLost = false;
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onResize);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.onContextLost);
    dom.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    soundEngine.stopAlarmLoop();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.rainLines.geometry.dispose();
    (this.rainLines.material as THREE.Material).dispose();
    this.splashGeo.dispose();
    this.splashMat.dispose();
    this.splashRings.forEach((sp) => (sp.mesh.material as THREE.Material).dispose());
    this.textures.dispose();
    this.dofPass?.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
