'use client';
// Spec §15.4 — the Unveiling. Each product is procedurally assembled from the minerals you sourced.
// Purity rendering: high-E products shine flawless; low-E ones carry hairline cracks and smoky inclusions.
import { Float } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { MINERAL_GLOW } from '@/engine/data/products';
import type { Product } from '@/engine/types';

function Cracks({ E, radius = 1.2 }: { E: number; radius?: number }) {
  const geo = useMemo(() => {
    const n = Math.round(Math.max(0, 70 - E) / 3);
    const pts: number[] = [];
    let s = 1;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const p = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(radius * (0.6 + r() * 0.4));
      for (let k = 0; k < 4; k++) {
        const q = p.clone().add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.35));
        pts.push(p.x, p.y, p.z, q.x, q.y, q.z);
        p.copy(q);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [E, radius]);
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#FF4D3D" transparent opacity={0.75} blending={THREE.AdditiveBlending} />
    </lineSegments>
  );
}

function Smoke({ E }: { E: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (ref.current) ref.current.rotation.y = clock.elapsedTime * 0.2; });
  if (E >= 55) return null;
  return (
    <mesh ref={ref} scale={0.7}>
      <icosahedronGeometry args={[1, 3]} />
      <meshBasicMaterial color="#7A2BD6" transparent opacity={(55 - E) / 140} depthWrite={false} />
    </mesh>
  );
}

// Self-lit crystal: clarity and glow scale with ethics; dirty chains turn rough and dull.
const glass = (color: string, E: number) => ({
  color, emissive: color, emissiveIntensity: 0.2 + (E / 100) * 0.8, roughness: E >= 70 ? 0.05 : 0.3 + (70 - E) / 100,
  iridescence: E / 100, clearcoat: 1, metalness: 0.1, transparent: true, opacity: 0.92,
});

/** A clear vitrine: faint glass faces with gilt edges, so the inner components stay visible. */
function Vitrine({ size }: { size: [number, number, number] }) {
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(...size)), [size]);
  return (
    <group>
      <mesh>
        <boxGeometry args={size} />
        <meshBasicMaterial color="#B9D8FF" transparent opacity={0.06} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color="#D9B26B" />
      </lineSegments>
    </group>
  );
}

export function ProductHero({ product, E }: { product: Product; E: number }) {
  const spin = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (spin.current) spin.current.rotation.y += dt * 0.25; });
  const colors = product.bom.map((b) => MINERAL_GLOW[b.mineral].color);
  let body: React.ReactNode = null;

  if (product.id === 'vessel') {
    body = (
      <group>
        <Vitrine size={[2.6, 0.56, 1.4]} />
        {Array.from({ length: 24 }).map((_, i) => (
          <mesh key={i} position={[-1.0 + (i % 6) * 0.4, 0, -0.45 + Math.floor(i / 6) * 0.3]}>
            <cylinderGeometry args={[0.11, 0.11, 0.42, 24]} />
            <meshPhysicalMaterial {...glass(colors[i % colors.length], E)} />
          </mesh>
        ))}
      </group>
    );
  } else if (product.id === 'glass') {
    body = (
      <group>
        {[0, 1, 2].map((k) => (
          <mesh key={k} position={[0, 0, (k - 1) * 0.06]}>
            <boxGeometry args={[1.1, 2.2, 0.04]} />
            <meshPhysicalMaterial {...glass(k === 1 ? colors[0] : '#DDE6F5', E)} transparent opacity={0.6} />
          </mesh>
        ))}
        {Array.from({ length: 40 }).map((_, i) => (
          <mesh key={i} position={[Math.sin(i * 7.1) * 0.45, Math.cos(i * 3.3) * 0.95, 0]} scale={0.025}>
            <sphereGeometry args={[1, 8, 8]} />
            <meshBasicMaterial color={colors[i % colors.length]} />
          </mesh>
        ))}
      </group>
    );
  } else if (product.id === 'turbine') {
    body = <Turbine colors={colors} E={E} />;
  } else if (product.id === 'sunloom') {
    body = (
      <group rotation={[-0.9, 0, 0]}>
        {Array.from({ length: 30 }).map((_, i) => (
          <mesh key={i} position={[-1.25 + (i % 6) * 0.5, -1 + Math.floor(i / 6) * 0.5, Math.sin(i) * 0.05]}>
            <boxGeometry args={[0.46, 0.46, 0.02]} />
            <meshPhysicalMaterial {...glass(i % 3 ? '#2E5BFF' : colors[i % colors.length], E)} />
          </mesh>
        ))}
      </group>
    );
  } else if (product.id === 'starcage') {
    body = (
      <group>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1, 0.18, 32, 96]} />
          <meshPhysicalMaterial {...glass(colors[2] ?? '#FF7F50', E)} metalness={0.6} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.38, 48, 48]} />
          <meshBasicMaterial color={E >= 60 ? '#EAF8FF' : '#FF9F7A'} />
        </mesh>
        <pointLight intensity={8} color={E >= 60 ? '#B9F5FF' : '#FF7F50'} distance={6} />
      </group>
    );
  } else {
    body = (
      <group>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.95, 0.09, 24, 96]} />
          <meshStandardMaterial color="#FFC94A" metalness={1} roughness={E >= 70 ? 0.12 : 0.45} emissive="#FFC94A" emissiveIntensity={0.15} />
        </mesh>
        {Array.from({ length: 9 }).map((_, i) => {
          const a = (i / 9) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.95, 0.22 + (i % 2) * 0.12, Math.sin(a) * 0.95]} scale={i % 2 ? 0.12 : 0.16}>
              <octahedronGeometry args={[1, 0]} />
              <meshPhysicalMaterial {...glass(i % 3 === 0 ? '#2E5BFF' : '#F4FBFF', E)} />
            </mesh>
          );
        })}
      </group>
    );
  }

  return (
    <Float speed={1.4} rotationIntensity={0.3} floatIntensity={0.5}>
      <group ref={spin} position={[0, 0.45, 0]} scale={0.85}>
        {body}
        <Smoke E={E} />
        <Cracks E={E} />
      </group>
    </Float>
  );
}

function Turbine({ colors, E }: { colors: string[]; E: number }) {
  const blades = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (blades.current) blades.current.rotation.z += dt * 0.8; });
  return (
    <group position={[0, -0.3, 0]}>
      <mesh position={[0, -0.6, 0]}>
        <cylinderGeometry args={[0.05, 0.1, 2.2, 16]} />
        <meshPhysicalMaterial {...glass('#DDE6F5', E)} />
      </mesh>
      <group ref={blades} position={[0, 0.5, 0.12]}>
        <mesh>
          <sphereGeometry args={[0.14, 24, 24]} />
          <meshPhysicalMaterial {...glass(colors[0], E)} emissiveIntensity={1.5} />
        </mesh>
        {[0, 1, 2].map((k) => (
          <group key={k} rotation={[0, 0, (k * Math.PI * 2) / 3]}>
            <mesh position={[0, 0.8, 0]}>
              <boxGeometry args={[0.07, 1.6, 0.02]} />
              <meshPhysicalMaterial {...glass('#EAF8FF', E)} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}
