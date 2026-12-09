'use client';
import { Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { CHOKEPOINTS, PROCESSOR_BY_ID, ROUTE_BY_ID } from '@/engine/data/processors';
import { MINERAL_GLOW } from '@/engine/data/products';
import { SITE_BY_ID } from '@/engine/data/sites';
import { ethicsOf } from '@/engine/risk';
import type { Mineral } from '@/engine/types';
import { MARKETS, arcPoints, latLngToVec3 } from '@/lib/geo';

const AURORA = new THREE.Color('#3CF2D6');
const EMBER = new THREE.Color('#FF4D3D');
const VIOLET = new THREE.Color('#7A2BD6');

export const ethicsColor = (E: number) => (E >= 60 ? AURORA.clone().lerp(new THREE.Color('#EAF8FF'), (E - 60) / 60) : EMBER.clone().lerp(VIOLET, Math.max(0, (35 - E) / 35) * 0.6));

/** A floating crystal lodestone hovering above a real site. */
export function Lodestone({ id, latLng, mineral, E, selected, dimmed, onPick, scale = 1 }: {
  id: string; latLng: [number, number]; mineral: Mineral; E: number; selected?: boolean; dimmed?: boolean; onPick?: (id: string) => void; scale?: number;
}) {
  const ref = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Mesh>(null);
  const [hover, setHover] = useState(false);
  const pos = useMemo(() => latLngToVec3(latLng[0], latLng[1], 2.0), [latLng]);
  const up = useMemo(() => pos.clone().normalize(), [pos]);
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up), [up]);
  const glow = MINERAL_GLOW[mineral];
  const risk = ethicsColor(E);
  const seed = useMemo(() => Math.abs([...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7)) % 1000, [id]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + seed;
    if (ref.current) {
      ref.current.position.set(0, 2.0 + 0.09 * scale + 0.015 * Math.sin(t * 1.3), 0);
      ref.current.rotation.y = t * 0.5;
    }
    if (halo.current) {
      const pulse = E < 40 ? 0.5 + 0.5 * Math.sin(t * 4) : 0.75 + 0.25 * Math.sin(t * 1.2);
      (halo.current.material as THREE.MeshBasicMaterial).opacity = (dimmed ? 0.12 : 0.55) * pulse;
      halo.current.scale.setScalar((selected ? 1.6 : hover ? 1.35 : 1) * scale);
    }
  });
  const s = (selected ? 1.5 : hover ? 1.25 : 1) * scale;
  return (
    <group quaternion={quat}>
      <group ref={ref}>
        <mesh
          scale={[0.045 * s, 0.075 * s, 0.045 * s]}
          onClick={(e) => { e.stopPropagation(); onPick?.(id); }}
          onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}
        >
          <octahedronGeometry args={[1, 0]} />
          <meshPhysicalMaterial color={glow.color} emissive={glow.core} emissiveIntensity={dimmed ? 0.2 : 1.4} roughness={0.08} metalness={0.1}
            transmission={0.6} thickness={0.5} iridescence={1} iridescenceIOR={1.6} clearcoat={1} transparent opacity={dimmed ? 0.35 : 1} />
        </mesh>
      </group>
      <mesh ref={halo} position={[0, 2.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.04, 0.075, 40]} />
        <meshBasicMaterial color={risk} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export function SiteField({ siteIds, selected, onPick, dimOthers }: { siteIds: string[]; selected?: Set<string>; onPick?: (id: string) => void; dimOthers?: boolean }) {
  return (
    <>
      {siteIds.map((id) => {
        const s = SITE_BY_ID[id];
        if (!s) return null;
        return <Lodestone key={id} id={id} latLng={s.latLng} mineral={s.mineral} E={ethicsOf(s.risk)} selected={selected?.has(id)} dimmed={dimOthers && !selected?.has(id)} onPick={onPick} />;
      })}
    </>
  );
}

/** Processor beacons (refiners / forge) as small gilt prisms. */
export function Beacon({ latLng, E, label }: { latLng: [number, number]; E: number; label?: string }) {
  const pos = useMemo(() => latLngToVec3(latLng[0], latLng[1], 2.06), [latLng]);
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => { if (ref.current) ref.current.rotation.y = clock.elapsedTime; });
  return (
    <mesh ref={ref} position={pos} scale={0.04} userData={{ label }}>
      <cylinderGeometry args={[0.6, 1, 2.2, 6]} />
      <meshStandardMaterial color="#D9B26B" emissive={ethicsColor(E)} emissiveIntensity={1.2} metalness={0.8} roughness={0.25} />
    </mesh>
  );
}

export function Chokepoints({ flare = [] as string[] }) {
  return (
    <>
      {Object.entries(CHOKEPOINTS).map(([id, c]) => <ChokeRing key={id} latLng={c.latLng} flare={flare.includes(id)} />)}
    </>
  );
}

function ChokeRing({ latLng, flare }: { latLng: [number, number]; flare: boolean }) {
  const pos = useMemo(() => latLngToVec3(latLng[0], latLng[1], 2.01), [latLng]);
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), pos.clone().normalize()), [pos]);
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const m = ref.current.material as THREE.MeshBasicMaterial;
    m.opacity = flare ? 0.5 + 0.5 * Math.abs(Math.sin(clock.elapsedTime * 6)) : 0.35;
    ref.current.scale.setScalar(flare ? 1.4 + 0.2 * Math.sin(clock.elapsedTime * 6) : 1);
  });
  return (
    <mesh ref={ref} position={pos} quaternion={quat}>
      <torusGeometry args={[0.07, 0.006, 8, 48]} />
      <meshBasicMaterial color={flare ? '#FF4D3D' : '#D9B26B'} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
  );
}

/** Light-ribbons: forge → chokepoints → markets. */
export function ShippingLanes({ forgeId, routeId, carrierId }: { forgeId?: string; routeId?: string; carrierId?: string }) {
  const forge = forgeId ? PROCESSOR_BY_ID[forgeId] : undefined;
  const route = routeId ? ROUTE_BY_ID[routeId] : undefined;
  const ref = useRef<{ material: { dashOffset: number } }[]>([]);
  useFrame((_, dt) => ref.current.forEach((l) => l && (l.material.dashOffset -= dt * 0.6)));
  if (!forge || !route) return null;
  const color = carrierId === 'carrier_umbra' ? '#7A2BD6' : carrierId === 'carrier_verdant' ? '#3CF2D6' : '#EAF8FF';
  const via = route.chokepoints.map((c) => CHOKEPOINTS[c]?.latLng).filter(Boolean) as [number, number][];
  const lanes = (['NA', 'EU', 'APAC'] as const).map((m) => {
    const stops = [forge.latLng, ...via, MARKETS[m].latLng];
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < stops.length - 1; i++) pts.push(...arcPoints(stops[i], stops[i + 1], 0.12, 40));
    return pts;
  });
  return (
    <>
      {lanes.map((pts, i) => (
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        <Line key={i} ref={(r: any) => (ref.current[i] = r)} points={pts} color={color} lineWidth={1.6} dashed dashSize={0.08} gapSize={0.05} transparent opacity={0.85} />
      ))}
    </>
  );
}
