import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  Award,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Hand,
} from 'lucide-react';
import { Language, SafetyBadge } from '../types';

interface SafetyAcademy3DProps {
  language: Language;
  badges: SafetyBadge[];
  initialMissionId?: number;
  onCompleteMission: (missionId: number, score: number) => void;
}

interface DialogueChoice {
  label: string;
  outcome: 'advance' | 'warn' | 'complete' | 'fail_to_311';
  feedback: string;
  nextStepId?: string;
}

interface DialogueNode {
  speaker: string;
  prompt: string;
  choices: DialogueChoice[];
}

interface MissionConfig {
  id: number;
  title: string;
  titleAr: string;
  badgeTitle: string;
  brief: string;
  skyColor: number;
  fogDensity: number;
}

const MISSIONS: MissionConfig[] = [
  {
    id: 1,
    title: 'Mission 1: Downed Wire & Wet Puddle',
    titleAr: 'المهمة 1: سلك كهربائي ساقط وبركة ماء',
    badgeTitle: 'High-Voltage Responder',
    brief:
      'Stay off the energized puddle! Grab the dry wooden rescue stick on the curb, safely isolate the downed ConEd wire, and guide the pedestrian clear.',
    skyColor: 0x162238,
    fogDensity: 0.022,
  },
  {
    id: 2,
    title: 'Mission 2: Apartment Fire & Evacuation',
    titleAr: 'المهمة 2: حريق شقة والإخلاء الآمن',
    badgeTitle: 'FDNY Fire Marshall Jr.',
    brief:
      'Grab the wall-mounted Class ABC extinguisher, apply PASS protocol to suppress the kitchen smoke fire, and evacuate via the stairwell (never the elevator).',
    skyColor: 0x1f1918,
    fogDensity: 0.026,
  },
  {
    id: 3,
    title: 'Mission 3: Noise De-Escalation & 311',
    titleAr: 'المهمة 3: تهدئة ضوضاء الجوار وبلاغ 311',
    badgeTitle: 'Civic Peacemaker',
    brief:
      'Walk to Apt 4B where loud bass is pulsing. Conduct a multi-choice neighbor conversation to de-escalate first, or log a verified 311 complaint at the hallway station.',
    skyColor: 0x1c2536,
    fogDensity: 0.018,
  },
  {
    id: 4,
    title: 'Mission 4: Gas Leak & Flooded Manhole',
    titleAr: 'المهمة 4: تسرب غاز وغرفة تفتيش مغمورة',
    badgeTitle: 'HazMat Street Guardian',
    brief:
      'Collect the orange safety cones and place them around the flooded open manhole, then ventilate the basement gas leak spark-free.',
    skyColor: 0x172430,
    fogDensity: 0.022,
  },
];

// Pre-allocated math helpers outside render loop (zero GC)
const _camTarget = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _moveVec = new THREE.Vector3();

function createProceduralTexture(
  type: 'asphalt' | 'sidewalk' | 'brick' | 'parquet' | 'hazard'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  if (type === 'asphalt') {
    ctx.fillStyle = '#252a33';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3200; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const v = 30 + Math.floor(Math.random() * 35);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect(x, y, 2, 2);
    }
    // Subtle street lane dashed line
    ctx.fillStyle = '#d4a62a';
    ctx.fillRect(122, 16, 12, 88);
    ctx.fillRect(122, 148, 12, 88);
  } else if (type === 'sidewalk') {
    ctx.fillStyle = '#9aa3ad';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#6f7882';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
  } else if (type === 'brick') {
    ctx.fillStyle = '#6e3b2e';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#522a20';
    for (let y = 0; y < 256; y += 24) {
      const offset = (y / 24) % 2 === 0 ? 0 : 24;
      for (let x = -24; x < 256; x += 48) {
        ctx.fillRect(x + offset + 2, y + 2, 44, 20);
      }
    }
  } else if (type === 'parquet') {
    ctx.fillStyle = '#7c5836';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#593c21';
    ctx.lineWidth = 2;
    for (let y = 0; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
      for (let x = 0; x < 256; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x + (y % 64 === 0 ? 0 : 32), y);
        ctx.lineTo(x + (y % 64 === 0 ? 0 : 32), y + 32);
        ctx.stroke();
      }
    }
  } else {
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#111827';
    for (let i = -256; i < 512; i += 48) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 24, 0);
      ctx.lineTo(i - 104, 256);
      ctx.lineTo(i - 128, 256);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function buildArticulatedHuman() {
  const root = new THREE.Group();

  // Materials with >= 0.25 roughness contrast
  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.72,
    metalness: 0.05,
  });
  const vestMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.45,
    metalness: 0.1,
    emissive: 0x332800,
    emissiveIntensity: 0.2,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.85,
    metalness: 0.02,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd9a077,
    roughness: 0.6,
    metalness: 0.0,
  });
  const helmetMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.22,
    metalness: 0.18,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.15,
    metalness: 0.8,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.55,
    metalness: 0.2,
  });

  // Left & Right Legs (pivoted at hip y = 0.85)
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.14, 0.85, 0);
  const leftLegMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.76, 0.2),
    pantsMat
  );
  leftLegMesh.position.y = -0.38;
  leftLegMesh.castShadow = true;
  const leftBoot = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.14, 0.28),
    bootMat
  );
  leftBoot.position.set(0, -0.78, 0.04);
  leftBoot.castShadow = true;
  leftLegPivot.add(leftLegMesh, leftBoot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.14, 0.85, 0);
  const rightLegMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.76, 0.2),
    pantsMat
  );
  rightLegMesh.position.y = -0.38;
  rightLegMesh.castShadow = true;
  const rightBoot = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 0.14, 0.28),
    bootMat
  );
  rightBoot.position.set(0, -0.78, 0.04);
  rightBoot.castShadow = true;
  rightLegPivot.add(rightLegMesh, rightBoot);

  // Torso + Safety Vest
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 1.22, 0);
  const torsoMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.68, 0.28),
    jacketMat
  );
  torsoMesh.castShadow = true;
  const vestBand = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.2, 0.3),
    vestMat
  );
  vestBand.position.y = -0.05;
  const vestStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.51, 0.06, 0.31),
    helmetMat
  );
  vestStripe.position.y = 0.14;
  torsoGroup.add(torsoMesh, vestBand, vestStripe);

  // Head + Hardhat Helmet + Visor
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.72, 0);
  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 16, 16),
    skinMat
  );
  headMesh.castShadow = true;
  const helmetDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    helmetMat
  );
  helmetDome.position.y = 0.04;
  helmetDome.castShadow = true;
  const helmetBrim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23, 0.24, 0.03, 16),
    helmetMat
  );
  helmetBrim.position.set(0, 0.05, 0.04);
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.07, 0.08),
    visorMat
  );
  visor.position.set(0, 0.01, 0.16);
  headGroup.add(headMesh, helmetDome, helmetBrim, visor);

  // Left & Right Articulated Arms (pivoted at shoulder y = 1.48)
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.33, 1.48, 0);
  const leftArmMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.56, 0.15),
    jacketMat
  );
  leftArmMesh.position.y = -0.25;
  leftArmMesh.castShadow = true;
  const leftHand = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 10, 10),
    skinMat
  );
  leftHand.position.y = -0.56;
  leftArmPivot.add(leftArmMesh, leftHand);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.33, 1.48, 0);
  const rightArmMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.56, 0.15),
    jacketMat
  );
  rightArmMesh.position.y = -0.25;
  rightArmMesh.castShadow = true;
  const rightHand = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 10, 10),
    skinMat
  );
  rightHand.position.y = -0.56;

  // Held tool mount inside right hand
  const heldToolMount = new THREE.Group();
  heldToolMount.position.set(0, -0.55, 0.18);
  rightArmPivot.add(rightArmMesh, rightHand, heldToolMount);

  root.add(
    leftLegPivot,
    rightLegPivot,
    torsoGroup,
    headGroup,
    leftArmPivot,
    rightArmPivot
  );

  return {
    root,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    torsoGroup,
    headGroup,
    heldToolMount,
  };
}

export const SafetyAcademy3D: React.FC<SafetyAcademy3DProps> = ({
  language,
  badges,
  initialMissionId = 1,
  onCompleteMission,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [activeMissionId, setActiveMissionId] = useState<number>(initialMissionId);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [cameraOverhead, setCameraOverhead] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string>(
    MISSIONS[initialMissionId - 1]?.brief ?? MISSIONS[0].brief
  );
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [nearbyPrompt, setNearbyPrompt] = useState<string | null>(null);
  const [activeDialogue, setActiveDialogue] = useState<DialogueNode | null>(null);
  const [missionCompleted, setMissionCompleted] = useState(false);
  const [stepProgress, setStepProgress] = useState<string>('0 / 2 Objectives');
  const [webglError, setWebglError] = useState<string | null>(null);

  // Refs synced into the animation loop without tearing down WebGL
  const keysRef = useRef<Record<string, boolean>>({});
  const virtualDirRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });
  const missionStateRef = useRef<{
    missionId: number;
    hasTool: boolean;
    subStep: number;
    conesPlaced: number;
    hazardResolved: boolean;
    completed: boolean;
    cameraOverhead: boolean;
    dialogueOpen: boolean;
  }>({
    missionId: initialMissionId,
    hasTool: false,
    subStep: 0,
    conesPlaced: 0,
    hazardResolved: false,
    completed: false,
    cameraOverhead: false,
    dialogueOpen: false,
  });

  const interactCallbackRef = useRef<() => void>(() => {});
  const resetSceneRef = useRef<(mId: number) => void>(() => {});

  useEffect(() => {
    missionStateRef.current.cameraOverhead = cameraOverhead;
  }, [cameraOverhead]);

  useEffect(() => {
    missionStateRef.current.dialogueOpen = activeDialogue !== null;
  }, [activeDialogue]);

  const selectMission = useCallback((mId: number) => {
    const cfg = MISSIONS.find((m) => m.id === mId) ?? MISSIONS[0];
    setActiveMissionId(mId);
    setActiveDialogue(null);
    setAlertMessage(null);
    setMissionCompleted(false);
    setStatusBanner(cfg.brief);
    setStepProgress(mId === 4 ? '0 / 3 Cones + Ventilation' : '0 / 2 Objectives');
    missionStateRef.current = {
      missionId: mId,
      hasTool: false,
      subStep: 0,
      conesPlaced: 0,
      hazardResolved: false,
      completed: false,
      cameraOverhead: missionStateRef.current.cameraOverhead,
      dialogueOpen: false,
    };
    resetSceneRef.current(mId);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        if (document.activeElement?.tagName !== 'INPUT') {
          e.preventDefault();
        }
      }
      keysRef.current[k] = true;
      if (k === 'e') {
        interactCallbackRef.current();
      } else if (k === 'h') {
        setHudCollapsed((prev) => !prev);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software WebGL Guard
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL2 context could not be initialized in this browser.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 540;
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglError('3D WebGL context interrupted. Click Reset Mission to restore.');
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x162238);
    scene.fog = new THREE.FogExp2(0x162238, 0.022);

    // Mandatory studio environment map via RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04
    ).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 150);
    camera.position.set(0, 6.5, 11);

    // 3-Point Warm/Cool Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x334155, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
    keyLight.position.set(12, 18, 10);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -18;
    keyLight.shadow.camera.right = 18;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.65);
    rimLight.position.set(-14, 10, -12);
    scene.add(rimLight);

    // Post-Processing Composer (Bloom on GPU, bypassed on software WebGL)
    let composer: EffectComposer | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.55,
        0.45,
        0.82
      );
      composer.addPass(bloomPass);
    }

    // Procedural Textures with maxAnisotropy
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const asphaltTex = createProceduralTexture('asphalt');
    asphaltTex.repeat.set(6, 6);
    asphaltTex.anisotropy = maxAniso;

    const sidewalkTex = createProceduralTexture('sidewalk');
    sidewalkTex.repeat.set(8, 2);
    sidewalkTex.anisotropy = maxAniso;

    const brickTex = createProceduralTexture('brick');
    brickTex.repeat.set(4, 3);
    brickTex.anisotropy = maxAniso;

    const parquetTex = createProceduralTexture('parquet');
    parquetTex.repeat.set(5, 5);
    parquetTex.anisotropy = maxAniso;

    const hazardTex = createProceduralTexture('hazard');
    hazardTex.repeat.set(3, 1);
    hazardTex.anisotropy = maxAniso;

    // Articulated Player Character
    const player = buildArticulatedHuman();
    player.root.position.set(0, 0, 6);
    scene.add(player.root);

    // Contact shadow disc under player
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.45, 24),
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
      })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.02;
    player.root.add(shadowDisc);

    // Mission World Container
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // Interactive world points per mission
    interface InteractiveTarget {
      id: string;
      pos: THREE.Vector3;
      radius: number;
      prompt: string;
      onInteract: () => void;
    }

    let interactables: InteractiveTarget[] = [];
    let hazardZonePos: THREE.Vector3 | null = null;
    let hazardZoneRadius = 2.0;
    let animatedProps: Array<(elapsed: number, dt: number) => void> = [];

    const clearHeldTool = () => {
      while (player.heldToolMount.children.length > 0) {
        player.heldToolMount.remove(player.heldToolMount.children[0]);
      }
    };

    const populateHeldTool = (kind: 'stick' | 'extinguisher' | 'cone') => {
      clearHeldTool();
      if (kind === 'stick') {
        const stick = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.04, 1.5, 10),
          new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.85 })
        );
        stick.rotation.x = Math.PI / 2.6;
        stick.position.set(0, 0.1, 0.35);
        player.heldToolMount.add(stick);
      } else if (kind === 'extinguisher') {
        const tank = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.1, 0.42, 12),
          new THREE.MeshStandardMaterial({
            color: 0xdc2626,
            roughness: 0.25,
            metalness: 0.65,
          })
        );
        tank.position.set(0, 0.05, 0.12);
        player.heldToolMount.add(tank);
      } else if (kind === 'cone') {
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(0.18, 0.42, 12),
          new THREE.MeshStandardMaterial({
            color: 0xf97316,
            roughness: 0.4,
            emissive: 0x7c2d12,
            emissiveIntensity: 0.25,
          })
        );
        cone.position.set(0, 0.06, 0.15);
        player.heldToolMount.add(cone);
      }
    };

    const buildMissionWorld = (mId: number) => {
      while (worldGroup.children.length > 0) {
        worldGroup.remove(worldGroup.children[0]);
      }
      clearHeldTool();
      interactables = [];
      animatedProps = [];
      hazardZonePos = null;
      player.root.position.set(0, 0, 6.5);
      player.root.rotation.y = Math.PI;

      const cfg = MISSIONS.find((m) => m.id === mId) ?? MISSIONS[0];
      scene.background = new THREE.Color(cfg.skyColor);
      scene.fog = new THREE.FogExp2(cfg.skyColor, cfg.fogDensity);

      if (mId === 1) {
        // MISSION 1: Downed Electrical Wire & Wet Puddle Rescue
        const road = new THREE.Mesh(
          new THREE.PlaneGeometry(50, 50),
          new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.85 })
        );
        road.rotation.x = -Math.PI / 2;
        road.receiveShadow = true;
        worldGroup.add(road);

        // Raised NYC Sidewalk
        const sidewalk = new THREE.Mesh(
          new THREE.BoxGeometry(28, 0.16, 7),
          new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.9 })
        );
        sidewalk.position.set(0, 0.08, 6.5);
        sidewalk.receiveShadow = true;
        worldGroup.add(sidewalk);

        // Brownstone row backdrop
        for (let i = -2; i <= 2; i++) {
          const bldg = new THREE.Mesh(
            new THREE.BoxGeometry(5.6, 8.5, 5),
            new THREE.MeshStandardMaterial({
              map: brickTex,
              color: i % 2 === 0 ? 0xffffff : 0xd6c7b8,
              roughness: 0.88,
            })
          );
          bldg.position.set(i * 5.8, 4.25, -9);
          bldg.castShadow = true;
          bldg.receiveShadow = true;
          worldGroup.add(bldg);
        }

        // Utility Pole + Sparking Wire
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.22, 6.5, 12),
          new THREE.MeshStandardMaterial({ color: 0x57402a, roughness: 0.92 })
        );
        pole.position.set(-4.5, 3.25, -1.8);
        pole.castShadow = true;
        worldGroup.add(pole);

        // Energized Wet Puddle (Reflective)
        const puddle = new THREE.Mesh(
          new THREE.CircleGeometry(2.3, 32),
          new THREE.MeshPhysicalMaterial({
            color: 0x1e3a8a,
            roughness: 0.06,
            metalness: 0.15,
            clearcoat: 1.0,
            transparent: true,
            opacity: 0.88,
          })
        );
        puddle.rotation.x = -Math.PI / 2;
        puddle.position.set(-1.2, 0.03, -0.8);
        worldGroup.add(puddle);
        hazardZonePos = new THREE.Vector3(-1.2, 0, -0.8);
        hazardZoneRadius = 2.2;

        // Glowing Electric Spark Core (Bloom!)
        const sparkCore = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 12, 12),
          new THREE.MeshStandardMaterial({
            color: 0x60a5fa,
            emissive: 0x38bdf8,
            emissiveIntensity: 3.5,
          })
        );
        sparkCore.position.set(-1.6, 0.3, -1.0);
        const sparkLight = new THREE.PointLight(0x38bdf8, 4, 8);
        sparkLight.position.copy(sparkCore.position);
        worldGroup.add(sparkCore, sparkLight);

        // Dry Wooden Rescue Stick on dry sidewalk
        const stickGroup = new THREE.Group();
        stickGroup.position.set(4.5, 0.22, 5.2);
        const woodStick = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.055, 1.8, 12),
          new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 })
        );
        woodStick.rotation.z = Math.PI / 2;
        const markerRing = new THREE.Mesh(
          new THREE.RingGeometry(0.6, 0.78, 24),
          new THREE.MeshBasicMaterial({
            color: 0x22c55e,
            side: THREE.DoubleSide,
          })
        );
        markerRing.rotation.x = -Math.PI / 2;
        markerRing.position.y = -0.04;
        stickGroup.add(woodStick, markerRing);
        worldGroup.add(stickGroup);

        // Stranded Pedestrian NPC
        const npc = buildArticulatedHuman();
        npc.root.position.set(-5.2, 0.16, 4.8);
        npc.root.rotation.y = Math.PI / 3;
        worldGroup.add(npc.root);

        animatedProps.push((t) => {
          if (!missionStateRef.current.hazardResolved) {
            const flicker = 2.5 + Math.sin(t * 28) * 1.6;
            (sparkCore.material as THREE.MeshStandardMaterial).emissiveIntensity =
              flicker;
            sparkLight.intensity = flicker * 1.4;
          } else {
            (sparkCore.material as THREE.MeshStandardMaterial).emissiveIntensity = 0;
            sparkLight.intensity = 0;
          }
        });

        interactables.push({
          id: 'stick-pickup',
          pos: new THREE.Vector3(4.5, 0, 5.2),
          radius: 1.8,
          prompt: 'Press [E] to pick up Dry Wooden Rescue Stick',
          onInteract: () => {
            if (missionStateRef.current.hasTool) return;
            missionStateRef.current.hasTool = true;
            missionStateRef.current.subStep = 1;
            stickGroup.visible = false;
            populateHeldTool('stick');
            setStepProgress('1 / 2 · Stick Acquired — Approach Hazard from Dry Curb');
            setAlertMessage(null);
            setStatusBanner(
              'Dry wooden stick equipped! Walk toward the downed wire (stay outside the blue wet puddle) and press [E].'
            );
          },
        });

        interactables.push({
          id: 'wire-rescue',
          pos: new THREE.Vector3(-1.2, 0, -0.8),
          radius: 3.4,
          prompt: 'Press [E] to conduct Electrical Wire Isolation',
          onInteract: () => {
            if (!missionStateRef.current.hasTool) {
              setAlertMessage(
                'Safety Lock: Never approach a downed electrical wire empty-handed! Grab the dry wooden rescue stick on the right sidewalk first.'
              );
              return;
            }
            setActiveDialogue({
              speaker: 'FDNY / ConEd Street Protocol',
              prompt:
                'You are positioned on dry pavement with a non-conductive wooden stick. What is the safest sequence?',
              choices: [
                {
                  label: '1. Step into the puddle with rubber boots to yank the wire',
                  outcome: 'warn',
                  feedback:
                    'DANGER: Water conducts high voltage and boots do not guarantee insulation against step-potential voltage.',
                },
                {
                  label:
                    '2. Call 911/ConEd isolation, keep 35ft clear, and guide pedestrian using dry wood barrier',
                  outcome: 'complete',
                  feedback:
                    'Verified! ConEd de-energized the feeder and your dry perimeter kept pedestrians out of the energized puddle.',
                },
              ],
            });
          },
        });
      } else if (mId === 2) {
        // MISSION 2: Apartment Fire & Smoke Evacuation
        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(24, 24),
          new THREE.MeshStandardMaterial({ map: parquetTex, roughness: 0.55 })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        worldGroup.add(floor);

        // Corridor Walls
        const wallMat = new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          roughness: 0.85,
        });
        const backWall = new THREE.Mesh(
          new THREE.BoxGeometry(24, 5, 0.4),
          wallMat
        );
        backWall.position.set(0, 2.5, -8);
        backWall.receiveShadow = true;
        const leftWall = new THREE.Mesh(
          new THREE.BoxGeometry(0.4, 5, 24),
          wallMat
        );
        leftWall.position.set(-10, 2.5, 0);
        const rightWall = new THREE.Mesh(
          new THREE.BoxGeometry(0.4, 5, 24),
          wallMat
        );
        rightWall.position.set(10, 2.5, 0);
        worldGroup.add(backWall, leftWall, rightWall);

        // Glowing Fire & Smoke Cluster
        const fireGroup = new THREE.Group();
        fireGroup.position.set(-3.5, 0, -4.5);
        const stoveBox = new THREE.Mesh(
          new THREE.BoxGeometry(1.4, 1.0, 1.0),
          new THREE.MeshStandardMaterial({
            color: 0x334155,
            metalness: 0.7,
            roughness: 0.35,
          })
        );
        stoveBox.position.y = 0.5;
        const flameMesh = new THREE.Mesh(
          new THREE.ConeGeometry(0.55, 1.4, 10),
          new THREE.MeshStandardMaterial({
            color: 0xf97316,
            emissive: 0xff4500,
            emissiveIntensity: 3.2,
            transparent: true,
            opacity: 0.9,
          })
        );
        flameMesh.position.y = 1.5;
        const fireLight = new THREE.PointLight(0xff5500, 5, 12);
        fireLight.position.set(0, 2.0, 0.5);
        const smokePuff = new THREE.Mesh(
          new THREE.SphereGeometry(0.95, 12, 12),
          new THREE.MeshStandardMaterial({
            color: 0x475569,
            transparent: true,
            opacity: 0.42,
            roughness: 1,
          })
        );
        smokePuff.position.y = 3.0;
        fireGroup.add(stoveBox, flameMesh, fireLight, smokePuff);
        worldGroup.add(fireGroup);
        hazardZonePos = new THREE.Vector3(-3.5, 0, -4.5);
        hazardZoneRadius = 1.7;

        // Wall-Mounted Class ABC Fire Extinguisher
        const extGroup = new THREE.Group();
        extGroup.position.set(4.5, 0, 2.0);
        const stand = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 1.1, 0.5),
          new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 })
        );
        stand.position.y = 0.55;
        const extTank = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.16, 0.68, 16),
          new THREE.MeshStandardMaterial({
            color: 0xef4444,
            roughness: 0.25,
            metalness: 0.6,
          })
        );
        extTank.position.y = 1.44;
        const extRing = new THREE.Mesh(
          new THREE.RingGeometry(0.6, 0.78, 24),
          new THREE.MeshBasicMaterial({
            color: 0x22c55e,
            side: THREE.DoubleSide,
          })
        );
        extRing.rotation.x = -Math.PI / 2;
        extRing.position.y = 0.03;
        extGroup.add(stand, extTank, extRing);
        worldGroup.add(extGroup);

        // Passenger Elevator (Trap Warning)
        const elevatorDoor = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 3.0, 0.3),
          new THREE.MeshStandardMaterial({
            color: 0x64748b,
            metalness: 0.85,
            roughness: 0.22,
          })
        );
        elevatorDoor.position.set(2.5, 1.5, -7.7);
        worldGroup.add(elevatorDoor);

        // Emergency Exit Stairwell Door (Green Glow!)
        const exitDoor = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 3.0, 0.3),
          new THREE.MeshStandardMaterial({
            color: 0x15803d,
            roughness: 0.5,
          })
        );
        exitDoor.position.set(7.2, 1.5, -7.7);
        const exitSign = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.35, 0.15),
          new THREE.MeshStandardMaterial({
            color: 0x22c55e,
            emissive: 0x22c55e,
            emissiveIntensity: 2.6,
          })
        );
        exitSign.position.set(7.2, 3.3, -7.5);
        worldGroup.add(exitDoor, exitSign);

        animatedProps.push((t) => {
          if (!missionStateRef.current.hazardResolved) {
            flameMesh.scale.set(
              1 + Math.sin(t * 14) * 0.12,
              1 + Math.cos(t * 18) * 0.2,
              1 + Math.sin(t * 14) * 0.12
            );
            smokePuff.position.y = 2.8 + Math.sin(t * 2.2) * 0.4;
          } else {
            flameMesh.visible = false;
            fireLight.intensity = 0;
            smokePuff.visible = false;
          }
        });

        interactables.push({
          id: 'abc-extinguisher',
          pos: new THREE.Vector3(4.5, 0, 2.0),
          radius: 1.9,
          prompt: 'Press [E] to equip Class ABC Fire Extinguisher',
          onInteract: () => {
            if (missionStateRef.current.hasTool) return;
            missionStateRef.current.hasTool = true;
            extTank.visible = false;
            populateHeldTool('extinguisher');
            setStepProgress('1 / 2 · Class ABC Extinguisher Equipped');
            setAlertMessage(null);
            setStatusBanner(
              'Class ABC Extinguisher ready! Approach the stove fire and press [E] to apply PASS protocol.'
            );
          },
        });

        interactables.push({
          id: 'suppress-fire',
          pos: new THREE.Vector3(-3.5, 0, -4.5),
          radius: 3.1,
          prompt: 'Press [E] to operate Class ABC Extinguisher',
          onInteract: () => {
            if (!missionStateRef.current.hasTool) {
              setAlertMessage(
                'Equip the red Class ABC Fire Extinguisher on the right first!'
              );
              return;
            }
            if (missionStateRef.current.hazardResolved) return;
            setActiveDialogue({
              speaker: 'FDNY PASS Extinguisher Drill',
              prompt:
                'Grease and electrical smoke is spreading. How do you discharge the Class ABC extinguisher?',
              choices: [
                {
                  label: '1. Throw water from a bucket onto the grease & wiring',
                  outcome: 'warn',
                  feedback:
                    'DANGER: Water spreads burning grease and conducts electricity! Always use Class ABC dry chemical.',
                },
                {
                  label:
                    '2. Pull pin, Aim at base of flames, Squeeze lever, Sweep side-to-side (PASS)',
                  outcome: 'advance',
                  feedback:
                    'Fire suppressed! Now evacuate immediately — choose either the Elevator or the Emergency Stairs.',
                },
              ],
            });
          },
        });

        interactables.push({
          id: 'elevator-trap',
          pos: new THREE.Vector3(2.5, 0, -7.2),
          radius: 2.0,
          prompt: 'Press [E] to check Passenger Elevator',
          onInteract: () => {
            setAlertMessage(
              'NEVER use elevators during a fire or smoke emergency! Shafts fill with toxic smoke and power can fail. Use the green Emergency Exit Stairs on the right.'
            );
          },
        });

        interactables.push({
          id: 'exit-stairs',
          pos: new THREE.Vector3(7.2, 0, -7.2),
          radius: 2.2,
          prompt: 'Press [E] to evacuate via Emergency Exit Stairwell',
          onInteract: () => {
            if (!missionStateRef.current.hazardResolved) {
              setAlertMessage(
                'First suppress the incipient stove fire with the Class ABC extinguisher (or pull alarm), then evacuate via the stairwell!'
              );
              return;
            }
            missionStateRef.current.completed = true;
            setMissionCompleted(true);
            setStepProgress('2 / 2 · Safe Stairwell Evacuation Complete');
            setStatusBanner(
              'Mission 2 Complete! Badge Earned: FDNY Fire Marshall Jr.'
            );
            onCompleteMission(2, 100);
          },
        });
      } else if (mId === 3) {
        // MISSION 3: Manhattan Apartment Loud Noise De-Escalation
        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(24, 24),
          new THREE.MeshStandardMaterial({ map: parquetTex, roughness: 0.55 })
        );
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        worldGroup.add(floor);

        // Hallway Walls
        const wall = new THREE.Mesh(
          new THREE.BoxGeometry(22, 4.8, 0.4),
          new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.85 })
        );
        wall.position.set(0, 2.4, -5);
        worldGroup.add(wall);

        // Apt 4B Door
        const aptDoor = new THREE.Mesh(
          new THREE.BoxGeometry(2.0, 3.0, 0.35),
          new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 })
        );
        aptDoor.position.set(-4.0, 1.5, -4.7);
        worldGroup.add(aptDoor);

        // Pulsing Acoustic Sound Rings (Bloom)
        const waveRing = new THREE.Mesh(
          new THREE.TorusGeometry(1.1, 0.06, 12, 32),
          new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xf59e0b,
            emissiveIntensity: 2.5,
          })
        );
        waveRing.position.set(-4.0, 1.6, -4.4);
        worldGroup.add(waveRing);

        // Neighbor NPC
        const neighbor = buildArticulatedHuman();
        neighbor.root.position.set(-4.0, 0, -3.5);
        worldGroup.add(neighbor.root);

        // Hallway 311 Call Station
        const kiosk = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 2.0, 0.6),
          new THREE.MeshStandardMaterial({
            color: 0x1e3a8a,
            roughness: 0.35,
            metalness: 0.4,
          })
        );
        kiosk.position.set(5.5, 1.0, -4.2);
        const kioskScreen = new THREE.Mesh(
          new THREE.PlaneGeometry(0.65, 0.5),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0284c7,
            emissiveIntensity: 1.8,
          })
        );
        kioskScreen.position.set(5.5, 1.4, -3.89);
        worldGroup.add(kiosk, kioskScreen);

        animatedProps.push((t) => {
          if (!missionStateRef.current.hazardResolved) {
            const s = 0.7 + ((t * 1.4) % 1.1);
            waveRing.scale.set(s, s, s);
            waveRing.visible = true;
          } else {
            waveRing.visible = false;
          }
        });

        interactables.push({
          id: 'neighbor-talk',
          pos: new THREE.Vector3(-4.0, 0, -3.2),
          radius: 2.5,
          prompt: 'Press [E] to speak with Apt 4B Neighbor',
          onInteract: () => {
            if (missionStateRef.current.completed) return;
            const openTurn2 = () => {
              setActiveDialogue({
                speaker: 'Neighbor (Apt 4B)',
                prompt:
                  '"Oh sorry, I didn’t realize the bass was carrying through the floor joists. Are you asking me to shut everything off?"',
                choices: [
                  {
                    label:
                      '1. "No, just lower the subwoofer after 10:30 PM on weeknights — I have an early shift."',
                    outcome: 'complete',
                    feedback:
                      'De-escalation succeeded! Neighbor lowered the subwoofer and agreed to 10:30 PM quiet hours without needing NYPD/311 dispatch.',
                  },
                  {
                    label:
                      '2. "Turn it completely off right now or I am filing a formal 311 noise log!"',
                    outcome: 'fail_to_311',
                    feedback:
                      'Neighbor shut the door defensively. Walk to the blue 311 Hallway Station on the right to log a documented acoustic complaint.',
                  },
                ],
              });
            };

            setActiveDialogue({
              speaker: 'Manhattan Apt 4B Doorway',
              prompt:
                'Heavy 78 dB bass is vibrating the hallway at 11:20 PM. How do you open the conversation?',
              choices: [
                {
                  label:
                    '1. Knock politely: "Hi neighbor, quick heads up the bass is vibrating downstairs."',
                  outcome: 'advance',
                  feedback: 'Good opening! Your calm tone keeps the neighbor receptive.',
                  nextStepId: 'turn2',
                },
                {
                  label:
                    '2. Pound loudly on the door and threaten to call the landlord immediately.',
                  outcome: 'fail_to_311',
                  feedback:
                    'Escalated tension! Neighbor refuses to engage. Head to the blue 311 Station on the right to log a formal complaint.',
                },
              ],
            });
            // Attach helper for chaining turn 2 inside state handler below
            (window as unknown as Record<string, () => void>).__cpTurn2 = openTurn2;
          },
        });

        interactables.push({
          id: 'call-311-station',
          pos: new THREE.Vector3(5.5, 0, -3.6),
          radius: 2.3,
          prompt: 'Press [E] to log formal 311 Acoustic Complaint',
          onInteract: () => {
            if (missionStateRef.current.completed) return;
            if (missionStateRef.current.subStep === 0) {
              setAlertMessage(
                'NYC Civic Protocol: Try polite neighbor de-escalation at Apt 4B first before filing a 311 complaint!'
              );
              return;
            }
            missionStateRef.current.hazardResolved = true;
            missionStateRef.current.completed = true;
            setMissionCompleted(true);
            setStepProgress('2 / 2 · 311 Acoustic Ticket Logged');
            setStatusBanner(
              'Mission 3 Complete! Documented 311 Noise Ticket logged after neighbor contact. Badge Earned: Civic Peacemaker.'
            );
            onCompleteMission(3, 95);
          },
        });
      } else {
        // MISSION 4: Gas Leak Ventilation & Open Flooded Manhole Traffic Cones
        const road = new THREE.Mesh(
          new THREE.PlaneGeometry(50, 50),
          new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.85 })
        );
        road.rotation.x = -Math.PI / 2;
        road.receiveShadow = true;
        worldGroup.add(road);

        // Sidewalk
        const sidewalk = new THREE.Mesh(
          new THREE.BoxGeometry(28, 0.16, 6.5),
          new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.9 })
        );
        sidewalk.position.set(0, 0.08, -6.5);
        worldGroup.add(sidewalk);

        // Flooded Open Manhole
        const manholeRim = new THREE.Mesh(
          new THREE.TorusGeometry(1.0, 0.14, 12, 24),
          new THREE.MeshStandardMaterial({
            color: 0x334155,
            metalness: 0.8,
            roughness: 0.35,
          })
        );
        manholeRim.rotation.x = Math.PI / 2;
        manholeRim.position.set(-3.2, 0.08, 1.5);
        const manholeWater = new THREE.Mesh(
          new THREE.CircleGeometry(1.4, 24),
          new THREE.MeshPhysicalMaterial({
            color: 0x0e7490,
            roughness: 0.08,
            clearcoat: 1,
            transparent: true,
            opacity: 0.85,
          })
        );
        manholeWater.rotation.x = -Math.PI / 2;
        manholeWater.position.set(-3.2, 0.04, 1.5);

        const placedConeMeshes: THREE.Mesh[] = [];
        for (let i = 0; i < 3; i++) {
          const angle = (i / 3) * Math.PI * 2;
          const placedCone = new THREE.Mesh(
            new THREE.ConeGeometry(0.28, 0.72, 14),
            new THREE.MeshStandardMaterial({
              color: 0xf97316,
              emissive: 0xea580c,
              emissiveIntensity: 0.35,
              roughness: 0.4,
            })
          );
          placedCone.position.set(
            -3.2 + Math.cos(angle) * 1.9,
            0.36,
            1.5 + Math.sin(angle) * 1.9
          );
          placedCone.visible = false;
          placedConeMeshes.push(placedCone);
          worldGroup.add(placedCone);
        }
        worldGroup.add(manholeRim, manholeWater);

        // Curb Cone Stack Pickup
        const conePickupGroup = new THREE.Group();
        conePickupGroup.position.set(4.5, 0.2, -5.0);
        const pickupCone = new THREE.Mesh(
          new THREE.ConeGeometry(0.32, 0.8, 14),
          new THREE.MeshStandardMaterial({
            color: 0xf97316,
            roughness: 0.35,
          })
        );
        pickupCone.position.y = 0.4;
        const coneBase = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 0.08, 0.9),
          new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.7 })
        );
        conePickupGroup.add(pickupCone, coneBase);
        worldGroup.add(conePickupGroup);

        // Gas Leak Meter & Vapor Cloud near building
        const gasBox = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 1.3, 0.8),
          new THREE.MeshStandardMaterial({
            color: 0x64748b,
            metalness: 0.75,
            roughness: 0.3,
          })
        );
        gasBox.position.set(3.5, 0.8, -8.5);
        const vaporCloud = new THREE.Mesh(
          new THREE.SphereGeometry(1.3, 14, 14),
          new THREE.MeshStandardMaterial({
            color: 0x84cc16,
            emissive: 0x65a30d,
            emissiveIntensity: 1.4,
            transparent: true,
            opacity: 0.32,
          })
        );
        vaporCloud.position.set(3.5, 1.5, -7.8);
        worldGroup.add(gasBox, vaporCloud);

        animatedProps.push((t) => {
          if (!missionStateRef.current.hazardResolved) {
            vaporCloud.scale.setScalar(1 + Math.sin(t * 2.5) * 0.14);
          } else {
            vaporCloud.visible = false;
          }
        });

        interactables.push({
          id: 'pickup-cones',
          pos: new THREE.Vector3(4.5, 0, -5.0),
          radius: 2.0,
          prompt: 'Press [E] to pick up Reflective Traffic Cones (3)',
          onInteract: () => {
            if (missionStateRef.current.hasTool || missionStateRef.current.conesPlaced >= 3)
              return;
            missionStateRef.current.hasTool = true;
            conePickupGroup.visible = false;
            populateHeldTool('cone');
            setStatusBanner(
              'Traffic cones equipped! Walk to the flooded open manhole on the left and press [E] to deploy safety perimeter.'
            );
          },
        });

        interactables.push({
          id: 'place-cones',
          pos: new THREE.Vector3(-3.2, 0, 1.5),
          radius: 2.8,
          prompt: 'Press [E] to place Traffic Cones around Open Manhole',
          onInteract: () => {
            if (missionStateRef.current.conesPlaced >= 3) return;
            if (!missionStateRef.current.hasTool) {
              setAlertMessage(
                'Pick up the orange reflective traffic cones near the curb first!'
              );
              return;
            }
            placedConeMeshes.forEach((c) => {
              c.visible = true;
            });
            missionStateRef.current.conesPlaced = 3;
            missionStateRef.current.hasTool = false;
            clearHeldTool();
            setStepProgress('3 / 3 Cones Placed · Ventilate Gas Leak Next');
            setAlertMessage(null);
            setStatusBanner(
              'Manhole perimeter secured! Now walk to the green gas vapor zone by the building wall and press [E].'
            );
          },
        });

        interactables.push({
          id: 'gas-ventilate',
          pos: new THREE.Vector3(3.5, 0, -7.5),
          radius: 2.4,
          prompt: 'Press [E] to execute Gas Leak Ventilation Protocol',
          onInteract: () => {
            if (missionStateRef.current.conesPlaced < 3) {
              setAlertMessage(
                'Secure the open flooded manhole with the 3 traffic cones first before inspecting the building gas meter!'
              );
              return;
            }
            setActiveDialogue({
              speaker: 'FDNY HazMat & National Grid',
              prompt:
                'Strong mercaptan gas odor is venting near the basement meter. Which action prevents ignition?',
              choices: [
                {
                  label:
                    '1. Flip the basement hallway light switch on to inspect the meter closely',
                  outcome: 'warn',
                  feedback:
                    'EXPLOSION RISK: Electric switches create sparks! Never toggle switches, phones, or flames in a gas leak.',
                },
                {
                  label:
                    '2. Keep all switches untouched, open exterior ventilation window, evacuate upwind & call 911',
                  outcome: 'complete',
                  feedback:
                    'Protocol Verified! Gas ventilated spark-free and manhole secured. Badge Earned: HazMat Street Guardian.',
                },
              ],
            });
          },
        });
      }
    };

    resetSceneRef.current = buildMissionWorld;
    buildMissionWorld(missionStateRef.current.missionId);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Animation Loop
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let walkPhase = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Player Movement (paused while branching dialogue is open)
      if (!missionStateRef.current.dialogueOpen) {
        const keys = keysRef.current;
        let mx = virtualDirRef.current.x;
        let mz = virtualDirRef.current.z;
        if (keys['w'] || keys['arrowup']) mz -= 1;
        if (keys['s'] || keys['arrowdown']) mz += 1;
        if (keys['a'] || keys['arrowleft']) mx -= 1;
        if (keys['d'] || keys['arrowright']) mx += 1;

        _moveVec.set(mx, 0, mz);
        if (_moveVec.lengthSq() > 0.01) {
          _moveVec.normalize();
          const speed = 5.2;
          player.root.position.x = THREE.MathUtils.clamp(
            player.root.position.x + _moveVec.x * speed * dt,
            -9,
            9
          );
          player.root.position.z = THREE.MathUtils.clamp(
            player.root.position.z + _moveVec.z * speed * dt,
            -7.5,
            8.5
          );

          // Smooth character facing
          const targetYaw = Math.atan2(_moveVec.x, _moveVec.z);
          let diff = targetYaw - player.root.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          player.root.rotation.y += diff * Math.min(1, dt * 12);

          // Articulated Walk Swing
          walkPhase += dt * 11;
          const swing = Math.sin(walkPhase) * 0.58;
          player.leftLegPivot.rotation.x = swing;
          player.rightLegPivot.rotation.x = -swing;
          player.leftArmPivot.rotation.x = -swing * 0.7;
          player.rightArmPivot.rotation.x = missionStateRef.current.hasTool
            ? -0.65
            : swing * 0.7;
        } else {
          // Smooth return to idle pose
          player.leftLegPivot.rotation.x = THREE.MathUtils.damp(
            player.leftLegPivot.rotation.x,
            0,
            10,
            dt
          );
          player.rightLegPivot.rotation.x = THREE.MathUtils.damp(
            player.rightLegPivot.rotation.x,
            0,
            10,
            dt
          );
          player.leftArmPivot.rotation.x = THREE.MathUtils.damp(
            player.leftArmPivot.rotation.x,
            0,
            10,
            dt
          );
          player.rightArmPivot.rotation.x = THREE.MathUtils.damp(
            player.rightArmPivot.rotation.x,
            missionStateRef.current.hasTool ? -0.65 : 0,
            10,
            dt
          );
          player.torsoGroup.position.y = 1.22 + Math.sin(elapsed * 2.4) * 0.015;
        }
      }

      // Check energized puddle / fire core proximity safety boundary
      if (hazardZonePos && !missionStateRef.current.hazardResolved) {
        const distHaz = player.root.position.distanceTo(hazardZonePos);
        if (distHaz < hazardZoneRadius) {
          // Gently push back and warn
          const pushDir = _moveVec
            .copy(player.root.position)
            .sub(hazardZonePos)
            .setY(0)
            .normalize();
          player.root.position.addScaledVector(pushDir, 0.35);
          setAlertMessage(
            missionStateRef.current.missionId === 1
              ? 'HIGH-VOLTAGE SHOCK HAZARD! Never step into a wet puddle near a downed wire. Stay on dry pavement!'
              : 'THERMAL HAZARD! Keep safe distance and operate the Class ABC extinguisher from 6-8 feet away.'
          );
        }
      }

      // Find nearest interactable
      let foundTarget: InteractiveTarget | null = null;
      let bestDist = Infinity;
      for (const item of interactables) {
        const d = player.root.position.distanceTo(item.pos);
        if (d <= item.radius && d < bestDist) {
          bestDist = d;
          foundTarget = item;
        }
      }

      if (foundTarget) {
        setNearbyPrompt(foundTarget.prompt);
        interactCallbackRef.current = foundTarget.onInteract;
      } else {
        setNearbyPrompt(null);
        interactCallbackRef.current = () => {};
      }

      // Animate scene props
      for (const fn of animatedProps) {
        fn(elapsed, dt);
      }

      // Smooth Damped Third-Person Chase Camera
      if (missionStateRef.current.cameraOverhead) {
        _camTarget.set(
          player.root.position.x,
          12.5,
          player.root.position.z + 7.5
        );
      } else {
        _camTarget.set(
          player.root.position.x,
          4.8,
          player.root.position.z + 7.2
        );
      }
      camera.position.x = THREE.MathUtils.damp(
        camera.position.x,
        _camTarget.x,
        6,
        dt
      );
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        _camTarget.y,
        6,
        dt
      );
      camera.position.z = THREE.MathUtils.damp(
        camera.position.z,
        _camTarget.z,
        6,
        dt
      );
      _lookTarget.set(
        player.root.position.x,
        1.4,
        player.root.position.z - 1.5
      );
      camera.lookAt(_lookTarget);

      if (composer && !isSoftwareGl) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) composer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      asphaltTex.dispose();
      sidewalkTex.dispose();
      brickTex.dispose();
      parquetTex.dispose();
      hazardTex.dispose();
      renderer.dispose();
    };
  }, [onCompleteMission]);

  const handleDialogueChoice = (choice: DialogueChoice) => {
    const mId = missionStateRef.current.missionId;

    if (choice.outcome === 'warn') {
      setAlertMessage(choice.feedback);
      return;
    }

    if (choice.outcome === 'advance') {
      if (choice.nextStepId === 'turn2') {
        const openTurn2 = (window as unknown as Record<string, () => void>).__cpTurn2;
        if (openTurn2) {
          setStatusBanner(choice.feedback);
          openTurn2();
          return;
        }
      }
      // Mission 2 fire suppressed -> evacuate
      missionStateRef.current.hazardResolved = true;
      setActiveDialogue(null);
      setAlertMessage(null);
      setStepProgress('2 / 2 · Fire Suppressed — Exit via Stairs');
      setStatusBanner(choice.feedback);
      return;
    }

    if (choice.outcome === 'fail_to_311') {
      missionStateRef.current.subStep = 1;
      setActiveDialogue(null);
      setAlertMessage(choice.feedback);
      setStepProgress('1 / 2 · Escalate at Blue 311 Station');
      return;
    }

    if (choice.outcome === 'complete') {
      missionStateRef.current.hazardResolved = true;
      missionStateRef.current.completed = true;
      setActiveDialogue(null);
      setAlertMessage(null);
      setMissionCompleted(true);
      setStepProgress('Mission Certified');
      setStatusBanner(choice.feedback);
      onCompleteMission(mId, 100);
    }
  };

  const activeConfig = MISSIONS.find((m) => m.id === activeMissionId) ?? MISSIONS[0];
  const earnedCount = badges.filter((b) => b.earned).length;

  return (
    <div className="space-y-4">
      {/* Mission Selector Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
          {MISSIONS.map((m) => {
            const isEarned = badges.find((b) => b.missionId === m.id)?.earned;
            const active = activeMissionId === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => selectMission(m.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-[#0F172A] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                {isEarned && <Award className="w-3.5 h-3.5 text-emerald-600" />}
                <span>{language === 'ar' ? m.titleAr : m.title}</span>
              </button>
            );
          })}
        </div>

        <div className="text-xs font-medium text-slate-600 dark:text-slate-300 font-mono-tabular">
          Badges Earned: {earnedCount} / {badges.length}
        </div>
      </div>

      {/* 3D Viewport Container */}
      <div className="relative w-full h-[560px] sm:h-[620px] rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 bg-[#0F172A]">
        {/* Isolated WebGL Canvas Mount */}
        <div ref={mountRef} className="w-full h-full" />

        {webglError && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0F172A] text-white p-6 text-center">
            <div className="max-w-md space-y-3">
              <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
              <p className="text-sm">{webglError}</p>
              <button
                type="button"
                onClick={() => selectMission(activeMissionId)}
                className="px-4 py-2 rounded bg-blue-600 text-xs font-semibold cursor-pointer"
              >
                Reset 3D Scene
              </button>
            </div>
          </div>
        )}

        {/* Top-Left Minimal Objective Banner (no backdrop-blur over WebGL) */}
        <div className="absolute top-3 left-3 right-3 sm:right-auto sm:max-w-lg z-10 pointer-events-none">
          <div className="p-3.5 rounded-md bg-slate-950/88 border border-slate-700 text-white pointer-events-auto">
            <div className="flex items-center justify-between gap-3 text-[11px] text-slate-300 font-mono-tabular">
              <span>{activeConfig.badgeTitle}</span>
              <span>{stepProgress}</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-100">
              {statusBanner}
            </p>
          </div>

          {alertMessage && (
            <div className="mt-2 p-3 rounded-md bg-red-950/95 border border-red-600 text-red-100 text-xs flex items-start gap-2 pointer-events-auto">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
              <span>{alertMessage}</span>
            </div>
          )}

          {missionCompleted && (
            <div className="mt-2 p-3 rounded-md bg-emerald-950/95 border border-emerald-500 text-emerald-100 text-xs flex items-center justify-between gap-3 pointer-events-auto">
              <span className="inline-flex items-center gap-2 font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Badge Unlocked: {activeConfig.badgeTitle}</span>
              </span>
              {activeMissionId < 4 && (
                <button
                  type="button"
                  onClick={() => selectMission(activeMissionId + 1)}
                  className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer whitespace-nowrap"
                >
                  Next Mission
                </button>
              )}
            </div>
          )}
        </div>

        {/* Center-Lower Proximity Interact Cue */}
        {nearbyPrompt && !activeDialogue && (
          <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-10">
            <button
              type="button"
              onClick={() => interactCallbackRef.current()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-lg cursor-pointer whitespace-nowrap"
            >
              <Hand className="w-4 h-4" />
              <span>{nearbyPrompt}</span>
            </button>
          </div>
        )}

        {/* Smart Interactive Branching Dialogue Modal */}
        {activeDialogue && (
          <div className="absolute inset-x-4 bottom-24 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-[540px] z-20 p-5 rounded-lg bg-slate-950/96 border border-slate-600 text-white shadow-2xl">
            <div className="text-xs font-semibold text-amber-400">
              {activeDialogue.speaker}
            </div>
            <p className="mt-1.5 text-sm text-slate-100 leading-relaxed">
              {activeDialogue.prompt}
            </p>
            <div className="mt-4 space-y-2">
              {activeDialogue.choices.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => handleDialogueChoice(c)}
                  className="w-full text-start px-3.5 py-2.5 rounded-md border border-slate-700 bg-slate-900 hover:bg-slate-800 hover:border-blue-500 text-xs font-medium text-slate-100 transition-colors cursor-pointer"
                >
                  {c.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setActiveDialogue(null)}
              className="mt-3 text-[11px] text-slate-400 hover:text-white cursor-pointer"
            >
              Step Back (Close Dialogue)
            </button>
          </div>
        )}

        {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
        <div
          className={`absolute left-1/2 -translate-x-1/2 bottom-3 z-20 transition-transform duration-200 ${
            hudCollapsed ? 'translate-y-[calc(100%-30px)]' : 'translate-y-0'
          }`}
          style={{ width: 'min(820px, 94%)' }}
        >
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setHudCollapsed((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-t-md bg-slate-900/95 border border-b-0 border-slate-700 text-[11px] font-medium text-slate-200 hover:text-white cursor-pointer"
            >
              {hudCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Show Controls (H)</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Hide Controls (H)</span>
                </>
              )}
            </button>
          </div>

          <div className="p-3 rounded-lg bg-slate-950/92 border border-slate-700 text-white flex flex-wrap items-center justify-between gap-3">
            {/* Movement Controls (WASD + Touch D-Pad) */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onPointerDown={() => (virtualDirRef.current.x = -1)}
                  onPointerUp={() => (virtualDirRef.current.x = 0)}
                  onPointerLeave={() => (virtualDirRef.current.x = 0)}
                  aria-label="Move Left"
                  className="p-2 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => (virtualDirRef.current.z = -1)}
                  onPointerUp={() => (virtualDirRef.current.z = 0)}
                  onPointerLeave={() => (virtualDirRef.current.z = 0)}
                  aria-label="Move Forward"
                  className="p-2 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => (virtualDirRef.current.z = 1)}
                  onPointerUp={() => (virtualDirRef.current.z = 0)}
                  onPointerLeave={() => (virtualDirRef.current.z = 0)}
                  aria-label="Move Backward"
                  className="p-2 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => (virtualDirRef.current.x = 1)}
                  onPointerUp={() => (virtualDirRef.current.x = 0)}
                  onPointerLeave={() => (virtualDirRef.current.x = 0)}
                  aria-label="Move Right"
                  className="p-2 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <span className="hidden md:inline text-[11px] text-slate-300">
                Move: WASD / Arrows · Interact: E
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => interactCallbackRef.current()}
                className="px-3 py-1.5 rounded bg-blue-700 hover:bg-blue-600 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Interact [E]
              </button>
              <button
                type="button"
                onClick={() => setCameraOverhead((p) => !p)}
                className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                {cameraOverhead ? 'Street Cam' : 'Overhead Cam'}
              </button>
              <button
                type="button"
                onClick={() => selectMission(activeMissionId)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
