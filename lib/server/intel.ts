// Server-only helpers for the Live Intelligence layer (spec §18.3): keys never reach the client,
// lookups are rate-limited and cached, and no player-identifying data is logged.
import 'server-only';

const cache = new Map<string, { at: number; value: unknown }>();
export async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  const value = await fn();
  cache.set(key, { at: Date.now(), value });
  return value;
}

const buckets = new Map<string, { n: number; reset: number }>();
/** Fixed window limiter keyed by an opaque client token (hashed IP); default 10 lookups / hour. */
export function rateLimit(key: string, limit = 10, windowMs = 3_600_000): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now > b.reset) { buckets.set(key, { n: 1, reset: now + windowMs }); return true; }
  if (b.n >= limit) return false;
  b.n += 1;
  return true;
}

export async function clientKey(req: Request): Promise<string> {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip));
  return Buffer.from(buf).toString('hex').slice(0, 16);
}

// ───── Sayari ─────
let token: { value: string; exp: number } | null = null;
export async function sayariToken(): Promise<string> {
  if (token && Date.now() < token.exp) return token.value;
  const id = process.env.SAYARI_CLIENT_ID;
  const secret = process.env.SAYARI_CLIENT_SECRET;
  if (!id || !secret) throw new Error('Sayari credentials are not configured on the server.');
  const r = await fetch('https://api.sayari.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: id, client_secret: secret, audience: 'sayari.com', grant_type: 'client_credentials' }),
  });
  if (!r.ok) throw new Error(`Sayari auth failed (${r.status})`);
  const d = (await r.json()) as { access_token: string; expires_in: number };
  token = { value: d.access_token, exp: Date.now() + (d.expires_in - 60) * 1000 };
  return token.value;
}

export async function sayari<T>(path: string): Promise<T> {
  const t = await sayariToken();
  const r = await fetch(`https://api.sayari.com${path}`, { headers: { Authorization: `Bearer ${t}`, Accept: 'application/json' } });
  if (!r.ok) throw new Error(`Sayari request failed (${r.status})`);
  return (await r.json()) as T;
}

// Spec §18.2 mapping of Sayari risk factor IDs → game axes.
export function axisForFactor(id: string): string | null {
  if (/^forced_labor_|^exports_ilab_forced_labor/.test(id)) return 'LAB';
  if (id === 'exports_conflict_minerals') return 'CON';
  if (/^controlled_by_.*sanctioned|^export_to_sanctioned|^exports_to_sanctioned|^export_controls|^controlled_by_bis_meu/.test(id)) return 'SAN';
  if (['cpi_score', 'basel_aml', 'regulatory_action', 'chinese_state_owned'].includes(id)) return 'GOV';
  return null;
}

// ───── Tavily ─────
export async function tavilySearch(query: string): Promise<{ title: string; url: string }[]> {
  const key = process.env.TAVILY_API_KEY;
  if (!key) throw new Error('Tavily key not configured');
  const r = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ query, topic: 'news', max_results: 3, days: 30, include_answer: false }),
  });
  if (!r.ok) throw new Error(`Tavily failed (${r.status})`);
  const d = (await r.json()) as { results?: { title: string; url: string }[] };
  return (d.results ?? []).map((x) => ({ title: x.title, url: x.url }));
}
