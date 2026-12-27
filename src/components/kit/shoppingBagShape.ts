import * as THREE from "three";
import { FACET_SIZE, type FacetBuilt, type FacetShapeDef } from "@/components/kit/facetShapes";

const fly = (child: THREE.Object3D) => {
  const g = new THREE.Group();
  g.add(child);
  return g;
};

const normalise = (inner: THREE.Group) => {
  const box = new THREE.Box3().setFromObject(inner);
  inner.position.sub(box.getCenter(new THREE.Vector3()));
  let r = 0;
  const v = new THREE.Vector3();
  inner.updateMatrixWorld(true);
  inner.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const pos = mesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      r = Math.max(r, v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).length());
    }
  });
  const outer = new THREE.Group();
  outer.add(inner);
  outer.scale.setScalar(FACET_SIZE / 2 / (r || 1));
  return outer;
};

// Bag dimensions before normalisation
const BAG_H = 1.72;
const HALF_H = BAG_H / 2;
const BOTTOM_HW = 0.84;
const TOP_HW = 0.72;
const BOTTOM_HD = 0.39;
const TOP_HD = 0.30;
const CORNER_R = 0.12;
const WALL = 0.085;
const GUSSET_DEPTH = 0.105;
const COLLAR_H = 0.20;
const COLLAR_PROTRUDE = 0.028;

// Smooth rounded rectangle with subtle V-shaped gusset fold creases on +/- X sides.
// Ordered counter-clockwise when viewed from +Y.
const sampleBagPerimeter = (
  hw: number,
  hd: number,
  cornerR: number,
  gusset: number,
  segments: number,
): [number, number][] => {
  const r = Math.min(cornerR, hw * 0.45, hd * 0.45);
  const pts: [number, number][] = [];
  const ix = Math.max(0.01, hw - r);
  const iz = Math.max(0.01, hd - r);

  // Sample exact rounded rectangle using arc-length-like uniform corner/edge stepping
  const straightX = 2 * ix;
  const straightZ = 2 * iz;
  const arcLen = 0.5 * Math.PI * r;
  const totalLen = 2 * straightX + 2 * straightZ + 4 * arcLen;

  const evalEdge = (s: number): [number, number] => {
    let d = ((s % totalLen) + totalLen) % totalLen;

    // 1. Right side (+X), going +Z -> -Z
    if (d < straightZ) {
      const z = iz - d;
      return [hw, z];
    }
    d -= straightZ;

    // 2. Top-right corner (+X, -Z)
    if (d < arcLen) {
      const a = d / r;
      return [ix + r * Math.cos(a), -iz - r * Math.sin(a)];
    }
    d -= arcLen;

    // 3. Back side (-Z), going +X -> -X
    if (d < straightX) {
      const x = ix - d;
      return [x, -hd];
    }
    d -= straightX;

    // 4. Top-left corner (-X, -Z)
    if (d < arcLen) {
      const a = Math.PI / 2 + d / r;
      return [ix * -1 + r * Math.cos(a), -iz - r * Math.sin(a)];
    }
    d -= arcLen;

    // 5. Left side (-X), going -Z -> +Z
    if (d < straightZ) {
      const z = -iz + d;
      return [-hw, z];
    }
    d -= straightZ;

    // 6. Bottom-left corner (-X, +Z)
    if (d < arcLen) {
      const a = Math.PI + d / r;
      return [-ix + r * Math.cos(a), iz - r * Math.sin(a)];
    }
    d -= arcLen;

    // 7. Front side (+Z), going -X -> +X
    if (d < straightX) {
      const x = -ix + d;
      return [x, hd];
    }
    d -= straightX;

    // 8. Bottom-right corner (+X, +Z)
    const a = (3 * Math.PI) / 2 + d / r;
    return [ix + r * Math.cos(a), iz - r * Math.sin(a)];
  };

  for (let i = 0; i < segments; i++) {
    const [x, z] = evalEdge((i / segments) * totalLen);
    // Subtle gusset pleat fold along the center of the left and right edges
    let gx = x;
    if (gusset > 0 && Math.abs(x) > hw * 0.72) {
      const sideFactor = Math.min(1, (Math.abs(x) - hw * 0.72) / (hw * 0.28));
      const zRatio = Math.min(1, Math.abs(z) / Math.max(0.01, hd * 0.85));
      const crease = Math.pow(Math.max(0, 1 - zRatio), 1.6);
      gx -= Math.sign(x) * gusset * crease * sideFactor;
    }
    pts.push([gx, z]);
  }
  return pts;
};

type RingStation = {
  y: number;
  hw: number;
  hd: number;
  r: number;
  gusset: number;
};

// Build a closed lofted mesh from an ordered list of Y-level rings.
// Uses explicit outward normal verification per ring quad.
const buildClosedLoft = (stations: RingStation[], segs: number): THREE.BufferGeometry => {
  const rings = stations.map((st) => ({
    y: st.y,
    pts: sampleBagPerimeter(st.hw, st.hd, st.r, st.gusset, segs),
  }));

  const positions: number[] = [];
  const indices: number[] = [];

  for (const ring of rings) {
    for (let j = 0; j < segs; j++) {
      const [x, z] = ring.pts[j];
      positions.push(x, ring.y, z);
    }
  }

  for (let i = 0; i < rings.length - 1; i++) {
    const r0 = i * segs;
    const r1 = (i + 1) * segs;
    for (let j = 0; j < segs; j++) {
      const jNext = (j + 1) % segs;
      const a = r0 + j;
      const b = r0 + jNext;
      const c = r1 + jNext;
      const d = r1 + j;
      // Stations follow the outer wall upward, over the rim, and down the inner wall.
      // Because perimeter is CCW from +Y, quad (a, b, c, d) faces outward along the outer wall
      // and inward into the cavity along the descending inner wall.
      indices.push(a, b, c, a, c, d);
    }
  }

  // Cap outer bottom center (facing -Y)
  const bottomCenterIdx = positions.length / 3;
  positions.push(0, rings[0].y, 0);
  for (let j = 0; j < segs; j++) {
    const jNext = (j + 1) % segs;
    indices.push(bottomCenterIdx, jNext, j);
  }

  // Cap inner cavity floor center (facing +Y)
  const lastRingOffset = (rings.length - 1) * segs;
  const innerFloorCenterIdx = positions.length / 3;
  positions.push(0, rings[rings.length - 1].y, 0);
  for (let j = 0; j < segs; j++) {
    const jNext = (j + 1) % segs;
    indices.push(innerFloorCenterIdx, lastRingOffset + j, lastRingOffset + jNext);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const widthAt = (y: number) => lerp(BOTTOM_HW, TOP_HW, (y + HALF_H) / BAG_H);
const depthAt = (y: number) => lerp(BOTTOM_HD, TOP_HD, (y + HALF_H) / BAG_H);

// Build a clean thick folded collar ring around the top rim of the bag
const buildCollarGeo = (segs: number): THREE.BufferGeometry => {
  const yTop = HALF_H + 0.01;
  const yBot = HALF_H - COLLAR_H;
  const pad = COLLAR_PROTRUDE;
  const stations: RingStation[] = [
    // Inner bottom tuck (slightly inside outer wall)
    { y: yBot, hw: widthAt(yBot) - 0.015, hd: depthAt(yBot) - 0.015, r: CORNER_R, gusset: GUSSET_DEPTH * 0.5 },
    // Outer bottom bevel
    { y: yBot + 0.018, hw: widthAt(yBot) + pad, hd: depthAt(yBot) + pad, r: CORNER_R + 0.01, gusset: GUSSET_DEPTH * 0.35 },
    // Outer wall up to top bevel
    { y: yTop - 0.024, hw: widthAt(yTop) + pad, hd: depthAt(yTop) + pad, r: CORNER_R + 0.01, gusset: GUSSET_DEPTH * 0.25 },
    // Outer top lip curve
    { y: yTop, hw: widthAt(yTop) + pad * 0.4, hd: depthAt(yTop) + pad * 0.4, r: CORNER_R, gusset: GUSSET_DEPTH * 0.25 },
    // Inner top lip curve
    { y: yTop, hw: widthAt(yTop) - WALL + 0.01, hd: depthAt(yTop) - WALL + 0.01, r: CORNER_R * 0.65, gusset: GUSSET_DEPTH * 0.2 },
    // Inner drop down
    { y: yBot + 0.04, hw: widthAt(yBot) - WALL + 0.01, hd: depthAt(yBot) - WALL + 0.01, r: CORNER_R * 0.65, gusset: GUSSET_DEPTH * 0.25 },
    // Close back cleanly under the fold
    { y: yBot, hw: widthAt(yBot) - 0.015, hd: depthAt(yBot) - 0.015, r: CORNER_R, gusset: GUSSET_DEPTH * 0.5 },
  ];

  const rings = stations.map((st) => ({
    y: st.y,
    pts: sampleBagPerimeter(st.hw, st.hd, st.r, st.gusset, segs),
  }));

  const positions: number[] = [];
  const indices: number[] = [];
  for (const ring of rings) {
    for (let j = 0; j < segs; j++) {
      const [x, z] = ring.pts[j];
      positions.push(x, ring.y, z);
    }
  }
  for (let i = 0; i < rings.length - 1; i++) {
    const r0 = i * segs;
    const r1 = (i + 1) * segs;
    for (let j = 0; j < segs; j++) {
      const jNext = (j + 1) % segs;
      indices.push(r0 + j, r0 + jNext, r1 + jNext, r0 + j, r1 + jNext, r1 + j);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
};

const createRoundedRectShape = (w: number, h: number, r: number) => {
  const hw = w / 2;
  const hh = h / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
};

const createHangTagShape = (w: number, h: number, shoulder: number, r: number) => {
  const hw = w / 2;
  const hh = h / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - shoulder);
  s.lineTo(hw - shoulder, hh);
  s.lineTo(-hw + shoulder, hh);
  s.lineTo(-hw, hh - shoulder);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  // Punched eyelet hole near top center
  const hole = new THREE.Path();
  hole.absarc(0, hh - shoulder * 0.85, 0.032, 0, Math.PI * 2, true);
  s.holes.push(hole);
  return s;
};

const createBrandLogoTexture = (): THREE.CanvasTexture => {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const segments = [
      { text: "$", color: "#39ff14" },
      { text: "upplyYour", color: "#ffffff" },
      { text: "D", color: "#e70000" },
      { text: "emand", color: "#ffffff" },
    ];
    let fontSize = 112;
    const setFont = (size: number) => {
      ctx.font = `700 ${size}px "Geist", "Inter", "Helvetica Neue", Arial, sans-serif`;
    };
    setFont(fontSize);
    const fullText = segments.map((seg) => seg.text).join("");
    let totalW = ctx.measureText(fullText).width;
    const maxW = canvas.width * 0.92;
    if (totalW > maxW) {
      fontSize = Math.floor((fontSize * maxW) / totalW);
      setFont(fontSize);
      totalW = ctx.measureText(fullText).width;
    }

    ctx.textBaseline = "middle";
    ctx.textAlign = "left";

    const startX = (canvas.width - totalW) / 2;
    const centerY = canvas.height / 2 + 2;

    // Subtle dark backing shadow pass so text reads razor sharp over glass highlights
    let x = startX;
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.88)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 3;
    for (const seg of segments) {
      ctx.fillStyle = seg.color;
      ctx.fillText(seg.text, x, centerY);
      x += ctx.measureText(seg.text).width;
    }
    ctx.restore();

    // Crisp luminous top pass
    x = startX;
    for (const seg of segments) {
      ctx.fillStyle = seg.color;
      ctx.shadowColor = seg.color === "#39ff14" ? "rgba(57, 255, 20, 0.65)" : seg.color === "#e70000" ? "rgba(231, 0, 0, 0.55)" : "rgba(255, 255, 255, 0.25)";
      ctx.shadowBlur = seg.color === "#ffffff" ? 4 : 14;
      ctx.fillText(seg.text, x, centerY);
      x += ctx.measureText(seg.text).width;
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
};

const createDollarBillTexture = (): THREE.CanvasTexture => {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 280;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const W = canvas.width;
    const H = canvas.height;

    // Rich bank-note paper base
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#1c542e");
    bg.addColorStop(0.5, "#2d8347");
    bg.addColorStop(1, "#184727");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle paper grain striations
    ctx.fillStyle = "rgba(180, 255, 195, 0.05)";
    for (let y = 0; y < H; y += 6) {
      ctx.fillRect(0, y, W, 2);
    }

    // Crisp outer mint border
    ctx.strokeStyle = "#d9ffe0";
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, W - 24, H - 24);

    // Engraved dark inner frame
    ctx.strokeStyle = "#0e2d17";
    ctx.lineWidth = 5;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    // Fine inner mint filigree border
    ctx.strokeStyle = "#7cf296";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(32, 32, W - 64, H - 64);

    // Side wing engraved horizontal bands
    ctx.strokeStyle = "rgba(217, 255, 224, 0.35)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const y = 78 + i * 24;
      ctx.beginPath();
      ctx.moveTo(52, y);
      ctx.lineTo(192, y);
      ctx.moveTo(W - 192, y);
      ctx.lineTo(W - 52, y);
      ctx.stroke();
    }

    // Left and right circular treasury seals
    const drawSeal = (cx: number, cy: number, r: number, stroke: string) => {
      ctx.save();
      ctx.fillStyle = "rgba(14, 45, 23, 0.65)";
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = "rgba(217, 255, 224, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r - 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };
    drawSeal(148, H / 2, 34, "#6dff8c");
    drawSeal(W - 148, H / 2, 34, "#6dff8c");

    // Center oval portrait medallion with bold $ emblem
    ctx.save();
    ctx.fillStyle = "#10351c";
    ctx.beginPath();
    ctx.ellipse(W / 2, H / 2, 74, 92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d9ffe0";
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = "#39ff14";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(W / 2, H / 2, 62, 80, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#eaffed";
    ctx.font = `700 112px "Geist", "Inter", Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(57, 255, 20, 0.55)";
    ctx.shadowBlur = 12;
    ctx.fillText("$", W / 2, H / 2 + 5);
    ctx.restore();

    // Corner "100" medallions
    const corners: [number, number][] = [
      [74, 62],
      [W - 74, 62],
      [74, H - 62],
      [W - 74, H - 62],
    ];
    ctx.font = `700 34px "Geist", "Inter", Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const [cx, cy] of corners) {
      ctx.fillStyle = "#10351c";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 40, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#9effb0";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "#eaffed";
      ctx.fillText("100", cx, cy + 2);
    }

    // Top & bottom banner labels seated inside opaque engraved bands so border lines never cross the text
    const drawBanner = (label: string, topY: number, height: number) => {
      ctx.font = `700 13px "Inter", "Helvetica Neue", Arial, sans-serif`;
      const bandW = ctx.measureText(label).width + 32;
      const bandX = (W - bandW) / 2;
      ctx.fillStyle = "#10351c";
      ctx.fillRect(bandX, topY, bandW, height);
      ctx.strokeStyle = "#7cf296";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bandX, topY, bandW, height);
      ctx.fillStyle = "rgba(234, 255, 237, 0.92)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, W / 2, topY + height / 2 + 0.5);
    };
    drawBanner("RESERVE NOTE", 17, 18);
    drawBanner("ONE HUNDRED", H - 35, 18);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
};

const createBillEdgeTexture = (): THREE.CanvasTexture => {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    for (let y = 0; y < canvas.height; y++) {
      const stripe = y % 4;
      ctx.fillStyle = stripe === 0 ? "#dcf5de" : stripe === 1 ? "#8fbe94" : stripe === 2 ? "#4a7a52" : "#224a2b";
      ctx.fillRect(0, y, canvas.width, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
};

const buildCurvedBillGeo = (w: number, h: number, bend: number, twist: number): THREE.BufferGeometry => {
  const geo = new THREE.PlaneGeometry(w, h, 20, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (w * 0.5);
    const ny = y / (h * 0.5);
    const z = bend * Math.sin(nx * Math.PI * 0.85) + twist * nx * ny;
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return geo;
};

const buildShoppingBag = (glass: THREE.Material, core: THREE.Material): FacetBuilt => {
  const root = new THREE.Group();
  const SEGS = 80;

  // 1. Thick-walled tapered gusseted bag body (watertight glass shell)
  const gussetAt = (t: number) => GUSSET_DEPTH * (0.28 + 0.72 * Math.sin(Math.min(1, t) * Math.PI * 0.65));
  const bodyStations: RingStation[] = [
    // Bottom outer bevel
    { y: -HALF_H, hw: BOTTOM_HW - 0.06, hd: BOTTOM_HD - 0.06, r: CORNER_R * 0.8, gusset: 0 },
    { y: -HALF_H + 0.035, hw: BOTTOM_HW - 0.015, hd: BOTTOM_HD - 0.015, r: CORNER_R, gusset: gussetAt(0.02) },
    { y: -HALF_H + 0.09, hw: widthAt(-HALF_H + 0.09), hd: depthAt(-HALF_H + 0.09), r: CORNER_R, gusset: gussetAt(0.06) },
    // Mid walls so gusset crease curves organically
    { y: -0.35, hw: widthAt(-0.35), hd: depthAt(-0.35), r: CORNER_R, gusset: gussetAt(0.30) },
    { y: 0.15, hw: widthAt(0.15), hd: depthAt(0.15), r: CORNER_R, gusset: gussetAt(0.60) },
    { y: HALF_H - 0.22, hw: widthAt(HALF_H - 0.22), hd: depthAt(HALF_H - 0.22), r: CORNER_R, gusset: gussetAt(0.85) },
    // Outer top rim bevel
    { y: HALF_H - 0.03, hw: TOP_HW, hd: TOP_HD, r: CORNER_R, gusset: gussetAt(0.97) },
    { y: HALF_H, hw: TOP_HW - 0.02, hd: TOP_HD - 0.02, r: CORNER_R * 0.9, gusset: gussetAt(1) },
    // Inner top rim bevel
    { y: HALF_H, hw: TOP_HW - WALL + 0.015, hd: TOP_HD - WALL + 0.015, r: CORNER_R * 0.6, gusset: gussetAt(1) * 0.45 },
    { y: HALF_H - 0.035, hw: TOP_HW - WALL, hd: TOP_HD - WALL, r: CORNER_R * 0.55, gusset: gussetAt(0.97) * 0.45 },
    // Inner cavity walls going down
    { y: 0.0, hw: widthAt(0) - WALL, hd: depthAt(0) - WALL, r: CORNER_R * 0.55, gusset: gussetAt(0.5) * 0.35 },
    { y: -HALF_H + 0.18, hw: BOTTOM_HW - WALL, hd: BOTTOM_HD - WALL, r: CORNER_R * 0.55, gusset: 0 },
    // Inner floor bevel
    { y: -HALF_H + 0.14, hw: BOTTOM_HW - WALL - 0.04, hd: BOTTOM_HD - WALL - 0.04, r: CORNER_R * 0.4, gusset: 0 },
  ];

  const bodyMesh = new THREE.Mesh(buildClosedLoft(bodyStations, SEGS), glass);
  const bodyGroup = new THREE.Group();
  bodyGroup.add(bodyMesh);

  // Centered $upplyYourDemand brand mark mounted flush along the front and back tapered walls
  const logoTex = createBrandLogoTexture();
  const logoMat = new THREE.MeshBasicMaterial({
    map: logoTex,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: THREE.FrontSide,
  });
  const logoY = -0.10;
  const logoTilt = Math.atan2(TOP_HD - BOTTOM_HD, BAG_H);
  const logoGeo = new THREE.PlaneGeometry(1.26, 0.315);
  const logoOffsetZ = depthAt(logoY) + 0.018;

  for (const side of [1, -1] as const) {
    const mount = new THREE.Group();
    if (side === -1) mount.rotation.y = Math.PI;
    const logoMesh = new THREE.Mesh(logoGeo, logoMat);
    logoMesh.position.set(0, logoY, logoOffsetZ);
    logoMesh.rotation.x = logoTilt;
    logoMesh.renderOrder = 3;
    mount.add(logoMesh);
    bodyGroup.add(mount);
  }

  const bodyPart = fly(bodyGroup);

  // 2. Folded top collar cuff (catches crisp studio specular rim lights)
  const collarGroup = new THREE.Group();
  collarGroup.add(new THREE.Mesh(buildCollarGeo(SEGS), glass));

  // 3. Arched cord handles + glowing core grommet eyelets anchored on the collar
  const handleAnchorY = HALF_H - COLLAR_H * 0.55;
  const handleAnchorZ = depthAt(handleAnchorY) + COLLAR_PROTRUDE * 0.85;
  const handleSpanX = 0.29;
  const handleHeight = 0.64;

  const grommetGeo = new THREE.TorusGeometry(0.062, 0.018, 14, 28);
  for (const side of [1, -1] as const) {
    const zBase = side * handleAnchorZ;
    for (const xSign of [-1, 1] as const) {
      const grommet = new THREE.Mesh(grommetGeo, core);
      grommet.position.set(xSign * handleSpanX, handleAnchorY, zBase + side * 0.008);
      collarGroup.add(grommet);
    }
  }
  const collarPart = fly(collarGroup);

  const makeHandle = (side: 1 | -1) => {
    const group = new THREE.Group();
    const zBase = side * handleAnchorZ;
    const zLean = side * 0.045;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-handleSpanX, handleAnchorY - 0.01, zBase - side * 0.03),
      new THREE.Vector3(-handleSpanX, handleAnchorY + 0.16, zBase + zLean * 0.8),
      new THREE.Vector3(-handleSpanX * 0.72, HALF_H + handleHeight * 0.84, zBase + zLean),
      new THREE.Vector3(0, HALF_H + handleHeight, zBase + zLean * 1.1),
      new THREE.Vector3(handleSpanX * 0.72, HALF_H + handleHeight * 0.84, zBase + zLean),
      new THREE.Vector3(handleSpanX, handleAnchorY + 0.16, zBase + zLean * 0.8),
      new THREE.Vector3(handleSpanX, handleAnchorY - 0.01, zBase - side * 0.03),
    ]);
    const cord = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.042, 18, false), glass);
    group.add(cord);
    return group;
  };

  const frontHandleGroup = makeHandle(1);
  const backHandleGroup = makeHandle(-1);
  const frontHandlePart = fly(frontHandleGroup);
  const backHandlePart = fly(backHandleGroup);

  // 4. Banded stack of dollar bills + loose fanned bills rising out of the bag opening
  const cashGroup = new THREE.Group();
  const billTex = createDollarBillTexture();
  const billEdgeTex = createBillEdgeTexture();

  const billFaceMat = new THREE.MeshStandardMaterial({
    map: billTex,
    emissive: 0xffffff,
    emissiveMap: billTex,
    emissiveIntensity: 0.42,
    roughness: 0.58,
    metalness: 0.06,
  });
  const looseBillMat = new THREE.MeshStandardMaterial({
    map: billTex,
    emissive: 0xffffff,
    emissiveMap: billTex,
    emissiveIntensity: 0.48,
    roughness: 0.52,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const billEdgeMat = new THREE.MeshStandardMaterial({
    map: billEdgeTex,
    emissive: 0x3b8f4e,
    emissiveIntensity: 0.25,
    roughness: 0.78,
    metalness: 0.02,
  });

  // Main banded stack nestled inside the upper bag cavity
  const stackAssembly = new THREE.Group();
  const stackW = 0.86;
  const stackH = 0.40;
  const stackD = 0.16;
  const stackMesh = new THREE.Mesh(new THREE.BoxGeometry(stackW, stackH, stackD), [
    billEdgeMat,
    billEdgeMat,
    billEdgeMat,
    billEdgeMat,
    billFaceMat,
    billFaceMat,
  ]);
  stackAssembly.add(stackMesh);

  // Crisp glowing paper currency strap wrapped around the middle of the stack
  const strapMat = new THREE.MeshStandardMaterial({
    color: 0xeaffed,
    emissive: 0x39ff14,
    emissiveIntensity: 0.22,
    roughness: 0.45,
    metalness: 0.1,
  });
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.15, stackH + 0.014, stackD + 0.014), strapMat);
  stackAssembly.add(strap);

  const strapStripe = new THREE.Mesh(new THREE.BoxGeometry(0.032, stackH + 0.018, stackD + 0.018), core);
  stackAssembly.add(strapStripe);

  stackAssembly.position.set(0, 0.26, 0);
  stackAssembly.rotation.set(-0.08, 0.08, -0.05);
  cashGroup.add(stackAssembly);

  // Four curved loose dollar bills fanning gracefully out of the top rim
  type FanBill = {
    mesh: THREE.Mesh;
    baseY: number;
    baseX: number;
    baseZ: number;
    baseRX: number;
    baseRY: number;
    baseRZ: number;
    liftY: number;
    spreadX: number;
    spreadZ: number;
    tiltZ: number;
    phase: number;
  };

  const billGeoA = buildCurvedBillGeo(0.84, 0.37, 0.065, 0.025);
  const billGeoB = buildCurvedBillGeo(0.80, 0.35, -0.055, -0.022);

  const fanSpecs: Omit<FanBill, "mesh">[] = [
    { baseY: 0.64, baseX: -0.14, baseZ: 0.04, baseRX: -0.16, baseRY: 0.14, baseRZ: 0.32, liftY: 0.36, spreadX: -0.14, spreadZ: 0.06, tiltZ: 0.18, phase: 0.2 },
    { baseY: 0.72, baseX: 0.12, baseZ: -0.03, baseRX: 0.12, baseRY: -0.16, baseRZ: -0.28, liftY: 0.44, spreadX: 0.15, spreadZ: -0.05, tiltZ: -0.20, phase: 1.4 },
    { baseY: 0.80, baseX: -0.02, baseZ: 0.01, baseRX: -0.06, baseRY: 0.24, baseRZ: 0.10, liftY: 0.56, spreadX: -0.04, spreadZ: 0.08, tiltZ: 0.12, phase: 2.5 },
    { baseY: 0.90, baseX: 0.05, baseZ: -0.04, baseRX: 0.18, baseRY: -0.10, baseRZ: -0.14, liftY: 0.68, spreadX: 0.09, spreadZ: -0.07, tiltZ: -0.24, phase: 3.7 },
  ];

  const fanBills: FanBill[] = fanSpecs.map((spec, idx) => {
    const mesh = new THREE.Mesh(idx % 2 === 0 ? billGeoA : billGeoB, looseBillMat);
    mesh.position.set(spec.baseX, spec.baseY, spec.baseZ);
    mesh.rotation.set(spec.baseRX, spec.baseRY, spec.baseRZ);
    cashGroup.add(mesh);
    return { mesh, ...spec };
  });

  // Second smaller crisp bill stack resting slightly deeper so the lower bag reads full
  const lowerStack = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.34, 0.14), [
    billEdgeMat,
    billEdgeMat,
    billEdgeMat,
    billEdgeMat,
    billFaceMat,
    billFaceMat,
  ]);
  lowerStack.position.set(0.03, -0.32, -0.03);
  lowerStack.rotation.set(0.06, -0.14, 0.09);
  cashGroup.add(lowerStack);

  const parcelPart = fly(cashGroup);

  // 5. Retail hang-tag dangling from the front-right handle anchor
  const tagPivot = new THREE.Group();
  tagPivot.position.set(handleSpanX + 0.02, handleAnchorY - 0.01, handleAnchorZ + 0.035);

  // Thin loop cord from grommet down to the tag's punched hole
  const stringCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, -0.10, 0.04),
    new THREE.Vector3(0.15, -0.24, 0.07),
    new THREE.Vector3(0.18, -0.34, 0.085),
  ]);
  tagPivot.add(new THREE.Mesh(new THREE.TubeGeometry(stringCurve, 20, 0.011, 10, false), glass));

  // Bevelled clipped-corner glass retail tag shifted so its punched hole sits at local origin
  const tagGeo = new THREE.ExtrudeGeometry(createHangTagShape(0.28, 0.44, 0.075, 0.03), {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 10,
  });
  tagGeo.translate(0, -0.156, -0.014);
  const tagBody = new THREE.Group();
  tagBody.position.set(0.18, -0.34, 0.085);
  tagBody.rotation.set(0.06, -0.18, 0.18);
  tagBody.add(new THREE.Mesh(tagGeo, glass));

  // Glowing eyelet ring seated right inside the punched hole
  const tagEye = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.011, 12, 24), core);
  tagBody.add(tagEye);

  // Minimal glowing price-mark bars on both faces so it reads from any angle
  const tagBarGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.14, 0.034, 0.014), {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  tagBarGeo.center();
  for (const zSide of [1, -1] as const) {
    const tagBar = new THREE.Mesh(tagBarGeo, core);
    tagBar.position.set(0, -0.22, zSide * 0.024);
    tagBody.add(tagBar);
  }

  tagPivot.add(tagBody);
  const tagPart = fly(tagPivot);

  const parts = [bodyPart, collarPart, frontHandlePart, backHandlePart, parcelPart, tagPart];
  root.add(...parts);

  // Slight elegant three-quarter stance so the depth and gussets read immediately
  root.rotation.set(-0.04, 0.18, 0);

  const object = normalise(root);

  return {
    object,
    parts,
    tick: (t, b) => {
      // Gentle living sway on the hanging retail tag
      tagPivot.rotation.z = Math.sin(t * 1.4) * 0.075 - b * 0.18;
      tagPivot.rotation.x = Math.cos(t * 1.1) * 0.04 + b * 0.12;

      // Handles subtly part and lift on hover/tap
      frontHandleGroup.position.y = b * 0.09;
      frontHandleGroup.rotation.x = b * 0.12;
      backHandleGroup.position.y = b * 0.09;
      backHandleGroup.rotation.x = -b * 0.12;

      // Folded collar lifts slightly to match
      collarGroup.position.y = b * 0.06;

      // Main banded stack lifts cleanly upward out of the glass bag on hover/tap
      stackAssembly.position.y = 0.26 + Math.sin(t * 1.3) * 0.032 + b * 0.36;
      stackAssembly.rotation.y = 0.08 + Math.sin(t * 0.65) * 0.08 + b * 0.18;
      stackAssembly.rotation.z = -0.05 + Math.cos(t * 0.9) * 0.03;

      lowerStack.position.y = -0.32 + Math.sin(t * 1.1 + 0.6) * 0.022 + b * 0.22;

      // Loose curved dollar bills gently bob at rest, then burst and fan wider on hover/tap
      for (const bill of fanBills) {
        const flutter = Math.sin(t * 1.65 + bill.phase) * (0.035 + b * 0.045);
        bill.mesh.position.x = bill.baseX + bill.spreadX * b + Math.cos(t * 1.1 + bill.phase) * 0.015 * b;
        bill.mesh.position.y = bill.baseY + bill.liftY * b + flutter;
        bill.mesh.position.z = bill.baseZ + bill.spreadZ * b;
        bill.mesh.rotation.x = bill.baseRX + Math.sin(t * 1.35 + bill.phase) * 0.06;
        bill.mesh.rotation.y = bill.baseRY + Math.cos(t * 1.05 + bill.phase) * (0.05 + b * 0.18);
        bill.mesh.rotation.z = bill.baseRZ + bill.tiltZ * b + Math.sin(t * 1.2 + bill.phase) * 0.04;
      }
    },
  };
};

export const SHOPPING_BAG_SHAPE: FacetShapeDef = {
  id: "shopping-bag",
  label: "Shopping Bag",
  alt: "A glass shopping bag with $upplyYourDemand across the center and a stack of dollar bills fanning out of the top. Hover or tap to lift the cash higher.",
  industries: ["reselling", "ecommerce", "retail", "shopping"],
  build: buildShoppingBag,
};
