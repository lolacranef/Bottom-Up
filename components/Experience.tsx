'use client';
// Persistent canvas + route-like stage machine (spec §5, §19.2). The 3D camera flies between stage
// rigs while the UI cross-dissolves; there are no hard page loads.
import dynamic from 'next/dynamic';
import { useEffect } from 'react';
import { audio } from '@/lib/audio';
import { useGame, type Stage } from '@/lib/store';
import { AdjustStage, AtlasStage, ExtractionStage, ForgeStage, PassageStage, RefineryStage } from './stages/Build';
import { DiveOverlay } from './stages/Dive';
import { ReckoningStage, UnveilingStage } from './stages/Finale';
import { DrawStage, EnvoyStage, HouseStage, ManifestStage, Threshold } from './stages/Intro';
import { EventStage, MarketStage, PreviewStage, RevealStage, VoyageStage } from './stages/Round';
import { Cursor } from './ui/Cursor';
import { HUD } from './ui/HUD';
import { IntelLens } from './ui/IntelLens';

const Scene = dynamic(() => import('./scene/Scene'), { ssr: false });

const STAGES: Record<Stage, () => React.ReactNode> = {
  threshold: Threshold, envoy: EnvoyStage, house: HouseStage, draw: DrawStage, manifest: ManifestStage,
  atlas: AtlasStage, extraction: ExtractionStage, refinery: RefineryStage, forge: ForgeStage, passage: PassageStage,
  preview: PreviewStage, voyage: VoyageStage, market: MarketStage, reveal: RevealStage, event: EventStage, adjust: AdjustStage, reckoning: ReckoningStage, unveiling: UnveilingStage,
};

const SR: Partial<Record<Stage, string>> = {
  atlas: 'Site Atlas. Choose a mine site for each mineral. Each option lists cost, grade and an ethics score; higher ethics means lower risk.',
  market: 'Sales report. Units sold, revenue, costs and profit, compared with your competitors.',
  voyage: 'Your shipment is travelling to your markets.',
  event: 'A real-world problem has arisen. Read it and choose how to respond.',
  reckoning: 'The Reckoning. Final Enduring Value weighs realized cash against the expected liability tail.',
};

export default function Experience() {
  const stage = useGame((s) => s.stage);
  const game = useGame((s) => s.game);
  const reduced = useGame((s) => s.settings.reducedMotion);
  const setSettings = useGame((s) => s.setSettings);
  const go = useGame((s) => s.go);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setSettings({ reducedMotion: true });
  }, [setSettings]);
  useEffect(() => { document.documentElement.classList.toggle('reduced', reduced); }, [reduced]);
  useEffect(() => { audio.setMuted(useGame.getState().settings.muted); }, []);

  // guard: game stages require a game
  const needsGame = !['threshold', 'envoy', 'house', 'draw', 'manifest'].includes(stage);
  useEffect(() => { if (needsGame && !game) go('threshold'); }, [needsGame, game, go]);

  const Comp = STAGES[stage];
  return (
    <main>
      <Scene />
      <div className="overlay">
        <HUD />
        <div key={stage} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <div className="sr-only" aria-live="polite">{SR[stage] ?? stage}</div>
          {(!needsGame || game) && <Comp />}
        </div>
        <IntelLens />
        <DiveOverlay />
      </div>
      {!reduced && <Cursor />}
    </main>
  );
}
