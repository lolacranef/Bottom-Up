'use client';
// Hold-to-mine visuals at the focused site: sparks, debris, mist or steam (by extraction method),
// a glowing bore, seismic shockwave rings, and a strike burst of ore shards when the charge completes.
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { MINERAL_GLOW } from '@/engine/data/products';
import type { Mineral } from '@/engine/types';
import { GLOBE_R, latLngToVec3 } from '@/lib/geo';
import { mineFx } from '@/lib/mineFx';

type Profile = {
  a: string; b: string;          // spark colors: hot → cooling
  rate: number;                   // particles / s at full charge
  speed: [number, number];
  spread: number;                 // 0 = straight up, 1 = hemisphere
  gravity: number;                // local-up acceleration (negative falls back)
  drag: number;
  life: [number, number];
  size: [number, number];
  secondary?: { a: string; b: string; rate: number; speed: [number, number]; gravity: number; life: [number, number]; size: [number, number]; spread: number; additive?: boolean };
  core: string;                   // bore glow
  ring: string;
  converge?: boolean;             // particles gather inward (lab-grown, recycled)
};

const PROFILES: Record<string, Profile> = {
  open_pit: {
    a: '#FFF1B8', b: '#FF6A2B', rate: 320, speed: [0.35, 1.1], spread: 0.85, gravity: -2.4, drag: 0.6, life: [0.5, 1.1], size: [0.007, 0.016],
    secondary: { a: '#B98A5E', b: '#4A3526', rate: 70, speed: [0.08, 0.3], gravity: 0.08, life: [1.2, 2.2], size: [0.03, 0.06], spread: 0.9, additive: false },
    core: '#FFB347', ring: '#FFD27A',
  },
  underground: {
    a: '#FFFFFF', b: '#FFB347', rate: 380, speed: [0.5, 1.4], spread: 0.45, gravity: -2.8, drag: 0.5, life: [0.35, 0.8], size: [0.006, 0.013],
    secondary: { a: '#9AF0FF', b: '#3CF2D6', rate: 40, speed: [0.05, 0.2], gravity: 0.15, life: [1, 1.8], size: [0.015, 0.03], spread: 0.6 },
    core: '#FFE2A0', ring: '#9AF0FF',
  },
  brine: {
    a: '#EAF8FF', b: '#3CF2D6', rate: 150, speed: [0.06, 0.2], spread: 0.95, gravity: 0.22, drag: 0.2, life: [1.4, 2.6], size: [0.03, 0.07],
    secondary: { a: '#FFFFFF', b: '#B9A3FF', rate: 90, speed: [0.1, 0.35], gravity: 0.3, life: [0.8, 1.6], size: [0.006, 0.012], spread: 0.7 },
    core: '#9AF0FF', ring: '#3CF2D6',
  },
  hpal: {
    a: '#FFB4A0', b: '#FF4D3D', rate: 260, speed: [0.3, 0.9], spread: 0.7, gravity: -2.0, drag: 0.6, life: [0.4, 0.9], size: [0.006, 0.013],
    secondary: { a: '#D8D2D6', b: '#5A4E58', rate: 110, speed: [0.12, 0.35], gravity: 0.35, life: [1.4, 2.4], size: [0.04, 0.08], spread: 0.5, additive: false },
    core: '#FF6A4D', ring: '#FF4D3D',
  },
  recycled: {
    a: '#FFFFFF', b: '#B9A3FF', rate: 260, speed: [0.25, 0.6], spread: 1, gravity: 0, drag: 0.3, life: [0.7, 1.3], size: [0.008, 0.016], converge: true,
    secondary: { a: '#3CF2D6', b: '#7A2BD6', rate: 80, speed: [0.05, 0.2], gravity: 0.25, life: [1, 1.8], size: [0.012, 0.024], spread: 0.8 },
    core: '#B9A3FF', ring: '#3CF2D6',
  },
  lab: {
    a: '#FFFFFF', b: '#9AF0FF', rate: 240, speed: [0.2, 0.5], spread: 1, gravity: 0, drag: 0.3, life: [0.7, 1.2], size: [0.007, 0.014], converge: true,
    core: '#EAF8FF', ring: '#9AF0FF',
  },
};

const MAX = 1400;
const vert = /* glsl */ `
  attribute float aSize; attribute float aAlpha; attribute vec3 aColor;
  uniform float uScale;
  varying float vAlpha; varying vec3 vColor;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uScale / max(0.05, -mv.z);
    gl_Position = projectionMatrix * mv;
    vAlpha = aAlpha; vColor = aColor;
  }`;
const frag = /* glsl */ `
  varying float vAlpha; varying vec3 vColor;
  void main(){
    vec2 c = gl_PointCoord - 0.5; float d = length(c);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor * (0.6 + 1.6 * core * core), vAlpha * core);
  }`;

class Pool {
  pos = new Float32Array(MAX * 3); vel = new Float32Array(MAX * 3); col = new Float32Array(MAX * 3);
  c0 = new Float32Array(MAX * 3); c1 = new Float32Array(MAX * 3);
  size = new Float32Array(MAX); alpha = new Float32Array(MAX); life = new Float32Array(MAX); max = new Float32Array(MAX);
  grav = new Float32Array(MAX); drag = new Float32Array(MAX); conv = new Uint8Array(MAX); baseSize = new Float32Array(MAX);
  head = 0;
  spawn(o: { p: THREE.Vector3; v: THREE.Vector3; a: THREE.Color; b: THREE.Color; life: number; size: number; gravity: number; drag: number; converge?: boolean }) {
    const i = this.head; this.head = (this.head + 1) % MAX;
    this.pos.set([o.p.x, o.p.y, o.p.z], i * 3); this.vel.set([o.v.x, o.v.y, o.v.z], i * 3);
    this.c0.set([o.a.r, o.a.g, o.a.b], i * 3); this.c1.set([o.b.r, o.b.g, o.b.b], i * 3);
    this.life[i] = o.life; this.max[i] = o.life; this.baseSize[i] = o.size; this.grav[i] = o.gravity; this.drag[i] = o.drag; this.conv[i] = o.converge ? 1 : 0;
  }
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
function dirInCone(spread: number, out: THREE.Vector3) {
  const th = Math.random() * Math.PI * 2;
  const phi = Math.acos(1 - Math.random() * spread); // spread 1 → hemisphere
  return out.set(Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th));
}

function Particles({ pool, additive, scale }: { pool: Pool; additive: boolean; scale: number }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pool.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColor', new THREE.BufferAttribute(pool.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(pool.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(pool.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10);
    return g;
  }, [pool]);
  const uniforms = useMemo(() => ({ uScale: { value: scale } }), []); // eslint-disable-line react-hooks/exhaustive-deps
  uniforms.uScale.value = scale;
  useFrame(() => {
    for (const k of ['position', 'aColor', 'aSize', 'aAlpha']) geo.getAttribute(k).needsUpdate = true;
  });
  return (
    <points geometry={geo} frustumCulled={false} renderOrder={5}>
      <shaderMaterial vertexShader={vert} fragmentShader={frag} uniforms={uniforms} transparent depthWrite={false}
        blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending} />
    </points>
  );
}

function step(pool: Pool, dt: number) {
  for (let i = 0; i < MAX; i++) {
    if (pool.life[i] <= 0) { pool.alpha[i] = 0; pool.size[i] = 0; continue; }
    pool.life[i] -= dt;
    const t = 1 - Math.max(0, pool.life[i]) / pool.max[i]; // 0 → 1 over life
    const j = i * 3;
    if (pool.conv[i]) {
      // gather toward a point just above the bore, spiralling
      const tx = 0, ty = 0.06, tz = 0;
      const dx = tx - pool.pos[j], dy = ty - pool.pos[j + 1], dz = tz - pool.pos[j + 2];
      pool.vel[j] += (dx * 6 - dz * 3) * dt; pool.vel[j + 1] += dy * 6 * dt; pool.vel[j + 2] += (dz * 6 + dx * 3) * dt;
    }
    pool.vel[j + 1] += pool.grav[i] * dt;
    const dr = Math.max(0, 1 - pool.drag[i] * dt);
    pool.vel[j] *= dr; pool.vel[j + 1] *= dr; pool.vel[j + 2] *= dr;
    pool.pos[j] += pool.vel[j] * dt; pool.pos[j + 1] += pool.vel[j + 1] * dt; pool.pos[j + 2] += pool.vel[j + 2] * dt;
    // bounce off the ground plane
    if (pool.pos[j + 1] < 0.002) { pool.pos[j + 1] = 0.002; pool.vel[j + 1] *= -0.25; pool.vel[j] *= 0.5; pool.vel[j + 2] *= 0.5; }
    for (let c = 0; c < 3; c++) pool.col[j + c] = pool.c0[j + c] + (pool.c1[j + c] - pool.c0[j + c]) * Math.min(1, t * 1.4);
    pool.alpha[i] = Math.min(1, (1 - t) * 1.6) * Math.min(1, t * 12 + 0.2);
    pool.size[i] = pool.baseSize[i] * (pool.conv[i] ? 1 - t * 0.6 : 1 + t * 0.4);
  }
}

const RINGS = 5;

export function MiningFX({ latLng, method, mineral, reduced }: { latLng: [number, number]; method: string; mineral: Mineral; reduced: boolean }) {
  const prof = PROFILES[method];
  const { size, viewport, camera } = useThree();
  const pos = useMemo(() => latLngToVec3(latLng[0], latLng[1], GLOBE_R), [latLng]);
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), pos.clone().normalize()), [pos]);
  const hot = useMemo(() => new Pool(), []);
  const soft = useMemo(() => new Pool(), []);
  const core = useRef<THREE.Mesh>(null);
  const flash = useRef<THREE.Mesh>(null);
  const glowDisc = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.Mesh>(null);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const ringAge = useRef<number[]>(Array(RINGS).fill(-1));
  const ringNext = useRef(0);
  const ringTimer = useRef(0);
  const acc = useRef({ hot: 0, soft: 0 });
  const lastBurst = useRef(mineFx.burst);
  const flashT = useRef(0);
  const shakeKick = useRef(0);
  const cols = useMemo(() => prof && ({
    a: new THREE.Color(prof.a), b: new THREE.Color(prof.b),
    sa: new THREE.Color(prof.secondary?.a ?? prof.a), sb: new THREE.Color(prof.secondary?.b ?? prof.b),
    ore: new THREE.Color(MINERAL_GLOW[mineral].core), oreB: new THREE.Color(MINERAL_GLOW[mineral].color),
  }), [prof, mineral]);
  const tmpP = useMemo(() => new THREE.Vector3(), []);
  const tmpV = useMemo(() => new THREE.Vector3(), []);
  // Point size scale: pixels per world unit at distance 1 (perspective camera).
  const fov = (camera as THREE.PerspectiveCamera).fov ?? 42;
  const pxScale = (size.height * (viewport.dpr || 1)) / (2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2));

  useEffect(() => () => {
    const wrap = document.querySelector<HTMLElement>('.canvas-wrap');
    if (wrap) wrap.style.transform = '';
  }, []);

  useFrame((_, rawDt) => {
    if (!prof || !cols) return;
    const dt = Math.min(rawDt, 1 / 30);
    const ch = mineFx.charge;
    const intensity = Math.pow(ch, 1.3);

    // continuous emission while charging
    acc.current.hot += prof.rate * intensity * dt * (reduced ? 0.35 : 1);
    while (acc.current.hot >= 1) {
      acc.current.hot -= 1;
      dirInCone(prof.spread, tmpV).multiplyScalar(rand(prof.speed[0], prof.speed[1]) * (0.6 + 0.6 * ch));
      if (prof.converge) {
        dirInCone(1, tmpP).multiplyScalar(rand(0.12, 0.28));
        tmpV.set(-tmpP.z, 0.05, tmpP.x).multiplyScalar(rand(prof.speed[0], prof.speed[1]) * 3);
      } else tmpP.set(rand(-0.012, 0.012), 0.004, rand(-0.012, 0.012));
      hot.spawn({ p: tmpP, v: tmpV, a: cols.a, b: cols.b, life: rand(prof.life[0], prof.life[1]), size: rand(prof.size[0], prof.size[1]), gravity: prof.gravity, drag: prof.drag, converge: prof.converge });
    }
    const sec = prof.secondary;
    if (sec) {
      acc.current.soft += sec.rate * intensity * dt * (reduced ? 0.35 : 1);
      while (acc.current.soft >= 1) {
        acc.current.soft -= 1;
        dirInCone(sec.spread, tmpV).multiplyScalar(rand(sec.speed[0], sec.speed[1]));
        tmpP.set(rand(-0.03, 0.03), 0.005, rand(-0.03, 0.03));
        soft.spawn({ p: tmpP, v: tmpV, a: cols.sa, b: cols.sb, life: rand(sec.life[0], sec.life[1]), size: rand(sec.size[0], sec.size[1]), gravity: sec.gravity, drag: 0.8 });
      }
    }

    // the strike: burst of ore shards + sparks, a big ring, a flash and a screen kick
    if (mineFx.burst !== lastBurst.current) {
      lastBurst.current = mineFx.burst;
      const n = reduced ? 90 : 260;
      for (let i = 0; i < n; i++) {
        const ore = i % 3 === 0;
        dirInCone(0.75, tmpV).multiplyScalar(rand(0.6, 1.8) * (ore ? 0.8 : 1));
        tmpP.set(0, 0.01, 0);
        hot.spawn({ p: tmpP, v: tmpV, a: ore ? cols.ore : cols.a, b: ore ? cols.oreB : cols.b, life: rand(0.7, 1.6), size: ore ? rand(0.016, 0.028) : rand(0.007, 0.016), gravity: -2.2, drag: 0.7 });
      }
      for (let i = 0; i < 30; i++) {
        dirInCone(1, tmpV).multiplyScalar(rand(0.1, 0.35)); tmpV.y *= 0.4;
        soft.spawn({ p: tmpP.set(0, 0.01, 0), v: tmpV, a: cols.sa, b: cols.sb, life: rand(1, 2), size: rand(0.04, 0.08), gravity: 0.1, drag: 1 });
      }
      const r = ringNext.current; ringNext.current = (r + 1) % RINGS; ringAge.current[r] = 0;
      const r2 = ringNext.current; ringNext.current = (r2 + 1) % RINGS; ringAge.current[r2] = -0.12;
      flashT.current = 1;
      shakeKick.current = 1;
    }

    step(hot, dt);
    step(soft, dt);

    // seismic rings pulse faster as the charge builds
    if (ch > 0.04) {
      ringTimer.current -= dt;
      if (ringTimer.current <= 0) {
        ringTimer.current = THREE.MathUtils.lerp(0.75, 0.16, ch);
        const r = ringNext.current; ringNext.current = (r + 1) % RINGS; ringAge.current[r] = 0;
      }
    }
    rings.current.forEach((m, i) => {
      if (!m) return;
      const age = ringAge.current[i];
      if (age < 0 && age > -1) { ringAge.current[i] += dt; m.visible = false; return; }
      if (age < 0) { m.visible = false; return; }
      ringAge.current[i] = age + dt;
      const t = age / 0.9;
      if (t >= 1) { ringAge.current[i] = -2; m.visible = false; return; }
      m.visible = true;
      m.scale.setScalar(0.02 + t * 0.32);
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - t) * (1 - t) * 0.9;
    });

    const flick = 0.85 + 0.3 * Math.random();
    if (core.current) {
      core.current.scale.setScalar(0.004 + 0.03 * intensity * flick);
      (core.current.material as THREE.MeshBasicMaterial).opacity = Math.min(1, intensity * 1.4);
    }
    if (glowDisc.current) {
      glowDisc.current.scale.setScalar(0.02 + 0.13 * intensity);
      (glowDisc.current.material as THREE.MeshBasicMaterial).opacity = 0.55 * intensity * flick;
    }
    if (beam.current) {
      const on = method === 'underground' || method === 'lab' ? 1 : 0.45;
      beam.current.scale.set(0.3 + 0.7 * intensity * flick, 1, 0.3 + 0.7 * intensity * flick);
      (beam.current.material as THREE.MeshBasicMaterial).opacity = on * intensity * 0.7;
    }
    flashT.current = Math.max(0, flashT.current - dt * 2.2);
    if (flash.current) {
      const f = flashT.current;
      flash.current.visible = f > 0;
      flash.current.scale.setScalar(0.03 + (1 - f) * 0.22);
      (flash.current.material as THREE.MeshBasicMaterial).opacity = f * f;
    }

    // screen shake: a rumble that builds with the charge, and a kick on the strike
    shakeKick.current = Math.max(0, shakeKick.current - dt * 3);
    const wrap = document.querySelector<HTMLElement>('.canvas-wrap');
    if (wrap) {
      const amp = reduced ? 0 : ch * ch * 2.2 + shakeKick.current * 7;
      wrap.style.transform = amp > 0.05 ? `translate(${(Math.random() - 0.5) * amp}px, ${(Math.random() - 0.5) * amp}px)` : '';
    }
  });

  if (!prof || !cols) return null;
  return (
    <group quaternion={quat}>
      <group position={[0, GLOBE_R + 0.001, 0]}>
        <mesh ref={glowDisc} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
          <circleGeometry args={[1, 48]} />
          <meshBasicMaterial color={prof.core} transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        {Array.from({ length: RINGS }).map((_, i) => (
          <mesh key={i} ref={(m) => { rings.current[i] = m; }} rotation={[-Math.PI / 2, 0, 0]} visible={false} renderOrder={4}>
            <ringGeometry args={[0.86, 1, 64]} />
            <meshBasicMaterial color={prof.ring} transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        ))}
        <mesh ref={core} position={[0, 0.006, 0]} renderOrder={6}>
          <sphereGeometry args={[1, 16, 16]} />
          <meshBasicMaterial color={prof.core} transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh ref={beam} position={[0, 0.25, 0]} renderOrder={6}>
          <cylinderGeometry args={[0.006, 0.012, 0.5, 12, 1, true]} />
          <meshBasicMaterial color={prof.core} transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh ref={flash} position={[0, 0.02, 0]} visible={false} renderOrder={7}>
          <sphereGeometry args={[1, 20, 20]} />
          <meshBasicMaterial color="#FFF6DA" transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <Particles pool={soft} additive={prof.secondary?.additive !== false} scale={pxScale} />
        <Particles pool={hot} additive scale={pxScale} />
      </group>
    </group>
  );
}

/** A world event erupting from the globe: a rising light pillar, shock rings and a fountain of sparks. */
export function EventRise({ latLng, positive }: { latLng: [number, number]; positive: boolean }) {
  const { size, viewport, camera } = useThree();
  const pos = useMemo(() => latLngToVec3(latLng[0], latLng[1], GLOBE_R), [latLng]);
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), pos.clone().normalize()), [pos]);
  const pool = useMemo(() => new Pool(), []);
  const pillar = useRef<THREE.Mesh>(null);
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const t0 = useRef<number | null>(null);
  const acc = useRef(0);
  const col = positive ? '#FFF1B8' : '#FF4D3D';
  const ca = useMemo(() => new THREE.Color(positive ? '#FFFFFF' : '#FFD2A0'), [positive]);
  const cb = useMemo(() => new THREE.Color(col), [col]);
  const tmpP = useMemo(() => new THREE.Vector3(), []);
  const tmpV = useMemo(() => new THREE.Vector3(), []);
  const fov = (camera as THREE.PerspectiveCamera).fov ?? 42;
  const pxScale = (size.height * (viewport.dpr || 1)) / (2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2));
  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30);
    if (t0.current === null) t0.current = clock.elapsedTime;
    const t = clock.elapsedTime - t0.current - 0.9; // wait for the camera to arrive
    const grow = THREE.MathUtils.clamp(t / 1.2, 0, 1);
    if (pillar.current) {
      pillar.current.scale.set(1, Math.max(0.001, grow), 1);
      pillar.current.position.y = 0.4 * grow;
      (pillar.current.material as THREE.MeshBasicMaterial).opacity = t < 0 ? 0 : 0.55 + 0.25 * Math.sin(clock.elapsedTime * 6);
    }
    rings.current.forEach((m, i) => {
      if (!m) return;
      const k = ((t * 0.6 + i / 3) % 1 + 1) % 1;
      m.visible = t > 0;
      m.scale.setScalar(0.03 + k * 0.4);
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.8;
    });
    if (t > 0) {
      acc.current += (t < 1.5 ? 400 : 90) * dt;
      while (acc.current >= 1) {
        acc.current -= 1;
        dirInCone(0.35, tmpV).multiplyScalar(0.4 + Math.random() * 0.9);
        pool.spawn({ p: tmpP.set(0, 0.01, 0), v: tmpV, a: ca, b: cb, life: 0.8 + Math.random() * 0.9, size: 0.008 + Math.random() * 0.012, gravity: -0.9, drag: 0.5 });
      }
    }
    step(pool, dt);
  });
  return (
    <group quaternion={quat}>
      <group position={[0, GLOBE_R + 0.002, 0]}>
        <mesh ref={pillar}>
          <cylinderGeometry args={[0.012, 0.035, 0.8, 16, 1, true]} />
          <meshBasicMaterial color={col} transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} ref={(m) => { rings.current[i] = m; }} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
            <ringGeometry args={[0.86, 1, 64]} />
            <meshBasicMaterial color={col} transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        ))}
        <Particles pool={pool} additive scale={pxScale} />
      </group>
    </group>
  );
}
