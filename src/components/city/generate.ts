import * as THREE from "three";

// Procedural LiDAR city: varied buildings along a winding street, cross-street
// traffic, and one point-sculpture per flagship project. Deterministic (seeded),
// so the city is identical on every visit.

export const DISTRICT_T = [0.12, 0.27, 0.42, 0.57, 0.72, 0.87];

/** aDistrict values that aren't a district index */
export const KIND = { plain: -1, beacon: -2 } as const;

const STREET = [
  [0, 0, 40],
  [0, 0, -60],
  [45, 0, -140],
  [45, 0, -230],
  [-25, 0, -310],
  [-25, 0, -400],
  [35, 0, -480],
  [35, 0, -580],
  [0, 0, -650],
].map(([x, y, z]) => new THREE.Vector3(x, y, z));

export function makeStreet() {
  return new THREE.CatmullRomCurve3(STREET, false, "catmullrom", 0.4);
}

function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export type CityData = {
  positions: Float32Array;
  rand: Float32Array;
  district: Float32Array;
  /** x = upward flow speed (0 = static), y = loop height */
  flow: Float32Array;
  traffic: {
    start: Float32Array;
    dir: Float32Array;
    /** x = lane length, y = speed, z = phase offset, w = position in the light streak 0..1 */
    params: Float32Array;
  };
  landmarks: { position: THREE.Vector3; height: number }[];
};

class PointSink {
  pos: number[] = [];
  rnd: number[] = [];
  dist: number[] = [];
  flow: number[] = [];
  constructor(private r: () => number) {}
  add(x: number, y: number, z: number, district: number = KIND.plain, flowSpeed = 0, flowH = 0) {
    this.pos.push(x, y, z);
    this.rnd.push(this.r());
    this.dist.push(district);
    this.flow.push(flowSpeed, flowH);
  }
}

type Xf = (x: number, y: number, z: number) => [number, number, number];

/** local → world for a sculpture: rotate about Y by `angle`, then translate */
function placer(origin: THREE.Vector3, angle: number): Xf {
  const c = Math.cos(angle), s = Math.sin(angle);
  return (x, y, z) => [origin.x + x * c - z * s, y, origin.z + x * s + z * c];
}

function boxPoints(
  sink: PointSink,
  r: () => number,
  x: number, z: number, w: number, d: number, y0: number, h: number,
  district: number, dense: boolean,
) {
  const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y0 + h;
  const edge = dense ? 0.45 : 0.9;
  for (let y = y0; y <= y1; y += edge) {
    sink.add(x0, y, z0, district); sink.add(x1, y, z0, district);
    sink.add(x0, y, z1, district); sink.add(x1, y, z1, district);
  }
  for (let xx = x0; xx <= x1; xx += edge) { sink.add(xx, y1, z0, district); sink.add(xx, y1, z1, district); }
  for (let zz = z0; zz <= z1; zz += edge) { sink.add(x0, y1, zz, district); sink.add(x1, y1, zz, district); }
  // floor bands every 4m read as scan lines / windows
  for (let y = y0 + 4; y < y1; y += 4) {
    for (let xx = x0; xx <= x1; xx += 1.6) { sink.add(xx, y, z0, district); sink.add(xx, y, z1, district); }
    for (let zz = z0; zz <= z1; zz += 1.6) { sink.add(x0, y, zz, district); sink.add(x1, y, zz, district); }
  }
  const faceN = Math.floor((w + d) * h * (dense ? 0.5 : 0.1));
  for (let k = 0; k < faceN; k++) {
    const y = y0 + r() * h;
    const f = r();
    if (f < 0.25) sink.add(x0 + r() * w, y, z0, district);
    else if (f < 0.5) sink.add(x0 + r() * w, y, z1, district);
    else if (f < 0.75) sink.add(x0, y, z0 + r() * d, district);
    else sink.add(x1, y, z0 + r() * d, district);
  }
}

function line(sink: PointSink, xf: Xf, a: number[], b: number[], step: number, district: number) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const n = Math.max(1, Math.floor(len / step));
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    sink.add(...xf(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f), district);
  }
}

function ring(sink: PointSink, xf: Xf, cx: number, cy: number, cz: number, rad: number, step: number, district: number) {
  const n = Math.max(8, Math.floor((Math.PI * 2 * rad) / step));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    sink.add(...xf(cx + Math.cos(a) * rad, cy, cz + Math.sin(a) * rad), district);
  }
}

/* ---------------- district sculptures (local space: +x points at the street) ---------------- */

// 0 · SecondSense: a spatial-sound dome. Nested hemispheres = pan / distance / identity channels.
function sculptSecondSense(sink: PointSink, xf: Xf, d: number) {
  [6, 10, 14].forEach((R, k) => {
    for (let lat = 0; lat <= 80; lat += 10) {
      const a = (lat * Math.PI) / 180;
      ring(sink, xf, 0, Math.sin(a) * R, 0, Math.cos(a) * R, 0.55 + k * 0.15, d);
    }
    for (let m = 0; m < 16; m++) {
      const az = (m / 16) * Math.PI * 2;
      for (let lat = 0; lat <= 90; lat += 3) {
        const a = (lat * Math.PI) / 180;
        sink.add(...xf(Math.cos(az) * Math.cos(a) * R, Math.sin(a) * R, Math.sin(az) * Math.cos(a) * R), d);
      }
    }
  });
  // emitter column + ground ripples
  line(sink, xf, [0, 0, 0], [0, 22, 0], 0.3, d);
  for (let r = 17; r <= 33; r += 4) ring(sink, xf, 0, 0.05, 0, r, 0.9, d);
}

// 1 · DRISHTI: terrain whose grid resolution follows beam geometry. Fine near the vehicle,
// coarse far away, with a negative obstacle (a pit) the mapper has to catch.
function sculptDrishti(sink: PointSink, xf: Xf, d: number) {
  const height = (x: number, z: number) => {
    let h = Math.sin(x * 0.18) * 1.6 + Math.cos(z * 0.21) * 1.4 + Math.sin((x + z) * 0.09) * 2.2;
    const pit = Math.hypot(x - 12, z + 9);
    if (pit < 4.5) h -= (4.5 - pit) * 1.3;
    return h + 3;
  };
  for (let r = 1.5; r < 34; ) {
    const cell = 0.35 + r * 0.075; // fine near → coarse far, like 5 cm → 40 cm
    const n = Math.floor((Math.PI * 2 * r) / cell);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      sink.add(...xf(x, height(x, z), z), d);
    }
    r += cell;
  }
  // vehicle + a few LiDAR beams fanning out
  const vh = height(0, 0);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const x = Math.cos(a) * 30, z = Math.sin(a) * 30;
    line(sink, xf, [0, vh + 2.2, 0], [x, height(x, z), z], 0.7, d);
  }
  for (let y = vh; y < vh + 2.2; y += 0.25) ring(sink, xf, 0, y, 0, 1.4, 0.3, d);
}

// 2 · ChronosFeed: exchange tower with market ticks streaming up its faces,
// and multicast rings broadcasting from the roof.
function sculptChronos(sink: PointSink, r: () => number, xf: Xf, d: number) {
  const H = 96;
  for (let y = 0; y <= H; y += 0.4) {
    for (const [x, z] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) sink.add(...xf(x, y, z), d);
  }
  for (let y = 6; y < H; y += 6) {
    for (let t = -7; t <= 7; t += 1) {
      sink.add(...xf(t, y, -7), d); sink.add(...xf(t, y, 7), d);
      sink.add(...xf(-7, y, t), d); sink.add(...xf(7, y, t), d);
    }
  }
  // ticker ribbons: flowing points (x = speed, y = loop height)
  for (let col = 0; col < 28; col++) {
    const face = col % 4, u = -6 + ((col >> 2) / 6) * 12;
    const [x, z] = face === 0 ? [u, -7.3] : face === 1 ? [u, 7.3] : face === 2 ? [-7.3, u] : [7.3, u];
    const speed = 14 + r() * 26;
    for (let k = 0; k < 26; k++) {
      const [wx, , wz] = xf(x, 0, z);
      sink.add(wx, r() * H, wz, d, speed, H);
    }
  }
  for (let k = 0; k < 4; k++) ring(sink, xf, 0, H + 2 + k * 3, 0, 4 + k * 4, 0.7, d);
  line(sink, xf, [0, H, 0], [0, H + 14, 0], 0.3, d);
}

// 3 · UrbanPulse: the causal graph. 12 sensor nodes floating over the junction, 28 directed edges.
function sculptUrbanPulse(sink: PointSink, r: () => number, xf: Xf, d: number) {
  const nodes: number[][] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + r() * 0.3;
    const rad = 10 + r() * 16;
    nodes.push([Math.cos(a) * rad, 22 + r() * 40, Math.sin(a) * rad]);
  }
  for (const [x, y, z] of nodes) {
    line(sink, xf, [x, 0, z], [x, y - 1.6, z], 1.1, d);
    for (let k = 0; k < 90; k++) {
      const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u) * 1.5;
      sink.add(...xf(x + s * Math.cos(th), y + u * 1.5, z + s * Math.sin(th)), d);
    }
  }
  const seen = new Set<string>();
  let edges = 0;
  while (edges < 28) {
    const a = Math.floor(r() * 12), b = Math.floor(r() * 12);
    if (a === b || seen.has(`${a}-${b}`)) continue;
    seen.add(`${a}-${b}`);
    edges++;
    const [p, q] = [nodes[a], nodes[b]];
    const mid = [(p[0] + q[0]) / 2, Math.max(p[1], q[1]) + 8, (p[2] + q[2]) / 2];
    for (let f = 0; f <= 1; f += 0.025) {
      const g = 1 - f;
      sink.add(
        ...xf(g * g * p[0] + 2 * g * f * mid[0] + f * f * q[0], g * g * p[1] + 2 * g * f * mid[1] + f * f * q[1], g * g * p[2] + 2 * g * f * mid[2] + f * f * q[2]),
        d,
      );
    }
  }
}

// 4 · T.R.A.C.E.D: a CCTV mast with its view frustum projected across the street.
function sculptTraced(sink: PointSink, xf: Xf, d: number) {
  const top = 34;
  line(sink, xf, [0, 0, 0], [0, top, 0], 0.3, d);
  for (let y = top; y <= top + 3; y += 0.35) {
    for (let x = -1; x <= 6; x += 0.35) { sink.add(...xf(x, y, -1.5), d); sink.add(...xf(x, y, 1.5), d); }
    for (let z = -1.5; z <= 1.5; z += 0.35) { sink.add(...xf(-1, y, z), d); sink.add(...xf(6, y, z), d); }
  }
  ring(sink, xf, 6.2, top + 1.5, 0, 1.2, 0.2, d);
  const lens = [6.4, top + 1.5, 0];
  const corners = [[34, 0, -16], [34, 0, 16], [58, 0, -24], [58, 0, 24]];
  corners.forEach((c) => line(sink, xf, lens, c, 0.6, d));
  line(sink, xf, corners[0], corners[1], 0.5, d);
  line(sink, xf, corners[2], corners[3], 0.5, d);
  line(sink, xf, corners[0], corners[2], 0.5, d);
  line(sink, xf, corners[1], corners[3], 0.5, d);
}

// 5 · Phantom-Echo: an object hidden behind a wall. Measured half is dense, imagined half is diffuse;
// sonar arcs come from a phone in front of the wall.
function sculptPhantom(sink: PointSink, r: () => number, xf: Xf, d: number) {
  for (let y = 0; y <= 16; y += 0.5) for (let z = -12; z <= 12; z += 0.5) if (r() < 0.55) sink.add(...xf(8, y, z), d);
  const knot = (t: number): number[] => {
    const rr = 4 + 1.6 * Math.cos(3 * t);
    return [rr * Math.cos(2 * t), 10 + 1.6 * Math.sin(3 * t) * 2.2, rr * Math.sin(2 * t)];
  };
  for (let k = 0; k < 9000; k++) {
    const [x, y, z] = knot(r() * Math.PI * 2);
    const imagined = z > 0;
    const j = imagined ? 1.4 : 0.35;
    if (imagined && r() < 0.45) continue;
    sink.add(...xf(x - 2 + (r() - 0.5) * j, y + (r() - 0.5) * j, z + (r() - 0.5) * j), d);
  }
  for (let k = 1; k <= 5; k++) {
    const rad = k * 3.2;
    for (let a = -1.1; a <= 1.1; a += 0.04) sink.add(...xf(22 - Math.cos(a) * rad, 1.2 + k * 0.4, Math.sin(a) * rad), d);
  }
}

export function generateCity(street: THREE.CatmullRomCurve3): CityData {
  const r = rng(20290);
  const sink = new PointSink(r);
  const up = new THREE.Vector3(0, 1, 0);

  const streetSamples = Array.from({ length: 241 }, (_, i) => street.getPointAt(i / 240));
  const nearStreet = (x: number, z: number, pad: number) => streetSamples.some((p) => Math.hypot(p.x - x, p.z - z) < pad);

  // landmark plots first, so ordinary buildings keep clear of them
  const landmarks = DISTRICT_T.map((t, i) => {
    const at = Math.min(t + 0.055, 0.99);
    const p = street.getPointAt(at);
    const tan = street.getTangentAt(at);
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const pos = new THREE.Vector3(p.x + side.x * 34, 0, p.z + side.z * 34);
    // local +x should point back at the street
    const angle = Math.atan2(-side.z, -side.x);
    return { position: pos, height: [26, 40, 110, 70, 40, 22][i], angle };
  });

  // cross streets: traffic lanes perpendicular to the main street
  const lanes: { a: THREE.Vector3; b: THREE.Vector3 }[] = [];
  for (let t = 0.05; t < 0.97; t += 0.075) {
    const p = street.getPointAt(t);
    const tan = street.getTangentAt(t);
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    lanes.push({ a: p.clone().addScaledVector(side, -150), b: p.clone().addScaledVector(side, 150) });
  }
  const onLane = (x: number, z: number, pad: number) =>
    lanes.some(({ a, b }) => {
      const abx = b.x - a.x, abz = b.z - a.z, apx = x - a.x, apz = z - a.z;
      const f = THREE.MathUtils.clamp((apx * abx + apz * abz) / (abx * abx + abz * abz), 0, 1);
      return Math.hypot(apx - abx * f, apz - abz * f) < pad;
    });

  type Box = { x: number; z: number; w: number; d: number };
  const boxes: Box[] = landmarks.map((l) => ({ x: l.position.x, z: l.position.z, w: 70, d: 70 }));
  const overlaps = (b: Box) =>
    boxes.some((o) => Math.abs(o.x - b.x) < (o.w + b.w) / 2 + 2.5 && Math.abs(o.z - b.z) < (o.d + b.d) / 2 + 2.5);

  for (let i = 0; i < 900; i++) {
    const t = r();
    const p = street.getPointAt(t);
    const tan = street.getTangentAt(t);
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    const dir = r() < 0.5 ? -1 : 1;
    const off = 15 + r() * 110;
    const w = 6 + r() * 12;
    const dd = 6 + r() * 12;
    const b = { x: p.x + side.x * off * dir, z: p.z + side.z * off * dir, w, d: dd };
    const half = Math.max(w, dd) / 2;
    if (overlaps(b) || nearStreet(b.x, b.z, 11 + half) || onLane(b.x, b.z, 5 + half)) continue;
    boxes.push(b);
    // taller near the street, lower further out: a readable skyline from the camera
    const h = (8 + Math.pow(r(), 1.6) * 70) * Math.max(0.35, 1.2 - off / 130);
    if (r() < 0.22 && h > 30) {
      // setback tower
      boxPoints(sink, r, b.x, b.z, w, dd, 0, h * 0.55, KIND.plain, false);
      boxPoints(sink, r, b.x, b.z, w * 0.7, dd * 0.7, h * 0.55, h * 0.3, KIND.plain, false);
      boxPoints(sink, r, b.x, b.z, w * 0.4, dd * 0.4, h * 0.85, h * 0.15, KIND.plain, false);
    } else {
      boxPoints(sink, r, b.x, b.z, w, dd, 0, h, KIND.plain, false);
    }
    if (h > 45 && r() < 0.5) {
      for (let y = h; y < h + 8; y += 0.4) sink.add(b.x, y, b.z);
      sink.add(b.x, h + 8.2, b.z, KIND.beacon);
    }
  }

  // sculptures
  landmarks.forEach((l, i) => {
    const xf = placer(l.position, l.angle);
    if (i === 0) sculptSecondSense(sink, xf, i);
    if (i === 1) sculptDrishti(sink, xf, i);
    if (i === 2) sculptChronos(sink, r, xf, i);
    if (i === 3) sculptUrbanPulse(sink, r, xf, i);
    if (i === 4) sculptTraced(sink, xf, i);
    if (i === 5) sculptPhantom(sink, r, xf, i);
  });

  // ground: road edges, dashed centre line, lane edges, scattered returns
  for (let i = 0; i <= 3200; i++) {
    const t = i / 3200;
    const p = street.getPointAt(t);
    const tan = street.getTangentAt(t);
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    sink.add(p.x + side.x * 8, 0, p.z + side.z * 8);
    sink.add(p.x - side.x * 8, 0, p.z - side.z * 8);
    if (i % 20 < 10) sink.add(p.x, 0, p.z);
  }
  for (const { a, b } of lanes) {
    const dir = new THREE.Vector3().subVectors(b, a).normalize();
    const n = new THREE.Vector3(-dir.z, 0, dir.x);
    for (let f = 0; f <= 1; f += 1 / 300) {
      const x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f;
      if (nearStreet(x, z, 9)) continue;
      sink.add(x + n.x * 4, 0, z + n.z * 4);
      sink.add(x - n.x * 4, 0, z - n.z * 4);
    }
  }
  for (let i = 0; i < 30000; i++) {
    const p = streetSamples[Math.floor(r() * streetSamples.length)];
    sink.add(p.x + (r() - 0.5) * 300, 0, p.z + (r() - 0.5) * 160);
  }

  // traffic: each car is a short streak of 6 points travelling along a cross-street lane
  const tStart: number[] = [], tDir: number[] = [], tParams: number[] = [];
  for (const { a, b } of lanes) {
    const len = a.distanceTo(b);
    const dir = new THREE.Vector3().subVectors(b, a).normalize();
    const n = new THREE.Vector3(-dir.z, 0, dir.x);
    const cars = 6 + Math.floor(r() * 5);
    for (let c = 0; c < cars; c++) {
      const forward = c % 2 === 0;
      const s = a.clone().addScaledVector(n, forward ? 2 : -2);
      const dv = forward ? dir : dir.clone().negate();
      const st = forward ? s : s.clone().addScaledVector(dir, len);
      const speed = 14 + r() * 16;
      const phase = r() * len;
      for (let k = 0; k < 6; k++) {
        tStart.push(st.x, 0.6, st.z);
        tDir.push(dv.x, 0, dv.z);
        tParams.push(len, speed, phase, k / 5);
      }
    }
  }

  return {
    positions: new Float32Array(sink.pos),
    rand: new Float32Array(sink.rnd),
    district: new Float32Array(sink.dist),
    flow: new Float32Array(sink.flow),
    traffic: { start: new Float32Array(tStart), dir: new Float32Array(tDir), params: new Float32Array(tParams) },
    landmarks: landmarks.map(({ position, height }) => ({ position, height })),
  };
}
