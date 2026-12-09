// The Wire (spec §18.1): recent headlines for the volatile (⟳) event items, cached 24h, static fallback.
import { NextResponse } from 'next/server';
import { EVENTS } from '@/engine/data/events';
import { cached, tavilySearch } from '@/lib/server/intel';

export const dynamic = 'force-dynamic';

const QUERIES: { topic: string; q: string }[] = [
  { topic: 'Cobalt', q: 'DRC cobalt export quota' },
  { topic: 'Export controls', q: 'China rare earth export controls suspension' },
  { topic: 'Red Sea', q: 'Red Sea Houthi shipping' },
  { topic: 'UFLPA', q: 'UFLPA entity list additions' },
  { topic: 'Myanmar', q: 'Kachin rare earth' },
];

export async function GET() {
  const fallback = EVENTS.filter((e) => e.volatile).map((e) => ({ title: `${e.title}: ${e.anchor}`, topic: e.category }));
  if (!process.env.TAVILY_API_KEY) return NextResponse.json({ live: false, items: fallback });
  try {
    const items = await cached('wire', 24 * 3600_000, async () => {
      const all = await Promise.all(QUERIES.map(async ({ topic, q }) => (await tavilySearch(q)).slice(0, 2).map((r) => ({ ...r, topic, source: new URL(r.url).hostname }))));
      return all.flat();
    });
    return NextResponse.json({ live: true, items: items.length ? items : fallback });
  } catch {
    return NextResponse.json({ live: false, items: fallback });
  }
}
