'use client';
// Shared flat world map helpers (equirectangular: x = longitude, y = −latitude) used by the voyage and the route planner.
import type { Pool } from '@/engine/types';

export const POOL_NAME: Record<Pool, string> = { NA: 'North America', EU: 'Europe', APAC: 'Asia-Pacific' };
export const POOL_COUNTRIES: Record<Pool, string[]> = {
  NA: ['United States of America', 'Canada', 'Mexico'],
  EU: ['Germany', 'France', 'Netherlands', 'Italy', 'Spain', 'Poland', 'Sweden', 'Belgium', 'Austria', 'Czechia', 'Denmark', 'Finland', 'Portugal', 'Ireland'],
  APAC: ['Japan', 'South Korea', 'Australia', 'China', 'India', 'Taiwan', 'Indonesia', 'Vietnam'],
};
export const POOL_PORTS: Record<Pool, { latLng: [number, number] }> = {
  NA: { latLng: [36, -100] },
  EU: { latLng: [51.9, 6] },
  APAC: { latLng: [30, 132] },
};
export const POOL_COLOR: Record<Pool, string> = { NA: '#FFD36B', EU: '#3CF2D6', APAC: '#FF8AD0' };
export const ROUTE_POINT: Record<string, [number, number]> = {
  route_suez: [29, 33], route_cape: [-35, 19], route_malacca: [2.5, 101.5], route_hormuz: [26.5, 56.3],
  route_panama: [9, -79.6], route_transpacific: [32, 178], route_nsr: [76, 100],
};

export type Geo = { name: string; d: string }[];
export function unwrapRing(ring: number[][]): number[][] {
  let prev = ring[0][0], shift = 0;
  return ring.map(([x, y]) => { const d = x + shift - prev; if (d > 180) shift -= 360; else if (d < -180) shift += 360; prev = x + shift; return [x + shift, y]; });
}
let geoCache: Promise<Geo> | null = null;
export function loadCountries(): Promise<Geo> {
  if (!geoCache) {
    geoCache = Promise.all([import('topojson-client'), import('world-atlas/countries-110m.json')]).then(([{ feature }, topo]) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const world = (topo as any).default ?? topo;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const fc = feature(world, world.objects.countries) as any;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return fc.features.map((f: any) => {
        const polys: number[][][][] = f.geometry?.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry?.type === 'MultiPolygon' ? f.geometry.coordinates : [];
        const d = polys.flatMap((poly) => poly.map((ring) => (ring[0][1] < -58 ? '' : 'M' + unwrapRing(ring).map(([x, y]) => `${x.toFixed(1)},${(-y).toFixed(1)}`).join('L') + 'Z'))).join('');
        return { name: f.properties?.name ?? '', d };
      });
    });
  }
  return geoCache;
}

export const unwrap = (lng: number, ref: number) => { let l = lng; while (l - ref > 180) l -= 360; while (ref - l > 180) l += 360; return l; };
export type Pt = [number, number]; // [x = lng, y = −lat]
export const bez = (a: Pt, c: Pt, b: Pt, t: number): Pt => [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]];
export const ctrl = (a: Pt, b: Pt): Pt => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0]; return [mx, my - Math.abs(dx) * 0.18]; };

