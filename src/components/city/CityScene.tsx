"use client";
/* eslint-disable react-hooks/immutability -- useFrame mutates three.js objects (camera,
   uniforms, buffers) every frame outside React render; that is the intended R3F pattern. */

import { useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { generateCity, makeStreet } from "./generate";
import { cityState } from "./state";

// Night-theme tokens (the city only renders in night mode).
const SCAN = new THREE.Color("#5CF2FF");
const HOT = new THREE.Color("#FF5A1F");
const FG = new THREE.Color("#E8ECF1");
const BG = "#07080B";
const START = new THREE.Vector3(0, 0, 40);

const cityVertex = /* glsl */ `
  uniform vec3 uSkater;
  uniform float uTime;
  uniform float uActive;
  uniform float uPixelRatio;
  uniform float uPulse;
  uniform float uReveal;
  uniform vec2 uOrigin;
  attribute float aRand;
  attribute float aDistrict;
  attribute vec2 aFlow;
  varying float vAlpha;
  varying float vHot;
  varying float vEdge;

  void main() {
    vec3 p = position;
    // ticker ribbons: points stream upward and wrap
    if (aFlow.x > 0.0) p.y = mod(p.y + uTime * aFlow.x, aFlow.y);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    float d = distance(p.xz, uSkater.xz);
    float range = 1.0 - smoothstep(30.0, 300.0, d);
    float ring = mod(uTime * 70.0, 300.0);
    float pulse = exp(-abs(d - ring) * 0.12) * uPulse;

    // first-load scan: the city is swept in from where the skater starts
    float front = distance(p.xz, uOrigin) + p.y * 0.6;
    float revealed = 1.0 - smoothstep(uReveal - 30.0, uReveal, front);
    vEdge = exp(-abs(front - uReveal) * 0.08) * step(0.01, uReveal) * (1.0 - step(1500.0, uReveal));

    bool landmark = aDistrict > -0.5;
    float isActive = landmark ? 1.0 - step(0.5, abs(aDistrict - uActive)) : 0.0;
    float beacon = aDistrict < -1.5 ? step(0.5, fract(uTime * 0.6 + aRand)) : 0.0;
    vHot = max(isActive, beacon);

    float base = landmark ? 0.55 : 0.32;
    vAlpha = (range * (base + 0.4 * aRand) + pulse * 0.6 * range + isActive * 0.45 + beacon) * revealed + vEdge * 0.8;

    float size = (0.9 + aRand * 0.9 + pulse * 1.2 + isActive * 0.7 + beacon * 2.0 + vEdge * 1.5) * uPixelRatio;
    gl_PointSize = clamp(size * (70.0 / -mv.z), 1.0, 4.0 * uPixelRatio);
  }
`;

const cityFragment = /* glsl */ `
  uniform vec3 uScan;
  uniform vec3 uHot;
  uniform vec3 uFg;
  varying float vAlpha;
  varying float vHot;
  varying float vEdge;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    if (dot(c, c) > 0.25) discard;
    vec3 col = mix(uScan, uHot, vHot);
    col = mix(col, uFg, clamp(vEdge, 0.0, 1.0));
    gl_FragColor = vec4(col, vAlpha);
  }
`;

const trafficVertex = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uReveal;
  uniform vec3 uSkater;
  attribute vec3 aDir;
  attribute vec4 aParams; // len, speed, phase, streak position 0..1
  varying float vAlpha;
  void main() {
    float s = mod(aParams.z + uTime * aParams.y - aParams.w * 2.2, aParams.x);
    vec3 p = position + aDir * s;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float fade = smoothstep(0.0, 12.0, s) * (1.0 - smoothstep(aParams.x - 12.0, aParams.x, s));
    // same sensor range as the city, tighter: distant lanes would stack into a bright band
    float range = 1.0 - smoothstep(20.0, 170.0, distance(p.xz, uSkater.xz));
    vAlpha = (1.0 - aParams.w) * fade * range * 0.6 * step(400.0, uReveal);
    gl_PointSize = clamp((2.2 - aParams.w) * uPixelRatio * (80.0 / -mv.z), 1.0, 4.0 * uPixelRatio);
  }
`;

const trafficFragment = /* glsl */ `
  uniform vec3 uFg;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    if (dot(c, c) > 0.25) discard;
    gl_FragColor = vec4(uFg, vAlpha * 0.85);
  }
`;

type SceneProps = {
  progress: RefObject<number>;
  active: RefObject<number>;
  reducedMotion: boolean;
  onReady?: () => void;
};

type Pose = { push: number; crouch: number; lean: number };

/* ---------------- skater ---------------- */

function Rider({ pose }: { pose: RefObject<Pose> }) {
  const backLeg = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const wire = useMemo(
    () => new THREE.MeshBasicMaterial({ color: FG, wireframe: true, transparent: true, opacity: 0.85 }),
    [],
  );

  useFrame(() => {
    const s = pose.current;
    if (!s) return;
    // pushing: the back foot sweeps off the deck and back
    const kick = Math.max(0, Math.sin(s.push));
    if (backLeg.current) {
      backLeg.current.rotation.x = -kick * 0.9;
      backLeg.current.position.x = 0.18 + kick * 0.25;
    }
    if (body.current) {
      body.current.position.y = 1.0 - s.crouch * 0.25 - kick * 0.12;
      body.current.rotation.x = 0.25 + s.crouch * 0.25;
      body.current.rotation.z = s.lean;
    }
    if (armL.current) armL.current.rotation.z = 1.1 + s.lean * 0.8 + kick * 0.3;
    if (armR.current) armR.current.rotation.z = -1.1 + s.lean * 0.8 - kick * 0.3;
  });

  return (
    <group>
      {/* deck + wheels */}
      <mesh position={[0, 0.12, 0]}>
        <boxGeometry args={[0.6, 0.06, 1.8]} />
        <meshBasicMaterial color={HOT} toneMapped={false} />
      </mesh>
      {[-0.62, 0.62].map((z) => (
        <mesh key={z} position={[0, 0.0, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.08, 0.56, 10]} />
          <meshBasicMaterial color={SCAN} toneMapped={false} />
        </mesh>
      ))}
      {/* front leg, planted */}
      <mesh position={[0, 0.62, 0.45]} rotation={[0.15, 0, 0]} material={wire}>
        <capsuleGeometry args={[0.1, 0.8, 3, 6]} />
      </mesh>
      {/* back leg, pivots at the hip */}
      <group ref={backLeg} position={[0.18, 1.05, -0.35]}>
        <mesh position={[0, -0.45, 0]} material={wire}>
          <capsuleGeometry args={[0.1, 0.8, 3, 6]} />
        </mesh>
      </group>
      {/* torso, head, arms */}
      <group ref={body} position={[0, 1.0, 0]}>
        <mesh position={[0, 0.55, 0]} material={wire}>
          <capsuleGeometry args={[0.2, 0.7, 4, 8]} />
        </mesh>
        <mesh position={[0, 1.25, 0.05]} material={wire}>
          <sphereGeometry args={[0.2, 10, 8]} />
        </mesh>
        <group ref={armL} position={[0.22, 0.85, 0]}>
          <mesh position={[0, -0.4, 0]} material={wire}>
            <capsuleGeometry args={[0.06, 0.65, 3, 6]} />
          </mesh>
        </group>
        <group ref={armR} position={[-0.22, 0.85, 0]}>
          <mesh position={[0, -0.4, 0]} material={wire}>
            <capsuleGeometry args={[0.06, 0.65, 3, 6]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/* ---------------- city ---------------- */

function City({ progress, active, reducedMotion }: Omit<SceneProps, "onReady">) {
  const street = useMemo(() => makeStreet(), []);
  const city = useMemo(() => generateCity(street), [street]);
  const { gl, camera } = useThree();
  const pr = Math.min(gl.getPixelRatio(), 2);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: cityVertex,
        fragmentShader: cityFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uSkater: { value: new THREE.Vector3() },
          uTime: { value: 0 },
          uActive: { value: -1 },
          uPixelRatio: { value: pr },
          uPulse: { value: reducedMotion ? 0 : 1 },
          uReveal: { value: reducedMotion ? 5000 : 0 },
          uOrigin: { value: new THREE.Vector2(START.x, START.z) },
          uScan: { value: SCAN },
          uHot: { value: HOT },
          uFg: { value: FG },
        },
      }),
    [pr, reducedMotion],
  );

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(city.positions, 3));
    g.setAttribute("aRand", new THREE.BufferAttribute(city.rand, 1));
    g.setAttribute("aDistrict", new THREE.BufferAttribute(city.district, 1));
    g.setAttribute("aFlow", new THREE.BufferAttribute(city.flow, 2));
    return g;
  }, [city]);

  const trafficMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: trafficVertex,
        fragmentShader: trafficFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: pr },
          uReveal: material.uniforms.uReveal,
          uSkater: material.uniforms.uSkater,
          uFg: { value: FG },
        },
      }),
    [pr, material],
  );
  const trafficGeometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(city.traffic.start, 3));
    g.setAttribute("aDir", new THREE.BufferAttribute(city.traffic.dir, 3));
    g.setAttribute("aParams", new THREE.BufferAttribute(city.traffic.params, 4));
    return g;
  }, [city]);

  // skater, trail
  const skater = useRef<THREE.Group>(null);
  const pose = useRef<Pose>({ push: 0, crouch: 0, lean: 0 });
  const trail = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(90 * 3), 3));
    return g;
  }, []);
  const trailLine = useMemo(
    () => new THREE.Line(trail, new THREE.LineBasicMaterial({ color: HOT, transparent: true, opacity: 0.95, toneMapped: false })),
    [trail],
  );

  const smooth = useRef(0.01);
  const intro = useRef(reducedMotion ? 1 : 0);
  const camPos = useRef(new THREE.Vector3(0, 160, 190));
  const look = useRef(new THREE.Vector3(0, 0, -160));
  const v = useMemo(
    () => ({
      p: new THREE.Vector3(),
      q: new THREE.Vector3(),
      tan: new THREE.Vector3(),
      ahead: new THREE.Vector3(),
      side: new THREE.Vector3(),
      up: new THREE.Vector3(0, 1, 0),
      follow: new THREE.Vector3(),
      followLook: new THREE.Vector3(),
      want: new THREE.Vector3(),
      wantLook: new THREE.Vector3(),
      aerial: new THREE.Vector3(),
      aerialLook: new THREE.Vector3(),
    }),
    [],
  );
  const anchored = useRef(false);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 20);
    const time = state.clock.elapsedTime;

    // first-load: scan sweep + camera drop from the sky
    if (!reducedMotion) {
      material.uniforms.uReveal.value += dt * 420;
      intro.current = Math.min(1, intro.current + dt / 3.4);
    }
    const ie = 1 - Math.pow(1 - intro.current, 3);

    // skating inertia: ease toward the scroll target
    const target = THREE.MathUtils.clamp(progress.current ?? 0, 0.005, 0.995);
    const prev = smooth.current;
    smooth.current = THREE.MathUtils.damp(smooth.current, target, reducedMotion ? 50 : 3.2, dt);
    const t = smooth.current;
    const speed = Math.abs(t - prev) / Math.max(dt, 1e-4); // street fraction per second
    cityState.speed = THREE.MathUtils.damp(cityState.speed, Math.min(speed * 18, 1), 6, dt);
    cityState.t = t;

    street.getPointAt(t, v.p);
    street.getTangentAt(t, v.tan);
    v.side.crossVectors(v.tan, v.up).normalize();

    // anchor the intro (scan origin + aerial camera) to wherever the skater is on load,
    // so a reload mid-page doesn't fly in over the start of the street
    if (!anchored.current) {
      anchored.current = true;
      material.uniforms.uOrigin.value.set(v.p.x, v.p.z);
      v.aerial.copy(v.p).addScaledVector(v.tan, -150);
      v.aerial.y = 160;
      v.aerialLook.copy(v.p).addScaledVector(v.tan, 120);
      camPos.current.copy(v.aerial);
      look.current.copy(v.aerialLook);
    }
    street.getTangentAt(Math.min(t + 0.012, 1), v.ahead);
    const turn = v.ahead.cross(v.tan).y;

    // pose: push while moving, crouch with speed, lean into turns
    const s = pose.current;
    if (cityState.speed > 0.08) s.push += dt * (5 + cityState.speed * 4);
    else s.push = THREE.MathUtils.damp(s.push, Math.round(s.push / Math.PI) * Math.PI, 8, dt);
    s.crouch = THREE.MathUtils.damp(s.crouch, cityState.speed, 4, dt);
    s.lean = THREE.MathUtils.damp(s.lean, THREE.MathUtils.clamp(turn * 45, -0.4, 0.4), 5, dt);

    if (skater.current) {
      // ollie: a 650 ms hop, nose pops up first
      const op = cityState.ollie ? (performance.now() - cityState.ollie) / 650 : 1;
      const hop = op < 1 ? Math.sin(Math.PI * op) : 0;
      const y = 0.12 + hop * 1.6;
      skater.current.position.set(v.p.x, y, v.p.z);
      skater.current.lookAt(v.p.x + v.tan.x, y, v.p.z + v.tan.z);
      skater.current.rotateZ(s.lean * 0.5);
      if (op < 1) skater.current.rotateX(-Math.sin(Math.PI * Math.min(op * 1.6, 1)) * 0.45);
    }

    // trail: the street just behind the skater, longer at speed
    const arr = trail.attributes.position.array as Float32Array;
    const len = 0.006 + cityState.speed * 0.05;
    for (let i = 0; i < 90; i++) {
      street.getPointAt(Math.max(0, t - (i / 89) * len), v.q);
      arr[i * 3] = v.q.x;
      arr[i * 3 + 1] = 0.08;
      arr[i * 3 + 2] = v.q.z;
    }
    trail.attributes.position.needsUpdate = true;

    // follow camera: behind, above, slightly right; pulls back a little with speed
    const back = 20 + cityState.speed * 6;
    v.follow.copy(v.p).addScaledVector(v.tan, -back).addScaledVector(v.side, 6);
    v.follow.y += 8.5 + cityState.speed * 2;
    v.followLook.copy(v.p).addScaledVector(v.tan, 32);
    v.followLook.y += 5;

    v.want.copy(v.follow).lerp(v.aerial, 1 - ie);
    v.wantLook.copy(v.followLook).lerp(v.aerialLook, 1 - ie);
    const settling = intro.current < 1;
    camPos.current.lerp(v.want, settling ? 1 : 1 - Math.exp(-dt * 3));
    look.current.lerp(v.wantLook, settling ? 1 : 1 - Math.exp(-dt * 4));
    camera.position.copy(camPos.current);
    camera.lookAt(look.current);
    // a little roll into turns sells the motion
    camera.rotateZ(-s.lean * 0.08 * ie);

    material.uniforms.uSkater.value.copy(v.p);
    material.uniforms.uTime.value = time;
    material.uniforms.uActive.value = active.current ?? -1;
    trafficMaterial.uniforms.uTime.value = time;
  });

  return (
    <>
      <points geometry={geometry} material={material} frustumCulled={false} />
      <points geometry={trafficGeometry} material={trafficMaterial} frustumCulled={false} />
      <primitive object={trailLine} />
      <group ref={skater}>
        <Rider pose={pose} />
      </group>
    </>
  );
}

export default function CityScene({ onReady, ...props }: SceneProps) {
  const coarse = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  return (
    <Canvas
      onCreated={() => onReady?.()}
      dpr={coarse ? [1, 1.5] : [1, 2]}
      camera={{ fov: 55, near: 0.5, far: 1000, position: [0, 160, 190] }}
      gl={{ antialias: false, powerPreference: "high-performance" }}
      style={{ background: BG }}
    >
      <City {...props} />
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={0.18} luminanceSmoothing={0.2} intensity={coarse ? 0.7 : 1.05} radius={0.75} />
        <Vignette offset={0.25} darkness={0.75} />
      </EffectComposer>
    </Canvas>
  );
}
