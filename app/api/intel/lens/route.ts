// The Intel Lens (spec §18.2): search_entities → user picks the legal entity → summary + risk flags.
import { NextResponse } from 'next/server';
import { axisForFactor, cached, clientKey, rateLimit, sayari } from '@/lib/server/intel';

export const dynamic = 'force-dynamic';

interface SayariEntity {
  id: string; label: string; type?: string; country?: string[] | string; countries?: string[];
  identifiers?: { value: string; type?: string; label?: string }[];
  risk?: Record<string, { value?: unknown; level?: string; metadata?: unknown }>;
}

const DEFS: Record<string, string> = {
  forced_labor_xinjiang_origin_direct: 'Sayari reports the entity is located in, or directly sources from, the Xinjiang region.',
  forced_labor_xinjiang_origin_subtier: 'Sayari reports Xinjiang-origin exposure somewhere upstream in the supply network.',
  forced_labor_uflpa_origin_direct: 'Sayari reports a direct link to an entity on the UFLPA Entity List.',
  forced_labor_uflpa_origin_subtier: 'Sayari reports an upstream (subtier) link to a UFLPA-listed entity.',
  exports_conflict_minerals: 'Sayari reports trade in minerals associated with conflict-affected areas.',
  regulatory_action: 'Sayari reports the entity has been subject to a regulatory action.',
  basel_aml: 'Country-level anti-money-laundering risk (Basel AML Index) for the entity’s jurisdiction.',
  cpi_score: 'Country-level perceived corruption (Transparency International CPI) for the entity’s jurisdiction.',
  chinese_state_owned: 'Sayari reports Chinese state ownership.',
};

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams.get('q');
  const id = url.searchParams.get('id');
  if (!rateLimit(await clientKey(req))) return NextResponse.json({ error: 'Lookup limit reached (10 per session). Try again later.' }, { status: 429 });
  try {
    if (q) {
      const d = await cached(`s:${q.toLowerCase()}`, 24 * 3600_000, () => sayari<{ data: SayariEntity[] }>(`/v1/search/entity?q=${encodeURIComponent(q)}&limit=8`));
      const candidates = (d.data ?? []).map((e) => ({
        id: e.id, label: e.label, type: e.type,
        country: Array.isArray(e.country) ? e.country.join(', ') : e.country ?? e.countries?.join(', '),
        identifiers: (e.identifiers ?? []).slice(0, 2).map((i) => `${i.label ?? i.type ?? 'ID'} ${i.value}`),
      }));
      return NextResponse.json({ candidates });
    }
    if (id) {
      const e = await cached(`e:${id}`, 24 * 3600_000, () => sayari<SayariEntity>(`/v1/entity/${encodeURIComponent(id)}`));
      const flags = Object.keys(e.risk ?? {})
        .map((f) => ({ id: f, axis: axisForFactor(f) }))
        .filter((f): f is { id: string; axis: string } => !!f.axis)
        .map((f) => ({ ...f, label: f.id.replace(/_/g, ' '), definition: DEFS[f.id] }));
      return NextResponse.json({
        label: e.label,
        country: Array.isArray(e.country) ? e.country.join(', ') : e.country ?? e.countries?.join(', '),
        flags,
        retrieved: new Date().toISOString().slice(0, 10),
        url: `https://graph.sayari.com/resource/entity/${e.id}`,
      });
    }
    return NextResponse.json({ error: 'Provide q or id' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
