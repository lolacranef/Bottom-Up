<p align="center"><img src="public/brand/logo-lockup.png" alt="Provenance" width="560"></p>

# PROVENANCE
### *A Game of Luminous Supply*

> Build a product from the bedrock up. Choose where the earth is opened, who refines it, who forges it, and which seas carry it. Every choice glows, or bleeds. Rivals are watching. The market remembers.

A cinematic strategy game about critical-mineral supply chains. You build a real product from real mine sites, refiners, factories and shipping routes. Every option carries a cost and a 2026 geopolitical and human-rights risk profile. The scoring engine is built so that **ethical sourcing always wins on Enduring Value**, even though the cheap, risky chain usually leads on cash mid-game.

The full design spec is in [`docs/PROVENANCE_Game_Design_Spec.md`](docs/PROVENANCE_Game_Design_Spec.md).

## Play it

**Live:** https://lolacranef.github.io/Bottom-Up/ (deployed by GitHub Pages on every push to `main`; the static build omits the optional Live Intelligence proxy).

## Run it locally

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # balance tests (spec §21.1)
npm run calibrate    # full balance report across difficulties and products
npm run build
```

Optional Live Intelligence (spec §18): copy `.env.example` to `.env.local` and set `TAVILY_API_KEY` and/or `SAYARI_CLIENT_ID` + `SAYARI_CLIENT_SECRET`. Keys stay server-side; the browser only talks to `/api/intel/*`. Without keys, the Wire ticker falls back to the sourced static anchors.

## What's in the build

**The guided journey (spec §5).** Threshold → Envoy → House (Spin the Loom) → Product Draw (Spin the Orrery) → Manifest → Site Atlas → Extraction → Refinery → Forge → Passage → Market Open → Salon of Mirrors → World Event → Adjust (rounds 2–5) → Reckoning → Unveiling. A single persistent WebGL canvas flies the camera between stage rigs while the UI cross-dissolves. There are no hard page loads.

**The Veyra Lens (spec §3).** Real coastlines from Natural Earth (`world-atlas`) rendered as moss-light continents over a caustic indigo ocean. Floating crystal lodestones hover over every real site in their mineral's signature glow. Each lodestone has an aurora or ember halo keyed to its risk. Chokepoint rings flare during events, light-ribbon shipping lanes run through the chosen route, and bloom, grain, vignette and event chromatic aberration finish the image.

**Engine (`engine/`, pure TypeScript, spec §10–§15):**

| Module | What it does |
|---|---|
| `data/` | 85 mine sites, 7 refiners, 6 forges, 3 carriers, 7 routes, 6 products, 8 Envoys, 16 events, Appendix A sources |
| `risk.ts` | Six risk axes and the E formula. `mkRisk()` reproduces each spec-table E exactly from a plausible radar shape |
| `scoring.ts` | Chain components, E_chain with weakest-link penalty, round economy, WACC, longevity, liability tail, stranded assets, Enduring Value |
| `game.ts` | Round loop, exposure-weighted event draws with a seeded RNG, effects, switching costs, audits, Envoy perks |
| `bots.ts` | Vanta / Orrin & Sable / House Calder / Verity Trust: softmax choice, information handicap, ethics ceilings |
| `titles.ts` | Strategy-title rules engine and character reads |
| `sim.ts` | Headless simulation, used by the tests and the calibration script |

**Balance tests (spec §21.1), all passing:**

| Test | Result |
|---|---|
| Dominance: `E_A − E_B ≥ 10 ⇒ EV_A > EV_B` over 10,000 random pairs, all 6 products | 0 violations |
| Luck-insensitivity: fixed ethical vs extractive chains over 3 × 1,000 event seeds | never flips |
| Affordability: max-ethics build fits the round-1 budget, every product | passes |
| Win rates at Envoy (default) difficulty | ethical 82% · mixed 34% · extractive 0% (targets 80–90 / 30–45 / ≤10) |
| Temptation: lowest-E chain leads on cash after round 2 | 68% (target ≥ 60%) |
| Title coverage: every title reachable, none above 30% | passes |

**Also included:** Envoy perks; hidden "violet smoke" subtier risk, revealed by audits, events or the Cartographer; 70/30 site blending; market allocation with UFLPA lockouts; the Salon of Mirrors with whisper lines and the Global Ethics Index; event tablets with real anchors and sources; the Reckoning's balance-scale cinematic with an axis-by-axis liability tail, a "what it really cost" breakdown, a single-swap counterfactual and a real-world note; procedural hero renders with purity rendering (cracks and smoke on low-E products); a 1080×1350 shareable title card; synthesized audio; a glowing cursor with a trail; reduced-motion mode; keyboard navigation; screen-reader text; the Daily Expedition seed; local title collection with two Envoys locked until earned; the Tavily "Wire" and the Sayari "Intel Lens" behind a rate-limited, cached server proxy.

## Design decisions to review

- **Liability tail** is `22 × (100 − E_chain)`, apportioned across axes by weighted chain risk. An E-consistent tail of this size is what makes the dominance guarantee hold at 100%. Spec §12.2 lists the components but leaves the constants open. Dirty chains end with strongly negative Enduring Value.
- **The Steward bot has two moods** each game: devout (about 32%) plays near its ceiling, and wavering over-pays on audits and mis-allocates markets. A single fixed Steward could not satisfy the ethical 80–90% and mixed 30–45% win-rate targets at the same time.
- **Title rules** were tightened so none exceeds 30%: Gilded Ghost requires leading on cash; Admiral of the Midnight Fleet requires at most two sanctions-exposed sources (more makes you a Sanctioned Alchemist); Hedged Pragmatist is E 40–70 with ≥ 2 blended minerals; Chokepoint Gambler requires a contested-chokepoint route. Two hidden fallback titles were added: *The Steady Hand* and *The Unwritten Ledger*.
- **Supply cuts** are buffered: production loss = 35% of the worst mineral's cut + 65% of the BOM-weighted cut. Without the buffer, one offline mine zeroes all revenue.
- **Routing** uses one page with a stage machine instead of 15 App Router routes. This keeps camera continuity and avoids broken deep links into mid-game state.

## Data integrity

Site, event and dossier facts from the spec carry their Appendix A sources. Minerals that the product BOMs need but the spec doesn't tabulate are authored from general knowledge and flagged `verify: true`, which the UI shows. These are manganese, tungsten, gallium, silver, steel, barium, molybdenum and some gem/platinum sites. So are the approximate top-producer shares marked ≈ on the Manifest, and every item in the spec's own "verify before release" list. All refiners, manufacturers and carriers are fictional archetypes. Real companies appear only in the opt-in Intel Lens, attributed to Sayari.

## Not yet built (roadmap phases 6–8)

- Real-time multiplayer Salons (Colyseus, commit-reveal, shared capacity). The buttons are present but disabled.
- Supabase persistence: global Daily Expedition leaderboard and the Codex browser.
- Rapier gem physics, GSAP rigs, authored GLB hero models and KTX2 textures. Procedural stand-ins are used now.
- Sayari endpoint paths follow the public v1 API but haven't been exercised against live credentials.
