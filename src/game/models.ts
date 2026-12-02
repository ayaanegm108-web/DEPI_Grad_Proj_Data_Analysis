import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { ProceduralTextures } from './textures';

export const SOLDIER_MODEL_URL = 'https://threejs.org/examples/models/gltf/Soldier.glb';

export interface LoadedSoldierRig {
  sourceScene: THREE.Object3D;
  clips: THREE.AnimationClip[];
  model: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: {
    idle: THREE.AnimationAction;
    walk: THREE.AnimationAction;
    run: THREE.AnimationAction;
  };
  handAnchor: THREE.Group;
}

export function loadSoldierCharacter(): Promise<LoadedSoldierRig> {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      SOLDIER_MODEL_URL,
      (gltf) => {
        const model = gltf.scene;
        model.updateMatrixWorld(true);

        const rawBox = new THREE.Box3().setFromObject(model);
        const rawHeight = rawBox.max.y - rawBox.min.y;
        const scaleFactor = rawHeight > 0.1 ? 1.8 / rawHeight : 1.0;

        model.scale.setScalar(scaleFactor);
        model.updateMatrixWorld(true);
        const scaledBox = new THREE.Box3().setFromObject(model);
        model.position.y = -scaledBox.min.y;

        // Rotate inner GLB mesh by PI so its back faces the over-the-shoulder PUBG camera
        model.rotation.y = Math.PI;

        // Preserve clean un-tinted clone template for ambient sidewalk pedestrians
        const sourceScene = SkeletonUtils.clone(model);

        let rightHandBone: THREE.Object3D | null = null;

        model.traverse((obj) => {
          if ((obj as THREE.Bone).isBone && /RightHand/i.test(obj.name) && !rightHandBone) {
            rightHandBone = obj;
          }
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            const tintedMats = mats.map((orig) => {
              const mat = orig.clone();
              if (mat instanceof THREE.MeshStandardMaterial) {
                const isAccent = /visor|glass|eye/i.test(mat.name || mesh.name);
                if (isAccent) {
                  mat.color.setHex(0x232931);
                  mat.roughness = 0.58;
                  mat.metalness = 0.16;
                } else {
                  mat.color.setHex(0x4a5748); // Dark slate / olive civilian jacket tone
                  mat.roughness = 0.82;
                  mat.metalness = 0.08;
                }
                mat.needsUpdate = true;
              }
              return mat;
            });
            mesh.material = Array.isArray(mesh.material) ? tintedMats : tintedMats[0];
          }
        });

        const handAnchor = new THREE.Group();
        if (rightHandBone) {
          handAnchor.position.set(0, 0.08, 0.03);
          handAnchor.scale.setScalar(1 / scaleFactor);
          (rightHandBone as THREE.Object3D).add(handAnchor);
        } else {
          handAnchor.position.set(0.24, 0.92, 0.22);
          model.add(handAnchor);
        }

        const clips = gltf.animations || [];
        const mixer = new THREE.AnimationMixer(model);
        const findClip = (name: string) =>
          THREE.AnimationClip.findByName(clips, name) || clips[0];

        const idle = mixer.clipAction(findClip('Idle'));
        const walk = mixer.clipAction(findClip('Walk'));
        const run = mixer.clipAction(findClip('Run'));

        idle.enabled = true;
        idle.setEffectiveTimeScale(1);
        idle.setEffectiveWeight(1);
        idle.play();

        resolve({
          sourceScene,
          clips,
          model,
          mixer,
          actions: { idle, walk, run },
          handAnchor,
        });
      },
      undefined,
      (err) => reject(err),
    );
  });
}

export interface ClonedSoldierNPC {
  group: THREE.Group;
  mixer: THREE.AnimationMixer;
  walkAction: THREE.AnimationAction;
}

export function createClonedSoldierNPC(
  sourceScene: THREE.Object3D,
  clips: THREE.AnimationClip[],
  tintHex: number,
  heightVar = 1.0,
): ClonedSoldierNPC {
  const group = new THREE.Group();
  const clone = SkeletonUtils.clone(sourceScene);
  clone.scale.multiplyScalar(heightVar);

  clone.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const clonedMats = mats.map((orig) => {
        const mat = orig.clone();
        if (mat instanceof THREE.MeshStandardMaterial) {
          const isAccent = /visor|glass|eye/i.test(mat.name || mesh.name);
          mat.color.setHex(isAccent ? 0x1e242b : tintHex);
          mat.roughness = 0.84;
          mat.metalness = 0.06;
          mat.needsUpdate = true;
        }
        return mat;
      });
      mesh.material = Array.isArray(mesh.material) ? clonedMats : clonedMats[0];
    }
  });

  group.add(clone);
  const mixer = new THREE.AnimationMixer(clone);
  const walkClip = THREE.AnimationClip.findByName(clips, 'Walk') || clips[0];
  const walkAction = mixer.clipAction(walkClip);
  walkAction.time = Math.random() * 1.4;
  walkAction.play();

  return { group, mixer, walkAction };
}

export interface CivilianRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  handAnchor: THREE.Group;
  loaded: boolean;
}

/**
 * High-detail articulated civilian citizen matching the NYC field responder look:
 * olive/slate hooded jacket, tactical olive backpack with straps, khaki cargo pants,
 * lace-up leather boots, natural skin tones, and sculpted multi-jointed limbs.
 */
export function createArticulatedCivilian(): CivilianRig {
  const root = new THREE.Group();

  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x3b453c, roughness: 0.86, metalness: 0.04 });
  const hoodMat = new THREE.MeshStandardMaterial({ color: 0x323b33, roughness: 0.88, metalness: 0.04 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x4c543e, roughness: 0.88, metalness: 0.06 });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x242823, roughness: 0.78 });
  const cargoMat = new THREE.MeshStandardMaterial({ color: 0x625a48, roughness: 0.88, metalness: 0.03 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x422a1b, roughness: 0.65, metalness: 0.08 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.92 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc28764, roughness: 0.62, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x241914, roughness: 0.86 });

  const hips = new THREE.Group();
  hips.position.y = 0.9;
  root.add(hips);

  // Pelvis / Belt
  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.08, 6, 12), cargoMat);
  pelvis.scale.set(1.18, 0.8, 0.85);
  pelvis.castShadow = true;
  hips.add(pelvis);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.178, 0.055, 14), strapMat);
  belt.scale.set(1.02, 1, 0.78);
  belt.position.y = 0.05;
  hips.add(belt);

  // Torso (layered hooded jacket)
  const torso = new THREE.Group();
  torso.position.y = 0.08;
  hips.add(torso);

  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.28, 8, 14), jacketMat);
  chest.position.y = 0.27;
  chest.scale.set(1.22, 1.0, 0.78);
  chest.castShadow = true;
  chest.receiveShadow = true;
  torso.add(chest);

  const jacketHem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.12, 14), jacketMat);
  jacketHem.scale.set(1.12, 1, 0.76);
  jacketHem.position.y = 0.08;
  torso.add(jacketHem);

  // Draped collar & hoodie bunched behind neck
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.045, 8, 16), hoodMat);
  collar.rotation.x = Math.PI / 2 + 0.18;
  collar.position.set(0, 0.52, -0.02);
  torso.add(collar);

  const hoodFold = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), hoodMat);
  hoodFold.scale.set(1.15, 0.55, 0.95);
  hoodFold.position.set(0, 0.49, -0.11);
  torso.add(hoodFold);

  // Tactical Olive Backpack
  const backpack = new THREE.Group();
  backpack.position.set(0, 0.31, -0.175);
  torso.add(backpack);

  const packMain = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.14), packMat);
  packMain.castShadow = true;
  packMain.receiveShadow = true;
  backpack.add(packMain);

  const packTop = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.28, 10), packMat);
  packTop.rotation.z = Math.PI / 2;
  packTop.position.set(0, 0.15, 0);
  backpack.add(packTop);

  const packPouch = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.06), packMat);
  packPouch.position.set(0, -0.06, -0.085);
  packPouch.castShadow = true;
  backpack.add(packPouch);

  [-0.085, 0.085].forEach((sx) => {
    const web = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.34, 0.02), strapMat);
    web.position.set(sx, 0, -0.075);
    backpack.add(web);

    // Shoulder straps wrapping forward onto chest
    const chestStrap = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.025), strapMat);
    chestStrap.position.set(sx * 1.4, 0.33, 0.13);
    chestStrap.rotation.x = -0.1;
    torso.add(chestStrap);
  });

  // Head & Neck
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.55, 0.01);
  torso.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.1, 10), skinMat);
  neck.position.y = 0.03;
  headGroup.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), skinMat);
  skull.position.y = 0.16;
  skull.scale.set(0.92, 1.08, 0.98);
  skull.castShadow = true;
  headGroup.add(skull);

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.119, 14, 12), hairMat);
  hairCap.position.set(0, 0.185, -0.015);
  hairCap.scale.set(0.95, 0.95, 1.02);
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  // Articulated Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand)
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.235, 0.45, 0);
    torso.add(shoulder);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), jacketMat);
    shoulder.add(deltoid);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.18, 6, 10), jacketMat);
    upperArm.position.y = -0.13;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.26;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.17, 6, 10), jacketMat);
    forearm.position.y = -0.12;
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), skinMat);
    hand.scale.set(0.85, 1.2, 0.75);
    hand.position.y = -0.25;
    hand.castShadow = true;
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  const handAnchor = new THREE.Group();
  handAnchor.position.set(0, -0.26, 0.06);
  rightArm.elbow.add(handAnchor);

  // Articulated Legs (Hip -> Thigh + Cargo Pocket -> Knee -> Shin -> Boot)
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.105, -0.02, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.28, 6, 12), cargoMat);
    thigh.position.y = -0.2;
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hip.add(thigh);

    const cargoPocket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.11), cargoMat);
    cargoPocket.position.set(side * 0.065, -0.21, 0.01);
    hip.add(cargoPocket);

    const knee = new THREE.Group();
    knee.position.y = -0.42;
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.26, 6, 10), cargoMat);
    shin.position.y = -0.18;
    shin.castShadow = true;
    knee.add(shin);

    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.06, 0.14, 10), bootMat);
    bootShaft.position.y = -0.35;
    bootShaft.castShadow = true;
    knee.add(bootShaft);

    const bootFoot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.22), bootMat);
    bootFoot.position.set(0, -0.43, 0.045);
    bootFoot.castShadow = true;
    knee.add(bootFoot);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.028, 0.23), soleMat);
    sole.position.set(0, -0.475, 0.045);
    knee.add(sole);

    return { hip, knee };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  return {
    root,
    hips,
    torso,
    headGroup,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    handAnchor,
    loaded: true,
  };
}

export function createCloudCluster(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xf4f0e8,
    roughness: 0.98,
    metalness: 0.0,
    transparent: true,
    opacity: 0.72,
  });
  const puffs: [number, number, number, number][] = [
    [0, 0, 0, 2.2],
    [-1.8, -0.3, 0.3, 1.65],
    [1.9, -0.25, -0.2, 1.75],
    [0.7, 0.8, 0.2, 1.5],
    [-0.9, 0.65, -0.3, 1.4],
  ];
  puffs.forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
    m.position.set(x, y, z);
    g.add(m);
  });
  g.scale.setScalar(scale);
  return g;
}

export function createStreetTree(seed: number): THREE.Group {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x4f3b2c, roughness: 0.94 });
  const leafPalette = [0x3b632d, 0x487035, 0x2f5224];
  const leafMat = new THREE.MeshStandardMaterial({
    color: leafPalette[seed % leafPalette.length],
    roughness: 0.86,
  });
  const ironGuardMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.55, metalness: 0.65 });

  const pit = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 1.2), ironGuardMat);
  pit.position.y = 0.04;
  g.add(pit);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.21, 2.6, 10), barkMat);
  trunk.position.y = 1.3;
  trunk.castShadow = true;
  g.add(trunk);

  const lobes: [number, number, number, number][] = [
    [0, 3.35, 0, 1.3],
    [-0.82, 2.9, 0.4, 0.95],
    [0.82, 3.0, -0.35, 0.98],
    [0.18, 4.0, 0.12, 0.9],
    [-0.25, 3.6, -0.65, 0.85],
  ];
  lobes.forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMat);
    m.position.set(x, y, z);
    m.rotation.set(seed * 0.4, seed * 0.7, 0);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });

  const s = 0.95 + (seed % 3) * 0.12;
  g.scale.setScalar(s);
  return g;
}

export function createWoodenUtilityPole(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c4636, roughness: 0.92 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x222831, roughness: 0.5, metalness: 0.7 });
  const insMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.3 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 7.6, 10), woodMat);
  pole.position.y = 3.8;
  pole.castShadow = true;
  g.add(pole);

  [6.4, 7.1].forEach((cy) => {
    const crossarm = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.12, 0.12), woodMat);
    crossarm.position.set(0, cy, 0);
    crossarm.castShadow = true;
    g.add(crossarm);

    [-0.75, 0, 0.75].forEach((ix) => {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.14, 8), insMat);
      ins.position.set(ix, cy + 0.11, 0);
      g.add(ins);
    });
  });

  // Pole-mounted cylindrical transformer
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.72, 12), ironMat);
  drum.position.set(0.28, 5.4, 0);
  drum.castShadow = true;
  g.add(drum);

  return g;
}

export function createWireTrashCan(): THREE.Group {
  const g = new THREE.Group();
  const meshMat = new THREE.MeshStandardMaterial({ color: 0x262f3b, roughness: 0.55, metalness: 0.7 });
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45 });

  const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.76, 14), meshMat);
  bin.position.y = 0.38;
  bin.castShadow = true;
  g.add(bin);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 8, 18), meshMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.76;
  g.add(rim);

  const bag = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), bagMat);
  bag.scale.set(1, 0.55, 1);
  bag.position.y = 0.72;
  g.add(bag);

  return g;
}

export function createSewerGrate(textures: ProceduralTextures): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.65),
    new THREE.MeshStandardMaterial({
      map: textures.sewerGrateMap,
      roughness: 0.6,
      metalness: 0.75,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = Math.PI / 2;
  return m;
}

export function createNYCTaxi(textures: ProceduralTextures, showMedallion4Y72 = false): THREE.Group {
  const g = new THREE.Group();
  const yellowMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6b41c,
    roughness: 0.26,
    metalness: 0.22,
    clearcoat: 0.82,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x16202e,
    roughness: 0.12,
    metalness: 0.45,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xb8c2cc, roughness: 0.28, metalness: 0.82 });
  const checkerMat = new THREE.MeshStandardMaterial({ map: textures.taxiCheckerMap, roughness: 0.48 });
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.58, 4.35), yellowMat);
  chassis.position.y = 0.56;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  g.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.55, 2.2), yellowMat);
  cabin.position.set(0, 1.1, -0.15);
  cabin.castShadow = true;
  g.add(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.44, 2.26), glassMat);
  windshield.position.set(0, 1.1, -0.15);
  g.add(windshield);

  const medallion = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.3, 0.3), lightMat);
  medallion.position.set(0, 1.52, -0.1);
  g.add(medallion);

  if (showMedallion4Y72) {
    const faceMat = new THREE.MeshStandardMaterial({ map: textures.medallion4Y72Map, roughness: 0.32 });
    const faceL = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.26), faceMat);
    faceL.rotation.y = -Math.PI / 2;
    faceL.position.set(-0.375, 1.52, -0.1);
    g.add(faceL);

    const faceR = faceL.clone();
    faceR.rotation.y = Math.PI / 2;
    faceR.position.x = 0.375;
    g.add(faceR);

    const faceF = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.26), faceMat);
    faceF.position.set(0, 1.52, 0.055);
    g.add(faceF);
  }

  const stripeL = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.14), checkerMat);
  stripeL.rotation.y = -Math.PI / 2;
  stripeL.position.set(-0.96, 0.62, 0);
  g.add(stripeL);

  const stripeR = stripeL.clone();
  stripeR.rotation.y = Math.PI / 2;
  stripeR.position.x = 0.96;
  g.add(stripeR);

  const wheelCoords: [number, number][] = [
    [-0.92, 1.32],
    [0.92, 1.32],
    [-0.92, -1.32],
    [0.92, -1.32],
  ];
  wheelCoords.forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.32, wz);
    tire.castShadow = true;
    g.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 12), rimMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, 0.32, wz);
    g.add(hub);
  });

  return g;
}

export function createParkedSedan(colorHex = 0x3b4d63, plateTexture?: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.28,
    metalness: 0.42,
    clearcoat: 0.78,
  });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.5 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.88 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.6, 4.3), paintMat);
  body.position.y = 0.56;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.54, 2.2), paintMat);
  roof.position.set(0, 1.08, -0.1);
  roof.castShadow = true;
  g.add(roof);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.44, 2.25), glassMat);
  glass.position.set(0, 1.08, -0.1);
  g.add(glass);

  if (plateTexture) {
    const pMat = new THREE.MeshStandardMaterial({ map: plateTexture, roughness: 0.35 });
    const plateRear = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.26), pMat);
    plateRear.position.set(0, 0.52, 2.16);
    g.add(plateRear);
    const plateFront = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.26), pMat);
    plateFront.rotation.y = Math.PI;
    plateFront.position.set(0, 0.52, -2.16);
    g.add(plateFront);
  }

  [
    [-0.92, 1.3],
    [0.92, 1.3],
    [-0.92, -1.3],
    [0.92, -1.3],
  ].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(wx, 0.32, wz);
    g.add(tire);
  });

  return g;
}

function createFireEscape(ironMat: THREE.Material): THREE.Group {
  const fe = new THREE.Group();
  const barGeoH = new THREE.BoxGeometry(3.65, 0.055, 0.055);
  const barGeoSide = new THREE.BoxGeometry(0.055, 0.055, 0.98);
  const balusterGeo = new THREE.BoxGeometry(0.032, 0.78, 0.032);
  const bracketGeo = new THREE.BoxGeometry(0.06, 0.06, 1.05);
  const rungGeo = new THREE.BoxGeometry(0.46, 0.032, 0.032);
  const railGeo = new THREE.BoxGeometry(0.045, 3.65, 0.055);

  [5.35, 8.65].forEach((by, idx) => {
    // Open-frame wrought-iron balcony deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.07, 0.98), ironMat);
    deck.position.set(0, by, 0);
    deck.castShadow = true;
    fe.add(deck);

    // Wall-mounted diagonal support brackets underneath balcony
    [-1.45, 0, 1.45].forEach((bx) => {
      const brace = new THREE.Mesh(bracketGeo, ironMat);
      brace.position.set(bx, by - 0.34, -0.14);
      brace.rotation.x = 0.62;
      fe.add(brace);
    });

    // Top & bottom front handrails
    const topRail = new THREE.Mesh(barGeoH, ironMat);
    topRail.position.set(0, by + 0.82, 0.47);
    fe.add(topRail);
    const midRail = new THREE.Mesh(barGeoH, ironMat);
    midRail.position.set(0, by + 0.14, 0.47);
    fe.add(midRail);

    // Side handrails
    [-1.8, 1.8].forEach((sx) => {
      const sTop = new THREE.Mesh(barGeoSide, ironMat);
      sTop.position.set(sx, by + 0.82, 0);
      fe.add(sTop);
      const sBot = new THREE.Mesh(barGeoSide, ironMat);
      sBot.position.set(sx, by + 0.14, 0);
      fe.add(sBot);
    });

    // Open vertical iron pickets along front & sides
    for (let px = -1.78; px <= 1.8; px += 0.36) {
      const bal = new THREE.Mesh(balusterGeo, ironMat);
      bal.position.set(px, by + 0.44, 0.47);
      fe.add(bal);
    }
    [-1.8, 1.8].forEach((sx) => {
      [-0.32, 0.08].forEach((sz) => {
        const bal = new THREE.Mesh(balusterGeo, ironMat);
        bal.position.set(sx, by + 0.44, sz);
        fe.add(bal);
      });
    });

    // Real multi-rung angled iron fire escape stair/ladder
    const ladderGroup = new THREE.Group();
    const stringerL = new THREE.Mesh(railGeo, ironMat);
    stringerL.position.set(-0.22, 0, 0);
    ladderGroup.add(stringerL);
    const stringerR = new THREE.Mesh(railGeo, ironMat);
    stringerR.position.set(0.22, 0, 0);
    ladderGroup.add(stringerR);
    for (let r = -1.55; r <= 1.55; r += 0.38) {
      const rung = new THREE.Mesh(rungGeo, ironMat);
      rung.position.set(0, r, 0);
      ladderGroup.add(rung);
    }
    ladderGroup.position.set(idx % 2 === 0 ? 0.72 : -0.72, by - 1.68, 0.28);
    ladderGroup.rotation.z = idx % 2 === 0 ? 0.34 : -0.34;
    fe.add(ladderGroup);
  });

  // Drop-down bottom escape ladder hanging from lower balcony
  const dropRailL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.2, 0.04), ironMat);
  dropRailL.position.set(-1.35, 4.35, 0.5);
  fe.add(dropRailL);
  const dropRailR = dropRailL.clone();
  dropRailR.position.x = -0.95;
  fe.add(dropRailR);
  for (let ry = 3.45; ry <= 5.2; ry += 0.35) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.028, 0.028), ironMat);
    rung.position.set(-1.15, ry, 0.5);
    fe.add(rung);
  }

  return fe;
}

export function createBrownstoneBuilding(
  textures: ProceduralTextures,
  width: number,
  height: number,
  depth: number,
  tintHex: number,
  seed: number,
): THREE.Group {
  const group = new THREE.Group();

  const useBrick = seed % 2 === 0;
  const stoneMat = new THREE.MeshStandardMaterial({
    map: useBrick ? textures.brickFacadeMap : textures.brownstoneMap,
    bumpMap: textures.brickBumpMap,
    bumpScale: 0.075,
    roughnessMap: textures.brickRoughnessMap,
    color: tintHex,
    roughness: 0.86,
    metalness: 0.03,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: useBrick ? 0xb4aa9c : 0x695a4e,
    roughness: 0.82,
    metalness: 0.04,
  });
  const corniceMat = new THREE.MeshStandardMaterial({
    color: useBrick ? 0x453b34 : 0x56463b,
    roughness: 0.76,
    metalness: 0.08,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    roughness: 0.44,
    metalness: 0.82,
  });
  const doorMat = new THREE.MeshStandardMaterial({
    map: textures.woodDoorMap,
    roughness: 0.54,
    metalness: 0.06,
  });
  const winMat = new THREE.MeshPhysicalMaterial({
    map: textures.windowRecessedMap,
    roughness: 0.14,
    metalness: 0.35,
    clearcoat: 0.75,
  });
  const winLitMat = new THREE.MeshStandardMaterial({
    map: textures.windowLitMap,
    emissive: 0xd99b43,
    emissiveIntensity: 0.28,
    roughness: 0.22,
    metalness: 0.18,
  });
  const recessMat = new THREE.MeshStandardMaterial({
    color: 0x1e242c,
    roughness: 0.9,
  });

  // Main masonry volume
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), stoneMat);
  body.position.y = height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Carved stone ground plinth & belt courses between stories
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.18, 1.35, depth + 0.18), trimMat);
  plinth.position.y = 0.675;
  plinth.receiveShadow = true;
  group.add(plinth);

  const beltCourse = new THREE.Mesh(new THREE.BoxGeometry(width + 0.22, 0.22, depth + 0.22), trimMat);
  beltCourse.position.y = 4.15;
  beltCourse.castShadow = true;
  group.add(beltCourse);

  // Stepped NYC rooftop cornice + decorative corbel brackets + parapet
  const corniceMain = new THREE.Mesh(new THREE.BoxGeometry(width + 0.72, 0.48, depth + 0.72), corniceMat);
  corniceMain.position.y = height - 0.12;
  corniceMain.castShadow = true;
  group.add(corniceMain);

  const corniceFrieze = new THREE.Mesh(new THREE.BoxGeometry(width + 0.38, 0.42, depth + 0.38), corniceMat);
  corniceFrieze.position.y = height - 0.52;
  group.add(corniceFrieze);

  for (let bx = -width * 0.44; bx <= width * 0.45; bx += width * 0.146) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.28), corniceMat);
    bracket.position.set(bx, height - 0.56, depth / 2 + 0.22);
    group.add(bracket);
  }

  // Classic NYC cedar rooftop water tower on select buildings
  if (seed % 3 === 1) {
    const wtGroup = new THREE.Group();
    const woodTankMat = new THREE.MeshStandardMaterial({ color: 0x6d5039, roughness: 0.88 });
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.08, 2.2, 12), woodTankMat);
    tank.position.y = 2.6;
    tank.castShadow = true;
    wtGroup.add(tank);
    const roofCone = new THREE.Mesh(new THREE.ConeGeometry(1.18, 0.95, 12), corniceMat);
    roofCone.position.y = 4.15;
    wtGroup.add(roofCone);
    [
      [-0.65, -0.65],
      [0.65, -0.65],
      [-0.65, 0.65],
      [0.65, 0.65],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.65, 0.12), ironMat);
      leg.position.set(lx, 0.82, lz);
      wtGroup.add(leg);
    });
    wtGroup.position.set(width * 0.22, height + 0.1, -depth * 0.1);
    group.add(wtGroup);
  }

  // Ground-floor NYC Storefront with Striped Canvas Awning & Illuminated Display Window
  const awningPalette = [0x992b2b, 0x1f543d, 0x1e3f66, 0x9c5f21];
  if (seed % 2 === 1) {
    const awningColor = awningPalette[seed % awningPalette.length];
    const awningMat = new THREE.MeshStandardMaterial({
      map: textures.awningStripeMap,
      color: awningColor,
      roughness: 0.82,
    });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(width * 0.56, 0.16, 1.48), awningMat);
    awning.position.set(width * 0.16, 3.12, depth / 2 + 0.68);
    awning.rotation.x = 0.36;
    awning.castShadow = true;
    group.add(awning);

    // Front scalloped valance drop
    const valance = new THREE.Mesh(new THREE.BoxGeometry(width * 0.56, 0.28, 0.06), awningMat);
    valance.position.set(width * 0.16, 2.75, depth / 2 + 1.38);
    valance.castShadow = true;
    group.add(valance);

    // Signboard fascia above awning
    const fascia = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.58, 0.44, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }),
    );
    fascia.position.set(width * 0.16, 3.62, depth / 2 + 0.08);
    group.add(fascia);

    // Framed storefront glass
    const shopFrame = new THREE.Mesh(new THREE.BoxGeometry(width * 0.52, 2.32, 0.18), ironMat);
    shopFrame.position.set(width * 0.16, 1.62, depth / 2 + 0.02);
    group.add(shopFrame);

    const shopGlass = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.46, 2.02), winLitMat);
    shopGlass.position.set(width * 0.16, 1.62, depth / 2 + 0.12);
    group.add(shopGlass);
  }

  // Front stone stoop + wrought-iron balustrades & paneled wooden doorway
  const stoopZ = depth / 2 + 0.72;
  for (let s = 0; s < 5; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.36), trimMat);
    step.position.set(-width * 0.22, 0.11 + s * 0.22, stoopZ + (4 - s) * 0.26);
    step.castShadow = true;
    step.receiveShadow = true;
    group.add(step);
  }
  [-0.98, 0.98].forEach((rx) => {
    const handrail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 1.65), ironMat);
    handrail.position.set(-width * 0.22 + rx, 1.35, stoopZ + 0.42);
    handrail.rotation.x = 0.56;
    group.add(handrail);
    const postFront = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.96, 0.09), ironMat);
    postFront.position.set(-width * 0.22 + rx, 0.58, stoopZ + 1.05);
    group.add(postFront);
    const postBack = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.96, 0.09), ironMat);
    postBack.position.set(-width * 0.22 + rx, 1.48, stoopZ - 0.12);
    group.add(postBack);
  });

  const doorSurround = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.86, 0.24), trimMat);
  doorSurround.position.set(-width * 0.22, 2.48, depth / 2 + 0.06);
  group.add(doorSurround);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.28, 2.52, 0.16), doorMat);
  door.position.set(-width * 0.22, 2.36, depth / 2 + 0.12);
  group.add(door);

  // Recessed Apartment Windows with Carved Sills, Lintels & Keystones
  for (let f = 0; f < 3; f++) {
    const wy = 2.65 + f * 3.15;
    for (let c = 0; c < 3; c++) {
      if (f === 0 && (c === 0 || seed % 2 === 1)) continue;
      const wx = -width * 0.32 + c * (width * 0.32);

      // Deep recessed surround frame
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.08, 0.2), trimMat);
      frame.position.set(wx, wy, depth / 2 + 0.02);
      group.add(frame);

      const recess = new THREE.Mesh(new THREE.BoxGeometry(1.26, 1.84, 0.22), recessMat);
      recess.position.set(wx, wy, depth / 2 + 0.03);
      group.add(recess);

      const isWarmLit = (seed + f * 3 + c) % 4 === 0;
      const pane = new THREE.Mesh(
        new THREE.PlaneGeometry(1.18, 1.74),
        isWarmLit ? winLitMat : winMat,
      );
      pane.position.set(wx, wy, depth / 2 + 0.145);
      group.add(pane);

      // Projecting stone sill + heavy lintel + keystone
      const sill = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.16, 0.32), trimMat);
      sill.position.set(wx, wy - 1.05, depth / 2 + 0.12);
      sill.castShadow = true;
      group.add(sill);

      const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.22, 0.28), trimMat);
      lintel.position.set(wx, wy + 1.08, depth / 2 + 0.1);
      lintel.castShadow = true;
      group.add(lintel);

      const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.32), trimMat);
      keystone.position.set(wx, wy + 1.1, depth / 2 + 0.13);
      group.add(keystone);
    }
  }

  // Authentic Open Wrought-Iron NYC Fire Escape on alternating facades
  if (seed % 2 === 0) {
    const fireEscape = createFireEscape(ironMat);
    fireEscape.position.set(width * 0.16, 0, depth / 2 + 0.52);
    group.add(fireEscape);
  }

  return group;
}

export function createGlassSkyscraper(
  textures: ProceduralTextures,
  width: number,
  height: number,
  depth: number,
  tintHex = 0xcbd5e1,
): THREE.Group {
  const g = new THREE.Group();
  const glassMat = new THREE.MeshPhysicalMaterial({
    map: textures.skyscraperGlassMap,
    color: tintHex,
    roughness: 0.18,
    metalness: 0.55,
    clearcoat: 0.85,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.72 });

  const tower = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), glassMat);
  tower.position.y = height / 2;
  tower.castShadow = true;
  tower.receiveShadow = true;
  g.add(tower);

  const lobby = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, 3.6, depth + 0.3), frameMat);
  lobby.position.y = 1.8;
  g.add(lobby);

  const crown = new THREE.Mesh(new THREE.BoxGeometry(width * 0.72, 2.8, depth * 0.72), frameMat);
  crown.position.y = height + 1.4;
  g.add(crown);

  return g;
}

export function createStreetlamp(): { group: THREE.Group; bulb: THREE.Mesh } {
  const group = new THREE.Group();
  const castIronMat = new THREE.MeshStandardMaterial({
    color: 0x1e252d,
    roughness: 0.42,
    metalness: 0.78,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.75, 10), castIronMat);
  base.position.y = 0.375;
  base.castShadow = true;
  group.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.1, 4.6, 10), castIronMat);
  pole.position.y = 2.9;
  pole.castShadow = true;
  group.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.15), castIronMat);
  arm.position.set(0, 5.15, 0.52);
  group.add(arm);

  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 12), castIronMat);
  hood.position.set(0, 5.05, 1.05);
  group.add(hood);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 }),
  );
  bulb.position.set(0, 4.92, 1.05);
  group.add(bulb);

  return { group, bulb };
}

export function createCallBox311(textures: ProceduralTextures): { group: THREE.Group; beacon: THREE.Mesh } {
  const group = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.42, metalness: 0.65 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.78 });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.35, 12), trimMat);
  post.position.y = 0.675;
  post.castShadow = true;
  group.add(post);

  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.72, 0.36), metalMat);
  cabinet.position.y = 1.55;
  cabinet.castShadow = true;
  group.add(cabinet);

  const signPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.44, 0.22),
    new THREE.MeshStandardMaterial({ map: textures.sign311Map, roughness: 0.35 }),
  );
  signPlate.position.set(0, 1.68, 0.185);
  group.add(signPlate);

  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, 0.16, 12),
    new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.7,
      roughness: 0.2,
    }),
  );
  beacon.position.y = 1.99;
  group.add(beacon);

  return { group, beacon };
}

export function createSmartKiosk311(textures: ProceduralTextures): THREE.Group {
  const g = new THREE.Group();
  const aluminumMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.78 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.5), darkMat);
  plinth.position.y = 0.06;
  g.add(plinth);

  const monolith = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.75, 0.32), aluminumMat);
  monolith.position.y = 1.44;
  monolith.castShadow = true;
  g.add(monolith);

  const screenMat = new THREE.MeshStandardMaterial({
    map: textures.smartKiosk311Map,
    emissive: 0x0369a1,
    emissiveIntensity: 0.15,
    roughness: 0.25,
  });
  const screenF = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.35), screenMat);
  screenF.position.set(0, 1.65, 0.165);
  g.add(screenF);

  const screenB = screenF.clone();
  screenB.rotation.y = Math.PI;
  screenB.position.z = -0.165;
  g.add(screenB);

  const halo = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.1, 0.36),
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0369a1,
      emissiveIntensity: 0.55,
    }),
  );
  halo.position.y = 2.86;
  g.add(halo);

  return g;
}

export function createBusStop(textures: ProceduralTextures): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.75 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x94a3b8,
    roughness: 0.12,
    transparent: true,
    opacity: 0.38,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.6 });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 1.4), roofMat);
  roof.position.y = 2.55;
  roof.castShadow = true;
  g.add(roof);

  [-1.4, 1.4].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.55, 8), frameMat);
    post.position.set(px, 1.275, -0.55);
    post.castShadow = true;
    g.add(post);
  });

  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.1, 0.05), glassMat);
  backGlass.position.set(0, 1.25, -0.55);
  g.add(backGlass);

  const bench = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.48), frameMat);
  bench.position.set(0, 0.48, -0.2);
  g.add(bench);

  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.7, 8), frameMat);
  signPost.position.set(1.9, 1.35, 0);
  g.add(signPost);

  const signBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(0.55, 0.82),
    new THREE.MeshStandardMaterial({ map: textures.busStopSignMap, side: THREE.DoubleSide }),
  );
  signBoard.position.set(1.9, 2.32, 0);
  g.add(signBoard);

  return g;
}

export function createParkBench(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6e4722, roughness: 0.86 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.45, metalness: 0.72 });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.52), woodMat);
  seat.position.y = 0.46;
  seat.castShadow = true;
  g.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.46, 0.07), woodMat);
  back.position.set(0, 0.78, -0.22);
  back.rotation.x = -0.15;
  back.castShadow = true;
  g.add(back);

  [-0.72, 0.72].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.48), ironMat);
    leg.position.set(lx, 0.23, 0);
    g.add(leg);
  });
  return g;
}

export function createHydrant(): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.36, metalness: 0.45 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.82 });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.68, 12), redMat);
  body.position.y = 0.34;
  body.castShadow = true;
  g.add(body);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 8), redMat);
  dome.position.y = 0.68;
  g.add(dome);

  const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 6), capMat);
  nut.position.y = 0.82;
  g.add(nut);

  const nozzleL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.38, 10), capMat);
  nozzleL.rotation.z = Math.PI / 2;
  nozzleL.position.y = 0.52;
  g.add(nozzleL);

  return g;
}

export function createDumpster(): { group: THREE.Group; lidPivot: THREE.Group } {
  const group = new THREE.Group();
  const binMat = new THREE.MeshStandardMaterial({ color: 0x26593a, roughness: 0.65, metalness: 0.32 });
  const lidMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.5 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.15, 1.35), binMat);
  body.position.y = 0.62;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.1, 1.38), trimMat);
  stripe.position.y = 0.96;
  group.add(stripe);

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 1.2, -0.66);
  lidPivot.rotation.x = -1.42;
  group.add(lidPivot);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.1, 1.38), lidMat);
  lid.position.set(0, 0.04, 0.66);
  lid.castShadow = true;
  lidPivot.add(lid);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.1), trimMat);
  handle.position.set(0, 0.1, 1.32);
  lidPivot.add(handle);

  return { group, lidPivot };
}

export function createTrashBags(): THREE.Group {
  const g = new THREE.Group();
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x14171d, roughness: 0.48 });
  const rodentMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.85 });

  const spots: [number, number, number, number][] = [
    [-0.55, 0.24, 0.35, 0.32],
    [0.15, 0.28, 0.2, 0.36],
    [0.68, 0.22, -0.25, 0.3],
    [-0.2, 0.24, -0.35, 0.28],
    [0.35, 0.5, 0.0, 0.26],
  ];
  spots.forEach(([x, y, z, r]) => {
    const bag = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), bagMat);
    bag.position.set(x, y, z);
    bag.scale.set(1.15, 0.82, 1.0);
    bag.castShadow = true;
    g.add(bag);
  });

  [
    [-0.75, 0.08, 0.85],
    [0.82, 0.08, 0.68],
  ].forEach(([rx, ry, rz]) => {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), rodentMat);
    body.scale.set(1.6, 0.75, 0.8);
    body.position.set(rx, ry, rz);
    g.add(body);
  });

  return g;
}

export function createFallenBranchZone(): THREE.Group {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x4f3b2c, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b632d, roughness: 0.85 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 4.0, 10), barkMat);
  trunk.position.set(1.4, 2.0, 0);
  trunk.castShadow = true;
  g.add(trunk);

  const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 3.2, 8), barkMat);
  limb.position.set(0.0, 1.35, 0.15);
  limb.rotation.z = 1.18;
  limb.castShadow = true;
  g.add(limb);

  [
    [-0.9, 0.85, 0.25, 0.75],
    [-0.4, 1.35, -0.1, 0.82],
    [-1.25, 0.65, 0.0, 0.65],
  ].forEach(([x, y, z, r]) => {
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMat);
    leaf.position.set(x, y, z);
    leaf.castShadow = true;
    g.add(leaf);
  });

  return g;
}

export function createCautionTapePost(): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.08, 12), baseMat);
  base.position.y = 0.04;
  g.add(base);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.08, 10), postMat);
  post.position.y = 0.56;
  post.castShadow = true;
  g.add(post);

  return g;
}

export function createCautionTapeRoll(textures: ProceduralTextures): THREE.Group {
  const g = new THREE.Group();
  const tapeMat = new THREE.MeshStandardMaterial({ map: textures.cautionTapeMap, roughness: 0.48 });
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 16), tapeMat);
  roll.rotation.x = Math.PI / 2;
  roll.position.y = 0.15;
  roll.castShadow = true;
  g.add(roll);
  return g;
}

export function createCautionTapeStrip(textures: ProceduralTextures, length = 3.2): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    map: textures.cautionTapeMap,
    side: THREE.DoubleSide,
    roughness: 0.48,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(length, 0.1), mat);
}

export function createScaffoldingShed(): THREE.Group {
  const g = new THREE.Group();
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.78 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x7c5534, roughness: 0.88 });
  const blueNetMat = new THREE.MeshStandardMaterial({
    color: 0x1e5c8a,
    roughness: 0.78,
    transparent: true,
    opacity: 0.74,
    side: THREE.DoubleSide,
  });
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.86 });

  [
    [-1.4, -2.6],
    [1.4, -2.6],
    [-1.4, 2.6],
    [1.4, 2.6],
  ].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 8), pipeMat);
    col.position.set(px, 1.6, pz);
    col.castShadow = true;
    g.add(col);
  });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.16, 5.5), deckMat);
  deck.position.y = 3.25;
  deck.castShadow = true;
  g.add(deck);

  const parapet = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.95, 5.5), blueNetMat);
  parapet.position.y = 3.8;
  g.add(parapet);

  for (let i = 0; i < 4; i++) {
    const brick = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.16), brickMat);
    brick.position.set(-1.35 + (i % 2) * 0.2, 3.16, -0.8 + i * 0.55);
    brick.rotation.set(0.2, 0.3 * i, -0.45);
    brick.castShadow = true;
    g.add(brick);
  }

  return g;
}

export function createReceiptTerminal(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.6 });
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
  });
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.0, 8), bodyMat);
  stand.position.y = 0.5;
  g.add(stand);

  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.1), bodyMat);
  screen.position.y = 1.08;
  g.add(screen);

  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.24), screenMat);
  glow.position.set(0, 1.08, 0.055);
  g.add(glow);
  return g;
}

export interface ArticulatedNPC {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
}

export function createPedestrianNPC(
  shirtHex = 0x334155,
  pantsHex = 0x1f2937,
  withBag = false,
): ArticulatedNPC {
  const g = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.85 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.88 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb98262, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1815, roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x3f352c, roughness: 0.86 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.28, 6, 10), shirtMat);
  torso.scale.set(1.18, 1, 0.78);
  torso.position.y = 1.12;
  torso.castShadow = true;
  g.add(torso);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 12), shirtMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.38;
  g.add(collar);

  if (withBag) {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.11), bagMat);
    pack.position.set(0, 1.14, -0.15);
    pack.castShadow = true;
    g.add(pack);
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), skinMat);
  head.position.y = 1.54;
  head.castShadow = true;
  g.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.114, 10, 8), hairMat);
  hair.position.set(0, 1.56, -0.01);
  g.add(hair);

  const makeArm = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.2, 1.32, 0);
    g.add(pivot);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.34, 6, 8), shirtMat);
    arm.position.y = -0.2;
    arm.castShadow = true;
    pivot.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), skinMat);
    hand.position.y = -0.42;
    pivot.add(hand);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  const makeLeg = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.095, 0.86, 0);
    g.add(pivot);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.56, 6, 8), pantsMat);
    leg.position.y = -0.35;
    leg.castShadow = true;
    pivot.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.19), shoeMat);
    shoe.position.set(0, -0.74, 0.03);
    pivot.add(shoe);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  return { group: g, leftLeg, rightLeg, leftArm, rightArm };
}

export function createWoodenStick(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c5128, roughness: 0.88 });
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x523418, roughness: 0.92 });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 1.35, 8), woodMat);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.y = 0.045;
  shaft.castShadow = true;
  g.add(shaft);

  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.32, 6), barkMat);
  fork.position.set(0.42, 0.11, 0.05);
  fork.rotation.set(0.35, 0, -0.55);
  g.add(fork);

  return g;
}

export function createExtinguisher(): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.34, metalness: 0.62 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.82 });
  const hoseMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.78 });

  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.52, 14), redMat);
  tank.position.y = 0.26;
  tank.castShadow = true;
  g.add(tank);

  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), redMat);
  shoulder.position.y = 0.52;
  g.add(shoulder);

  const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.12, 8), brassMat);
  valve.position.y = 0.64;
  g.add(valve);

  const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.02, 0.24, 10), hoseMat);
  horn.position.set(0.12, 0.45, 0);
  horn.rotation.z = -0.35;
  g.add(horn);

  return g;
}

export function createWaterBucket(): THREE.Group {
  const g = new THREE.Group();
  const galvMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.38, metalness: 0.78 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.08,
    transparent: true,
    opacity: 0.82,
  });

  const pail = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.34, 14, 1, true), galvMat);
  pail.position.y = 0.17;
  pail.material.side = THREE.DoubleSide;
  g.add(pail);

  const water = new THREE.Mesh(new THREE.CircleGeometry(0.185, 14), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.28;
  g.add(water);

  return g;
}

export function createFireAlarmStation(): { group: THREE.Group; handle: THREE.Mesh; beacon: THREE.Mesh } {
  const group = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.34, metalness: 0.4 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 });

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.12), redMat);
  box.position.y = 0.18;
  group.add(box);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.05), whiteMat);
  handle.position.set(0, 0.16, 0.075);
  group.add(handle);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xfef2f2, emissive: 0xef4444, emissiveIntensity: 1.1 }),
  );
  beacon.position.set(0, 0.44, 0.04);
  group.add(beacon);

  return { group, handle, beacon };
}

export function createTrafficCone(): THREE.Group {
  const g = new THREE.Group();
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.52 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.82 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.38 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), baseMat);
  base.position.y = 0.025;
  base.castShadow = true;
  g.add(base);

  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.66, 14), orangeMat);
  cone.position.y = 0.38;
  cone.castShadow = true;
  g.add(cone);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.112, 0.12, 14), stripeMat);
  collar.position.y = 0.45;
  g.add(collar);

  return g;
}

export function createManhole(): THREE.Group {
  const g = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.52, metalness: 0.78 });
  const voidMat = new THREE.MeshStandardMaterial({ color: 0x04070c, roughness: 0.95 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.1,
    transparent: true,
    opacity: 0.5,
  });

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 10, 24), ironMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.04;
  g.add(rim);

  const pit = new THREE.Mesh(new THREE.CircleGeometry(0.63, 24), voidMat);
  pit.rotation.x = -Math.PI / 2;
  pit.position.y = 0.022;
  g.add(pit);

  const flooded = new THREE.Mesh(new THREE.CircleGeometry(1.35, 24), waterMat);
  flooded.rotation.x = -Math.PI / 2;
  flooded.position.y = 0.016;
  g.add(flooded);

  const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.07, 20), ironMat);
  cover.position.set(1.15, 0.035, 0.3);
  cover.castShadow = true;
  g.add(cover);

  return g;
}

export function createGasValve(): { group: THREE.Group; handle: THREE.Mesh } {
  const group = new THREE.Group();
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.8 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4, metalness: 0.4 });

  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 12), pipeMat);
  pipe.position.y = 0.7;
  group.add(pipe);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 12), pipeMat);
  collar.position.y = 1.05;
  group.add(collar);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.06), redMat);
  handle.position.set(0.1, 1.05, 0.08);
  group.add(handle);

  return { group, handle };
}

export function createRadiator(): THREE.Group {
  const g = new THREE.Group();
  const castMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.52, metalness: 0.7 });
  for (let i = 0; i < 8; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.24), castMat);
    fin.position.set((i - 3.5) * 0.12, 0.38, 0);
    fin.castShadow = true;
    g.add(fin);
  }
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 10), castMat);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.y = 0.62;
  g.add(topBar);
  return g;
}

export function createSpaceHeaterTrap(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.5 });
  const coilMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    emissive: 0xea580c,
    emissiveIntensity: 1.5,
  });

  const casing = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.52, 0.22), bodyMat);
  casing.position.y = 0.26;
  casing.castShadow = true;
  g.add(casing);

  const grill = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.34), coilMat);
  grill.position.set(0, 0.27, 0.115);
  g.add(grill);

  return g;
}
