import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const PALETTES = {
  amber: {
    coverTop: '#f97316',
    coverBot: '#c2410c',
    spine: '#9a3412',
    inside: '#b45309',
    accent: '#c2410c',
    pillBg: '#ffedd5',
    pillBorder: '#fdba74',
  },
  blue: {
    coverTop: '#2563eb',
    coverBot: '#1d4ed8',
    spine: '#1e3a8a',
    inside: '#1e40af',
    accent: '#1d4ed8',
    pillBg: '#dbeafe',
    pillBorder: '#93c5fd',
  },
  green: {
    coverTop: '#16a34a',
    coverBot: '#15803d',
    spine: '#14532d',
    inside: '#166534',
    accent: '#15803d',
    pillBg: '#dcfce7',
    pillBorder: '#86efac',
  },
  violet: {
    coverTop: '#7c3aed',
    coverBot: '#5b21b6',
    spine: '#4c1d95',
    inside: '#5b21b6',
    accent: '#6d28d9',
    pillBg: '#ede9fe',
    pillBorder: '#c4b5fd',
  },
  cyan: {
    coverTop: '#0284c7',
    coverBot: '#0369a1',
    spine: '#0c4a6e',
    inside: '#075985',
    accent: '#0369a1',
    pillBg: '#e0f2fe',
    pillBorder: '#7dd3fc',
  },
};

function wrapCanvasText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function makeSpineTexture(item, pal, editionCode) {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 840;
  const ctx = c.getContext('2d');

  ctx.fillStyle = pal.spine;
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle vertical specular highlight along spine edges (realistic studio light)
  const grad = ctx.createLinearGradient(0, 0, c.width, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0.22)');
  grad.addColorStop(0.18, 'rgba(255,255,255,0.16)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.03)');
  grad.addColorStop(0.85, 'rgba(0,0,0,0.12)');
  grad.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  // Top & bottom subtle binding bands
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(18, 42, c.width - 36, 4);
  ctx.fillRect(18, c.height - 46, c.width - 36, 4);

  // Edition code at bottom
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(editionCode, c.width / 2, c.height - 74);

  // Bold rotated editorial title on the spine (like [the corner] video!)
  ctx.save();
  ctx.translate(c.width / 2, c.height / 2 - 20);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 38px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(item.label || '').toUpperCase(), 0, 0, 560);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeCoverTexture(item, pal, editionCode) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 840;
  const ctx = c.getContext('2d');

  // Rich hardcover gradient
  const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
  grad.addColorStop(0, pal.coverTop);
  grad.addColorStop(1, pal.coverBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  // Left hinge crease shadow (physical hardcover joint)
  const hinge = ctx.createLinearGradient(0, 0, 48, 0);
  hinge.addColorStop(0, 'rgba(0,0,0,0.28)');
  hinge.addColorStop(0.45, 'rgba(255,255,255,0.12)');
  hinge.addColorStop(0.65, 'rgba(0,0,0,0.12)');
  hinge.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hinge;
  ctx.fillRect(0, 0, 48, c.height);

  // Subtle architectural frame
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 52, c.width - 104, c.height - 104);

  // Top edition label
  ctx.fillStyle = 'rgba(255,255,255,0.84)';
  ctx.font = '700 22px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${editionCode}  /  PURWAKARTA`, 84, 108);

  // Geometric minimalist emblem in middle-top
  ctx.strokeStyle = 'rgba(255,255,255,0.34)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(c.width - 122, 102, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(c.width - 122, 102, 8, 0, Math.PI * 2);
  ctx.fill();

  // Bold Swiss poster title on cover
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 64px "Plus Jakarta Sans", system-ui, sans-serif';
  const titleLines = wrapCanvasText(ctx, item.label, c.width - 168);
  let ty = 320;
  for (const line of titleLines) {
    ctx.fillText(line, 84, ty);
    ty += 76;
  }

  // Minimal horizontal accent bar
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(84, ty + 16, 110, 6);

  // Footer
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('DISKOMINFO KAB. PURWAKARTA', 84, c.height - 88);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeInsideCoverTexture(item, pal, editionCode) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 840;
  const ctx = c.getContext('2d');

  // Rich colored editorial endpaper lining
  ctx.fillStyle = pal.inside;
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle cream inner paper margin border
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, c.width - 84, c.height - 84);

  // Subtle spine shadow on the right edge (since inside cover flips to left)
  const sp = ctx.createLinearGradient(c.width - 70, 0, c.width, 0);
  sp.addColorStop(0, 'rgba(0,0,0,0)');
  sp.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = sp;
  ctx.fillRect(c.width - 70, 0, 70, c.height);

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '700 24px monospace';
  ctx.fillText(editionCode, 76, 112);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 44px "Plus Jakarta Sans", system-ui, sans-serif';
  const lines = wrapCanvasText(ctx, item.label, c.width - 150);
  let y = 390;
  for (const ln of lines) {
    ctx.fillText(ln, 76, y);
    y += 56;
  }

  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Data Resmi Purwakarta', 76, c.height - 86);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makePaperPageTexture(item, pal, editionCode, folioNum) {
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 920;
  const ctx = c.getContext('2d');

  // Authentic warm cream book paper surface
  const paperGrad = ctx.createLinearGradient(0, 0, c.width, 0);
  paperGrad.addColorStop(0, '#ebe3d3');
  paperGrad.addColorStop(0.08, '#faf6ec');
  paperGrad.addColorStop(0.22, '#fdfbf5');
  paperGrad.addColorStop(0.95, '#fffef9');
  paperGrad.addColorStop(1, '#efe8d8');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle realistic book gutter shadow on left edge
  const gutter = ctx.createLinearGradient(0, 0, 62, 0);
  gutter.addColorStop(0, 'rgba(15, 23, 42, 0.22)');
  gutter.addColorStop(0.42, 'rgba(15, 23, 42, 0.05)');
  gutter.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = gutter;
  ctx.fillRect(0, 0, 62, c.height);

  // Subtle editorial ruled lines (faint warm paper lines)
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.045)';
  ctx.lineWidth = 1.5;
  for (let y = 165; y < 820; y += 56) {
    ctx.beginPath();
    ctx.moveTo(64, y);
    ctx.lineTo(c.width - 54, y);
    ctx.stroke();
  }

  // Top chapter code
  ctx.fillStyle = pal.accent;
  ctx.font = '800 28px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(editionCode, 66, 98);

  // Optional percentage pill top-right
  if (item.percent) {
    const pctText = String(item.percent);
    ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
    const tw = ctx.measureText(pctText).width;
    const pw = tw + 44;
    const ph = 52;
    const px = c.width - 54 - pw;
    const py = 58;
    drawRoundedRect(ctx, px, py, pw, ph, 26);
    ctx.fillStyle = pal.pillBg;
    ctx.fill();
    ctx.strokeStyle = pal.pillBorder;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = pal.accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pctText, px + pw / 2, py + ph / 2 + 1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  // Colored thin accent bar under chapter
  ctx.fillStyle = pal.accent;
  ctx.fillRect(66, 124, 72, 6);

  // Metric Label
  ctx.fillStyle = '#18181b';
  ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
  const labelLines = wrapCanvasText(ctx, item.label, c.width - 125);
  let ly = 228;
  for (const l of labelLines) {
    ctx.fillText(l, 66, ly);
    ly += 52;
  }

  // HUGE Crisp KPI Number (printed sharp on cream paper)
  const valStr = String(item.value ?? '0');
  const valFontSize = valStr.length >= 4 ? 132 : 164;
  ctx.fillStyle = '#09090b';
  ctx.font = `800 ${valFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const valY = ly + 155;
  ctx.fillText(valStr, 64, valY);

  // Unit right below or beside the big number
  if (item.unit) {
    ctx.fillStyle = pal.accent;
    ctx.font = '700 40px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(String(item.unit), 68, valY + 60);
  }

  // Helper description text
  ctx.fillStyle = '#3f3f46';
  ctx.font = '600 32px "Plus Jakarta Sans", system-ui, sans-serif';
  const descLines = wrapCanvasText(ctx, item.helper || '', c.width - 130);
  let dy = valY + 136;
  for (const dl of descLines.slice(0, 3)) {
    ctx.fillText(dl, 66, dy);
    dy += 44;
  }

  // Bottom editorial folio line
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(66, c.height - 76);
  ctx.lineTo(c.width - 160, c.height - 76);
  ctx.stroke();

  ctx.fillStyle = '#52525b';
  ctx.font = '700 24px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`HAL. ${folioNum}`, c.width - 54, c.height - 68);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makePageEdgesTexture(horizontal = false) {
  const c = document.createElement('canvas');
  c.width = horizontal ? 256 : 96;
  c.height = horizontal ? 96 : 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f2ebdc';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.fillStyle = 'rgba(68, 56, 38, 0.14)';
  if (horizontal) {
    for (let y = 4; y < c.height; y += 7) {
      ctx.fillRect(0, y, c.width, 2);
    }
  } else {
    for (let x = 4; x < c.width; x += 7) {
      ctx.fillRect(x, 0, 2, c.height);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function KpiBookShelf3D({
  items = [],
  editionPrefix = 'PWK',
  opened = false,
  replayKey = 0,
}) {
  const mountRef = useRef(null);
  const openedRef = useRef(opened);
  const wakeRef = useRef(() => {});

  useEffect(() => {
    openedRef.current = opened;
    wakeRef.current();
  }, [opened]);

  // Serialize live values so textures rebuild cleanly when filters update KPI counts
  const dataSignature = items
    .map((it) => `${it.id}:${it.value}:${it.percent || ''}:${it.label}`)
    .join('|');

  useEffect(() => {
    const container = mountRef.current;
    if (!container || items.length === 0) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'default',
      });
    } catch {
      return undefined;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const width = container.clientWidth || 1080;
    const height = container.clientHeight || 320;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Telephoto studio camera (26deg FOV) matching [the corner] studio product feel
    const camera = new THREE.PerspectiveCamera(26, width / height, 0.1, 60);
    camera.position.set(0, 0.65, 11.8);
    camera.lookAt(0, 0.04, 0);

    // 3-Point Museum Studio Lighting (cerah & lembut agar halaman kertas krim tetap terang jernih)
    const hemi = new THREE.HemisphereLight(0xffffff, 0xe2e8f0, 1.55);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffdf8, 1.28);
    keyLight.position.set(2.2, 9.6, 11.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 28;
    keyLight.shadow.camera.left = -9.5;
    keyLight.shadow.camera.right = 9.5;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0006;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe0ecff, 0.52);
    rimLight.position.set(-5.5, 4.2, 5.5);
    scene.add(rimLight);

    // Studio floor catching real soft shadows
    const floorGeo = new THREE.PlaneGeometry(28, 14);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.15 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.14;
    floor.receiveShadow = true;
    scene.add(floor);

    const disposables = [floorGeo, floorMat];
    const edgeVertTex = makePageEdgesTexture(false);
    const edgeHorizTex = makePageEdgesTexture(true);
    disposables.push(edgeVertTex, edgeHorizTex);

    const pageEdgeVertMat = new THREE.MeshStandardMaterial({
      map: edgeVertTex,
      roughness: 0.88,
      metalness: 0.0,
    });
    const pageEdgeHorizMat = new THREE.MeshStandardMaterial({
      map: edgeHorizTex,
      roughness: 0.88,
      metalness: 0.0,
    });
    disposables.push(pageEdgeVertMat, pageEdgeHorizMat);

    // Build 4 TRUE 3D Volumetric Hardcover Books in ONE compact horizontal row (nol saling tumpuk!)
    const bookW = 1.62;
    const bookD = 0.28;
    const boardThick = 0.036;
    const heights = [2.16, 2.24, 2.18, 2.13];
    const count = items.length;
    const openSpreadX = count === 4 ? [-4.72, -1.32, 2.08, 5.48] : [-3.2, 0.2, 3.6];
    const closedClusterX = count === 4 ? [-0.54, -0.18, 0.18, 0.54] : [-0.36, 0, 0.36];

    const books = [];
    const hitTargets = [];

    items.forEach((item, idx) => {
      const pal = PALETTES[item.tone] || PALETTES.blue;
      const folioNum = String(idx + 1).padStart(2, '0');
      const editionCode = `${editionPrefix}·${folioNum}`;
      const bookH = heights[idx % heights.length];

      const spineTex = makeSpineTexture(item, pal, editionCode);
      const coverTex = makeCoverTexture(item, pal, editionCode);
      const insideTex = makeInsideCoverTexture(item, pal, editionCode);
      const paperTex = makePaperPageTexture(item, pal, editionCode, folioNum);
      disposables.push(spineTex, coverTex, insideTex, paperTex);

      const solidCoverMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(pal.coverBot),
        roughness: 0.52,
        metalness: 0.04,
      });
      const spineFaceMat = new THREE.MeshStandardMaterial({
        map: spineTex,
        roughness: 0.45,
        metalness: 0.04,
      });
      const coverFrontMat = new THREE.MeshStandardMaterial({
        map: coverTex,
        roughness: 0.42,
        metalness: 0.04,
      });
      const coverInsideMat = new THREE.MeshStandardMaterial({
        map: insideTex,
        roughness: 0.65,
        metalness: 0.02,
      });
      const paperFrontMat = new THREE.MeshStandardMaterial({
        map: paperTex,
        roughness: 0.85,
        metalness: 0.0,
      });
      disposables.push(
        solidCoverMat,
        spineFaceMat,
        coverFrontMat,
        coverInsideMat,
        paperFrontMat
      );

      const root = new THREE.Group();
      const yBase = -1.14 + bookH / 2;
      root.position.set(closedClusterX[idx] ?? 0, yBase, 0);
      root.rotation.y = Math.PI / 2 - 0.14; // Standing spine-forward like [the corner] video!

      // 1. Back Hardcover Board
      const backGeo = new THREE.BoxGeometry(bookW, bookH, boardThick);
      const backMesh = new THREE.Mesh(backGeo, solidCoverMat);
      backMesh.position.set(0, 0, -bookD / 2 + boardThick / 2);
      backMesh.castShadow = true;
      backMesh.receiveShadow = true;
      root.add(backMesh);
      disposables.push(backGeo);

      // 2. Left 3D Spine Board
      const spineGeo = new THREE.BoxGeometry(boardThick + 0.012, bookH, bookD);
      const spineMaterials = [
        solidCoverMat,
        spineFaceMat, // -X outer spine visible when closed!
        solidCoverMat,
        solidCoverMat,
        solidCoverMat,
        solidCoverMat,
      ];
      const spineMesh = new THREE.Mesh(spineGeo, spineMaterials);
      spineMesh.position.set(-bookW / 2 + boardThick / 2, 0, 0);
      spineMesh.castShadow = true;
      spineMesh.receiveShadow = true;
      root.add(spineMesh);
      disposables.push(spineGeo);

      // 3. Thick Cream Paper Page Block (Revealed automatically when cover opens!)
      const paperW = bookW - boardThick - 0.03;
      const paperH = bookH - 0.07;
      const paperD = bookD - boardThick * 2 - 0.01;
      const paperGeo = new THREE.BoxGeometry(paperW, paperH, paperD);
      const paperMaterials = [
        pageEdgeVertMat, // +X right page stack
        pageEdgeVertMat, // -X spine side
        pageEdgeHorizMat, // +Y top page stack
        pageEdgeHorizMat, // -Y bottom page stack
        paperFrontMat, // +Z printed cream KPI page!
        pageEdgeVertMat, // -Z back
      ];
      const paperMesh = new THREE.Mesh(paperGeo, paperMaterials);
      paperMesh.position.set(boardThick / 2 - 0.01, 0, -0.004);
      paperMesh.castShadow = true;
      paperMesh.receiveShadow = false;
      paperMesh.userData.bookIdx = idx;
      root.add(paperMesh);
      hitTargets.push(paperMesh);
      disposables.push(paperGeo);

      // 4. Hinged 3D Front Hardcover Flap (pivots cleanly around left spine!)
      const coverPivot = new THREE.Group();
      coverPivot.position.set(-bookW / 2 + boardThick / 2, 0, bookD / 2 - boardThick / 2);

      const frontGeo = new THREE.BoxGeometry(bookW, bookH, boardThick);
      const frontMaterials = [
        solidCoverMat,
        solidCoverMat,
        solidCoverMat,
        solidCoverMat,
        coverFrontMat, // +Z outer hardcover
        coverInsideMat, // -Z inner colored endpaper!
      ];
      const frontMesh = new THREE.Mesh(frontGeo, frontMaterials);
      frontMesh.position.set(bookW / 2 - boardThick / 2, 0, 0);
      frontMesh.castShadow = true;
      frontMesh.receiveShadow = true;
      frontMesh.userData.bookIdx = idx;
      coverPivot.add(frontMesh);
      hitTargets.push(frontMesh);
      disposables.push(frontGeo);

      root.add(coverPivot);
      scene.add(root);

      books.push({
        idx,
        root,
        coverPivot,
        yBase,
        closedX: closedClusterX[idx] ?? 0,
        openX: openSpreadX[idx] ?? 0,
        // Current interpolated state
        curX: closedClusterX[idx] ?? 0,
        curY: yBase,
        curZ: 0,
        curRotY: Math.PI / 2 - 0.14,
        curRotX: 0,
        curCoverAngle: 0,
        manualClosed: false,
      });
    });

    // Raycaster for hover parallax & click-to-toggle cover
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-9, -9);
    let hoveredIdx = -1;
    let openStartTime = openedRef.current ? performance.now() : 0;
    let prevOpened = openedRef.current;

    const updateCameraFit = () => {
      const w = container.clientWidth || 1080;
      const h = container.clientHeight || 320;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Fit semua 4 buku terbuka penuh dalam 1 baris horisontal tanpa terpotong & tanpa saling tumpuk
      const minHorizontalSpan = 14.4;
      const vFovRad = (camera.fov * Math.PI) / 180;
      const neededZForWidth = minHorizontalSpan / (2 * Math.tan(vFovRad / 2) * Math.max(camera.aspect, 1.5));
      camera.position.z = Math.max(10.8, Math.min(18.5, neededZForWidth));
      camera.updateProjectionMatrix();
    };
    updateCameraFit();

    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now) => {
      rafId = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      if (openedRef.current && !prevOpened) {
        prevOpened = true;
        openStartTime = now;
      } else if (!openedRef.current && prevOpened) {
        prevOpened = false;
        openStartTime = 0;
      }

      const elapsedOpen = openedRef.current ? (now - openStartTime) / 1000 : 0;
      const lerpFast = 1 - Math.exp(-7.5 * dt);
      const lerpCover = 1 - Math.exp(-6.2 * dt);
      let stillMoving = false;

      for (let i = 0; i < books.length; i++) {
        const b = books[i];
        const isHovered = hoveredIdx === i;

        // Phase 1: Slide apart from center (left books go left, right books go right) & turn forward
        const slideReady = openedRef.current && elapsedOpen >= i * 0.055;
        // Phase 2: Swing front hardcover open automatically revealing the cream paper inside!
        const coverReady =
          openedRef.current && !b.manualClosed && elapsedOpen >= 0.42 + i * 0.085;

        const targetX = slideReady ? b.openX : b.closedX;
        const targetY = b.yBase + (isHovered ? 0.08 : 0);
        const targetZ = isHovered ? 0.45 : 0;
        const targetRotY = slideReady ? (isHovered ? -0.02 : -0.08) : Math.PI / 2 - 0.14;
        const targetRotX = isHovered ? -0.04 : 0.02;
        // -146deg membuka sampul lebar 3D secara natural dengan jarak lega antar buku (nol tumpang tindih!)
        const targetCoverAngle = coverReady ? (isHovered ? -2.62 : -2.52) : 0;

        b.curX += (targetX - b.curX) * lerpFast;
        b.curY += (targetY - b.curY) * lerpFast;
        b.curZ += (targetZ - b.curZ) * lerpFast;
        b.curRotY += (targetRotY - b.curRotY) * lerpFast;
        b.curRotX += (targetRotX - b.curRotX) * lerpFast;
        b.curCoverAngle += (targetCoverAngle - b.curCoverAngle) * lerpCover;

        if (
          Math.abs(targetX - b.curX) > 0.002 ||
          Math.abs(targetY - b.curY) > 0.002 ||
          Math.abs(targetZ - b.curZ) > 0.002 ||
          Math.abs(targetRotY - b.curRotY) > 0.002 ||
          Math.abs(targetRotX - b.curRotX) > 0.002 ||
          Math.abs(targetCoverAngle - b.curCoverAngle) > 0.003 ||
          (openedRef.current && elapsedOpen < 1.35)
        ) {
          stillMoving = true;
        }

        b.root.position.set(b.curX, b.curY, b.curZ);
        b.root.rotation.set(b.curRotX, b.curRotY, 0);
        b.coverPivot.rotation.y = b.curCoverAngle;
      }

      renderer.render(scene, camera);

      if (stillMoving) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const wake = () => {
      if (!rafId) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };
    wakeRef.current = wake;
    wake();

    const onPointerMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitTargets, false);
      const nextIdx = hits.length > 0 ? hits[0].object.userData.bookIdx : -1;
      if (nextIdx !== hoveredIdx) {
        hoveredIdx = nextIdx;
        renderer.domElement.style.cursor = hoveredIdx >= 0 ? 'pointer' : 'default';
        wake();
      }
    };

    const onPointerLeave = () => {
      if (hoveredIdx !== -1) {
        hoveredIdx = -1;
        renderer.domElement.style.cursor = 'default';
        wake();
      }
    };

    const onClick = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitTargets, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.bookIdx;
        if (books[idx]) {
          books[idx].manualClosed = !books[idx].manualClosed;
          wake();
        }
      }
    };

    const onResize = () => {
      updateCameraFit();
      wake();
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointermove', onPointerMove, { passive: true });
    dom.addEventListener('pointerleave', onPointerLeave, { passive: true });
    dom.addEventListener('click', onClick);
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerleave', onPointerLeave);
      dom.removeEventListener('click', onClick);
      window.removeEventListener('resize', onResize);
      disposables.forEach((d) => d?.dispose?.());
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, [dataSignature, editionPrefix, replayKey]);

  return <div ref={mountRef} className="kpi-bookshelf-canvas-host" />;
}
