import * as THREE from 'three';

export interface ProceduralTextures {
  skyDomeMap: THREE.CanvasTexture;
  softParticleMap: THREE.CanvasTexture;
  asphaltMap: THREE.CanvasTexture;
  asphaltBumpMap: THREE.CanvasTexture;
  asphaltRoughnessMap: THREE.CanvasTexture;
  sidewalkMap: THREE.CanvasTexture;
  sidewalkBumpMap: THREE.CanvasTexture;
  sidewalkRoughnessMap: THREE.CanvasTexture;
  sewerGrateMap: THREE.CanvasTexture;
  parkGrassMap: THREE.CanvasTexture;
  brickFacadeMap: THREE.CanvasTexture;
  brownstoneMap: THREE.CanvasTexture;
  brickBumpMap: THREE.CanvasTexture;
  brickRoughnessMap: THREE.CanvasTexture;
  windowRecessedMap: THREE.CanvasTexture;
  windowLitMap: THREE.CanvasTexture;
  skyscraperGlassMap: THREE.CanvasTexture;
  hallwayFloorMap: THREE.CanvasTexture;
  hallwayFloorBumpMap: THREE.CanvasTexture;
  hallwayWallMap: THREE.CanvasTexture;
  hallwayWallBumpMap: THREE.CanvasTexture;
  woodDoorMap: THREE.CanvasTexture;
  awningStripeMap: THREE.CanvasTexture;
  apt4bSignMap: THREE.CanvasTexture;
  sign311Map: THREE.CanvasTexture;
  smartKiosk311Map: THREE.CanvasTexture;
  busStopSignMap: THREE.CanvasTexture;
  hydrantSignMap: THREE.CanvasTexture;
  licensePlateMap: THREE.CanvasTexture;
  taxiCheckerMap: THREE.CanvasTexture;
  medallion4Y72Map: THREE.CanvasTexture;
  thermostatMap: THREE.CanvasTexture;
  cautionTapeMap: THREE.CanvasTexture;
  exitSignMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function toTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  options?: {
    srgb?: boolean;
    repeatX?: number;
    repeatY?: number;
  },
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = Math.min(16, maxAnisotropy || 1);
  if (options?.srgb !== false) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  if (options?.repeatX || options?.repeatY) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
  }
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const all: THREE.CanvasTexture[] = [];
  const register = (tex: THREE.CanvasTexture) => {
    all.push(tex);
    return tex;
  };

  // 1. Crisp Golden-Hour Sunlit NYC Sky Dome with Azure Zenith & Warm Horizon
  const skyDomeMap = register(
    (() => {
      const [c, ctx] = makeCanvas(1024, 512);
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0.0, '#1f5ea8');
      grad.addColorStop(0.24, '#4789cf');
      grad.addColorStop(0.44, '#8dbce6');
      grad.addColorStop(0.55, '#d7e6f2');
      grad.addColorStop(0.62, '#fbe1be');
      grad.addColorStop(0.70, '#f3d7b3');
      grad.addColorStop(0.84, '#cad7e3');
      grad.addColorStop(1.0, '#8fa1b2');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);

      // Warm golden-hour sun halo
      const sunGrad = ctx.createRadialGradient(690, 292, 10, 690, 292, 195);
      sunGrad.addColorStop(0, 'rgba(255, 250, 232, 0.96)');
      sunGrad.addColorStop(0.22, 'rgba(255, 234, 184, 0.58)');
      sunGrad.addColorStop(0.55, 'rgba(255, 212, 152, 0.18)');
      sunGrad.addColorStop(1, 'rgba(255, 212, 152, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, 1024, 512);

      // Soft cirrus sky wisps
      const rand = seededRand(772);
      for (let i = 0; i < 28; i++) {
        const cx = rand() * 1024;
        const cy = 95 + rand() * 155;
        const rx = 55 + rand() * 125;
        const ry = 8 + rand() * 18;
        const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
        cg.addColorStop(0, 'rgba(255, 252, 245, 0.28)');
        cg.addColorStop(0.6, 'rgba(255, 248, 236, 0.11)');
        cg.addColorStop(1, 'rgba(255, 248, 236, 0)');
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / rx);
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      return toTexture(c, maxAnisotropy, { srgb: true });
    })(),
  );

  // 2. Soft circular particle sprite
  const softParticleMap = register(
    (() => {
      const [c, ctx] = makeCanvas(128, 128);
      const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.45, 'rgba(255,255,255,0.65)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      return toTexture(c, maxAnisotropy, { srgb: true });
    })(),
  );

  // 3-5. Crisp High-Resolution NYC Asphalt Road (albedo, bump, roughness)
  const [asphaltMap, asphaltBumpMap, asphaltRoughnessMap] = (() => {
    const [cA, ctxA] = makeCanvas(1024, 1024);
    const [cB, ctxB] = makeCanvas(1024, 1024);
    const [cR, ctxR] = makeCanvas(1024, 1024);
    const rand = seededRand(1042);

    // Rich dark charcoal asphalt base
    ctxA.fillStyle = '#2d3138';
    ctxA.fillRect(0, 0, 1024, 1024);
    ctxB.fillStyle = '#808080';
    ctxB.fillRect(0, 0, 1024, 1024);
    ctxR.fillStyle = '#d4d4d4';
    ctxR.fillRect(0, 0, 1024, 1024);

    // Subtle darker curb gutter edges & slightly polished tire tracks
    const gutterL = ctxA.createLinearGradient(0, 0, 90, 0);
    gutterL.addColorStop(0, 'rgba(15, 17, 21, 0.58)');
    gutterL.addColorStop(1, 'rgba(15, 17, 21, 0)');
    ctxA.fillStyle = gutterL;
    ctxA.fillRect(0, 0, 90, 1024);

    const gutterR = ctxA.createLinearGradient(934, 0, 1024, 0);
    gutterR.addColorStop(0, 'rgba(15, 17, 21, 0)');
    gutterR.addColorStop(1, 'rgba(15, 17, 21, 0.58)');
    ctxA.fillStyle = gutterR;
    ctxA.fillRect(934, 0, 90, 1024);

    // Tire wear strips (slightly darker + slightly lower roughness for sunlit sheen)
    ctxA.fillStyle = 'rgba(20, 23, 28, 0.28)';
    ctxR.fillStyle = '#b6b6b6';
    [215, 345, 650, 780].forEach((tx) => {
      ctxA.fillRect(tx, 0, 58, 1024);
      ctxR.fillRect(tx, 0, 58, 1024);
    });

    // Patched tarmac seam squares for authentic NYC street realism
    for (let p = 0; p < 5; p++) {
      const px = 110 + rand() * 720;
      const py = rand() * 900;
      const pw = 60 + rand() * 110;
      const ph = 70 + rand() * 140;
      ctxA.fillStyle = 'rgba(34, 38, 44, 0.55)';
      ctxA.fillRect(px, py, pw, ph);
      ctxA.strokeStyle = 'rgba(14, 16, 20, 0.72)';
      ctxA.lineWidth = 3;
      ctxA.strokeRect(px, py, pw, ph);
    }

    // Fine mineral aggregate speckle
    for (let i = 0; i < 24000; i++) {
      const x = rand() * 1024;
      const y = rand() * 1024;
      const v = Math.floor(32 + rand() * 52);
      const sz = 1 + rand() * 2.2;
      ctxA.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctxA.fillRect(x, y, sz, sz);

      const bv = Math.floor(88 + rand() * 82);
      ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
      ctxB.fillRect(x, y, sz, sz);

      const rv = Math.floor(178 + rand() * 72);
      ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
      ctxR.fillRect(x, y, sz, sz);
    }

    // Tar-sealed asphalt cracks
    ctxA.strokeStyle = 'rgba(14, 16, 20, 0.78)';
    ctxA.lineWidth = 2.4;
    ctxB.strokeStyle = 'rgb(28,28,28)';
    ctxB.lineWidth = 3;
    for (let k = 0; k < 10; k++) {
      let px = 80 + rand() * 864;
      let py = rand() * 1024;
      ctxA.beginPath();
      ctxB.beginPath();
      ctxA.moveTo(px, py);
      ctxB.moveTo(px, py);
      for (let s = 0; s < 10; s++) {
        px += (rand() - 0.5) * 52;
        py += rand() * 44;
        ctxA.lineTo(px, py);
        ctxB.lineTo(px, py);
      }
      ctxA.stroke();
      ctxB.stroke();
    }

    // Crisp NYC Double-Yellow Centerlines (weathered thermoplastic paint)
    ctxA.fillStyle = '#e5a922';
    ctxA.fillRect(492, 0, 14, 1024);
    ctxA.fillRect(518, 0, 14, 1024);
    // Subtle road grit over paint so it looks naturally integrated
    for (let i = 0; i < 320; i++) {
      const y = rand() * 1024;
      ctxA.fillStyle = 'rgba(42, 46, 54, 0.45)';
      ctxA.fillRect(492 + rand() * 40, y, 3, 4);
    }

    // White parking-lane shoulder stripes
    ctxA.fillStyle = 'rgba(226, 232, 240, 0.78)';
    ctxA.fillRect(92, 0, 10, 1024);
    ctxA.fillRect(922, 0, 10, 1024);

    // Subtle dashed lane divider on wide avenue
    ctxA.fillStyle = 'rgba(226, 232, 240, 0.55)';
    for (let y = 24; y < 1024; y += 128) {
      ctxA.fillRect(298, y, 8, 56);
      ctxA.fillRect(718, y, 8, 56);
    }

    return [
      register(toTexture(cA, maxAnisotropy, { srgb: true, repeatX: 1, repeatY: 8 })),
      register(toTexture(cB, maxAnisotropy, { srgb: false, repeatX: 1, repeatY: 8 })),
      register(toTexture(cR, maxAnisotropy, { srgb: false, repeatX: 1, repeatY: 8 })),
    ];
  })();

  // 6-8. NYC Concrete Sidewalk Slabs (albedo, bump, roughness)
  const [sidewalkMap, sidewalkBumpMap, sidewalkRoughnessMap] = (() => {
    const [cA, ctxA] = makeCanvas(512, 512);
    const [cB, ctxB] = makeCanvas(512, 512);
    const [cR, ctxR] = makeCanvas(512, 512);
    const rand = seededRand(2099);

    ctxA.fillStyle = '#b4b0a8';
    ctxA.fillRect(0, 0, 512, 512);
    ctxB.fillStyle = '#929292';
    ctxB.fillRect(0, 0, 512, 512);
    ctxR.fillStyle = '#dcdcdc';
    ctxR.fillRect(0, 0, 512, 512);

    // Per-slab subtle tonal variance
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        const delta = Math.round((rand() - 0.5) * 18);
        const base = 176 + delta;
        ctxA.fillStyle = `rgb(${base + 2},${base},${base - 5})`;
        ctxA.fillRect(col * 128 + 3, r * 128 + 3, 122, 122);
      }
    }

    // Fine sand-blasted concrete texture
    for (let i = 0; i < 10000; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const tone = Math.floor(145 + rand() * 52);
      ctxA.fillStyle = `rgba(${tone},${tone - 1},${tone - 4},0.55)`;
      ctxA.fillRect(x, y, 2, 2);

      const bv = Math.floor(110 + rand() * 55);
      ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
      ctxB.fillRect(x, y, 2, 2);
    }

    // Crisp recessed expansion joints & bevel edge highlights
    for (let i = 0; i <= 512; i += 128) {
      ctxA.fillStyle = '#6b6a67';
      ctxA.fillRect(i - 2, 0, 4, 512);
      ctxA.fillRect(0, i - 2, 512, 4);
      ctxA.fillStyle = 'rgba(235, 232, 224, 0.45)';
      ctxA.fillRect(i + 2, 0, 2, 512);
      ctxA.fillRect(0, i + 2, 512, 2);

      ctxB.fillStyle = '#222222';
      ctxB.fillRect(i - 2, 0, 5, 512);
      ctxB.fillRect(0, i - 2, 512, 5);
    }

    return [
      register(toTexture(cA, maxAnisotropy, { srgb: true, repeatX: 2, repeatY: 22 })),
      register(toTexture(cB, maxAnisotropy, { srgb: false, repeatX: 2, repeatY: 22 })),
      register(toTexture(cR, maxAnisotropy, { srgb: false, repeatX: 2, repeatY: 22 })),
    ];
  })();

  // 9. Cast-iron Storm Sewer Grate
  const sewerGrateMap = register(
    (() => {
      const [c, ctx] = makeCanvas(256, 256);
      ctx.fillStyle = '#14171c';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#525b68';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, 242, 242);
      ctx.fillStyle = '#3b4452';
      for (let x = 26; x < 236; x += 24) {
        ctx.fillRect(x, 14, 10, 228);
      }
      ctx.fillRect(14, 120, 228, 16);
      return toTexture(c, maxAnisotropy, { srgb: true });
    })(),
  );

  // 10. Sunlit NYC Park Grass
  const parkGrassMap = register(
    (() => {
      const [c, ctx] = makeCanvas(256, 256);
      const rand = seededRand(3341);
      ctx.fillStyle = '#487033';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 5200; i++) {
        const x = rand() * 256;
        const y = rand() * 256;
        const g = Math.floor(88 + rand() * 62);
        const r = Math.floor(54 + rand() * 38);
        ctx.fillStyle = `rgb(${r},${g},38)`;
        ctx.fillRect(x, y, 2, 4);
      }
      return toTexture(c, maxAnisotropy, { srgb: true, repeatX: 3, repeatY: 6 });
    })(),
  );

  // 11-14. High-Detail 1024x1024 NYC Red-Brick & Brownstone Facades + Bump & Roughness
  const [brickFacadeMap, brownstoneMap, brickBumpMap, brickRoughnessMap] = (() => {
    const [cBrick, ctxBrick] = makeCanvas(1024, 1024);
    const [cBrown, ctxBrown] = makeCanvas(1024, 1024);
    const [cBump, ctxBump] = makeCanvas(1024, 1024);
    const [cRough, ctxRough] = makeCanvas(1024, 1024);
    const rand = seededRand(4411);

    // Mortar base
    ctxBrick.fillStyle = '#9b968c';
    ctxBrick.fillRect(0, 0, 1024, 1024);
    ctxBrown.fillStyle = '#6c5c50';
    ctxBrown.fillRect(0, 0, 1024, 1024);
    ctxBump.fillStyle = '#242424';
    ctxBump.fillRect(0, 0, 1024, 1024);
    ctxRough.fillStyle = '#efefef';
    ctxRough.fillRect(0, 0, 1024, 1024);

    // Running-bond NYC red brick courses (32 rows x 12 cols)
    const rows = 32;
    const cols = 12;
    const rh = 1024 / rows;
    const cw = 1024 / cols;

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw / 2);
      for (let col = -1; col <= cols; col++) {
        const x = col * cw + offset;
        const y = r * rh;
        const v = (rand() - 0.5) * 42;
        const darkBrick = rand() < 0.14 ? -28 : 0;

        // Authentic terracotta / Manhattan kiln-fired red brick
        const br = Math.min(235, Math.max(82, Math.round(168 + v + darkBrick)));
        const bg = Math.min(165, Math.max(46, Math.round(82 + v * 0.55 + darkBrick * 0.6)));
        const bb = Math.min(135, Math.max(38, Math.round(64 + v * 0.45 + darkBrick * 0.5)));
        ctxBrick.fillStyle = `rgb(${br},${bg},${bb})`;
        ctxBrick.fillRect(x + 3, y + 3, cw - 6, rh - 6);

        // Subtle sunlit top highlight & shadow bottom bevel per brick
        ctxBrick.fillStyle = 'rgba(255, 228, 200, 0.14)';
        ctxBrick.fillRect(x + 3, y + 3, cw - 6, 3);
        ctxBrick.fillStyle = 'rgba(28, 14, 10, 0.22)';
        ctxBrick.fillRect(x + 3, y + rh - 6, cw - 6, 3);

        // Bump & roughness
        const bumpVal = Math.floor(175 + rand() * 62);
        ctxBump.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
        ctxBump.fillRect(x + 3, y + 3, cw - 6, rh - 6);

        const roughVal = Math.floor(185 + rand() * 55);
        ctxRough.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
        ctxRough.fillRect(x + 3, y + 3, cw - 6, rh - 6);
      }
    }

    // Dressed NYC Brownstone ashlar blocks (16 rows x 6 cols)
    const bsRows = 16;
    const bsCols = 6;
    const bsH = 1024 / bsRows;
    const bsW = 1024 / bsCols;
    for (let r = 0; r < bsRows; r++) {
      const offset = (r % 2) * (bsW / 2);
      for (let col = -1; col <= bsCols; col++) {
        const x = col * bsW + offset;
        const y = r * bsH;
        const j = (rand() - 0.5) * 26;
        const sr = Math.min(220, Math.max(96, Math.round(154 + j)));
        const sg = Math.min(185, Math.max(76, Math.round(118 + j * 0.85)));
        const sb = Math.min(165, Math.max(64, Math.round(98 + j * 0.72)));
        ctxBrown.fillStyle = `rgb(${sr},${sg},${sb})`;
        ctxBrown.fillRect(x + 3, y + 3, bsW - 6, bsH - 6);

        // Sandstone chiselled bevel
        ctxBrown.fillStyle = 'rgba(255, 236, 214, 0.16)';
        ctxBrown.fillRect(x + 3, y + 3, bsW - 6, 4);
        ctxBrown.fillStyle = 'rgba(38, 26, 20, 0.24)';
        ctxBrown.fillRect(x + 3, y + bsH - 7, bsW - 6, 4);
      }
    }

    // Subtle urban rain weathering & grain across both facades
    for (let i = 0; i < 6500; i++) {
      const gx = rand() * 1024;
      const gy = rand() * 1024;
      ctxBrick.fillStyle = rand() > 0.5 ? 'rgba(20,14,12,0.12)' : 'rgba(255,235,215,0.08)';
      ctxBrick.fillRect(gx, gy, 2, 2);
      ctxBrown.fillStyle = rand() > 0.5 ? 'rgba(24,18,14,0.11)' : 'rgba(255,240,224,0.08)';
      ctxBrown.fillRect(gx, gy, 3, 2);
    }

    return [
      register(toTexture(cBrick, maxAnisotropy, { srgb: true, repeatX: 2, repeatY: 2 })),
      register(toTexture(cBrown, maxAnisotropy, { srgb: true, repeatX: 2, repeatY: 2 })),
      register(toTexture(cBump, maxAnisotropy, { srgb: false, repeatX: 2, repeatY: 2 })),
      register(toTexture(cRough, maxAnisotropy, { srgb: false, repeatX: 2, repeatY: 2 })),
    ];
  })();

  // 15. Recessed Daytime Reflective NYC Apartment Window
  const windowRecessedMap = register(
    (() => {
      const [c, ctx] = makeCanvas(256, 384);
      // Deep interior shadow + sky reflection gradient
      const grad = ctx.createLinearGradient(0, 0, 256, 384);
      grad.addColorStop(0.0, '#2c4663');
      grad.addColorStop(0.32, '#5a82a6');
      grad.addColorStop(0.55, '#2b3e52');
      grad.addColorStop(0.82, '#1d2938');
      grad.addColorStop(1.0, '#131b26');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 384);

      // Diagonal sunlit sky glare reflection across glass
      ctx.fillStyle = 'rgba(230, 244, 255, 0.22)';
      ctx.beginPath();
      ctx.moveTo(18, 18);
      ctx.lineTo(155, 18);
      ctx.lineTo(75, 366);
      ctx.lineTo(18, 366);
      ctx.closePath();
      ctx.fill();

      // Subtle pulled-down upper venetian blinds
      ctx.fillStyle = 'rgba(235, 224, 204, 0.26)';
      for (let y = 20; y < 145; y += 11) {
        ctx.fillRect(16, y, 224, 5);
      }

      // Warm subtle lamp silhouette inside lower pane
      const innerGlow = ctx.createRadialGradient(178, 285, 4, 178, 285, 65);
      innerGlow.addColorStop(0, 'rgba(255, 220, 155, 0.32)');
      innerGlow.addColorStop(1, 'rgba(255, 220, 155, 0)');
      ctx.fillStyle = innerGlow;
      ctx.fillRect(16, 195, 224, 172);

      // Crisp double-hung NYC window sash & mullions
      ctx.strokeStyle = '#e5e2db';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, 242, 370);
      ctx.fillStyle = '#d6d2c8';
      ctx.fillRect(10, 184, 236, 16);
      ctx.fillRect(123, 10, 10, 364);
      // Inner shadow lip
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 4;
      ctx.strokeRect(16, 16, 224, 166);
      ctx.strokeRect(16, 202, 224, 166);

      return toTexture(c, maxAnisotropy, { srgb: true });
    })(),
  );

  // 15b. Warm Illuminated Apartment / Storefront Window
  const windowLitMap = register(
    (() => {
      const [c, ctx] = makeCanvas(256, 384);
      const grad = ctx.createLinearGradient(0, 0, 0, 384);
      grad.addColorStop(0, '#c28b48');
      grad.addColorStop(0.55, '#f0c67d');
      grad.addColorStop(1, '#9a6834');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 384);

      // Soft interior curtain drapes on edges
      ctx.fillStyle = 'rgba(110, 74, 42, 0.36)';
      ctx.fillRect(14, 14, 42, 356);
      ctx.fillRect(200, 14, 42, 356);

      // Mullions
      ctx.strokeStyle = '#e5e2db';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, 242, 370);
      ctx.fillStyle = '#d6d2c8';
      ctx.fillRect(10, 184, 236, 16);
      ctx.fillRect(123, 10, 10, 364);
      return toTexture(c, maxAnisotropy, { srgb: true });
    })(),
  );

  // 16. Glass Skyscraper Curtain Wall
  const skyscraperGlassMap = register(
    (() => {
      const [c, ctx] = makeCanvas(256, 512);
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, '#8db5d8');
      grad.addColorStop(0.45, '#5d82a6');
      grad.addColorStop(1, '#39526b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 512);

      const rand = seededRand(882);
      for (let y = 0; y < 512; y += 48) {
        for (let x = 0; x < 256; x += 32) {
          if (rand() < 0.28) {
            ctx.fillStyle = 'rgba(255, 236, 198, 0.25)';
            ctx.fillRect(x + 3, y + 10, 26, 34);
          }
        }
      }

      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 5;
      for (let x = 0; x <= 256; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 512);
        ctx.stroke();
      }
      for (let y = 0; y <= 512; y += 48) {
        ctx.fillStyle = '#243242';
        ctx.fillRect(0, y, 256, 10);
      }
      return toTexture(c, maxAnisotropy, { srgb: true, repeatX: 2, repeatY: 4 });
    })(),
  );

  // 17-18. Pre-War NYC Apartment Hallway Ceramic Tiled Floor + Bump Map
  const [hallwayFloorMap, hallwayFloorBumpMap] = (() => {
    const [cA, ctxA] = makeCanvas(512, 512);
    const [cB, ctxB] = makeCanvas(512, 512);
    const rand = seededRand(5150);

    // Grout base
    ctxA.fillStyle = '#736c63';
    ctxA.fillRect(0, 0, 512, 512);
    ctxB.fillStyle = '#2e2e2e';
    ctxB.fillRect(0, 0, 512, 512);

    const tileSz = 64;
    for (let y = 0; y < 512; y += tileSz) {
      for (let x = 0; x < 512; x += tileSz) {
        const isLight = (x / tileSz + y / tileSz) % 2 === 0;
        const jitter = Math.round((rand() - 0.5) * 10);
        if (isLight) {
          ctxA.fillStyle = `rgb(${224 + jitter},${216 + jitter},${202 + jitter})`;
        } else {
          ctxA.fillStyle = `rgb(${178 + jitter},${168 + jitter},${154 + jitter})`;
        }
        ctxA.fillRect(x + 2, y + 2, tileSz - 4, tileSz - 4);

        // Subtle marble veining
        ctxA.strokeStyle = 'rgba(130, 120, 108, 0.16)';
        ctxA.lineWidth = 1.5;
        ctxA.beginPath();
        ctxA.moveTo(x + 6, y + 10 + rand() * 44);
        ctxA.lineTo(x + tileSz - 6, y + 10 + rand() * 44);
        ctxA.stroke();

        ctxB.fillStyle = '#dcdcdc';
        ctxB.fillRect(x + 2, y + 2, tileSz - 4, tileSz - 4);
      }
    }

    // Classic woven burgundy/gold hallway runner border along center
    ctxA.fillStyle = 'rgba(122, 42, 46, 0.72)';
    ctxA.fillRect(148, 0, 216, 512);
    ctxA.fillStyle = 'rgba(212, 168, 92, 0.65)';
    ctxA.fillRect(158, 0, 8, 512);
    ctxA.fillRect(346, 0, 8, 512);
    // Runner weave texture
    ctxA.fillStyle = 'rgba(40, 12, 14, 0.16)';
    for (let y = 0; y < 512; y += 8) {
      ctxA.fillRect(166, y, 180, 2);
    }

    return [
      register(toTexture(cA, maxAnisotropy, { srgb: true, repeatX: 1, repeatY: 6 })),
      register(toTexture(cB, maxAnisotropy, { srgb: false, repeatX: 1, repeatY: 6 })),
    ];
  })();

  // 19-20. Painted Drywall with Wainscot Chair Rail & Wood Baseboards + Bump Map
  const [hallwayWallMap, hallwayWallBumpMap] = (() => {
    const [cA, ctxA] = makeCanvas(512, 512);
    const [cB, ctxB] = makeCanvas(512, 512);
    const rand = seededRand(6161);

    // Upper painted warm cream-sage drywall
    ctxA.fillStyle = '#e7dfd1';
    ctxA.fillRect(0, 0, 512, 305);

    // Lower wainscoting painted slate-taupe plaster
    ctxA.fillStyle = '#cfc5b4';
    ctxA.fillRect(0, 305, 512, 168);

    // Subtle drywall orange-peel paint texture
    ctxB.fillStyle = '#808080';
    ctxB.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6000; i++) {
      const x = rand() * 512;
      const y = rand() * 470;
      const v = Math.floor(118 + rand() * 24);
      ctxB.fillStyle = `rgb(${v},${v},${v})`;
      ctxB.fillRect(x, y, 2, 2);
      ctxA.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(60,52,44,0.04)';
      ctxA.fillRect(x, y, 2, 2);
    }

    // Wainscot recessed decorative panels
    for (let px = 28; px < 512; px += 160) {
      ctxA.strokeStyle = '#b4a895';
      ctxA.lineWidth = 5;
      ctxA.strokeRect(px, 332, 118, 118);
      ctxA.strokeStyle = 'rgba(255,250,242,0.5)';
      ctxA.lineWidth = 2;
      ctxA.strokeRect(px + 3, 335, 112, 112);

      ctxB.strokeStyle = '#c8c8c8';
      ctxB.lineWidth = 6;
      ctxB.strokeRect(px, 332, 118, 118);
    }

    // Crisp white chair-rail molding
    ctxA.fillStyle = '#f5f1e9';
    ctxA.fillRect(0, 298, 512, 14);
    ctxA.fillStyle = '#a39785';
    ctxA.fillRect(0, 312, 512, 4);
    ctxB.fillStyle = '#eaeaea';
    ctxB.fillRect(0, 298, 512, 14);

    // Crown molding band at top
    ctxA.fillStyle = '#f3eee6';
    ctxA.fillRect(0, 0, 512, 20);
    ctxA.fillStyle = '#b5ab9a';
    ctxA.fillRect(0, 20, 512, 4);

    // Dark walnut wood baseboard at bottom
    ctxA.fillStyle = '#4a3525';
    ctxA.fillRect(0, 472, 512, 40);
    ctxA.fillStyle = '#6b4e38';
    ctxA.fillRect(0, 472, 512, 6);
    ctxB.fillStyle = '#f0f0f0';
    ctxB.fillRect(0, 472, 512, 40);

    return [
      register(toTexture(cA, maxAnisotropy, { srgb: true, repeatX: 5, repeatY: 1 })),
      register(toTexture(cB, maxAnisotropy, { srgb: false, repeatX: 5, repeatY: 1 })),
    ];
  })();

  // 20b. Rich 6-Panel Mahogany Wood Door Texture
  const woodDoorMap = register(
    (() => {
      const [c, ctx] = makeCanvas(256, 512);
      const rand = seededRand(7272);
      ctx.fillStyle = '#5e3622';
      ctx.fillRect(0, 0, 256, 512);

      // Vertical wood grain
      for (let i = 0; i < 420; i++) {
        const x = rand() * 256;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(38,18,10,0.22)' : 'rgba(138,88,56,0.16)';
        ctx.fillRect(x, 0, 2 + rand() * 3, 512);
      }

      // 6 recessed door panels with light/dark bevels
      const panels: [number, number, number, number][] = [
        [24, 34, 92, 130],
        [140, 34, 92, 130],
        [24, 190, 92, 130],
        [140, 190, 92, 130],
        [24, 346, 92, 130],
        [140, 346, 92, 130],
      ];
      panels.forEach(([x, y, w, h]) => {
        ctx.fillStyle = '#4b2a19';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#7d4d34';
        ctx.lineWidth = 4;
        ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
        ctx.strokeStyle = '#331b0f';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
      });
      return toTexture(c, maxAnisotropy, { srgb: true });
    })(),
  );

  // 20c. Striped NYC Storefront Canvas Awning Texture
  const awningStripeMap = register(
    (() => {
      const [c, ctx] = makeCanvas(256, 128);
      for (let x = 0; x < 256; x += 32) {
        ctx.fillStyle = (x / 32) % 2 === 0 ? '#ffffff' : '#d6d2c8';
        ctx.fillRect(x, 0, 32, 128);
      }
      // Woven canvas rib lines & bottom trim valance
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, 108, 256, 20);
      return toTexture(c, maxAnisotropy, { srgb: true, repeatX: 2, repeatY: 1 });
    })(),
  );

  // 21. APT 4B Door Plaque
  const apt4bSignMap = register(
    (() => {
      const [c, ctx] = makeCanvas(256, 128);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, 240, 112);
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 54px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('APT 4B', 128, 66);
      return toTexture(c, maxAnisotropy, { srgb: true });
    })(),
  );

  // 22. NYC 311 Callbox Faceplate
  const sign311Map = register(
    (() => {
      const [c, ctx] = makeCanvas(256, 128);
      ctx.fillStyle = '#0f2862';
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 6;
      ctx.strokeRect(6, 6, 244, 116);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 52px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('NYC 311', 128, 52);
      ctx.fillStyle = '#93c5fd';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('CIVIC REPORT BOX', 128, 96);
      return toTexture(c, maxAnisotropy, { srgb: true });
    })(),
  );

  // 23. LinkNYC / NYC 311 Smart Kiosk Screen
  const smartKiosk311Map = register(
    (() => {
      const [c, ctx] = makeCanvas(256, 512);
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, '#0c2448');
      grad.addColorStop(1, '#083344');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 512);

      ctx.fillStyle = '#0284c7';
      ctx.fillRect(16, 18, 224, 72);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('NYC 311', 128, 66);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('SMART CIVIC KIOSK', 128, 126);

      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(24, 154, 208, 90);
      ctx.fillRect(24, 260, 208, 90);
      ctx.fillRect(24, 366, 208, 90);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('PRESS [E] TO LOG', 128, 206);
      ctx.fillText('311 FIELD REPORT', 128, 312);
      ctx.fillStyle = '#4ade80';
      ctx.fillText('LIVE DISPATCH READY', 128, 418);
      return toTexture(c, maxAnisotropy, { srgb: true });
    })(),
  );

  // 24. MTA Bus Stop Sign
  const busStopSignMap = register(
    (() => {
      const [c, ctx] = makeCanvas(256, 384);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 256, 384);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 40px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BUS STOP', 128, 76);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 54px sans-serif';
      ctx.fillText('M15', 128, 214);
      ctx.fillStyle = '#dc2626';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('NO STANDING', 128, 300);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, 248, 376);
      return toTexture(c, maxAnisotropy, { srgb: true });
    })(),
  );

  // 25. No Parking Fire Hydrant Sign
  const hydrantSignMap = register(
    (() => {
      const [c, ctx] = makeCanvas(256, 320);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 256, 320);
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 14;
      ctx.strokeRect(10, 10, 236, 300);
      ctx.fillStyle = '#b91c1c';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('NO PARKING', 128, 92);
      ctx.fillText('FIRE', 128, 158);
      ctx.fillText('HYDRANT', 128, 206);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('TOW AWAY ZONE', 128, 266);
      return toTexture(c, maxAnisotropy, { srgb: true });
    })(),
  );

  // 26. NY License Plate
  const licensePlateMap = register(
    (() => {
      const [c, ctx] = makeCanvas(256, 128);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(0, 0, 256, 32);
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('NEW YORK', 128, 22);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 48px monospace';
      ctx.fillText('KNY-4821', 128, 88);
      return toTexture(c, maxAnisotropy, { srgb: true });
    })(),
  );

  // 27. NYC Taxi Checker Stripe
  const taxiCheckerMap = register(
    (() => {
      const [c, ctx] = makeCanvas(256, 32);
      for (let x = 0; x < 256; x += 16) {
        for (let y = 0; y < 32; y += 16) {
          ctx.fillStyle = (x / 16 + y / 16) % 2 === 0 ? '#111827' : '#f8fafc';
          ctx.fillRect(x, y, 16, 16);
        }
      }
      return toTexture(c, maxAnisotropy, { srgb: true, repeatX: 2, repeatY: 1 });
    })(),
  );

  // 28. NYC TLC Medallion 4Y72
  const medallion4Y72Map = register(
    (() => {
      const [c, ctx] = makeCanvas(256, 128);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 246, 118);
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 64px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('4Y72', 128, 66);
      return toTexture(c, maxAnisotropy, { srgb: true });
    })(),
  );

  // 29. Indoor Digital Thermostat (48°F Low Heat Violation)
  const thermostatMap = register(
    (() => {
      const [c, ctx] = makeCanvas(256, 256);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(28, 36, 200, 120);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 62px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('48°F', 128, 108);
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText('HEAT VIOLATION', 128, 144);
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('NYC HPD MIN: 68°F', 128, 206);
      return toTexture(c, maxAnisotropy, { srgb: true });
    })(),
  );

  // 30. Yellow/Black Caution Tape
  const cautionTapeMap = register(
    (() => {
      const [c, ctx] = makeCanvas(512, 64);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, 0, 512, 64);
      ctx.fillStyle = '#111827';
      for (let x = -64; x < 576; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 24, 0);
        ctx.lineTo(x + 48, 64);
        ctx.lineTo(x + 24, 64);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, 18, 512, 28);
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CAUTION  ·  DANGER  ·  CAUTION', 256, 33);
      return toTexture(c, maxAnisotropy, { srgb: true, repeatX: 2, repeatY: 1 });
    })(),
  );

  // 31. Illuminated Green EXIT STAIRS Sign
  const exitSignMap = register(
    (() => {
      const [c, ctx] = makeCanvas(256, 128);
      ctx.fillStyle = '#065f46';
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 8;
      ctx.strokeRect(6, 6, 244, 116);
      ctx.fillStyle = '#ecfdf5';
      ctx.font = 'bold 50px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('EXIT', 128, 52);
      ctx.font = 'bold 22px sans-serif';
      ctx.fillStyle = '#6ee7b7';
      ctx.fillText('USE STAIRS', 128, 96);
      return toTexture(c, maxAnisotropy, { srgb: true });
    })(),
  );

  return {
    skyDomeMap,
    softParticleMap,
    asphaltMap,
    asphaltBumpMap,
    asphaltRoughnessMap,
    sidewalkMap,
    sidewalkBumpMap,
    sidewalkRoughnessMap,
    sewerGrateMap,
    parkGrassMap,
    brickFacadeMap,
    brownstoneMap,
    brickBumpMap,
    brickRoughnessMap,
    windowRecessedMap,
    windowLitMap,
    skyscraperGlassMap,
    hallwayFloorMap,
    hallwayFloorBumpMap,
    hallwayWallMap,
    hallwayWallBumpMap,
    woodDoorMap,
    awningStripeMap,
    apt4bSignMap,
    sign311Map,
    smartKiosk311Map,
    busStopSignMap,
    hydrantSignMap,
    licensePlateMap,
    taxiCheckerMap,
    medallion4Y72Map,
    thermostatMap,
    cautionTapeMap,
    exitSignMap,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
