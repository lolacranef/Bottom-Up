import * as THREE from 'three';

export const GLOBE_R = 2;

export function latLngToVec3(lat: number, lng: number, r = GLOBE_R): THREE.Vector3 {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

export function arcPoints(a: [number, number], b: [number, number], lift = 0.35, n = 64): THREE.Vector3[] {
  const va = latLngToVec3(a[0], a[1]).normalize();
  const vb = latLngToVec3(b[0], b[1]).normalize();
  const pts: THREE.Vector3[] = [];
  const angle = va.angleTo(vb);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const v = new THREE.Vector3().copy(va).lerp(vb, t);
    if (v.lengthSq() < 1e-6) v.set(0, 1, 0);
    v.normalize();
    const h = GLOBE_R * (1.01 + lift * Math.sin(Math.PI * t) * Math.min(1, angle / 1.2));
    pts.push(v.multiplyScalar(h));
  }
  return pts;
}

export const MARKETS: Record<'NA' | 'EU' | 'APAC', { name: string; latLng: [number, number] }> = {
  NA: { name: 'North America', latLng: [40.7, -74.0] },
  EU: { name: 'European Union', latLng: [51.9, 4.5] },
  APAC: { name: 'Asia-Pacific', latLng: [35.7, 139.7] },
};

/** Build an equirectangular land mask from world-atlas topology, plus a blurred glow map. */
export async function buildLandTextures(): Promise<{ mask: HTMLCanvasElement; glow: HTMLCanvasElement }> {
  const [{ feature }, topo] = await Promise.all([import('topojson-client'), import('world-atlas/land-50m.json')]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const world = (topo as any).default ?? topo;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const land = feature(world, world.objects.land) as any;
  const W = 4096;
  const H = 2048;
  const mask = document.createElement('canvas');
  mask.width = W;
  mask.height = H;
  const ctx = mask.getContext('2d')!;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  const px = (lng: number) => ((lng + 180) / 360) * W;
  const py = (lat: number) => ((90 - lat) / 180) * H;
  const polys: number[][][][] = land.geometry ? (land.geometry.type === 'Polygon' ? [land.geometry.coordinates] : land.geometry.coordinates) : land.features.flatMap((f: { geometry: { type: string; coordinates: number[][][][] } }) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates));
  for (const poly of polys) {
    ctx.beginPath();
    for (const ring of poly) {
      // unwrap longitudes across the antimeridian
      const pts: [number, number][] = [];
      let prev = ring[0][0];
      let off = 0;
      for (const [lng, lat] of ring) {
        if (lng - prev > 180) off -= 360;
        else if (prev - lng > 180) off += 360;
        prev = lng;
        pts.push([lng + off, lat]);
      }
      const span = pts[pts.length - 1][0] - pts[0][0];
      if (Math.abs(span) > 300) {
        // polar ring (Antarctica): close along the pole
        const poleLat = pts[0][1] < 0 ? -90 : 90;
        pts.push([pts[pts.length - 1][0], poleLat], [pts[0][0], poleLat]);
      }
      for (const shift of [-360, 0, 360]) {
        pts.forEach(([lng, lat], i) => (i ? ctx.lineTo(px(lng + shift), py(lat)) : ctx.moveTo(px(lng + shift), py(lat))));
        ctx.closePath();
      }
    }
    ctx.fill('evenodd');
  }
  const glow = document.createElement('canvas');
  glow.width = W / 4;
  glow.height = H / 4;
  const g = glow.getContext('2d')!;
  g.filter = 'blur(6px)';
  g.drawImage(mask, 0, 0, W / 4, H / 4);
  return { mask, glow };
}
