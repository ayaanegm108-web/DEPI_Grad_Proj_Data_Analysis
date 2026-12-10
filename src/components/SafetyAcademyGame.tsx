import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Grid3X3,
  Hand,
  Maximize2,
  Minimize2,
  RotateCcw,
  ShieldCheck,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Language, SafetyBadge } from '../types';
import {
  ACADEMY_BOROUGHS,
  ACADEMY_LEVELS,
  AcademyLevelConfig,
  AcademySceneTheme,
  AcademyToolType,
  DecisionChoice,
  DecisionPrompt,
} from '../data/academyLevels';

interface SafetyAcademyGameProps {
  language: Language;
  badges: SafetyBadge[];
  initialMissionId?: number;
  onCompleteMission: (missionId: number, score: number) => void;
}

interface LevelProgressRecord {
  completed: boolean;
  bestScore: number;
  stars: number;
}

type AcademyProgressMap = Record<number, LevelProgressRecord>;

const PROGRESS_STORAGE_KEY = 'citypulse_academy_12levels_v1';

function loadSavedProgress(): AcademyProgressMap {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as AcademyProgressMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveProgress(map: AcademyProgressMap): void {
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota issues
  }
}

// Procedural Web Audio sound effects (zero external MP3 assets)
function playAcademySfx(
  kind: 'pickup' | 'correct' | 'wrong' | 'complete',
  muted: boolean
): void {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const tone = (
      freq: number,
      start: number,
      dur: number,
      type: OscillatorType = 'sine',
      gainVal = 0.08
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(gainVal, now + start);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur);
    };

    if (kind === 'pickup') {
      tone(523.25, 0, 0.12, 'triangle', 0.09);
      tone(783.99, 0.09, 0.16, 'triangle', 0.09);
    } else if (kind === 'correct') {
      tone(587.33, 0, 0.12, 'sine', 0.09);
      tone(880, 0.1, 0.2, 'sine', 0.09);
    } else if (kind === 'wrong') {
      tone(220, 0, 0.16, 'sawtooth', 0.06);
      tone(175, 0.12, 0.2, 'sawtooth', 0.06);
    } else if (kind === 'complete') {
      tone(523.25, 0, 0.14, 'triangle', 0.09);
      tone(659.25, 0.12, 0.14, 'triangle', 0.09);
      tone(783.99, 0.24, 0.16, 'triangle', 0.09);
      tone(1046.5, 0.38, 0.34, 'triangle', 0.1);
    }

    window.setTimeout(() => {
      void ctx.close();
    }, 950);
  } catch {
    // Ignore autoplay lock errors
  }
}

// =========================================================================
// Procedural Canvas Textures (Zero External Assets)
// =========================================================================
function createRoadTexture(
  isBikeLane: boolean,
  isPark: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (isPark) {
    // Bright sunlit park plaza & grass borders
    ctx.fillStyle = '#4e9a51';
    ctx.fillRect(0, 0, 512, 512);
    // Subtle grass grain
    ctx.fillStyle = '#438a46';
    for (let i = 0; i < 600; i++) {
      const gx = (i * 73) % 512;
      const gy = (i * 137) % 512;
      ctx.fillRect(gx, gy, 4, 4);
    }
    // Warm paved park walkway cross
    ctx.fillStyle = '#c8c4b8';
    ctx.fillRect(140, 0, 232, 512);
    ctx.fillRect(0, 190, 512, 130);
    ctx.strokeStyle = '#aba69a';
    ctx.lineWidth = 3;
    for (let y = 0; y < 512; y += 32) {
      ctx.beginPath();
      ctx.moveTo(140, y);
      ctx.lineTo(372, y);
      ctx.stroke();
    }
  } else {
    // NYC Asphalt avenue + concrete sidewalks on left/right
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 512, 512);

    // Sidewalk concrete joints
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    for (let y = 0; y < 512; y += 42) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Asphalt road center
    ctx.fillStyle = '#334155';
    ctx.fillRect(108, 0, 296, 512);

    // Subtle aggregate asphalt speckle
    ctx.fillStyle = '#3f4f66';
    for (let i = 0; i < 500; i++) {
      const ax = 112 + ((i * 59) % 288);
      const ay = (i * 97) % 512;
      ctx.fillRect(ax, ay, 3, 3);
    }

    // Curbs
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(102, 0, 8, 512);
    ctx.fillRect(402, 0, 8, 512);

    // Double yellow center line
    ctx.fillStyle = '#facc15';
    ctx.fillRect(250, 0, 4, 512);
    ctx.fillRect(258, 0, 4, 512);

    // Optional NYC protected green bike lane
    if (isBikeLane) {
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(346, 0, 52, 512);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(342, 0, 4, 512);
      // White bike lane chevron arrows
      for (let y = 40; y < 512; y += 110) {
        ctx.fillRect(369, y, 6, 26);
        ctx.beginPath();
        ctx.moveTo(372, y - 12);
        ctx.lineTo(360, y + 6);
        ctx.lineTo(384, y + 6);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Crisp NYC pedestrian crosswalk stripes near Z = +4
    ctx.fillStyle = '#f8fafc';
    for (let x = 122; x < 390; x += 26) {
      ctx.fillRect(x, 384, 15, 64);
      ctx.fillRect(x, 42, 15, 64);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

function createFacadeTexture(
  baseColor: string,
  trimColor: string,
  windowColor: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle horizontal masonry bands
  ctx.fillStyle = trimColor;
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(0, y, 256, 5);
  }

  // Daytime sunlit windows with frames & sky reflection sheen
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 4; col++) {
      const wx = 18 + col * 58;
      const wy = 18 + row * 64;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(wx - 3, wy - 3, 40, 44);
      ctx.fillStyle = windowColor;
      ctx.fillRect(wx, wy, 34, 38);
      // Sky highlight diagonal
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + 24, wy);
      ctx.lineTo(wx, wy + 24);
      ctx.closePath();
      ctx.fill();
      // Mullion cross
      ctx.fillStyle = '#334155';
      ctx.fillRect(wx, wy + 18, 34, 2);
      ctx.fillRect(wx + 16, wy, 2, 38);
    }
  }

  // Ground-floor storefront awning band
  ctx.fillStyle = trimColor;
  ctx.fillRect(0, 444, 256, 68);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(20, 456, 92, 56);
  ctx.fillRect(142, 456, 92, 56);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

// =========================================================================
// Composite Multi-Part 3D Asset Builders (All grounded at y = 0)
// =========================================================================
interface PlayerRig {
  root: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  heldToolSlot: THREE.Group;
}

function buildCivicResponder(): PlayerRig {
  const root = new THREE.Group();

  const vestMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.45,
    metalness: 0.08,
  });
  const reflectMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.25,
    metalness: 0.65,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.65,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf1c29b,
    roughness: 0.6,
  });
  const helmetMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.28,
    metalness: 0.15,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.8,
  });

  // Legs (hip pivots at y = 0.78)
  const makeLeg = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.78, 0);
    const legMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.095, 0.66, 10),
      navyMat
    );
    legMesh.position.y = -0.33;
    legMesh.castShadow = true;
    pivot.add(legMesh);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.3), bootMat);
    boot.position.set(0, -0.71, 0.04);
    boot.castShadow = true;
    pivot.add(boot);
    return pivot;
  };
  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);
  root.add(leftLeg, rightLeg);

  // Torso (safety vest + reflective bands)
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.66, 0.3),
    vestMat
  );
  torso.position.y = 1.12;
  torso.castShadow = true;
  root.add(torso);

  const stripe1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.08, 0.32),
    reflectMat
  );
  stripe1.position.y = 1.02;
  const stripe2 = stripe1.clone();
  stripe2.position.y = 1.24;
  root.add(stripe1, stripe2);

  // Arms (shoulder pivots at y = 1.38)
  const makeArm = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.38, 0);
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.075, 0.56, 10),
      navyMat
    );
    sleeve.position.y = -0.26;
    sleeve.castShadow = true;
    pivot.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), skinMat);
    hand.position.y = -0.56;
    pivot.add(hand);
    return pivot;
  };
  const leftArm = makeArm(-0.34);
  const rightArm = makeArm(0.34);
  root.add(leftArm, rightArm);

  // Held tool slot attached to right hand
  const heldToolSlot = new THREE.Group();
  heldToolSlot.position.set(0, -0.54, 0.14);
  rightArm.add(heldToolSlot);

  // Head + Civic Safety Helmet
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), skinMat);
  head.position.y = 1.66;
  head.castShadow = true;
  root.add(head);

  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.225, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    helmetMat
  );
  helmet.position.y = 1.69;
  helmet.castShadow = true;
  root.add(helmet);

  const brim = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.035, 0.16),
    helmetMat
  );
  brim.position.set(0, 1.69, 0.19);
  root.add(brim);

  return { root, leftArm, rightArm, leftLeg, rightLeg, heldToolSlot };
}

function buildToolMesh(toolType: AcademyToolType): THREE.Group {
  const g = new THREE.Group();
  if (toolType === 'wood_pole') {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 1.85, 10),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.82 })
    );
    pole.rotation.z = Math.PI * 0.14;
    pole.position.y = 0.85;
    pole.castShadow = true;
    g.add(pole);
  } else if (toolType === 'cones') {
    const coneMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.45,
    });
    const bandMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.3,
    });
    for (const dx of [-0.26, 0.26]) {
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.06, 0.46),
        coneMat
      );
      base.position.set(dx, 0.03, 0);
      const body = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.68, 12),
        coneMat
      );
      body.position.set(dx, 0.38, 0);
      body.castShadow = true;
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.125, 0.14, 12),
        bandMat
      );
      band.position.set(dx, 0.42, 0);
      g.add(base, body, band);
    }
  } else if (toolType === 'extinguisher') {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.68, 14),
      new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        roughness: 0.32,
        metalness: 0.35,
      })
    );
    body.position.y = 0.36;
    body.castShadow = true;
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.06, 0.22, 10),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
    );
    nozzle.position.set(0.14, 0.72, 0);
    nozzle.rotation.z = -0.7;
    g.add(body, nozzle);
  } else if (toolType === 'flag') {
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 1.3, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 })
    );
    stick.position.y = 0.65;
    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.36, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 })
    );
    cloth.position.set(0.3, 1.1, 0);
    g.add(stick, cloth);
  } else if (toolType === 'megaphone') {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.52, 14),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
    );
    cone.rotation.z = Math.PI / 2;
    cone.position.y = 0.45;
    const grip = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.26, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
    );
    grip.position.set(-0.1, 0.22, 0);
    g.add(cone, grip);
  } else {
    // Clipboard / Sensor / Decibel / Thermometer / Tablet / Tape
    const colorMap: Record<AcademyToolType, number> = {
      wood_pole: 0xb45309,
      cones: 0xf97316,
      clipboard: 0x2563eb,
      extinguisher: 0xdc2626,
      decibel: 0x0ea5e9,
      flag: 0xf97316,
      sensor: 0x10b981,
      tape: 0xfacc15,
      thermometer: 0xf59e0b,
      megaphone: 0xef4444,
      tablet: 0x1d4ed8,
    };
    const caseMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.58, 0.09),
      new THREE.MeshStandardMaterial({
        color: colorMap[toolType],
        roughness: 0.35,
        metalness: 0.2,
      })
    );
    caseMesh.position.y = 0.42;
    caseMesh.castShadow = true;
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.34, 0.1),
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.35,
        roughness: 0.2,
      })
    );
    screen.position.y = 0.46;
    g.add(caseMesh, screen);
  }
  return g;
}

function buildYellowCab(): THREE.Group {
  const cab = new THREE.Group();
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.32,
    metalness: 0.28,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.15,
    metalness: 0.55,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.85,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.72, 4.1), yellowMat);
  body.position.y = 0.62;
  body.castShadow = true;
  body.receiveShadow = true;
  cab.add(body);

  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.62, 0.64, 2.05),
    yellowMat
  );
  cabin.position.set(0, 1.24, -0.15);
  cabin.castShadow = true;
  cab.add(cabin);

  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(1.66, 0.44, 1.8),
    glassMat
  );
  windshield.position.set(0, 1.25, -0.15);
  cab.add(windshield);

  const taxiSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.2, 0.26),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.45,
    })
  );
  taxiSign.position.set(0, 1.66, -0.15);
  cab.add(taxiSign);

  for (const wx of [-0.9, 0.9]) {
    for (const wz of [-1.25, 1.25]) {
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12),
        tireMat
      );
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.34, wz);
      wheel.castShadow = true;
      cab.add(wheel);
    }
  }
  return cab;
}

function buildFireHydrant(): THREE.Group {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.38,
    metalness: 0.35,
  });
  const silver = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.3,
    metalness: 0.7,
  });
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.21, 0.82, 12),
    red
  );
  barrel.position.y = 0.41;
  barrel.castShadow = true;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), silver);
  cap.position.y = 0.84;
  const nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.48, 10),
    silver
  );
  nozzle.rotation.z = Math.PI / 2;
  nozzle.position.y = 0.56;
  g.add(barrel, cap, nozzle);
  return g;
}

function buildStreetTree(): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.25, 2.2, 10),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
  );
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  g.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    roughness: 0.78,
  });
  const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 12), foliageMat);
  c1.position.set(0, 2.8, 0);
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), foliageMat);
  c2.position.set(0.65, 2.45, 0.3);
  const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 10), foliageMat);
  c3.position.set(-0.6, 2.5, -0.25);
  g.add(c1, c2, c3);
  return g;
}

function buildDispatchStation(): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.22, 1.1),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 })
  );
  base.position.y = 0.11;
  const pillar = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 2.1, 0.56),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.35,
      metalness: 0.3,
    })
  );
  pillar.position.y = 1.15;
  pillar.castShadow = true;
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.85, 0.6),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      roughness: 0.18,
    })
  );
  screen.position.y = 1.48;
  const crown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.26, 12),
    new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.8,
    })
  );
  crown.position.y = 2.34;
  g.add(base, pillar, screen, crown);
  return g;
}

function buildBystanderNpc(shirtColor: number): THREE.Group {
  const g = new THREE.Group();
  const pants = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.16, 0.78, 10),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 })
  );
  pants.position.y = 0.39;
  pants.castShadow = true;
  const shirt = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.64, 0.26),
    new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.6 })
  );
  shirt.position.y = 1.08;
  shirt.castShadow = true;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.6 })
  );
  head.position.y = 1.6;
  head.castShadow = true;
  g.add(pants, shirt, head);
  return g;
}

interface HazardAnimRefs {
  group: THREE.Group;
  animatedParts: {
    mesh: THREE.Object3D;
    kind: 'spark' | 'smoke' | 'ripple' | 'wave' | 'geyser' | 'beacon';
    phase: number;
    baseY: number;
  }[];
}

function buildHazardDiorama(theme: AcademySceneTheme): HazardAnimRefs {
  const group = new THREE.Group();
  const animatedParts: HazardAnimRefs['animatedParts'] = [];

  if (theme === 'queens_wire' || theme === 'bronx_finale') {
    // Leaning utility pole + wet puddle + sparking electrical wire
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.18, 5.2, 10),
      new THREE.MeshStandardMaterial({ color: 0x6b4f35, roughness: 0.88 })
    );
    pole.position.set(1.5, 2.5, -0.6);
    pole.rotation.z = 0.18;
    pole.castShadow = true;
    group.add(pole);

    const puddle = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 24),
      new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        roughness: 0.08,
        metalness: 0.65,
      })
    );
    puddle.rotation.x = -Math.PI / 2;
    puddle.position.y = 0.03;
    group.add(puddle);

    const wire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 2.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
    );
    wire.position.set(0.4, 0.9, -0.2);
    wire.rotation.z = 1.05;
    group.add(wire);

    const sparkMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.8,
    });
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), sparkMat);
      sp.position.set(
        Math.cos(i * 1.1) * 0.55,
        0.35 + (i % 3) * 0.22,
        Math.sin(i * 1.1) * 0.55
      );
      group.add(sp);
      animatedParts.push({
        mesh: sp,
        kind: 'spark',
        phase: i * 0.9,
        baseY: sp.position.y,
      });
    }

    if (theme === 'bronx_finale') {
      const hyd = buildFireHydrant();
      hyd.position.set(-1.9, 0, 1.1);
      group.add(hyd);
    } else {
      const npc = buildBystanderNpc(0xe11d48);
      npc.position.set(-2.3, 0, 1.3);
      npc.rotation.y = 0.9;
      group.add(npc);
    }
  } else if (theme === 'queens_manhole') {
    const flood = new THREE.Mesh(
      new THREE.CircleGeometry(2.3, 24),
      new THREE.MeshStandardMaterial({
        color: 0x0369a1,
        roughness: 0.14,
        metalness: 0.45,
      })
    );
    flood.rotation.x = -Math.PI / 2;
    flood.position.y = 0.025;
    group.add(flood);

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.75, 0.14, 20),
      new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.95 })
    );
    shaft.position.y = 0.07;
    group.add(shaft);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.8, 0.09, 10, 24),
      new THREE.MeshStandardMaterial({
        color: 0x64748b,
        metalness: 0.65,
        roughness: 0.45,
      })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.12;
    group.add(rim);

    const displacedLid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.76, 0.08, 18),
      new THREE.MeshStandardMaterial({
        color: 0x475569,
        metalness: 0.6,
        roughness: 0.5,
      })
    );
    displacedLid.position.set(1.55, 0.06, 0.6);
    group.add(displacedLid);

    const ripple = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.12, 24),
      new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
      })
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.y = 0.06;
    group.add(ripple);
    animatedParts.push({ mesh: ripple, kind: 'ripple', phase: 0, baseY: 0.06 });
  } else if (theme === 'queens_hydrant') {
    const hydrant = buildFireHydrant();
    group.add(hydrant);
    const drumMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.45,
      metalness: 0.35,
    });
    const bagMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.85,
    });
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.84, 14),
      drumMat
    );
    drum.position.set(0.62, 0.42, 0.3);
    drum.castShadow = true;
    const drum2 = drum.clone();
    drum2.position.set(-0.58, 0.36, 0.48);
    drum2.rotation.z = 1.25;
    group.add(drum, drum2);
    for (let i = 0; i < 4; i++) {
      const bag = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), bagMat);
      bag.position.set(-0.6 + i * 0.45, 0.28, -0.45);
      bag.castShadow = true;
      group.add(bag);
    }
  } else if (theme === 'manhattan_fire') {
    const bin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.38, 0.85, 14),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 })
    );
    bin.position.y = 0.42;
    bin.castShadow = true;
    group.add(bin);

    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xef4444,
      emissiveIntensity: 1.5,
    });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.35, 12), flameMat);
    flame.position.y = 1.15;
    group.add(flame);
    animatedParts.push({ mesh: flame, kind: 'spark', phase: 0.3, baseY: 1.15 });

    const smokeMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      transparent: true,
      opacity: 0.65,
      roughness: 0.95,
    });
    for (let i = 0; i < 5; i++) {
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.42 + i * 0.1, 10, 10),
        smokeMat
      );
      puff.position.set(
        Math.sin(i * 1.4) * 0.35,
        1.5 + i * 0.55,
        Math.cos(i) * 0.25
      );
      group.add(puff);
      animatedParts.push({
        mesh: puff,
        kind: 'smoke',
        phase: i * 1.2,
        baseY: 1.5,
      });
    }
  } else if (theme === 'manhattan_noise') {
    const npc = buildBystanderNpc(0x7c3aed);
    npc.position.set(0, 0, 0);
    group.add(npc);

    const speaker = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 1.1, 0.55),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
    );
    speaker.position.set(0.95, 0.55, 0.1);
    speaker.castShadow = true;
    group.add(speaker);

    for (let i = 0; i < 3; i++) {
      const wave = new THREE.Mesh(
        new THREE.TorusGeometry(0.7 + i * 0.45, 0.04, 8, 28),
        new THREE.MeshBasicMaterial({
          color: 0xa855f7,
          transparent: true,
          opacity: 0.72,
        })
      );
      wave.position.set(0.95, 0.75, 0.4);
      group.add(wave);
      animatedParts.push({
        mesh: wave,
        kind: 'wave',
        phase: i * 1.4,
        baseY: 0.75,
      });
    }
  } else if (theme === 'manhattan_bikelane') {
    // Double-parked white box truck blocking green bike lane
    const truckBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 2.2, 4.2),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
    );
    truckBody.position.set(0.3, 1.5, 0);
    truckBody.castShadow = true;
    const truckCab = new THREE.Mesh(
      new THREE.BoxGeometry(1.95, 1.5, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35 })
    );
    truckCab.position.set(0.3, 1.15, 2.7);
    truckCab.castShadow = true;
    group.add(truckBody, truckCab);

    const cyclist = buildBystanderNpc(0x16a34a);
    cyclist.position.set(-1.5, 0, 1.6);
    group.add(cyclist);
  } else if (theme === 'brooklyn_gas') {
    // Cellar grate + rising yellow-green mercaptan gas wisps
    const cellar = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.25, 1.5),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 })
    );
    cellar.position.y = 0.125;
    group.add(cellar);

    const gasMat = new THREE.MeshStandardMaterial({
      color: 0xa3e635,
      emissive: 0x65a30d,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.58,
    });
    for (let i = 0; i < 6; i++) {
      const wisp = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 10), gasMat);
      wisp.position.set((i % 3 - 1) * 0.55, 0.7 + i * 0.35, 0);
      group.add(wisp);
      animatedParts.push({
        mesh: wisp,
        kind: 'smoke',
        phase: i * 1.1,
        baseY: 0.65,
      });
    }
    const resident = buildBystanderNpc(0xd97706);
    resident.position.set(-1.9, 0, 1.1);
    group.add(resident);
  } else if (theme === 'brooklyn_watermain') {
    const crack = new THREE.Mesh(
      new THREE.CircleGeometry(2.2, 20),
      new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        roughness: 0.12,
        metalness: 0.45,
      })
    );
    crack.rotation.x = -Math.PI / 2;
    crack.position.y = 0.03;
    group.add(crack);

    const jetMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.82,
    });
    const jet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.42, 2.3, 12),
      jetMat
    );
    jet.position.y = 1.15;
    group.add(jet);
    animatedParts.push({ mesh: jet, kind: 'geyser', phase: 0, baseY: 1.15 });

    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.16, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 })
    );
    slab.position.set(1.1, 0.18, 0.5);
    slab.rotation.z = -0.35;
    group.add(slab);
  } else if (theme === 'brooklyn_park') {
    // Playground swing A-frame + splintered leaning oak limb
    const metal = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.4,
      metalness: 0.4,
    });
    const topBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 3.0, 10),
      metal
    );
    topBar.rotation.z = Math.PI / 2;
    topBar.position.y = 2.4;
    group.add(topBar);
    for (const sx of [-1.4, 1.4]) {
      const leg1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8),
        metal
      );
      leg1.position.set(sx, 1.2, 0.55);
      leg1.rotation.x = -0.22;
      const leg2 = leg1.clone();
      leg2.position.set(sx, 1.2, -0.55);
      leg2.rotation.x = 0.22;
      group.add(leg1, leg2);
    }
    // Splintered hanging oak limb
    const limb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.26, 3.6, 10),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
    );
    limb.position.set(1.1, 2.5, 0);
    limb.rotation.z = 0.95;
    limb.castShadow = true;
    group.add(limb);

    const leaves = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 })
    );
    leaves.position.set(-0.2, 2.95, 0.1);
    group.add(leaves);
  } else if (theme === 'bronx_heat') {
    // Space heater glowing near drape curtains + tenant
    const heater = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.75, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
    );
    heater.position.y = 0.38;
    const coils = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.42, 0.38),
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xef4444,
        emissiveIntensity: 1.4,
      })
    );
    coils.position.y = 0.42;
    const curtain = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 2.0, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.85 })
    );
    curtain.position.set(0.55, 1.0, 0);
    const tenant = buildBystanderNpc(0x0284c7);
    tenant.position.set(-1.5, 0, 0.8);
    group.add(heater, coils, curtain, tenant);
    animatedParts.push({ mesh: coils, kind: 'beacon', phase: 0, baseY: 0.42 });
  } else {
    // bronx_co: flashing red CO alarm podium + dizzy residents
    const kiosk = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.7, 0.6),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })
    );
    kiosk.position.y = 0.85;
    kiosk.castShadow = true;
    const coLight = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 12),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 1.5,
      })
    );
    coLight.position.y = 1.92;
    const r1 = buildBystanderNpc(0xf59e0b);
    r1.position.set(-1.4, 0, 0.9);
    const r2 = buildBystanderNpc(0x0ea5e9);
    r2.position.set(1.4, 0, 0.9);
    group.add(kiosk, coLight, r1, r2);
    animatedParts.push({ mesh: coLight, kind: 'beacon', phase: 0, baseY: 1.92 });
  }

  return { group, animatedParts };
}

function buildObjectiveBeacon(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.08, 10, 32),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.12;

  const arrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.62, 4),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    })
  );
  arrow.rotation.x = Math.PI;
  arrow.position.y = 2.6;

  g.add(ring, arrow);
  return g;
}

// =========================================================================
// Main Component
// =========================================================================
export const SafetyAcademyGame: React.FC<SafetyAcademyGameProps> = ({
  language,
  badges,
  initialMissionId = 1,
  onCompleteMission,
}) => {
  const isAr = language === 'ar';

  // Map initialMissionId (1..4 badge mission or 1..12 direct level)
  const initialLevelNum = useMemo(() => {
    if (initialMissionId >= 1 && initialMissionId <= 12) {
      // If called from Account badge button (1..4), launch chapter start (1, 4, 7, 10)
      if (initialMissionId <= 4) {
        return (initialMissionId - 1) * 3 + 1;
      }
      return initialMissionId;
    }
    return 1;
  }, [initialMissionId]);

  const [levelId, setLevelId] = useState<number>(initialLevelNum);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1); // 1=pickup tool, 2=hazard decision, 3=311 dispatch, 4=cleared
  const [score, setScore] = useState<number>(100);
  const [progressMap, setProgressMap] = useState<AcademyProgressMap>(() =>
    loadSavedProgress()
  );
  const [nearbyTarget, setNearbyTarget] = useState<
    'tool' | 'hazard' | 'station' | null
  >(null);
  const [activeDecision, setActiveDecision] = useState<{
    phase: 'hazard' | 'dispatch';
    prompt: DecisionPrompt;
  } | null>(null);
  const [decisionFeedback, setDecisionFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [levelDrawerOpen, setLevelDrawerOpen] = useState<boolean>(false);
  const [controlsCollapsed, setControlsCollapsed] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [cssFullscreenFallback, setCssFullscreenFallback] =
    useState<boolean>(false);
  const [resetNonce, setResetNonce] = useState<number>(0);

  const shellRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);

  // Sync refs for Three.js loop
  const stepRef = useRef<1 | 2 | 3 | 4>(step);
  stepRef.current = step;
  const activeDecisionRef = useRef(activeDecision);
  activeDecisionRef.current = activeDecision;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const keysRef = useRef<Record<string, boolean>>({});
  const dpadRef = useRef({ up: false, down: false, left: false, right: false });
  const clickTargetRef = useRef<THREE.Vector3 | null>(null);
  const playerPosRef = useRef<{ x: number; z: number }>({ x: 0, z: 7 });

  const level: AcademyLevelConfig = useMemo(
    () => ACADEMY_LEVELS.find((l) => l.id === levelId) ?? ACADEMY_LEVELS[0],
    [levelId]
  );

  // Sync if parent updates initialMissionId
  useEffect(() => {
    setLevelId(initialLevelNum);
    setStep(1);
    setScore(100);
    setActiveDecision(null);
    setDecisionFeedback(null);
  }, [initialLevelNum]);

  const completedCount = useMemo(
    () => Object.values(progressMap).filter((p) => p.completed).length,
    [progressMap]
  );

  const totalStars = useMemo(
    () => Object.values(progressMap).reduce((sum, p) => sum + (p.stars || 0), 0),
    [progressMap]
  );

  const selectLevel = useCallback((nextId: number) => {
    setLevelId(nextId);
    setStep(1);
    setScore(100);
    setActiveDecision(null);
    setDecisionFeedback(null);
    setNearbyTarget(null);
    setLevelDrawerOpen(false);
    clickTargetRef.current = null;
  }, []);

  const resetCurrentLevel = useCallback(() => {
    setStep(1);
    setScore(100);
    setActiveDecision(null);
    setDecisionFeedback(null);
    setNearbyTarget(null);
    clickTargetRef.current = null;
    setResetNonce((n) => n + 1);
  }, []);

  // Fullscreen toggle (Native API with seamless CSS Fixed-Viewport fallback for iframe preview)
  const toggleFullscreen = useCallback(async () => {
    const el = shellRef.current;
    if (!el) return;

    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        setCssFullscreenFallback(false);
        setIsFullscreen(false);
      }
      return;
    }

    if (cssFullscreenFallback) {
      setCssFullscreenFallback(false);
      setIsFullscreen(false);
      return;
    }

    try {
      if (typeof el.requestFullscreen === 'function') {
        await el.requestFullscreen();
        setIsFullscreen(true);
      } else {
        setCssFullscreenFallback(true);
        setIsFullscreen(true);
      }
    } catch {
      // AI Studio iframe may disallow native requestFullscreen — cleanly fall back to full-viewport CSS overlay
      setCssFullscreenFallback(true);
      setIsFullscreen(true);
    }
  }, [cssFullscreenFallback]);

  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active || cssFullscreenFallback);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [cssFullscreenFallback]);

  // Trigger interaction with currently active target
  const triggerInteract = useCallback(() => {
    if (activeDecisionRef.current || stepRef.current === 4) return;
    const { x, z } = playerPosRef.current;

    if (stepRef.current === 1) {
      const dist = Math.hypot(x - level.toolPos[0], z - level.toolPos[1]);
      if (dist <= 3.1) {
        playAcademySfx('pickup', mutedRef.current);
        setStep(2);
        clickTargetRef.current = null;
      }
    } else if (stepRef.current === 2) {
      const dist = Math.hypot(x - level.hazardPos[0], z - level.hazardPos[1]);
      if (dist <= 3.7) {
        setDecisionFeedback(null);
        setActiveDecision({ phase: 'hazard', prompt: level.hazardDecision });
        clickTargetRef.current = null;
      }
    } else if (stepRef.current === 3) {
      const dist = Math.hypot(x - level.stationPos[0], z - level.stationPos[1]);
      if (dist <= 3.3) {
        setDecisionFeedback(null);
        setActiveDecision({
          phase: 'dispatch',
          prompt: level.dispatchDecision,
        });
        clickTargetRef.current = null;
      }
    }
  }, [level]);

  // Keyboard listener (WASD / Arrows / E / F for Fullscreen / Escape)
  useEffect(() => {
    const isTypingTarget = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const code = e.code;
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }
      keysRef.current[code] = true;

      if (code === 'KeyE' || code === 'Enter' || code === 'Space') {
        if (!activeDecisionRef.current) {
          triggerInteract();
        }
      } else if (code === 'KeyF') {
        void toggleFullscreen();
      } else if (code === 'Escape' && cssFullscreenFallback) {
        setCssFullscreenFallback(false);
        setIsFullscreen(false);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [triggerInteract, toggleFullscreen, cssFullscreenFallback]);

  const handleChoiceSelect = (choice: DecisionChoice) => {
    if (!activeDecision) return;
    if (choice.isCorrect) {
      playAcademySfx(
        activeDecision.phase === 'dispatch' ? 'complete' : 'correct',
        muted
      );
      setDecisionFeedback({
        ok: true,
        text: isAr ? choice.feedbackAr : choice.feedbackEn,
      });

      const phase = activeDecision.phase;
      window.setTimeout(() => {
        setActiveDecision(null);
        setDecisionFeedback(null);
        if (phase === 'hazard') {
          setStep(3);
        } else {
          setStep(4);
          const earnedStars = score >= 95 ? 3 : score >= 80 ? 2 : 1;
          setProgressMap((prev) => {
            const existing = prev[level.id];
            const next: AcademyProgressMap = {
              ...prev,
              [level.id]: {
                completed: true,
                bestScore: Math.max(existing?.bestScore ?? 0, score),
                stars: Math.max(existing?.stars ?? 0, earnedStars),
              },
            };
            saveProgress(next);
            return next;
          });
          // Unlock corresponding NYC 311 Account badge
          onCompleteMission(level.badgeMissionId, score);
        }
      }, 950);
    } else {
      playAcademySfx('wrong', muted);
      setScore((s) => Math.max(40, s - 15));
      setDecisionFeedback({
        ok: false,
        text: isAr ? choice.feedbackAr : choice.feedbackEn,
      });
    }
  };

  // =========================================================================
  // Three.js Bright Daytime 3D NYC Scene Lifecycle
  // =========================================================================
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const width = Math.max(320, mount.clientWidth);
    const height = Math.max(320, mount.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const gl = renderer.getContext();
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugExt
      ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '')
      : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Mesa/i.test(rendererStr);

    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'pointer';

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    // Bright daytime sky matching #6ec3f4
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x6ec3f4);
    scene.fog = new THREE.Fog(0x9dd7f9, 26, 76);

    // PBR Environment reflections (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.2, 140);
    camera.position.set(level.playerStart[0], 9.5, level.playerStart[1] + 10.5);

    // Daylight Three-Point Outdoor Lighting
    const hemi = new THREE.HemisphereLight(0xa5e4ff, 0x64748b, 0.95);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff6e5, 2.05);
    sun.position.set(16, 28, 14);
    sun.castShadow = true;
    const shadowSize = isSoftwareGl ? 512 : 1024;
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 70;
    sun.shadow.camera.left = -20;
    sun.shadow.camera.right = 20;
    sun.shadow.camera.top = 20;
    sun.shadow.camera.bottom = -20;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Ground plane (NYC Avenue or Prospect Park)
    const isPark = level.sceneTheme === 'brooklyn_park';
    const isBikeLane = level.sceneTheme === 'manhattan_bikelane';
    const roadTex = createRoadTexture(isBikeLane, isPark, maxAniso);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({
        map: roadTex,
        roughness: 0.86,
        metalness: 0.04,
      })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Surrounding horizon ground skirt so bright daytime world feels expansive
    const outerGround = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshStandardMaterial({
        color: isPark ? 0x4e9a51 : 0xb8c5d6,
        roughness: 0.95,
      })
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.04;
    scene.add(outerGround);

    // Borough-specific NYC skyline & architecture flanking the avenue
    const paletteByBorough: Record<
      AcademyLevelConfig['borough'],
      { base: string; trim: string; win: string; heights: number[] }
    > = {
      queens: {
        base: '#c97b63',
        trim: '#e2e8f0',
        win: '#7dd3fc',
        heights: [9, 11, 8.5, 10],
      },
      manhattan: {
        base: '#94a3b8',
        trim: '#e2e8f0',
        win: '#bae6fd',
        heights: [16, 19, 14, 18],
      },
      brooklyn: {
        base: '#9a5b44',
        trim: '#d6c7b2',
        win: '#93c5fd',
        heights: [10, 9.5, 11, 9],
      },
      bronx: {
        base: '#b45349',
        trim: '#e5e7eb',
        win: '#a5d8ff',
        heights: [12, 13.5, 11, 12.5],
      },
    };
    const pal = paletteByBorough[level.borough];
    const facadeTex = createFacadeTexture(
      pal.base,
      pal.trim,
      pal.win,
      maxAniso
    );
    const bldgMat = new THREE.MeshStandardMaterial({
      map: facadeTex,
      roughness: 0.72,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.9,
    });

    const buildingPositions: [number, number, number, number][] = [
      [-15.2, -6, 6.2, 8.5],
      [-15.2, 4.5, 6.2, 8.5],
      [15.2, -6, 6.2, 8.5],
      [15.2, 4.5, 6.2, 8.5],
      [-6.5, -16, 9, 6],
      [6.5, -16, 9, 6],
    ];
    buildingPositions.forEach(([bx, bz, bw, bd], idx) => {
      const bh = pal.heights[idx % pal.heights.length];
      const bldg = new THREE.Mesh(
        new THREE.BoxGeometry(bw, bh, bd),
        [bldgMat, bldgMat, roofMat, roofMat, bldgMat, bldgMat]
      );
      bldg.position.set(bx, bh / 2, bz);
      bldg.castShadow = true;
      bldg.receiveShadow = true;
      scene.add(bldg);
    });

    // Daytime fluffy sunlit clouds high in the sky
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1,
      metalness: 0,
    });
    for (let i = 0; i < 6; i++) {
      const cloud = new THREE.Group();
      const s1 = new THREE.Mesh(new THREE.SphereGeometry(2.1, 10, 8), cloudMat);
      const s2 = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), cloudMat);
      s2.position.set(1.8, -0.2, 0.2);
      const s3 = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), cloudMat);
      s3.position.set(-1.7, -0.3, -0.2);
      cloud.add(s1, s2, s3);
      cloud.position.set(-28 + i * 11, 21 + (i % 2) * 3, -24 - (i % 3) * 6);
      scene.add(cloud);
    }

    // Street trees & NYC Yellow Cab ambient life
    const treeCoords: [number, number][] = isPark
      ? [
          [-9.5, -7.5],
          [-9.5, 6.8],
          [9.5, -7.5],
          [9.5, 6.5],
          [-4.2, -9.2],
          [4.8, -9.2],
        ]
      : [
          [-9.6, -2.5],
          [-9.6, 8.2],
          [9.6, -2.5],
          [9.6, 8.2],
        ];
    treeCoords.forEach(([tx, tz]) => {
      const tree = buildStreetTree();
      tree.position.set(tx, 0, tz);
      scene.add(tree);
    });

    if (!isPark) {
      const yellowCab = buildYellowCab();
      yellowCab.position.set(-2.6, 0, -8.5);
      yellowCab.rotation.y = Math.PI * 0.02;
      scene.add(yellowCab);
    }

    // 1) Collectible Tool Mesh + Gold Beacon
    const toolGroup = new THREE.Group();
    toolGroup.position.set(level.toolPos[0], 0, level.toolPos[1]);
    const toolModel = buildToolMesh(level.toolType);
    toolGroup.add(toolModel);
    const toolBeacon = buildObjectiveBeacon(0xfacc15);
    toolGroup.add(toolBeacon);
    scene.add(toolGroup);

    // 2) Hazard Diorama + Crimson/Amber Beacon
    const hazardRig = buildHazardDiorama(level.sceneTheme);
    hazardRig.group.position.set(level.hazardPos[0], 0, level.hazardPos[1]);
    const hazardBeacon = buildObjectiveBeacon(0xef4444);
    hazardRig.group.add(hazardBeacon);
    scene.add(hazardRig.group);

    // 3) 311 Dispatch Station + Civic Blue Beacon
    const stationGroup = buildDispatchStation();
    stationGroup.position.set(level.stationPos[0], 0, level.stationPos[1]);
    const stationBeacon = buildObjectiveBeacon(0x2563eb);
    stationGroup.add(stationBeacon);
    scene.add(stationGroup);

    // 4) Articulated Player Civic Responder
    const player = buildCivicResponder();
    player.root.position.set(level.playerStart[0], 0, level.playerStart[1]);
    playerPosRef.current = {
      x: level.playerStart[0],
      z: level.playerStart[1],
    };
    scene.add(player.root);

    // Attach miniature held tool inside right hand (hidden until Step >= 2)
    const carriedMesh = buildToolMesh(level.toolType);
    carriedMesh.scale.setScalar(0.55);
    carriedMesh.visible = false;
    player.heldToolSlot.add(carriedMesh);

    // Click-to-walk / Click-to-interact on canvas
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPoint = new THREE.Vector3();

    const onCanvasPointerDown = (ev: PointerEvent) => {
      if (activeDecisionRef.current || stepRef.current === 4) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
        const clampedX = THREE.MathUtils.clamp(hitPoint.x, -10.4, 10.4);
        const clampedZ = THREE.MathUtils.clamp(hitPoint.z, -10.4, 10.4);
        clickTargetRef.current = new THREE.Vector3(clampedX, 0, clampedZ);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onCanvasPointerDown);

    // Responsive ResizeObserver (automatically adapts on Fullscreen toggle!)
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(320, Math.floor(entry.contentRect.width));
        const h = Math.max(320, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(mount);

    // Reusable pre-allocated vectors (zero GC in tick loop)
    const moveDir = new THREE.Vector3();
    const camGoal = new THREE.Vector3();
    const lookGoal = new THREE.Vector3();

    let walkCycle = 0;
    let lastTime = performance.now();
    let lastNearState: 'tool' | 'hazard' | 'station' | null = null;
    let disposed = false;
    let rafId = 0;
    let timerId = 0;

    const afterDraw = (cb: () => void) => {
      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          rafId = window.requestAnimationFrame(cb);
        }, 32);
      } else {
        rafId = window.requestAnimationFrame(cb);
      }
    };

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const elapsed = now * 0.001;

      const curStep = stepRef.current;
      const modalOpen = Boolean(activeDecisionRef.current);

      // Update beacon visibility & tool pickup state
      toolGroup.visible = curStep === 1;
      carriedMesh.visible = curStep >= 2;
      toolBeacon.visible = curStep === 1;
      hazardBeacon.visible = curStep === 2;
      stationBeacon.visible = curStep === 3;

      // Animate floating beacon arrows & rotating rings
      for (const beacon of [toolBeacon, hazardBeacon, stationBeacon]) {
        if (beacon.visible) {
          beacon.children[0].rotation.z = elapsed * 1.4;
          beacon.children[1].position.y = 2.6 + Math.sin(elapsed * 4.2) * 0.25;
          beacon.children[1].rotation.y = elapsed * 2.1;
        }
      }

      // Spin pickup tool slightly
      if (toolGroup.visible) {
        toolModel.rotation.y = elapsed * 1.3;
      }

      // Animate hazard diorama details
      for (const anim of hazardRig.animatedParts) {
        if (anim.kind === 'spark') {
          const s = 0.7 + Math.abs(Math.sin(elapsed * 11 + anim.phase)) * 0.85;
          anim.mesh.scale.setScalar(s);
          anim.mesh.position.y =
            anim.baseY + Math.sin(elapsed * 8 + anim.phase) * 0.14;
        } else if (anim.kind === 'smoke') {
          const cycle = (elapsed * 0.75 + anim.phase) % 2.4;
          anim.mesh.position.y = anim.baseY + cycle * 1.15;
          const sc = 0.7 + cycle * 0.45;
          anim.mesh.scale.setScalar(sc);
        } else if (anim.kind === 'ripple' || anim.kind === 'wave') {
          const cycle = (elapsed * 1.1 + anim.phase) % 1.6;
          anim.mesh.scale.setScalar(0.65 + cycle * 0.9);
        } else if (anim.kind === 'geyser') {
          anim.mesh.scale.y = 0.82 + Math.sin(elapsed * 10) * 0.22;
        } else if (anim.kind === 'beacon') {
          const pulse = 0.88 + Math.sin(elapsed * 6) * 0.18;
          anim.mesh.scale.setScalar(pulse);
        }
      }

      // Movement handling (WASD + Arrows + On-Screen D-Pad + Click-to-Walk)
      moveDir.set(0, 0, 0);
      if (!modalOpen && curStep < 4) {
        const k = keysRef.current;
        const d = dpadRef.current;
        if (k.KeyW || k.ArrowUp || d.up) moveDir.z -= 1;
        if (k.KeyS || k.ArrowDown || d.down) moveDir.z += 1;
        if (k.KeyA || k.ArrowLeft || d.left) moveDir.x -= 1;
        if (k.KeyD || k.ArrowRight || d.right) moveDir.x += 1;

        if (moveDir.lengthSq() > 0) {
          // Manual input overrides click-to-walk target
          clickTargetRef.current = null;
          moveDir.normalize();
        } else if (clickTargetRef.current) {
          const dx = clickTargetRef.current.x - player.root.position.x;
          const dz = clickTargetRef.current.z - player.root.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.35) {
            moveDir.set(dx / dist, 0, dz / dist);
          } else {
            clickTargetRef.current = null;
          }
        }
      }

      const speed = 6.2;
      const isMoving = moveDir.lengthSq() > 0.001;
      if (isMoving) {
        player.root.position.x = THREE.MathUtils.clamp(
          player.root.position.x + moveDir.x * speed * dt,
          -10.4,
          10.4
        );
        player.root.position.z = THREE.MathUtils.clamp(
          player.root.position.z + moveDir.z * speed * dt,
          -10.4,
          10.4
        );
        playerPosRef.current.x = player.root.position.x;
        playerPosRef.current.z = player.root.position.z;

        const targetAngle = Math.atan2(moveDir.x, moveDir.z);
        let diff = targetAngle - player.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        player.root.rotation.y += diff * Math.min(1, dt * 12);

        walkCycle += dt * 11;
        const swing = Math.sin(walkCycle) * 0.58;
        player.leftLeg.rotation.x = swing;
        player.rightLeg.rotation.x = -swing;
        player.leftArm.rotation.x = -swing * 0.75;
        player.rightArm.rotation.x = curStep >= 2 ? -0.45 : swing * 0.75;
      } else {
        player.leftLeg.rotation.x = THREE.MathUtils.damp(
          player.leftLeg.rotation.x,
          0,
          10,
          dt
        );
        player.rightLeg.rotation.x = THREE.MathUtils.damp(
          player.rightLeg.rotation.x,
          0,
          10,
          dt
        );
        player.leftArm.rotation.x = THREE.MathUtils.damp(
          player.leftArm.rotation.x,
          0,
          10,
          dt
        );
        player.rightArm.rotation.x = THREE.MathUtils.damp(
          player.rightArm.rotation.x,
          curStep >= 2 ? -0.45 : 0,
          10,
          dt
        );
      }

      // Proximity check for active objective
      let nearNow: 'tool' | 'hazard' | 'station' | null = null;
      if (!modalOpen) {
        if (curStep === 1) {
          if (
            Math.hypot(
              player.root.position.x - level.toolPos[0],
              player.root.position.z - level.toolPos[1]
            ) <= 3.1
          ) {
            nearNow = 'tool';
          }
        } else if (curStep === 2) {
          if (
            Math.hypot(
              player.root.position.x - level.hazardPos[0],
              player.root.position.z - level.hazardPos[1]
            ) <= 3.7
          ) {
            nearNow = 'hazard';
          }
        } else if (curStep === 3) {
          if (
            Math.hypot(
              player.root.position.x - level.stationPos[0],
              player.root.position.z - level.stationPos[1]
            ) <= 3.3
          ) {
            nearNow = 'station';
          }
        }
      }
      if (nearNow !== lastNearState) {
        lastNearState = nearNow;
        setNearbyTarget(nearNow);
      }

      // Smooth damped third-person daylight camera
      camGoal.set(
        player.root.position.x * 0.72,
        9.4,
        player.root.position.z + 10.6
      );
      camera.position.x = THREE.MathUtils.damp(
        camera.position.x,
        camGoal.x,
        4.5,
        dt
      );
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        camGoal.y,
        4.5,
        dt
      );
      camera.position.z = THREE.MathUtils.damp(
        camera.position.z,
        camGoal.z,
        4.5,
        dt
      );

      lookGoal.set(
        player.root.position.x * 0.85,
        1.1,
        player.root.position.z - 0.8
      );
      camera.lookAt(lookGoal);

      renderer.render(scene, camera);
      afterDraw(() => tick(performance.now()));
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onCanvasPointerDown);

      // Clean Three.js disposal
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      roadTex.dispose();
      facadeTex.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [level, resetNonce]);

  const activeObjectiveText = useMemo(() => {
    if (step === 1) return isAr ? level.step1HintAr : level.step1HintEn;
    if (step === 2) return isAr ? level.step2HintAr : level.step2HintEn;
    if (step === 3) return isAr ? level.step3HintAr : level.step3HintEn;
    return isAr ? level.debriefAr : level.debriefEn;
  }, [step, isAr, level]);

  const interactLabel = useMemo(() => {
    if (nearbyTarget === 'tool') {
      return isAr
        ? `التقاط: ${level.toolLabelAr} (اضغط E)`
        : `Pick Up: ${level.toolLabelEn} (Press E)`;
    }
    if (nearbyTarget === 'hazard') {
      return isAr
        ? `التعامل مع: ${level.hazardLabelAr} (اضغط E)`
        : `Respond to: ${level.hazardLabelEn} (Press E)`;
    }
    if (nearbyTarget === 'station') {
      return isAr
        ? `إرسال بلاغ: ${level.stationLabelAr} (اضغط E)`
        : `Dispatch via: ${level.stationLabelEn} (Press E)`;
    }
    return null;
  }, [nearbyTarget, isAr, level]);

  const setDpad = (dir: 'up' | 'down' | 'left' | 'right', pressed: boolean) => {
    dpadRef.current[dir] = pressed;
  };

  const earnedBadgesCount = badges.filter((b) => b.earned).length;

  return (
    <div className="space-y-4">
      {/* Compact Academy Summary Bar (outside viewport) */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              {isAr
                ? 'أكاديمية سيتي بالس الميدانية · 12 مستوى ثلاثي الأبعاد'
                : 'CITY PULSE: NYC 311 FIELD ACADEMY · 12 PLAYABLE LEVELS'}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {isAr
              ? 'محاكي تدريب نهاري ثلاثي الأبعاد للسلامة المدنية عبر 4 أحياء في نيويورك (كوينز، مانهاتن، بروكلين، برونكس).'
              : 'Bright daytime 3D NYC civic safety & 311 emergency training simulator across Queens, Manhattan, Brooklyn & The Bronx.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="px-3 py-1.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold text-[#0F172A] dark:text-white font-mono-tabular">
            {completedCount}/12 {isAr ? 'مكتمل' : 'Levels'}
          </div>
          <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 font-semibold text-amber-800 dark:text-amber-300 font-mono-tabular">
            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
            <span>{totalStars}/36</span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 font-semibold text-emerald-800 dark:text-emerald-300 font-mono-tabular">
            <Award className="w-3.5 h-3.5" />
            <span>
              {earnedBadgesCount}/{badges.length} {isAr ? 'شارات' : 'Badges'}
            </span>
          </div>
        </div>
      </div>

      {/* Main 3D Game Viewport Shell (Supports Native Fullscreen + CSS Fixed Fallback) */}
      <div
        ref={shellRef}
        className={
          cssFullscreenFallback
            ? 'fixed inset-0 z-50 w-screen h-screen bg-[#0F172A] flex flex-col overflow-hidden'
            : isFullscreen
              ? 'relative w-full h-screen bg-[#0F172A] flex flex-col overflow-hidden'
              : 'relative w-full h-[640px] sm:h-[680px] rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-[#6ec3f4] shadow-lg flex flex-col'
        }
      >
        {/* Top Compact HUD Bar */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 bg-[#0F172A]/95 text-white border-b border-slate-700/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setLevelDrawerOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white cursor-pointer shrink-0"
            >
              <Grid3X3 className="w-3.5 h-3.5" />
              <span>
                {isAr ? `المستوى ${level.id}/12` : `LVL ${level.id}/12`}
              </span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-bold truncate">
                  {isAr ? level.titleAr : level.titleEn}
                </span>
                <span className="hidden md:inline-block px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-semibold text-sky-300 shrink-0">
                  {isAr ? level.boroughLabelAr : level.boroughLabelEn} ·{' '}
                  {level.agency}
                </span>
              </div>
              <div className="text-[11px] text-slate-300 truncate">
                {level.streetLabel}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-[11px] font-mono-tabular">
              <span className="text-slate-400">
                {isAr ? 'الخطوة' : 'Step'}
              </span>
              <span className="font-bold text-amber-300">
                {Math.min(step, 3)}/3
              </span>
              <span className="text-slate-600">|</span>
              <span className="font-bold text-emerald-300">{score} pts</span>
            </div>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              title={muted ? 'Unmute audio' : 'Mute audio'}
              className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
            >
              {muted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={resetCurrentLevel}
              title={isAr ? 'إعادة المستوى' : 'Restart level'}
              className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              title={
                isFullscreen
                  ? isAr
                    ? 'الخروج من ملء الشاشة (F)'
                    : 'Exit Fullscreen (F)'
                  : isAr
                    ? 'ملء الشاشة (F)'
                    : 'Fullscreen (F)'
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-white cursor-pointer"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {isAr ? 'تصغير' : 'Exit'}
                  </span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {isAr ? 'ملء الشاشة' : 'Fullscreen'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Isolated 3D WebGL Canvas Stage */}
        <div className="relative flex-1 min-h-0 w-full">
          <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

          {/* Compact Objective Banner (Top-Left, non-occluding) */}
          <div className="pointer-events-none absolute top-3 left-3 right-3 sm:right-auto sm:max-w-md z-10">
            <div className="pointer-events-auto px-3.5 py-2.5 rounded-lg bg-[#0F172A]/92 border border-slate-700/90 text-white shadow-md">
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-sky-300">
                <span className="inline-flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" />
                  {step === 1
                    ? isAr
                      ? 'الهدف 1/3 · التقط الأداة'
                      : 'Objective 1/3 · Equip Safety Tool'
                    : step === 2
                      ? isAr
                        ? 'الهدف 2/3 · احتواء الخطر'
                        : 'Objective 2/3 · Secure Hazard'
                      : step === 3
                        ? isAr
                          ? 'الهدف 3/3 · توجيه بلاغ 311'
                          : 'Objective 3/3 · Dispatch 311 / 911'
                        : isAr
                          ? 'تم إنجاز المستوى!'
                          : 'Level Cleared!'}
                </span>
                {step >= 2 && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-900/90 text-emerald-200 text-[10px]">
                    {isAr ? level.toolLabelAr : level.toolLabelEn}
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-100 leading-snug">
                {activeObjectiveText}
              </p>
            </div>
          </div>

          {/* Interactive Proximity Action Button (Bottom Center) */}
          {interactLabel && !activeDecision && step < 4 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
              <button
                type="button"
                onClick={triggerInteract}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0F172A] text-xs sm:text-sm font-bold shadow-lg border-2 border-[#0F172A] cursor-pointer"
              >
                <Hand className="w-4 h-4" />
                <span>{interactLabel}</span>
              </button>
            </div>
          )}

          {/* Collapsible Bottom-Right Touch & Keyboard Control Dock */}
          <div className="absolute bottom-3 right-3 z-20 flex flex-col items-end gap-1.5">
            <button
              type="button"
              onClick={() => setControlsCollapsed((c) => !c)}
              className="px-2.5 py-1 rounded bg-[#0F172A]/92 border border-slate-700 text-[11px] font-semibold text-slate-200 hover:text-white cursor-pointer"
            >
              {controlsCollapsed
                ? isAr
                  ? 'إظهار التحكم'
                  : 'Show Controls'
                : isAr
                  ? 'إخفاء التحكم'
                  : 'Hide Controls'}
            </button>

            {!controlsCollapsed && (
              <div className="p-2.5 rounded-lg bg-[#0F172A]/92 border border-slate-700 text-white shadow-lg flex items-center gap-3">
                <div className="grid grid-cols-3 gap-1 w-[108px]">
                  <div />
                  <button
                    type="button"
                    aria-label="Move Forward"
                    onPointerDown={() => setDpad('up', true)}
                    onPointerUp={() => setDpad('up', false)}
                    onPointerLeave={() => setDpad('up', false)}
                    className="h-8 rounded bg-slate-800 hover:bg-slate-700 active:bg-blue-600 flex items-center justify-center border border-slate-600 cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <div />
                  <button
                    type="button"
                    aria-label="Move Left"
                    onPointerDown={() => setDpad('left', true)}
                    onPointerUp={() => setDpad('left', false)}
                    onPointerLeave={() => setDpad('left', false)}
                    className="h-8 rounded bg-slate-800 hover:bg-slate-700 active:bg-blue-600 flex items-center justify-center border border-slate-600 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move Backward"
                    onPointerDown={() => setDpad('down', true)}
                    onPointerUp={() => setDpad('down', false)}
                    onPointerLeave={() => setDpad('down', false)}
                    className="h-8 rounded bg-slate-800 hover:bg-slate-700 active:bg-blue-600 flex items-center justify-center border border-slate-600 cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move Right"
                    onPointerDown={() => setDpad('right', true)}
                    onPointerUp={() => setDpad('right', false)}
                    onPointerLeave={() => setDpad('right', false)}
                    className="h-8 rounded bg-slate-800 hover:bg-slate-700 active:bg-blue-600 flex items-center justify-center border border-slate-600 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="hidden sm:flex flex-col text-[10px] text-slate-300 leading-relaxed pe-1">
                  <span className="font-semibold text-white">
                    WASD / Arrows
                  </span>
                  <span>
                    {isAr ? 'أو انقر على الشارع للتحرك' : 'or Click street to walk'}
                  </span>
                  <span className="text-amber-300 font-semibold">
                    E = {isAr ? 'تفاعل' : 'Interact'} · F ={' '}
                    {isAr ? 'ملء الشاشة' : 'Fullscreen'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 12-Level Borough Selector Drawer Overlay */}
          {levelDrawerOpen && (
            <div className="absolute inset-0 z-30 bg-[#0F172A]/94 p-4 sm:p-6 overflow-y-auto text-white">
              <div className="max-w-4xl mx-auto space-y-5">
                <div className="flex items-center justify-between border-b border-slate-700 pb-3">
                  <div>
                    <h3 className="text-base sm:text-lg font-bold">
                      {isAr
                        ? 'اختر المستوى التدريبي (12 مستوى عبر 4 أحياء)'
                        : 'Select Field Training Level (12 Levels · 4 Boroughs)'}
                    </h3>
                    <p className="text-xs text-slate-300">
                      {isAr
                        ? 'أتمم المهام لفتح شارات السلامة المدنية في حسابك.'
                        : 'Complete levels across Queens, Manhattan, Brooklyn & The Bronx to unlock City Pulse safety badges.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLevelDrawerOpen(false)}
                    className="p-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {ACADEMY_BOROUGHS.map((b) => (
                    <div
                      key={b.id}
                      className="p-4 rounded-lg bg-slate-900 border border-slate-700 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded text-white"
                          style={{ backgroundColor: b.accentHex }}
                        >
                          {isAr ? b.nameAr : b.nameEn}
                        </span>
                        <span className="text-[11px] font-mono-tabular text-slate-400">
                          {
                            b.levels.filter((id) => progressMap[id]?.completed)
                              .length
                          }
                          /3 {isAr ? 'مكتمل' : 'Cleared'}
                        </span>
                      </div>

                      <div className="space-y-2">
                        {b.levels.map((id) => {
                          const cfg = ACADEMY_LEVELS.find((l) => l.id === id)!;
                          const prog = progressMap[id];
                          const isCurrent = id === level.id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => selectLevel(id)}
                              className={`w-full text-start p-2.5 rounded-md border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                                isCurrent
                                  ? 'bg-blue-950/90 border-blue-500 text-white'
                                  : 'bg-slate-800/80 hover:bg-slate-800 border-slate-700 text-slate-100'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-semibold truncate">
                                  {id}. {isAr ? cfg.titleAr : cfg.titleEn}
                                </div>
                                <div className="text-[11px] text-slate-400 truncate">
                                  {cfg.agency} · {cfg.streetLabel}
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                {prog?.completed ? (
                                  <span className="inline-flex items-center gap-0.5 text-amber-400">
                                    {Array.from({ length: prog.stars }).map(
                                      (_, idx) => (
                                        <Star
                                          key={idx}
                                          className="w-3 h-3 fill-amber-400"
                                        />
                                      )
                                    )}
                                  </span>
                                ) : (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-700 text-slate-300">
                                    {isAr ? 'ابدأ' : 'Play'}
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Branching Civic Safety Decision Modal */}
          {activeDecision && (
            <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-[#0F172A]/82">
              <div className="w-full max-w-xl rounded-xl bg-[#0F172A] border border-slate-600 text-white p-5 sm:p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-slate-700 pb-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                      {isAr
                        ? activeDecision.prompt.speakerAr
                        : activeDecision.prompt.speakerEn}
                    </div>
                    <h3 className="mt-1 text-sm sm:text-base font-bold leading-snug">
                      {isAr
                        ? activeDecision.prompt.questionAr
                        : activeDecision.prompt.questionEn}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDecision(null);
                      setDecisionFeedback(null);
                    }}
                    className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2.5">
                  {activeDecision.prompt.choices.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => handleChoiceSelect(ch)}
                      className="w-full text-start p-3.5 rounded-lg bg-slate-800/95 hover:bg-slate-700 border border-slate-600 hover:border-sky-400 text-xs sm:text-sm font-medium text-slate-100 transition-colors cursor-pointer"
                    >
                      {isAr ? ch.labelAr : ch.labelEn}
                    </button>
                  ))}
                </div>

                {decisionFeedback && (
                  <div
                    className={`p-3 rounded-lg text-xs font-medium border ${
                      decisionFeedback.ok
                        ? 'bg-emerald-950/90 border-emerald-500 text-emerald-200'
                        : 'bg-red-950/90 border-red-500 text-red-200'
                    }`}
                  >
                    {decisionFeedback.text}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Level Cleared Celebration Overlay */}
          {step === 4 && (
            <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-[#0F172A]/85">
              <div className="w-full max-w-md rounded-xl bg-[#0F172A] border border-emerald-500 text-white p-6 shadow-2xl text-center space-y-4">
                <div className="mx-auto w-12 h-12 rounded-full bg-emerald-600/20 border border-emerald-500 flex items-center justify-center">
                  <ShieldCheck className="w-7 h-7 text-emerald-400" />
                </div>

                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    {isAr
                      ? `اكتمل المستوى ${level.id} من 12`
                      : `Level ${level.id} of 12 Cleared`}
                  </div>
                  <h3 className="mt-1 text-lg font-bold">
                    {isAr ? level.titleAr : level.titleEn}
                  </h3>
                </div>

                <div className="flex items-center justify-center gap-1.5">
                  {[1, 2, 3].map((starIdx) => {
                    const earned =
                      (score >= 95 ? 3 : score >= 80 ? 2 : 1) >= starIdx;
                    return (
                      <Star
                        key={starIdx}
                        className={`w-6 h-6 ${
                          earned
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-600'
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="text-sm font-mono-tabular font-bold text-amber-300">
                  {isAr ? `النتيجة: ${score} / 100` : `Safety Score: ${score} / 100`}
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {isAr ? level.debriefAr : level.debriefEn}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={resetCurrentLevel}
                    className="px-4 py-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-white cursor-pointer"
                  >
                    {isAr ? 'إعادة اللعب' : 'Replay Level'}
                  </button>

                  {level.id < 12 ? (
                    <button
                      type="button"
                      onClick={() => selectLevel(level.id + 1)}
                      className="px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
                    >
                      {isAr
                        ? `المستوى التالي (${level.id + 1}/12)`
                        : `Next Level (${level.id + 1}/12)`}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setLevelDrawerOpen(true)}
                      className="px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white cursor-pointer"
                    >
                      {isAr ? 'عرض جميع الـ 12 مستوى' : 'Browse All 12 Levels'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick 12-Level Strip Below Viewport for Instant 1-Click Switching */}
      <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {isAr
              ? 'مسار المستويات الـ 12 (كوينز · مانهاتن · بروكلين · برونكس)'
              : '12-Level Curriculum Navigator (Queens · Manhattan · Brooklyn · The Bronx)'}
          </h3>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {isAr
              ? 'اضغط على أي مستوى للانتقال المباشر'
              : 'Click any level to jump straight in'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
          {ACADEMY_LEVELS.map((lvl) => {
            const prog = progressMap[lvl.id];
            const active = lvl.id === level.id;
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => selectLevel(lvl.id)}
                className={`p-2.5 rounded-md border text-start transition-colors cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-[#0F172A] dark:text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span className="text-blue-700 dark:text-blue-400">
                    L{lvl.id} · {isAr ? lvl.boroughLabelAr : lvl.boroughLabelEn}
                  </span>
                  {prog?.completed && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  )}
                </div>
                <div className="mt-1 text-[11px] font-semibold line-clamp-2 leading-tight">
                  {isAr ? lvl.titleAr : lvl.titleEn}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
