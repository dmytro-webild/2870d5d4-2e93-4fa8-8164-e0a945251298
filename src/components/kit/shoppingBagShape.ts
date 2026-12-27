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

  // 4. Glowing inner resell parcel (floats gently inside the glass bag and rises on hover/tap!)
  const parcelGroup = new THREE.Group();
  const parcelGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.76, 0.76, 0.08), {
    depth: 0.30,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 3,
    curveSegments: 12,
  });
  parcelGeo.center();
  const parcelBox = new THREE.Mesh(parcelGeo, core);
  parcelBox.position.set(0, -0.18, 0);
  parcelBox.rotation.set(0.04, 0.14, -0.05);
  parcelGroup.add(parcelBox);

  // Secondary smaller glowing cube peeking closer to the top opening
  const miniGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.42, 0.34, 0.05), {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 3,
    curveSegments: 10,
  });
  miniGeo.center();
  const miniBox = new THREE.Mesh(miniGeo, core);
  miniBox.position.set(0.10, 0.36, -0.02);
  miniBox.rotation.set(-0.08, -0.24, 0.14);
  parcelGroup.add(miniBox);

  const parcelPart = fly(parcelGroup);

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

      // Glowing inner parcel rises gracefully out of the bag on hover/tap
      const idleBob = Math.sin(t * 1.3) * 0.045;
      parcelBox.position.y = -0.18 + idleBob + b * 0.56;
      parcelBox.rotation.y = 0.14 + Math.sin(t * 0.6) * 0.10 + b * 0.35;
      miniBox.position.y = 0.36 + Math.sin(t * 1.7 + 0.8) * 0.055 + b * 0.72;
      miniBox.rotation.y = -0.24 + t * 0.45 * (0.2 + b);
      miniBox.rotation.z = 0.14 + Math.sin(t * 1.2) * 0.06 - b * 0.18;
    },
  };
};

export const SHOPPING_BAG_SHAPE: FacetShapeDef = {
  id: "shopping-bag",
  label: "Shopping Bag",
  alt: "A glass shopping bag with a glowing package inside, representing local reselling. Hover or tap to open it.",
  industries: ["reselling", "ecommerce", "retail", "shopping"],
  build: buildShoppingBag,
};
