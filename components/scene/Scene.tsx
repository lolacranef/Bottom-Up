'use client';
import { OrbitControls, Sparkles, Stars } from '@react-three/drei';
import { EventRise, MiningFX } from './MiningFX';
import { EVENT_PLACE } from '@/components/vista/Vista';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, ChromaticAberration, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { EVENT_BY_ID } from '@/engine/data/events';
import { CHOKEPOINTS, PROCESSOR_BY_ID, REFINERS, FORGES, ROUTE_BY_ID } from '@/engine/data/processors';
import { SITES, SITE_BY_ID, sitesFor } from '@/engine/data/sites';
import { ethicsOf } from '@/engine/risk';
import type { Chain } from '@/engine/types';
import { latLngToVec3 } from '@/lib/geo';
import { useGame, type Stage } from '@/lib/store';
import { Globe } from './Globe';
import { Beacon, Chokepoints, ShippingLanes, SiteField } from './Lodestones';
import { ProductHero } from './ProductHero';
import { chainComponents, eChainOf } from '@/engine/scoring';

const RIG: Record<Stage, { dist: number; dim: number; auto: boolean; offset?: [number, number] }> = {
  threshold: { dist: 7.2, dim: 0.7, auto: true },
  envoy: { dist: 9.5, dim: 0.35, auto: true, offset: [0, -1.2] },
  house: { dist: 9.5, dim: 0.35, auto: true, offset: [0, -1.2] },
  draw: { dist: 10, dim: 0.3, auto: true, offset: [0, -1.2] },
  manifest: { dist: 7, dim: 0.7, auto: true },
  atlas: { dist: 5.0, dim: 1, auto: false },
  extraction: { dist: 4.1, dim: 0.85, auto: false },
  refinery: { dist: 5.4, dim: 1, auto: false },
  forge: { dist: 5.6, dim: 1, auto: false },
  passage: { dist: 6.6, dim: 1, auto: false },
  market: { dist: 9, dim: 0.25, auto: true },
  voyage: { dist: 9.5, dim: 0.2, auto: true },
  reveal: { dist: 8.5, dim: 0.45, auto: true },
  event: { dist: 6.2, dim: 0.85, auto: false },
  adjust: { dist: 5.8, dim: 1, auto: false },
  reckoning: { dist: 10, dim: 0.15, auto: true },
  preview: { dist: 5, dim: 0, auto: false },
  unveiling: { dist: 5, dim: 0, auto: false },
};

function focusLatLng(stage: Stage, focus: string | undefined, draft: Chain, eventFlare: string[], eventIds?: string[]): [number, number] | undefined {
  if (stage === 'event' && eventIds?.[0] && EVENT_PLACE[eventIds[0]]) return EVENT_PLACE[eventIds[0]].latLng;
  if (stage === 'event' && eventFlare[0]) return CHOKEPOINTS[eventFlare[0]]?.latLng;
  if (focus) {
    const s = SITE_BY_ID[focus];
    if (s) return s.latLng;
    const p = PROCESSOR_BY_ID[focus];
    if (p && (p.latLng[0] !== 0 || p.latLng[1] !== 0)) return p.latLng;
    const r = ROUTE_BY_ID[focus];
    if (r?.chokepoints[0]) return CHOKEPOINTS[r.chokepoints[0]].latLng;
  }
  if (stage === 'extraction') {
    const first = Object.values(draft.sites)[0]?.[0];
    if (first) return SITE_BY_ID[first.siteId]?.latLng;
  }
  if (stage === 'forge' && draft.forge) return PROCESSOR_BY_ID[draft.forge].latLng;
  return undefined;
}

function CameraRig({ stage, target, reduced, diving }: { stage: Stage; target?: [number, number]; reduced: boolean; diving?: boolean }) {
  const { camera } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  const animating = useRef(true);
  const rig = RIG[stage];
  const goal = useMemo(() => {
    if (stage === 'unveiling' || stage === 'preview') return new THREE.Vector3(0, 1.9, 4.4);
    const dir = target ? latLngToVec3(target[0], target[1], 1).normalize() : camera.position.clone().normalize();
    // tilt slightly north for a pleasing three-quarter view; in extraction tilt south so the mine sits above the panel
    if (diving) return dir.normalize().multiplyScalar(2.35);
    if (stage === 'extraction') dir.y -= 0.22; else dir.y += 0.15;
    return dir.normalize().multiplyScalar(rig.dist);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, target?.[0], target?.[1], diving]);

  useEffect(() => { animating.current = true; }, [goal]);

  useFrame((_, dt) => {
    if (!animating.current) return;
    const k = reduced ? 1 : Math.min(1, dt * (diving ? 2.4 : 1.6));
    // move along the sphere (slerp-ish) so flights arc around the globe instead of through it
    const cur = camera.position.clone();
    const len = THREE.MathUtils.lerp(cur.length(), goal.length(), k);
    const dir = cur.normalize().lerp(goal.clone().normalize(), k).normalize();
    camera.position.copy(dir.multiplyScalar(len));
    camera.lookAt(0, 0, 0);
    controls.current?.update();
    if (camera.position.distanceTo(goal) < 0.02) animating.current = false;
  });

  return (
    <OrbitControls
      ref={controls}
      enablePan={false}
      enableZoom={stage !== 'unveiling' && stage !== 'preview'}
      minDistance={diving ? 2.2 : 3}
      maxDistance={12}
      enableDamping
      dampingFactor={0.06}
      rotateSpeed={0.5}
      autoRotate={rig.auto && !reduced && !diving}
      autoRotateSpeed={0.35}
      onStart={() => { animating.current = false; }}
    />
  );
}

function World() {
  const stage = useGame((s) => s.stage);
  const focus = useGame((s) => s.focus);
  const draft = useGame((s) => s.draft);
  const atlasMineral = useGame((s) => s.atlasMineral);
  const game = useGame((s) => s.game);
  const lastEvents = useGame((s) => s.lastEvents);
  const results = useGame((s) => s.results);
  const reduced = useGame((s) => s.settings.reducedMotion);
  useGame((s) => s.tick);
  const set = useGame((s) => s.set);

  const chosenSites = useMemo(() => new Set(Object.values(draft.sites).flatMap((x) => (x ?? []).map((y) => y.siteId))), [draft]);
  const flare = useMemo(() => {
    if (stage !== 'event' || !lastEvents) return [] as string[];
    const out: string[] = [];
    for (const id of lastEvents.eventIds) {
      if (id === 'E4') out.push('bab_el_mandeb', 'suez');
      if (id === 'E12') out.push('nsr');
      if (id === 'E2' || id === 'E5') out.push('malacca');
    }
    return out;
  }, [stage, lastEvents]);

  const dive = useGame((s) => s.dive);
  const diveTarget = dive ? (SITE_BY_ID[dive.id]?.latLng ?? (PROCESSOR_BY_ID[dive.id] && (PROCESSOR_BY_ID[dive.id].latLng[0] || PROCESSOR_BY_ID[dive.id].latLng[1]) ? PROCESSOR_BY_ID[dive.id].latLng : undefined)
    ?? (draft.forge ? PROCESSOR_BY_ID[draft.forge]?.latLng : undefined)) : undefined;
  const target = diveTarget ?? focusLatLng(stage, focus, draft, flare, lastEvents?.eventIds);
  const rig = RIG[stage];

  const humanE = useMemo(() => {
    if (!game) return 60;
    const r = results?.find((x) => x.playerId === 'human');
    if (r) return r.reckoning.eChain;
    return eChainOf(chainComponents(draft, game.product));
  }, [game, results, draft]);

  let fieldIds: string[] = [];
  let dimOthers = false;
  if (stage === 'threshold' || stage === 'manifest' || stage === 'envoy' || stage === 'house' || stage === 'draw' || stage === 'reveal' || stage === 'reckoning' || stage === 'voyage' || stage === 'market') {
    fieldIds = game ? game.product.bom.flatMap((b) => sitesFor(b.mineral).map((s) => s.id)) : SITES.map((s) => s.id);
    dimOthers = true;
  } else if ((stage === 'atlas' || stage === 'adjust') && atlasMineral) {
    fieldIds = Array.from(new Set([...sitesFor(atlasMineral).map((s) => s.id), ...chosenSites]));
  } else if (stage !== 'unveiling' && stage !== 'preview') {
    fieldIds = Array.from(chosenSites);
  }

  const showRefiners = stage === 'refinery' || stage === 'adjust';
  const showForges = stage === 'forge' || stage === 'adjust';
  const showLanes = ['passage', 'event', 'adjust'].includes(stage);

  return (
    <>
      <CameraRig stage={stage} target={target} reduced={reduced} diving={!!dive} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[5, 3, 5]} intensity={1.4} color="#EAF8FF" />
      <pointLight position={[-6, -2, -4]} intensity={30} color="#7A2BD6" />
      <Stars radius={60} depth={40} count={reduced ? 1500 : 5000} factor={3} saturation={0} fade speed={reduced ? 0 : 0.5} />
      {stage !== 'unveiling' && stage !== 'preview' && (
        <Globe dim={rig.dim}>
          <SiteField
            siteIds={fieldIds}
            selected={new Set([...chosenSites, ...(focus && SITE_BY_ID[focus] ? [focus] : [])])}
            dimOthers={dimOthers}
            onPick={(id) => {
              if (stage === 'atlas' || stage === 'adjust') { set({ atlasMineral: SITE_BY_ID[id].mineral }); useGame.getState().openDive(id, 'mine'); }
            }}
          />
          {showRefiners && REFINERS.map((r) => <Beacon key={r.id} latLng={r.latLng} E={ethicsOf(r.risk)} label={r.brand} />)}
          {showForges && FORGES.map((r) => <Beacon key={r.id} latLng={r.latLng} E={ethicsOf(r.risk)} label={r.brand} />)}
          {!showRefiners && Object.values(draft.refiners).map((id) => id && <Beacon key={`r-${id}`} latLng={PROCESSOR_BY_ID[id].latLng} E={ethicsOf(PROCESSOR_BY_ID[id].risk)} />)}
          {!showForges && draft.forge && <Beacon latLng={PROCESSOR_BY_ID[draft.forge].latLng} E={ethicsOf(PROCESSOR_BY_ID[draft.forge].risk)} />}
          <Chokepoints flare={flare} />
          {showLanes && <ShippingLanes forgeId={draft.forge} routeId={draft.route} carrierId={draft.carrier} />}
          {stage === 'extraction' && focus && SITE_BY_ID[focus] && (
            <MiningFX key={focus} latLng={SITE_BY_ID[focus].latLng} method={SITE_BY_ID[focus].method} mineral={SITE_BY_ID[focus].mineral} reduced={reduced} />
          )}
          {stage === 'event' && lastEvents && lastEvents.eventIds.map((id) => EVENT_PLACE[id] && (
            <EventRise key={id} latLng={EVENT_PLACE[id].latLng} positive={!!EVENT_BY_ID[id].positive} />
          ))}
          {!reduced && <Sparkles count={160} scale={7} size={2.2} speed={0.25} color="#3CF2D6" opacity={0.5} />}
        </Globe>
      )}
      {(stage === 'unveiling' || stage === 'preview') && game && <ProductHero product={game.product} E={humanE} />}
      <Effects stage={stage} reduced={reduced} hasEvent={!!lastEvents && stage === 'event' && lastEvents.hits.some((h) => h.playerId === 'human' && !EVENT_BY_ID[h.eventId].positive)} />
    </>
  );
}

function Effects({ stage, reduced, hasEvent }: { stage: Stage; reduced: boolean; hasEvent: boolean }) {
  const offset = useMemo(() => new THREE.Vector2(0.0012, 0.0012), []);
  if (reduced) {
    return (
      <EffectComposer>
        <Bloom intensity={0.8} luminanceThreshold={0.25} mipmapBlur />
        <Vignette darkness={0.6} offset={0.3} />
      </EffectComposer>
    );
  }
  return (
    <EffectComposer>
      <Bloom intensity={stage === 'unveiling' || stage === 'preview' ? 1.4 : 1.05} luminanceThreshold={0.2} luminanceSmoothing={0.4} mipmapBlur />
      <ChromaticAberration offset={hasEvent ? offset : new THREE.Vector2(0, 0)} radialModulation={false} modulationOffset={0} />
      <Noise opacity={0.035} premultiply />
      <Vignette darkness={0.55} offset={0.3} />
    </EffectComposer>
  );
}

const skyVert = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const skyFrag = `varying vec3 vDir;
void main(){
  float y = vDir.y * 0.5 + 0.5;
  vec3 top = vec3(0.0015, 0.0020, 0.0130);   // blue-black
  vec3 mid = vec3(0.0035, 0.0018, 0.0120);   // purple-black
  vec3 low = vec3(0.0050, 0.0015, 0.0095);   // plum-black
  vec3 c = mix(low, mid, smoothstep(0.0, 0.5, y));
  c = mix(c, top, smoothstep(0.5, 1.0, y));
  // faint violet nebula band
  float band = exp(-pow((vDir.y + 0.35 * vDir.x) * 3.0, 2.0));
  c += vec3(0.0030, 0.0012, 0.0060) * band;
  gl_FragColor = vec4(c, 1.0);
}`;
function Sky() {
  return (
    <mesh renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[150, 48, 32]} />
      <shaderMaterial vertexShader={skyVert} fragmentShader={skyFrag} side={THREE.BackSide} depthWrite={false} />
    </mesh>
  );
}

export default function Scene() {
  return (
    <div className="canvas-wrap" aria-hidden="true">
      <Canvas camera={{ position: [0, 1.5, 7.2], fov: 42, near: 0.1, far: 200 }} dpr={[1, 2]} gl={{ antialias: true, powerPreference: 'high-performance' }}>
        <color attach="background" args={['#08071A']} />
        <fog attach="fog" args={['#08071A', 14, 40]} />
        <Sky />
        <World />
      </Canvas>
    </div>
  );
}
