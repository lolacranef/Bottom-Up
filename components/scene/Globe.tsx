'use client';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLOBE_R, buildLandTextures } from '@/lib/geo';

const vert = /* glsl */ `
  varying vec2 vUv; varying vec3 vNormal; varying vec3 vView;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vView = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }`;

// The Veyra Lens: moss-light continents, coral-light coasts, luminous glass oceans.
const frag = /* glsl */ `
  uniform sampler2D uMask; uniform sampler2D uGlow; uniform float uTime; uniform float uDim; uniform float uReady;
  varying vec2 vUv; varying vec3 vNormal; varying vec3 vView;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }
  void main() {
    float land = texture2D(uMask, vUv).r * uReady;
    float glow = texture2D(uGlow, vUv).r * uReady;
    float coast = clamp(glow * (1.0 - land) * 3.0, 0.0, 1.0);
    float fres = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.5);
    vec2 p = vUv * vec2(48.0, 24.0);
    // ocean caustics
    float c1 = fbm(p + vec2(uTime * 0.05, uTime * 0.03));
    float c2 = fbm(p * 1.7 - vec2(uTime * 0.04, 0.0));
    float caustic = pow(abs(sin((c1 - c2) * 9.0)), 12.0);
    // luminous glass ocean: light seems to pass through its face, deepening to violet at the limb
    float facing = max(dot(vNormal, vView), 0.0);
    vec3 deep = vec3(0.07, 0.10, 0.32), bright = vec3(0.19, 0.34, 0.68), lilac = vec3(0.34, 0.28, 0.72);
    vec3 ocean = mix(deep, bright, smoothstep(0.05, 1.0, facing) * 0.75 + c1 * 0.25);
    ocean = mix(ocean, lilac, 0.12 + 0.30 * (1.0 - facing));
    ocean += vec3(0.55, 0.80, 1.0) * pow(caustic, 2.0) * 0.12;
    // glass sheen: a soft highlight from the upper left of the viewer
    vec3 H = normalize(normalize(vView + vec3(-0.35, 0.55, 0.0)) + vView);
    float nh = max(dot(vNormal, H), 0.0);
    ocean += vec3(0.88, 0.90, 1.0) * (pow(nh, 90.0) * 0.32 + pow(nh, 10.0) * 0.05);
    // living moss topography
    float topo = fbm(vUv * vec2(140.0, 70.0));
    float vein = smoothstep(0.62, 0.66, fbm(vUv * vec2(60.0, 30.0) + uTime * 0.01));
    float pulse = 0.85 + 0.15 * sin(uTime * 0.6 + topo * 6.0);
    vec3 moss = mix(vec3(0.03, 0.12, 0.10), vec3(0.12, 0.62, 0.52), topo) * pulse;
    moss += vec3(0.6, 0.95, 0.9) * vein * 0.25;
    vec3 col = mix(ocean, moss, land);
    col += vec3(0.24, 0.95, 0.84) * coast * 0.55 + vec3(0.73, 0.64, 1.0) * coast * coast * 0.25;
    col += vec3(0.48, 0.55, 1.0) * fres * 0.5;
    col *= uDim;
    // colors above are authored in display (sRGB) space; convert to linear for the renderer
    gl_FragColor = vec4(pow(max(col, 0.0), vec3(2.2)), 1.0);
  }`;

const atmoVert = /* glsl */ `
  varying vec3 vNormal; varying vec3 vView;
  void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vNormal = normalize(mat3(modelMatrix)*normal); vView = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp; }`;
const atmoFrag = /* glsl */ `
  uniform float uDim; varying vec3 vNormal; varying vec3 vView;
  void main(){
    // back faces: d → 0 at the outer silhouette, negative toward the globe; soft halo that fades outward
    float d = dot(vNormal, vView);
    float f = pow(clamp(-d * 1.9, 0.0, 1.0), 2.4);
    vec3 c = mix(vec3(0.73,0.64,1.0), vec3(0.24,0.95,0.84), f);
    gl_FragColor = vec4(c * f * 0.9 * uDim, f * 0.85 * uDim); }`;

export function Globe({ dim = 1, children }: { dim?: number; children?: React.ReactNode }) {
  const [tex, setTex] = useState<{ mask: THREE.Texture; glow: THREE.Texture } | null>(null);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const atmo = useRef<THREE.ShaderMaterial>(null);
  const ready = useRef(0);

  useEffect(() => {
    let alive = true;
    buildLandTextures().then(({ mask, glow }) => {
      if (!alive) return;
      const m = new THREE.CanvasTexture(mask);
      const g = new THREE.CanvasTexture(glow);
      m.anisotropy = 8;
      m.colorSpace = g.colorSpace = THREE.NoColorSpace;
      setTex({ mask: m, glow: g });
    });
    return () => { alive = false; };
  }, []);

  const uniforms = useMemo(() => ({
    uMask: { value: null as THREE.Texture | null }, uGlow: { value: null as THREE.Texture | null },
    uTime: { value: 0 }, uDim: { value: 1 }, uReady: { value: 0 },
  }), []);
  const atmoUniforms = useMemo(() => ({ uDim: { value: 1 } }), []);

  useEffect(() => {
    if (!tex) return;
    uniforms.uMask.value = tex.mask;
    uniforms.uGlow.value = tex.glow;
    if (mat.current) {
      mat.current.uniforms.uMask.value = tex.mask;
      mat.current.uniforms.uGlow.value = tex.glow;
      mat.current.needsUpdate = true;
    }
  }, [tex, uniforms]);

  useFrame((_, dt) => {
    const u = mat.current?.uniforms ?? uniforms;
    u.uTime.value += dt;
    // "ignites region by region": ramp land in once the topology has been drawn
    if (u.uMask.value) ready.current = Math.min(1, ready.current + dt * 0.35);
    u.uReady.value = ready.current;
    u.uDim.value += (dim - u.uDim.value) * Math.min(1, dt * 2);
    if (atmo.current) atmo.current.uniforms.uDim.value = u.uDim.value;
  });

  return (
    <group>
      <mesh>
        <sphereGeometry args={[GLOBE_R, 128, 128]} />
        <shaderMaterial ref={mat} vertexShader={vert} fragmentShader={frag} uniforms={uniforms} />
      </mesh>
      <mesh scale={1.09}>
        <sphereGeometry args={[GLOBE_R, 64, 64]} />
        <shaderMaterial ref={atmo} vertexShader={atmoVert} fragmentShader={atmoFrag} uniforms={atmoUniforms} transparent side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {children}
    </group>
  );
}
