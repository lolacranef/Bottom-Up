# PROVENANCE
### *A Game of Luminous Supply*

> Build a product from the bedrock up. Choose where the earth is opened, who refines it, who forges it, and which seas carry it. Every choice glows, or bleeds. Rivals are watching. The market remembers.

**Document type:** Build-ready game design & technical specification
**Version:** 1.0 · December 8, 2026
**Author:** Lola Crane-Flores
**Intended stack:** Web (desktop-first, responsive), Three.js / React Three Fiber, real-time multiplayer with bot fallback, optional live risk intelligence via Sayari + Tavily

---

## Table of Contents

1. [Vision & Core Thesis](#1-vision--core-thesis)
2. [Experience Pillars](#2-experience-pillars)
3. [Art Direction: The Veyra Lens](#3-art-direction-the-veyra-lens)
4. [Typography & Luxury Brand System](#4-typography--luxury-brand-system)
5. [The Guided Journey (Page-by-Page Flow)](#5-the-guided-journey-page-by-page-flow)
6. [Characters: The Envoys](#6-characters-the-envoys)
7. [Product Cards](#7-product-cards)
8. [Mine Sites: Real Geographies, Real Risk](#8-mine-sites-real-geographies-real-risk)
9. [Refiners, Manufacturers & Shipping](#9-refiners-manufacturers--shipping)
10. [Risk Model](#10-risk-model)
11. [Event Deck: Live Geopolitics](#11-event-deck-live-geopolitics)
12. [Economy & Scoring: Why Ethics Always Wins](#12-economy--scoring-why-ethics-always-wins)
13. [Rivals: Multiplayer & Bot Design](#13-rivals-multiplayer--bot-design)
14. [Round Reveal: Seeing Rival Strategies](#14-round-reveal-seeing-rival-strategies)
15. [The Reckoning: End-Game Breakdown & Strategy Titles](#15-the-reckoning-end-game-breakdown--strategy-titles)
16. [Simulation Scenes: Mining → Product](#16-simulation-scenes-mining--product)
17. [Engagement & "Addiction" Loops (Ethical by Design)](#17-engagement--addiction-loops-ethical-by-design)
18. [Live Intelligence Layer (Sayari + Tavily)](#18-live-intelligence-layer-sayari--tavily)
19. [Technical Architecture](#19-technical-architecture)
20. [Data Schemas](#20-data-schemas)
21. [Balancing & Test Plan](#21-balancing--test-plan)
22. [Audio Design](#22-audio-design)
23. [Accessibility & Performance](#23-accessibility--performance)
24. [IP & Content Guardrails](#24-ip--content-guardrails)
25. [Build Roadmap](#25-build-roadmap)
26. [Appendix A: Research Sources](#appendix-a-research-sources)

---

## 1. Vision & Core Thesis

**PROVENANCE** is a luxury, cinematic, multiplayer strategy game in which each player builds a real product (an EV battery, a smartphone, a fusion magnet, and so on) starting from **upstream raw materials**. Players pick mine sites from a short list of **real, feasible geographies**, then choose refiners, manufacturers and shipping lines. Every option carries a **cost** and a **geopolitical / human-rights risk profile** taken from the world as it is in 2026.

**The thesis the game proves, by construction:**

> Ethical sourcing costs more up front, and it is *always* the better investment once risk, market access, cost of capital and longevity are priced in.

The scoring engine (Section 12) is built so that a competent ethical strategy **always** beats a comparably competent extractive strategy on final **Enduring Value**. Short-term luck can put a low-cost, high-risk player ahead mid-game, which keeps the tension, but the **Reckoning** prices in the risk they never paid for. The lesson lands because the player *feels* the temptation first.

**Audience:** graduate students in global affairs / supply-chain / ESG / compliance courses, analysts and policy teams, plus general players drawn in by the visuals.

**Session length:** 25–40 minutes (5 rounds). A "Quick Run" mode of 3 rounds runs about 15 minutes.

---

## 2. Experience Pillars

| Pillar | What it means in practice |
|---|---|
| **Luxury** | Slow, confident motion. Deep blacks, iridescent accents, generous negative space, editorial type. Nothing cheap: no stock icons, no default UI. |
| **Wonder** | Every stage is a cinematic 3D scene: floating ore islands, crystalline refineries, bioluminescent oceans. The minerals look like treasure. |
| **Truth** | Geographies, chokepoints, sanctions regimes, conflict actors and labor-rights issues are real and sourced. Visual fantasy sits on factual bones. |
| **Tension** | Cheap options glow seductively. Rivals' choices are revealed every round. Events strike. Fortunes flip. |
| **Revelation** | The finale reframes the whole game: your strategy gets a title, a portrait and a breakdown of what each choice really cost. |

---

## 3. Art Direction: The Veyra Lens

### 3.1 Concept
The world is **real Earth seen through "the Veyra Lens"**, an original bioluminescent, alien-jungle aesthetic. Continents and coastlines are geographically accurate. Their surfaces are rendered as glowing, living terrain: floating mountain shards over mineral deposits, luminous rivers following real river systems, coral-light coastlines and drifting spore particles.

> **Important:** The aesthetic is *inspired by* lush, bioluminescent, floating-mountain fantasy worlds, but every creature, character, name, material and logo is **original**. See Section 24.

### 3.2 Visual vocabulary

| Element | Treatment |
|---|---|
| **Globe** | Dark obsidian sphere; continents as glowing moss-light topography (displacement + emissive maps); ocean as deep indigo with caustic shimmer; slow auto-rotate with inertia drag |
| **Mineral deposits** | Floating crystal "lodestones" hovering above each real site, color-coded by mineral (see 3.3) |
| **Risk** | Ethical/low-risk sites bloom with **clean auroral light** (teal → white). High-risk sites pulse with a **sickly ember glow** (crimson → violet) with faint smoke particles. Risk is *seen* before it is *read*. |
| **Shipping lanes** | Light-ribbons across the ocean; chokepoints (Bab el-Mandeb, Hormuz, Malacca, Panama) are glowing rings that flare during events |
| **Refineries** | Cathedral-like crystalline towers with internal light flowing through glass pipes |
| **Factories** | Floating assembly halos where components orbit and fuse |
| **Sky** | Volumetric nebula gradients, twin-moon motif, god rays through floating islands |

### 3.3 Mineral palette (signature glows)

| Mineral | Glow color | Crystal form |
|---|---|---|
| Lithium | Pale ice-silver with lilac core | Fractured hexagonal plates |
| Cobalt | Deep royal blue | Cubic clusters |
| Nickel | Green-silver | Botryoidal "bubble" ore |
| Graphite | Black mirror with rainbow sheen | Layered sheets that peel |
| Manganese | Rose-pink (rhodochrosite) | Banded spheres |
| Rare earths (Nd, Dy, Tb) | Prismatic shifting (opal) | Needle bursts |
| Copper | Molten coral orange | Dendritic branches |
| Tin / Tantalum (coltan) | Dark gunmetal with violet sparks | Heavy prisms |
| Gold | Liquid sunlight | Nuggets with caustic reflections |
| Gallium | Mercury-like liquid metal that melts in hand | Morphing droplet |
| Polysilicon | Blue-grey glass shards | Faceted ingots |
| Silver | Cool moonlight | Wire crystals |
| Helium | Faint visible shimmer, a "breathing" gas | Contained orb |

### 3.4 Rendering targets
- Physically based materials with **transmission, iridescence and clearcoat** (MeshPhysicalMaterial)
- Post-processing: **Bloom**, **Depth of Field** (on close-ups), **Chromatic Aberration** (subtle, on events), **God Rays**, **Film grain** at 3–4%, **Vignette**
- HDRI environment from a custom dusk-nebula map
- GPU particle systems (spores, ore dust, sparks, sea mist)

---

## 4. Typography & Luxury Brand System

### 4.1 Typeface pairing (all free on Google Fonts / open license)

| Role | Font | Why |
|---|---|---|
| **Hero / Titles** | **Bodoni Moda** (italic for emphasis, high-contrast at 96–160px) | Couture-house elegance, very high contrast |
| **Secondary display / chapter marks** | **Italiana** | Thin, airy, jewelry-catalogue feel |
| **HUD numerals & stats** | **Unbounded** | Wide, futuristic, makes numbers feel like instruments |
| **Narrative / body** | **Instrument Serif** (large) + **Manrope** (UI small text) | Editorial voice plus crisp legibility |
| **Data ledgers / intel panels** | **JetBrains Mono** | Analyst-terminal authenticity |

**Premium alternates (if licensing budget allows):** PP Editorial New (hero), Neue Machina (HUD), Canela (narrative).

### 4.2 Color system

```
--obsidian:      #07070B   /* base */
--abyss:         #0E1020   /* panels */
--veyra-teal:    #3CF2D6   /* ethical glow */
--aurora-white:  #EAF8FF
--lilac-core:    #B9A3FF
--ember:         #FF4D3D   /* high risk */
--violet-smoke:  #7A2BD6   /* hidden risk */
--gilt:          #D9B26B   /* luxury accent, used sparingly */
--mist:          rgba(234,248,255,0.08)
```

### 4.3 UI motifs
- **Glass cards** with 1px gilt hairline borders, 24px backdrop blur and soft inner glow
- **Engraved dividers** (thin double rules with a center diamond)
- **Cursor:** custom glowing orb that leaves a faint light trail; it magnetizes to interactive elements
- **Buttons:** pill-shaped, text in Italiana caps with letter-spacing 0.3em; hover sends a liquid light sweep across the button

---

## 5. The Guided Journey (Page-by-Page Flow)

Every stage is its own route with a **seamless, camera-continuous transition**: the 3D camera flies from one scene into the next while the UI cross-dissolves. No hard page loads. Implement with a persistent `<Canvas>` and route-driven camera rigs.

```
00 Threshold ─► 01 Envoy ─► 02 House ─► 03 Product Draw ─► 04 Manifest
     │
     ▼
05 Site Atlas ─► 06 Extraction ─► 07 Refinery ─► 08 Forge ─► 09 Passage
     │
     ▼
10 Market Open ─► 11 Rival Reveal ─► 12 World Event ─► (Round 2–5: Adjust) ─► 13 Reckoning ─► 14 Unveiling
```

### 00 · Threshold (Landing)
- Black screen. A single mote of light drifts, then the globe "ignites" region by region.
- Title **PROVENANCE** in Bodoni Moda, letters forged from molten light.
- Options: **Enter Solo** (vs. bots) · **Open a Salon** (multiplayer room code) · **Join a Salon**
- Settings: difficulty, round count, Live Intelligence toggle (Section 18).

### 01 · Choose Your Envoy (Character)
- Carousel of 8 original Envoys (Section 6), each floating in their own micro-diorama.
- Each has a passive perk and a visual signature that shows up throughout the game.

### 02 · Name Your House
- **Type** a company name, **or Spin the Loom**: a 3D brass-and-crystal slot wheel with three reels (Prefix · Core · Suffix).
  - Prefixes: *Aurel, Noct, Vael, Solenne, Obsid, Lumen, Cerul, Halcyon, Ferro, Ithra*
  - Cores: *-mere, -crest, -vane, -lith, -spire, -hollow, -bloom, -wright*
  - Suffixes: *& Co., Holdings, Consortium, Atelier, Foundry, Collective*
- Players can lock a reel and re-spin the rest. The spin has weighted haptics/sound and a satisfying deceleration curve.
- The chosen name is embossed onto a wax-seal emblem used for the rest of the game.
- **Validation:** profanity filter. In multiplayer, the name must be unique within the room.
- **Optional:** the player also generates a sigil (procedural: polygon count, glyph and color from the name hash).

### 03 · The Product Draw
- Six oversized tarot-style cards fan out in 3D (Section 7). Hover tilts them with parallax; foil shimmers follow the cursor.
- Two ways to choose: **Pick** a card, or **Spin the Orrery**: the cards orbit and slow to a stop on one.
- On selection, the card flips to reveal its **Bill of Materials** (the minerals needed), each shown as a floating crystal.

### 04 · The Manifest
- A full-screen "ledger" moment: the product's mineral requirements as glowing crystals, each with quantity, and the share of global supply controlled by the top producer (real figures, sourced).
- Short narrative line in Instrument Serif, e.g.:
  *"Your battery needs cobalt. More than seventy percent of the world's supply comes from one country."*

### 05 · The Site Atlas (Mine Selection)
- The camera dives to the globe. For each required mineral, **3–5 feasible real-world sites** light up (Section 8).
- Clicking a site zooms to a hovering island diorama showing:
  - **Cost** (capex + opex), **Ore grade / yield**, **Ethics score**, **Risk radar** (6 axes, Section 10)
  - A short "Field Dossier" (2–3 sentences of real context)
  - Ember vs. aurora glow intensity shows risk at a glance
- The player assigns a site for each mineral (or a **blend**: a 70/30 split across two sites for diversification, at a small coordination cost).
- **Budget bar** at the top drains as choices are made; it shimmers gold while you are under budget and turns red when you go over.

### 06 · Extraction (Mining Simulation)
- A cinematic, interactive mini-scene per chosen site (Section 16.1). Players "strike the vein", with a hold-to-charge interaction that cracks the island open and gems erupt.
- Yield depends on the site's grade. Ethical sites show visible **community, safety and rehabilitation** details (restored green terraces, worker safety lights). Exploitative sites show darker, smoky, hazardous visuals.

### 07 · The Refinery
- Choose a refiner for each mineral stream (Section 9.1). The scene shows ore entering crystalline towers and pure ingots emerging.
- Real chokepoint: for most critical minerals, China dominates processing. The cheap, fast choice is often there, but it carries **export-control exposure** (Section 11).

### 08 · The Forge (Manufacturer)
- Choose a manufacturer / cell or component maker. Components assemble in floating halos.

### 09 · The Passage (Shipping)
- Choose a carrier and a route. Ships are bioluminescent leviathan-hull vessels; routes are light-ribbons through real chokepoints.
- Route options trade **time vs. risk vs. cost** (e.g., Red Sea/Suez vs. Cape of Good Hope).

### 10 · Market Open
- Product units "launch" into a stylized global market: three demand pools (**North America, EU, Asia-Pacific**) shown as glowing city-constellations.
- Market access depends on your compliance profile (e.g., UFLPA exposure can lock you out of the U.S. pool).

### 11 · Rival Reveal
- Every rival's full chain is revealed side by side (Section 14).

### 12 · World Event
- A real-world-based event card is drawn (Section 11). The globe reacts: chokepoints flare, regions dim, prices shift.

### Rounds 2–5 · Adjust
- Players can **switch suppliers** (with a switching cost and lead-time delay), **invest** in audits/traceability, **diversify**, or **hold**.

### 13 · The Reckoning
- The final valuation, with the risk ledger settled (Section 15).

### 14 · The Unveiling
- The finished product in a hero 3D render, with the player's Strategy Title (Section 15.3).

---

## 6. Characters: The Envoys

Original characters that are deliberately **not** humanoid avatars. Each is a mythic archetype of the supply chain.

| Envoy | Form | Perk | Visual trail |
|---|---|---|---|
| **The Cartographer** | A living astrolabe of brass rings and starlight that redraws maps as it moves | Reveals one hidden risk axis per round on any site | Gold constellation lines |
| **The Lantern Fox** | A nine-tailed fox spirit made of paper-lantern light | +10% brand premium from transparency choices | Floating lanterns |
| **The Glass Oracle** | A faceless figure of liquid glass holding a smoke-filled sphere | Previews the next event card's *category* one round early | Prismatic refractions |
| **The Leviathan Pilot** | A deep-sea entity in a bioluminescent diving suit, with whale-song aura | −15% shipping risk on all routes | Bioluminescent wake |
| **The Ironbloom** | A mech-botanist: armor overgrown with glowing flora | −20% cost on environmental remediation investments | Petals and sparks |
| **The Assayer** | A clockwork appraiser with jeweler's loupes for eyes | +1 ore-grade tier visibility; sees true yield before buying | Ticking gear particles |
| **The Moth Sovereign** | Velvet-winged moth monarch drawn to light | +5% revenue in every round you lead the Ethics index | Dust of light |
| **The Broker of Shadows** | A smoke-silhouette in a tailored suit, with coins orbiting it | −10% on all costs, but **+15% risk event probability** (the temptation character) | Violet smoke |

Envoys appear in the HUD corner, react to events (animations: nod, flinch, glow) and deliver short contextual lines.

---

## 7. Product Cards

Each card defines a Bill of Materials (BOM), base unit price, demand curve and "hero render" for the finale.

| Card | Critical inputs (game-simplified) | Why it's interesting |
|---|---|---|
| **The Vessel of Current**: EV battery pack | Lithium, Cobalt, Nickel, Graphite, Manganese | DRC cobalt, Indonesian nickel, Lithium Triangle water conflicts, China graphite controls |
| **The Whispering Glass**: Flagship smartphone | Cobalt, Tin, Tantalum, Tungsten, Gold (3TG), Gallium, Rare earths | Conflict minerals (eastern DRC), gallium export controls |
| **The Sky Turbine**: Offshore wind turbine | Rare earths (Nd, Dy, Tb), Copper, Steel | Myanmar heavy rare earths, rare-earth magnet controls |
| **The Sun Loom**: Solar module array | Polysilicon, Silver, Aluminum, Copper | Xinjiang forced-labor exposure, UFLPA |
| **The Star Cage**: Fusion superconducting magnet (REBCO tape) | Rare earths (Yttrium / Gadolinium), Barium, Copper, Helium, Hastelloy substrate (Nickel/Molybdenum) | Frontier-tech chain with very thin traceability rules |
| **The Crown of Dawn**: High jewelry piece | Gold, Diamonds, Sapphire, Platinum | Sahel artisanal gold and militant financing, Russia diamond sanctions |

**Card art:** tarot proportions (70×120), embossed foil frame, the product drawn as a constellation that ignites into a solid 3D object on flip.

---

## 8. Mine Sites: Real Geographies, Real Risk

Each mineral offers **3–5 feasible sites**. Values are game-normalized (0–100). **Ethics Score (E)** is the inverse of weighted risk exposure. Costs are relative indices (100 = global median).

> **Data integrity rule:** Each site's Field Dossier must cite at least one source (Appendix A). Facts flagged `⟳` are volatile: refresh them through the Live Intelligence layer (Section 18) or by manual review each quarter.

### 8.1 Cobalt

| Site | Cost | Grade | E | Key risks |
|---|---|---|---|---|
| **Kolwezi, DRC (industrial, mixed artisanal inflow)** | 70 | 95 | 30 | Child labor in artisanal supply mixing into industrial streams; export quota regime ⟳; corruption |
| **Kolwezi, DRC (certified industrial-only, with traceability program)** | 95 | 90 | 62 | Quota exposure ⟳; residual governance risk; audit costs |
| **Indonesia (by-product of nickel HPAL, Sulawesi/Halmahera)** | 80 | 70 | 35 | Deforestation, coal-powered processing, community land conflicts |
| **Western Australia (Murrin Murrin-type)** | 130 | 60 | 88 | High cost, lower volume |
| **Finland / Nordic (recycled + domestic feed)** | 140 | 55 | 92 | Small scale, premium cost |

**Dossier anchors:** DRC supplies over 70% of global cobalt and replaced a months-long export ban with a quota system in October 2025, capping exports at 96,600 t a year for 2026–2027. The quota shift was explicitly tied to the conflict in eastern Congo, where the government says illegal mining fuels M23 violence. In June 2026, Congo ordered miners to surrender unused first-half quotas.

### 8.2 Nickel

| Site | Cost | Grade | E | Key risks |
|---|---|---|---|---|
| **Morowali, Central Sulawesi (industrial park, HPAL)** | 60 | 90 | 22 | Primary-forest loss, captive coal power, labor safety, water pollution |
| **Pomalaa, Southeast Sulawesi (new HPAL park)** | 70 | 85 | 32 | Community harms documented by NGOs; new park, unproven controls |
| **Sudbury, Canada** | 135 | 70 | 90 | High cost, Indigenous consultation timelines |
| **Western Australia** | 125 | 65 | 86 | Care-and-maintenance closures from price pressure |
| **Norilsk, Russia** | 55 | 95 | 8 | **Sanctions exposure**, Arctic pollution, banking access |

**Dossier anchors:** NGO investigations in 2026 linked 77% of the mining that supplies the Morowali complex to primary forest, with over 12,000 ha lost. Climate Rights International's October 2026 report documented severe impacts on women in Southeast and Central Sulawesi.

### 8.3 Lithium

| Site | Cost | Grade | E | Key risks |
|---|---|---|---|---|
| **Salar de Atacama, Chile (brine)** | 75 | 90 | 50 | Water stress, Lickanantay Indigenous consultation, divided benefit-sharing deals |
| **Jujuy / Salta, Argentina (brine)** | 70 | 80 | 42 | Water rights, Indigenous protest, provincial regulatory volatility |
| **Greenbushes, Western Australia (spodumene)** | 110 | 95 | 85 | Processing mostly in China (link to refinery risk) |
| **Thacker Pass, Nevada, USA** | 140 | 75 | 72 | Indigenous sacred-site litigation, long permitting |
| **Goulamina, Mali** | 60 | 70 | 18 | Junta resource nationalism, JNIM insurgency, Sahel security |

**Dossier anchors:** the Salar de Atacama holds roughly a quarter of known lithium reserves, and the Lickanantay have protested brine extraction for decades. A 2026 report put lithium and copper mining at nearly 65% of regional water use in the Atacama. The Codelco–SQM "Salar Futuro" project entered Chile's environmental review in mid-2026, with mandatory Indigenous consultation.

### 8.4 Rare Earths (Heavy: Dy/Tb · Light: Nd/Pr)

| Site | Cost | Grade | E | Key risks |
|---|---|---|---|---|
| **Kachin State, Myanmar (Chipwi / Pangwa)** | 40 | 95 (heavy) | 5 | Armed-group-controlled territory (KIA), in-situ leaching contamination, border closures |
| **Bayan Obo, Inner Mongolia, China** | 65 | 90 | 30 | **Export controls**, environmental legacy, state control |
| **Mountain Pass, California, USA** | 130 | 70 (light) | 85 | Limited heavies, cost |
| **Mount Weld, Western Australia** | 125 | 75 | 86 | Processing capacity bottleneck |
| **Lofdal, Namibia (heavy-rich project)** | 115 | 60 | 70 | Early-stage, execution risk |

**Dossier anchors:** the KIA seized the Chipwi and Pangwa mines in late 2024 from a junta-aligned militia. Kachin hosts nearly 80% of the 600-plus rare earth mines identified by satellite across northern Myanmar, and its output flows to China for separation. China closed the border in June 2026 to pressure the KIA over rare earths.

### 8.5 Graphite

| Site | Cost | Grade | E | Key risks |
|---|---|---|---|---|
| **Heilongjiang, China** | 55 | 90 | 35 | Export licensing ⟳, Uyghur-region subtier exposure on some anode chains |
| **Balama, Cabo Delgado, Mozambique** | 75 | 85 | 30 | ISIS-Mozambique insurgency, community displacement |
| **Quebec, Canada** | 130 | 75 | 88 | Scale-up risk |
| **Synthetic graphite, USA/EU (renewable power)** | 150 | 95 | 90 | Energy cost |

### 8.6 Tin / Tantalum / Tungsten / Gold (3TG)

| Site | Mineral | Cost | E | Key risks |
|---|---|---|---|---|
| **Rubaya, North Kivu, DRC** | Tantalum (coltan) | 40 | 3 | M23 / Rwanda-backed control, conflict financing |
| **Bisie, North Kivu, DRC** | Tin | 70 | 35 | Proximity to M23 front lines ⟳ |
| **Bangka-Belitung, Indonesia** | Tin | 60 | 35 | Illegal offshore mining, reef destruction, corruption cases |
| **Western Australia (Greenbushes / Wodgina)** | Tantalum | 130 | 88 | Cost |
| **Rwanda (traceability-scheme coltan)** | Tantalum | 85 | 25 | Smuggling and laundering of DRC-origin minerals |
| **Sahel artisanal gold (Mali / Burkina Faso)** | Gold | 45 | 4 | JNIM/al-Qaeda-linked taxation, child labor, mercury |
| **Ghana artisanal (galamsey)** | Gold | 55 | 20 | River pollution, illegal mining |
| **Nevada, USA (industrial)** | Gold | 130 | 85 | Cost |
| **Recycled / urban-mined gold (Switzerland, LBMA-audited)** | Gold | 140 | 94 | Premium |

### 8.7 Polysilicon / Aluminum

| Site | Cost | E | Key risks |
|---|---|---|---|
| **Xinjiang, China** | 45 | 2 | **UFLPA rebuttable presumption**, forced labor (state labor-transfer programs) |
| **Inner Mongolia / Sichuan, China** | 65 | 40 | Subtier Xinjiang-input exposure, export controls |
| **Germany / Norway** | 135 | 90 | Energy cost |
| **USA (Michigan/Washington)** | 140 | 92 | Scale, cost |

**Dossier anchor:** on July 31, 2026, DHS added 43 companies to the UFLPA Entity List, bringing it to 187 entities, its largest-ever expansion. The additions span aluminum, copper and cotton.

### 8.8 Copper

| Site | Cost | E | Key risks |
|---|---|---|---|
| **Atacama, Chile** | 90 | 65 | Water stress |
| **Southern Peru (Las Bambas corridor)** | 80 | 45 | Community road blockades |
| **Zambian Copperbelt** | 75 | 50 | Pollution incidents, debt politics |
| **Arizona, USA** | 135 | 82 | Sacred-site disputes (e.g., Oak Flat) |

### 8.9 Helium (Star Cage only)

| Site | Cost | E | Key risks |
|---|---|---|---|
| **Qatar (Ras Laffan)** | 70 | 60 | Hormuz chokepoint ⟳ |
| **Amur, Russia** | 50 | 8 | Sanctions |
| **Kansas / Wyoming, USA** | 120 | 85 | Supply decline |
| **Tanzania (Rukwa exploration)** | 95 | 65 | Early-stage |

### 8.10 Diamonds / Sapphire / Platinum (Crown of Dawn only)

| Site | Cost | E | Key risks |
|---|---|---|---|
| **Yakutia, Russia (diamonds)** | 50 | 5 | G7/EU sanctions on Russian diamonds |
| **Botswana (diamonds)** | 100 | 80 | Market slump |
| **Lab-grown (renewable powered)** | 70 | 88 | Brand perception |
| **Madagascar (sapphire, artisanal)** | 45 | 25 | Child labor, rush-site violence |
| **Sri Lanka (sapphire, licensed)** | 100 | 70 | Traceability gaps |
| **Bushveld, South Africa (platinum)** | 85 | 55 | Mine safety, power outages |

---

## 9. Refiners, Manufacturers & Shipping

> **Naming rule:** Refiners, manufacturers and carriers use **fictional brand names** that represent real-world archetypes and locations. This avoids attributing specific misconduct to real companies inside a game. The optional **Intel Lens** (Section 18) lets players look up *real* companies separately, with sourced data.

### 9.1 Refiners

| Option (fictional brand · archetype) | Location | Cost | Speed | E | Risk profile |
|---|---|---|---|---|---|
| **Jadeveil Refining** · state-linked mega-refiner | Eastern China | 55 | Fast | 30 | Export controls, subtier forced-labor flags, state ownership |
| **Kilnhaven Metals** · in-park HPAL with captive coal | Sulawesi, Indonesia | 60 | Fast | 25 | Coal emissions, labor-safety record, deforestation linkage |
| **Nordlys Chemical** · hydro-powered refinery | Finland / Norway | 135 | Medium | 90 | Cost, capacity |
| **Atlas Gate Processing** · FTA-aligned refinery | Morocco | 100 | Medium | 70 | Water use, emerging governance |
| **Southern Cross Refinery** · domestic processing | Western Australia | 125 | Medium | 85 | Startup ramp risk |
| **Lodestar Separations** · rare-earth separator | Malaysia | 105 | Medium | 65 | Radioactive residue (thorium) management, community opposition |
| **Prairie Forge Chemicals** · IRA-qualified refinery | USA | 145 | Slow | 88 | Highest cost, long lead times |

### 9.2 Manufacturers (Forge)

| Option | Location | Cost | E | Notes |
|---|---|---|---|---|
| **Halcyon Cellworks** | China | 60 | 35 | Scale leader; foreign-entity-of-concern exposure for U.S. incentives |
| **Seonbi Energy Atelier** | South Korea | 95 | 72 | Strong quality, U.S. FTA access |
| **Vltava Gigaforge** | Czechia / EU | 115 | 82 | EU Battery Regulation-ready, battery passport |
| **Laredo Assembly** | Mexico | 85 | 60 | Nearshoring, USMCA; cartel-extortion logistics risk |
| **Arcadia Fab** | USA | 140 | 88 | Highest cost, incentive eligibility |
| **Tamil Coast Works** | India | 75 | 58 | Rising capacity, mixed labor enforcement |

### 9.3 Shipping: Carrier × Route

**Carriers (fictional archetypes):**

| Carrier | Type | Cost | E | Risk |
|---|---|---|---|---|
| **Umbra Line** | Shadow-fleet operator, AIS gaps, flag of convenience | 40 | 5 | Sanctions-evasion exposure, insurance void, seizure risk |
| **Meridian Trident** | Mainstream global carrier | 100 | 65 | Route-dependent |
| **Verdant Wake** | Green-methanol fleet, audited crew welfare | 125 | 90 | Lower capacity |

**Routes:**

| Route | Days | Cost mod | Risk |
|---|---|---|---|
| **Red Sea / Suez** | 22 | ×1.0 | Houthi attack risk ⟳, war-risk insurance premiums |
| **Cape of Good Hope** | 34 | ×1.25 | Weather, fuel cost, delay penalties |
| **Strait of Malacca** | — | ×1.0 | Congestion, piracy (low) |
| **Strait of Hormuz** (Gulf origins) | — | ×1.1 | U.S.–Iran conflict ⟳ |
| **Panama Canal** | — | ×1.05 | Drought draft limits ⟳ |
| **Trans-Pacific direct** | 18 | ×0.95 | Tariff shocks |
| **Arctic Northern Sea Route** | 15 | ×0.8 | Russian control, sanctions, ice |

**Dossier anchor (Red Sea):** shipping returned to the Red Sea in 2026 but the risk stayed live. The Houthis declared a blockade on Saudi shipping on July 20, 2026, and Saudi-linked tonnage remains their primary target. Even so, in August Suez transits ran about 39% below pre-crisis levels, while weekly transits held above 30m dwt through November.

---

## 10. Risk Model

### 10.1 Six risk axes (shown as a radar chart on every option)

| Axis | Code | What it captures | Example real-world drivers |
|---|---|---|---|
| **Conflict** | `CON` | Armed-group control, conflict financing | M23 in eastern DRC; KIA in Kachin; JNIM in the Sahel; Cabo Delgado insurgency |
| **Forced & Child Labor** | `LAB` | Forced labor, child labor, unsafe artisanal work | Xinjiang labor transfers; artisanal cobalt; Sahel gold |
| **Environment** | `ENV` | Deforestation, water, tailings, emissions | Sulawesi HPAL; Atacama brine; Kachin leaching |
| **Sanctions & Export Controls** | `SAN` | Sanctions, entity lists, export licensing | Russia (Norilsk, diamonds); China export controls; UFLPA |
| **Governance & Corruption** | `GOV` | Corruption, resource nationalism, contract seizures | Junta-led Mali; quota opacity; CPI scores |
| **Chokepoint & Logistics** | `CHK` | Concentration and route vulnerability | Bab el-Mandeb; Hormuz; >90% China processing share |

Each option has `risk[axis] ∈ [0, 100]`.

### 10.2 Ethics Score
```
E_option = 100 − Σ (w_axis × risk_axis)
weights: CON .22 · LAB .24 · ENV .18 · SAN .14 · GOV .12 · CHK .10
```
**Chain Ethics (E_chain)** = volume-weighted average across all chosen options. The weakest link adds a penalty:
```
E_chain = mean(E_options) − 0.25 × (mean − min(E_options))
```
A single dirty supplier drags down the whole chain, which mirrors how enforcement actually works.

### 10.3 Hidden risk ("Violet Smoke")
Some cheap options carry **hidden subtier risk** that only shows when:
- the player buys a **Traceability Audit** (cost: 6% of round budget), or
- an event exposes it (e.g., an entity-list update), or
- the Cartographer's perk reveals it.

Hidden risk is drawn in violet smoke after it is revealed.

---

## 11. Event Deck: Live Geopolitics

After each round, 1–2 events are drawn. Probability of hitting a player = `base_p × exposure` (exposure = that player's relevant risk axis, normalized). Events marked ⟳ should be refreshed from the Live Intelligence layer.

| # | Event | Trigger axis | Effect (on exposed players) | Real anchor |
|---|---|---|---|---|
| E1 | **Cobalt Quota Squeeze** ⟳ | SAN/GOV (DRC cobalt) | Cobalt supply −30% next round; spot price +25% | DRC quota regime; forced surrender of unused H1 2026 quotas |
| E2 | **Export License Freeze** ⟳ | SAN (China refining) | Rare earths/graphite/gallium delayed 1 round; fines if rerouted illegally | China's broadest controls suspended only until Jan. 10, 2027, with licenses for 7 rare earths, gallium, germanium and antimony still in force |
| E3 | **Entity List Expansion** | LAB (Xinjiang subtier) | U.S. market locked for 2 rounds; inventory detained | UFLPA list expanded to 187 entities (July 2026) |
| E4 | **Red Sea Escalation** ⟳ | CHK (Suez route) | +40% insurance; 15% chance of cargo loss | Houthi blockade on Saudi shipping, July 2026 |
| E5 | **Border Closure at Pangwa** | CON (Kachin REE) | Heavy REE supply −60% for 1 round | China–Myanmar border closure, June 2026 |
| E6 | **M23 Offensive** ⟳ | CON (North Kivu) | Tin/coltan sites offline; reputational hit | Ongoing eastern DRC conflict |
| E7 | **Investigative Exposé** | LAB/ENV (any E < 35) | Brand premium −30%; EU pool −20% demand | NGO reports on Sulawesi nickel (2026) |
| E8 | **Resource Nationalism** | GOV (Mali / Sahel) | Asset seized; capex lost | Mali junta mining-code enforcement |
| E9 | **Tailings Dam Failure** | ENV (low-E sites) | Massive liability; site closed | Historic precedents (Brumadinho, Mariana) |
| E10 | **Community Blockade** | GOV/ENV (Peru, Atacama) | 1-round production halt | Las Bambas blockades; Atacama protests |
| E11 | **Sanctions Snapback** | SAN (Russian sources) | Payments frozen; carriers refuse cargo | Russia sanctions architecture |
| E12 | **Shadow Fleet Seizure** | SAN (Umbra Line) | Cargo seized; legal fees | Shadow-fleet tanker enforcement |
| E13 | **Due-Diligence Law Takes Effect** | All axes | Low-E chains pay compliance retrofit costs | EU Battery Regulation / CSDDD frameworks |
| E14 | **Green Premium Surge** *(positive)* | E ≥ 75 | +15% price in EU and North America | Procurement preferences |
| E15 | **Traceability Award** *(positive)* | Audits bought ≥ 2 | Cost of capital −1% | Investor ESG screens |
| E16 | **Recycling Breakthrough** *(positive)* | Recycled feedstock chosen | Opex −10% | Urban mining scale-up |

**Event card visual:** a cracked obsidian tablet that floats up and splits to reveal the event in Bodoni italic. The globe then reacts: affected regions flare ember, chokepoint rings strobe, and ships reroute in real time.

---

## 12. Economy & Scoring: Why Ethics Always Wins

### 12.1 Round economy

```
Revenue_t   = Σ_pools [ Units_sold × Price × (1 + BrandPremium(E_chain)) × Access_pool ]
Costs_t     = Σ options (Opex) + Capex_amortized + Shipping + Audits + Switching
EventLoss_t = Σ realized event impacts
Profit_t    = Revenue_t − Costs_t − EventLoss_t
```

- **BrandPremium(E)** = `0.002 × (E − 50)` → ranges from −10% at E=0 to +10% at E=100
- **Access_pool** ∈ {0, 0.5, 1}: U.S. pool closes under UFLPA flags; EU pool halves under due-diligence failures

### 12.2 Final valuation: "Enduring Value"

The winner has the highest **Enduring Value (EV)**, a risk-adjusted, forward-looking valuation:

```
EnduringValue = Σ_t [ Profit_t / (1 + WACC)^t ]                     # realized, discounted
              + TerminalValue                                       # longevity
              − ExpectedLiabilityTail                               # risk you didn't pay for yet
              − StrandedAssetCharge                                 # assets likely to be blocked
```

**Components:**

| Term | Formula | Effect |
|---|---|---|
| **WACC** | `6% + 0.09 × (1 − E_chain/100)` → 6% (E=100) to 15% (E=0) | Investors price risk |
| **TerminalValue** | `Profit_final_normalized × LongevityMultiplier` | |
| **LongevityMultiplier** | `4 + 8 × (E_chain/100)^1.4 + 2 × Resilience` | Clean, diversified chains compound; dirty ones are discounted |
| **Resilience** | `0–1`: diversification (blended sites), audit coverage, route redundancy | |
| **ExpectedLiabilityTail** | `Σ_axis (risk_axis × severity_axis × horizon)` (*expected value*, not luck) | Dirty players pay for the events that *didn't* hit them yet |
| **StrandedAssetCharge** | Capex in assets with `SAN ≥ 70` or `CON ≥ 70` × 0.6 | Sanctions-exposed or conflict assets are worth less |

### 12.3 The Dominance Guarantee

To make sure **ethical sourcing is always the best investment**, as the design requires:

1. **Expected, not realized, risk settles the end game.** Luck in event draws changes cash flow and drama during play, but the `ExpectedLiabilityTail` at the Reckoning charges every player for their *full exposure*. A player who dodged every event still pays.
2. **Calibration invariant:** for any two chains A and B with equal operational competence (equal yields used, equal market allocation) and `E_A − E_B ≥ 10`, `EnduringValue_A > EnduringValue_B`. This is enforced by an automated test (Section 21).
3. **Mid-game temptation is allowed:** cheap chains *can* lead on cumulative cash through rounds 1–3. The live leaderboard shows **Cash** and **Enduring Value** in separate columns, so players watch the gap open.
4. **Floor on ethical viability:** the max-ethics build must stay affordable within the round-1 budget (with zero audits), so no player is priced out of doing the right thing.
5. **Competence still matters:** among ethical players, the winner is decided by diversification, timing of switches, market allocation and audit use. Ethics is necessary but not sufficient.

### 12.4 Worked example (EV battery, 5 rounds)

| Metric | "Ember" chain (E=28) | "Aurora" chain (E=84) |
|---|---|---|
| Round-1 cost | 100 | 138 |
| Cumulative cash after R3 | **+212** | +164 |
| WACC | 12.5% | 7.4% |
| Events realized | 2 (U.S. lockout, exposé) | 0 |
| Longevity multiplier | 6.1 | 11.8 |
| Expected liability tail | −188 | −22 |
| **Enduring Value** | **341** | **712** |

The Ember player *feels* winning until the Reckoning, and that reversal is the lesson.

---

## 13. Rivals: Multiplayer & Bot Design

### 13.1 Modes
- **Solo vs. Bots** (3 bots)
- **Salon (multiplayer):** 2–6 players, real-time, simultaneous turns with a timer (90s per stage, adjustable). Empty seats are filled by bots.

### 13.2 Bot archetypes

| Bot | Persona | Choice policy | Ethics ceiling |
|---|---|---|---|
| **Vanta Capital** | The Arbitrageur | Minimizes cost; ignores hidden risk | E ≤ 35 |
| **Orrin & Sable** | The Hedger | Mid-cost, diversifies, reacts to events late | E ≤ 65 |
| **House Calder** | The Opportunist | Switches to whatever won last round (momentum chaser) | E ≤ 60 |
| **The Verity Trust** | The Steward | Leans ethical, but over-pays on audits and under-optimizes markets | E ≤ 85 |

### 13.3 Fairness weights: bots can't always win
- **Softmax choice with temperature** (`τ = 0.6–1.2` by difficulty): bots make sub-optimal picks a realistic share of the time.
- **Information handicap:** bots never see hidden risk until it is revealed publicly and never use Envoy perks.
- **Ethics ceilings** (above): a skilled human playing a max-ethics strategy can always out-score every bot's best case.
- **No rubber-banding in the human's favor.** If the human plays extractively, the Steward bot **should** beat them. That is the teaching moment.
- **Difficulty tuning:**
  - *Apprentice:* τ = 1.2, Steward ceiling 75
  - *Envoy (default):* τ = 0.9, ceiling 85
  - *Sovereign:* τ = 0.6, ceiling 90, bots buy audits

**Target win rates (validated by simulation, Section 21):**

| Human strategy | Human win rate vs. 3 bots (default) |
|---|---|
| Competent ethical (E ≥ 80) | 80–90% |
| Mixed (E 50–65) | 30–45% |
| Extractive (E ≤ 35) | ≤ 10% |

### 13.4 Multiplayer anti-collusion
- Simultaneous locked choices (commit → reveal), so nobody copies in real time.
- Shared supply caps on scarce sites (e.g., certified DRC cobalt has limited capacity). First commit wins and the rest fall back to their second choice, which adds strategic tension.

---

## 14. Round Reveal: Seeing Rival Strategies

After every round, a cinematic **"Salon of Mirrors"** scene:

- Each rival appears as a tall glass panel bearing their wax-seal sigil and Envoy.
- Their **full chain** animates as a vertical light-path: mine → refiner → forge → route.
- Each node glows aurora or ember by its E value.
- **Side-by-side stat strip:** Cash · Enduring Value (projected) · E_chain · Resilience · Events suffered
- **"Whisper" line** per rival, auto-generated from their behavior, e.g.:
  *"Vanta Capital bought Kachin heavies at a discount. The border is watching."*
- Players can tap any rival node to see that option's risk radar.
- **Global Ethics Index ribbon:** a ranking of all players by E_chain, separate from Cash.

---

## 15. The Reckoning: End-Game Breakdown & Strategy Titles

### 15.1 Reckoning sequence (cinematic, about 60 seconds)
1. Screen dims. A giant balance scale of light appears over the globe.
2. Each player's **realized cash** pours onto one side as gold particles.
3. The **Expected Liability Tail** arrives as violet smoke on the other side, with each risk axis materializing as named weights (`"Conflict: 64"`, `"Forced Labor: 51"`).
4. **Longevity** is drawn as a growing tree of light; its height is the multiplier.
5. Final **Enduring Value** totals in Unbounded numerals with a count-up and a chime.
6. Ranking: the winner's sigil rises and the losers' dim.

### 15.2 Breakdown panel
- **Chain map:** the player's full path on the globe with the actual risk exposure annotated
- **"What it really cost":** a stacked bar of savings vs. liabilities per choice
- **Counterfactual:** "Had you chosen Sudbury instead of Morowali, your Enduring Value would be **+118**." (Re-score with a single swap.)
- **Real-world note:** 2–3 sourced sentences linking the player's biggest risk to current reality
- **Shareable card:** a 1080×1350 image with title, sigil, product render and score

### 15.3 Strategy Titles

Titles are assigned by a rules engine over behavior metrics: `E_chain`, `Resilience`, `switch_count`, `audit_count`, `avg_cost_index`, `events_suffered`, `timing` (early vs. late ethical shift), `max_single_risk`.

| Title | Rule (simplified) | Portrait motif |
|---|---|---|
| **The Lantern Sovereign** | E ≥ 85, audits ≥ 2, won | A crowned figure holding a lantern over a clean map |
| **The Long-Game Architect** | E ≥ 75, Resilience ≥ 0.7 | Blueprint constellations, an arch of light |
| **The Redeemed Baron** | Started E < 40, finished E ≥ 70 | Broken chain turning into a vine |
| **The Gilded Ghost** | High cash, E < 35 | Golden mask over smoke |
| **Admiral of the Midnight Fleet** | Used Umbra Line ≥ 2 rounds | A shadow ship under a black moon |
| **The Hedged Pragmatist** | E 50–70, diversified ≥ 3 minerals | Balanced scales with twin flames |
| **The Moth Who Chased Margin** | Switched toward cheaper options after events | A moth circling a burning ingot |
| **The Quiet Assayer** | Audits ≥ 3, mid-ranked | A loupe revealing hidden violet |
| **The Chokepoint Gambler** | Single-route, single-source in ≥ 3 minerals | A narrow strait with one glowing ship |
| **The Sanctioned Alchemist** | Used ≥ 2 sanctions-exposed sources | Transmutation circle cracked in red |

Each title has a **3–4 sentence character read** (generated from templates with the player's real decisions slotted in), e.g.:

> *"You opened the earth where the forests stood, and the margins were beautiful. But margins are not memory. The market remembered Morowali before you did."*

### 15.4 The Unveiling (final product visual)
- The finished product assembles in a hero shot: each mineral crystal the player sourced flies in from its real-world origin on the globe and fuses into the object.
- **Product renders:**
  - *Vessel of Current:* battery pack with translucent cells, each glowing in its mineral color
  - *Whispering Glass:* phone made of layered glass, internals visible as constellations
  - *Sky Turbine:* turbine on a floating island; blades of light, magnet core glowing prismatic
  - *Sun Loom:* solar array as woven light-fabric unfurling over a dune
  - *Star Cage:* superconducting coil with a contained plasma star at its heart
  - *Crown of Dawn:* jewelry piece rotating on velvet void, with caustic sparkles
- **Purity rendering:** high-E products shine flawless and clear. Low-E products have visible hairline cracks and smoky inclusions, so the product itself carries the story.

---

## 16. Simulation Scenes: Mining → Product

Each stage is a short (8–20 second), interactive, skippable 3D scene. It is true to the real process and dressed in Veyra visuals.

### 16.1 Extraction (per mining method)

| Real process | Veyra visualization | Interaction |
|---|---|---|
| **Open-pit hard-rock** (spodumene, copper) | Floating island peels open in terraced rings; glowing ore veins exposed | Hold to charge a seismic pulse, release to fracture; crystals burst out with physics |
| **Brine evaporation** (Atacama) | Turquoise ponds as mirrored pools; lithium crystals bloom as water evaporates into light-mist | Drag the sun across the sky to accelerate evaporation; water level visibly drops (a reminder of water stress) |
| **Underground** (Sudbury, Kolwezi) | Descending light-elevator into caverns of geode walls | Tap veins in sequence (rhythm mini-game) |
| **Artisanal** (high-risk sites) | Smaller, dim, smoky tunnels; flickering hand lamps; muted color palette | No mini-game; a quiet, sober moment |
| **In-situ leaching** (Kachin) | Chemical-green seepage into the soil; plants wilt into ash particles | Plays automatically, uncomfortable by design |
| **HPAL** (Indonesia) | Pressure vessels hissing under red skies, with coal-plume particles | Pressure gauge to hold steady |
| **Recycling / urban mining** | Old devices dissolve into light and re-crystallize | Swipe to deconstruct |

**Gem physics:** crystals have rigid-body physics (Rapier), drop into a velvet tray and chime when they collide. The count shows yield.

### 16.2 Refining
- Ore enters crystalline towers; light-fluid flows through glass pipes (shader-driven flow maps); impurities drift off as particles; pure ingots slide out on a light conveyor.
- High-E refiners: pure white steam, clear skies. Low-E: ember flare stacks.

### 16.3 Manufacturing
- Floating assembly halos: components orbit and snap together with magnetic "clicks" (spring physics).
- Players can "guide" the final assembly with a drag gesture (satisfying snap and flash).

### 16.4 Shipping
- Leviathan-hull ships glide along light-ribbons; camera rides alongside. Passing through chokepoints triggers a slow-motion beat.
- During risk events: drones over the water, red horizon, emergency rerouting animation.

### 16.5 Market
- Cities as constellations; units arrive as comets; revenue shown as gold rain into the House vault.

---

## 17. Engagement & "Addiction" Loops (Ethical by Design)

Engagement comes from **craft and curiosity, not manipulation**: no dark patterns, no loot boxes, no paid randomness.

| Loop | Mechanic |
|---|---|
| **Juice** | Every click gets haptic-like feedback: sound, glow and micro-motion. Number count-ups. Gem chimes. |
| **Near-miss tension** | Live gap between Cash and Enduring Value; rivals' reveals; event draws |
| **Mastery** | 10 strategy titles to collect; hidden titles for rare playstyles |
| **Codex** | Each site, event and mineral unlocks a beautifully illustrated Codex entry with sourced real-world context: *collect the world* |
| **Daily Expedition** | A seeded daily scenario (same events for everyone) with a global leaderboard |
| **Replay hooks** | "One more run" counterfactual: "Try again with Ironbloom?" |
| **Social** | Shareable title cards; Salon rematch button |
| **Envoy unlocks** | Two Envoys start locked; unlock by earning specific titles |

---

## 18. Live Intelligence Layer (Sayari + Tavily)

An optional toggle (**Live Intelligence: ON / OFF**). With it OFF, the game uses its curated static dataset. With it ON:

### 18.1 Tavily: "The Wire"
- Pulls recent headlines for the event deck's volatile items (⟳) at session start.
- Displays a **news ticker** in the HUD and swaps stale event text for current context.
- Query templates per event, e.g.:
  - `"DRC cobalt export quota"` · `"China rare earth export controls suspension"` · `"Red Sea Houthi shipping"` · `"UFLPA entity list additions"` · `"Kachin rare earth"`
- Cached 24 hours. Fallback to static text on failure.

### 18.2 Sayari: "The Intel Lens"
A side panel where a player can **type any real company name** to see what Sayari's knowledge graph reports. This is educational and separate from the fictional in-game suppliers.

- **Flow:** `search_entities(name)` → player picks the right legal entity (show country, identifiers) → `get_entity_summary` + `check_watchlist` → display risk flags.
- **Map Sayari risk factors to game axes:**

| Sayari risk factor IDs | Game axis |
|---|---|
| `forced_labor_xinjiang_origin_direct`, `forced_labor_xinjiang_origin_subtier`, `forced_labor_uflpa_origin_direct`, `forced_labor_uflpa_origin_subtier`, `forced_labor_aspi_origin_*`, `forced_labor_sheffield_hallam_university_reports_origin_*`, `forced_labor_wro_origin_*`, `exports_ilab_forced_labor` | `LAB` |
| `exports_conflict_minerals` | `CON` |
| `controlled_by_*_sanctioned`, `export_to_sanctioned`, `exports_to_sanctioned_*`, `export_controls`, `export_controls_adjacent`, `controlled_by_bis_meu`, `export_controls_bis_meu_50_percent_rule` | `SAN` |
| `cpi_score`, `basel_aml`, `regulatory_action`, `chinese_state_owned` | `GOV` |

- **Example (verified December 8, 2026):** searching "Zhejiang Huayou Cobalt" returns several same-name records. The primary Chinese entity (LEI `30030099QFLNMEGP7M05`) carries Sayari flags including `forced_labor_xinjiang_origin_subtier`, `regulatory_action`, `basel_aml` and `cpi_score`. The Intel Lens must present these **as Sayari's reported flags with their definitions**, never as the game's own accusation, and must note that "subtier" means exposure somewhere upstream in its supply network.
- **Entity-resolution UI:** when multiple matches return, show a picker with country, identifiers and source quality. Never auto-merge (per Sayari guidance).

### 18.3 Security
- **Never expose API keys client-side.** All Sayari/Tavily calls go through a server proxy (`/api/intel/*`) with rate limiting (e.g., 10 lookups per player per session) and caching.
- Log no player-identifying data with lookups.

---

## 19. Technical Architecture

### 19.1 Stack

| Layer | Choice |
|---|---|
| Framework | **Next.js 15** (App Router) + TypeScript |
| 3D | **Three.js** via **React Three Fiber**, **@react-three/drei**, **@react-three/postprocessing** |
| Physics | **@react-three/rapier** (gem drops, assembly snaps) |
| Animation | **GSAP** (camera rigs, timelines) + **Framer Motion** (UI) |
| Shaders | Custom GLSL: aurora ribbons, flow-map liquids, iridescent crystals, ember smoke |
| State | **Zustand** (client) + server-authoritative game state |
| Multiplayer | **Colyseus** (authoritative rooms) or **PartyKit**; Supabase Realtime as an alternative |
| Persistence | **Supabase / Postgres** (leaderboards, daily seeds, Codex unlocks) |
| Audio | **Howler.js** + Web Audio filters (spatialized chimes) |
| Globe | Custom sphere with Natural Earth–derived topology → displacement + emissive textures; lat/long → vec3 helper |
| Hosting | Vercel (web) + Fly.io / Railway (Colyseus server) |
| Intel proxy | Next.js Route Handlers → Sayari API / Tavily API |

### 19.2 Persistent-canvas routing
```
app/
  layout.tsx            // <PersistentCanvas/> + <UIOverlay/>
  (journey)/
    threshold/page.tsx
    envoy/page.tsx
    house/page.tsx
    draw/page.tsx
    manifest/page.tsx
    atlas/page.tsx
    extraction/page.tsx
    refinery/page.tsx
    forge/page.tsx
    passage/page.tsx
    market/page.tsx
    reveal/page.tsx
    event/page.tsx
    reckoning/page.tsx
    unveiling/page.tsx
```
- Each route registers a **CameraRig** target (position, lookAt, FOV, DOF focus). A GSAP timeline interpolates between rigs on navigation, so the transitions are seamless.
- Scene modules lazy-load; the globe and the HDRI persist.

### 19.3 Game engine (server-authoritative)
```
/engine
  types.ts         // Option, Site, Chain, RiskVector, Event, PlayerState
  scoring.ts       // E_chain, WACC, Enduring Value, liability tail
  events.ts        // deck, exposure-weighted draws, seeded RNG
  bots.ts          // archetype policies, softmax, ceilings
  titles.ts        // strategy-title rules engine
  data/            // sites.json, refiners.json, forges.json, carriers.json, routes.json, events.json, products.json
```
- **Seeded RNG** (e.g., `seedrandom`) so Daily Expeditions are reproducible.
- Engine is pure TypeScript and shared between client (preview) and server (authority).

---

## 20. Data Schemas

```ts
type RiskAxis = 'CON' | 'LAB' | 'ENV' | 'SAN' | 'GOV' | 'CHK';
type RiskVector = Record<RiskAxis, number>; // 0–100

interface Site {
  id: string;                    // "cobalt_kolwezi_certified"
  mineral: Mineral;
  name: string;                  // "Kolwezi, DRC (certified industrial)"
  latLng: [number, number];
  method: 'open_pit' | 'underground' | 'brine' | 'artisanal' | 'isl' | 'hpal' | 'recycled';
  costIndex: number;             // capex+opex index (100 = median)
  grade: number;                 // 0–100 yield
  capacity: number;              // units per round (shared in multiplayer)
  risk: RiskVector;
  hiddenRisk?: Partial<RiskVector>;
  dossier: string;               // 2–3 sentences
  sources: { title: string; url: string; date: string }[];
  volatile?: boolean;            // ⟳ refresh via live layer
  liveQuery?: string;            // Tavily query template
}

interface ProcessorOption {     // refiner | forge | carrier
  id: string;
  kind: 'refiner' | 'forge' | 'carrier';
  brand: string;                 // fictional
  archetype: string;
  location: string;
  costIndex: number;
  speed: 'fast' | 'medium' | 'slow';
  risk: RiskVector;
  hiddenRisk?: Partial<RiskVector>;
}

interface Route {
  id: string; name: string; days: number; costMod: number;
  chokepoints: string[]; risk: RiskVector; volatile?: boolean;
}

interface EventCard {
  id: string; title: string; flavor: string;
  axis: RiskAxis[]; targetFilter: string; // e.g. "site.mineral=='cobalt' && site.country=='COD'"
  baseP: number; effects: Effect[]; positive?: boolean;
  sources: { title: string; url: string; date: string }[];
}

interface Product {
  id: string; name: string; bom: { mineral: Mineral; qty: number }[];
  basePrice: number; demand: Record<'NA' | 'EU' | 'APAC', number>;
  heroModel: string; // glb path
}

interface PlayerState {
  id: string; house: string; envoy: EnvoyId; isBot: boolean;
  chain: { sites: Record<Mineral, {siteId: string; share: number}[]>;
           refiners: Record<Mineral, string>; forge: string; carrier: string; route: string };
  cash: number; audits: number; switches: number;
  eventsSuffered: string[]; history: RoundSnapshot[];
}
```

---

## 21. Balancing & Test Plan

### 21.1 Automated tests (must pass in CI)
1. **Dominance test:** generate 10,000 random chain pairs (A, B) with matched competence. Assert `EV_A > EV_B` whenever `E_A − E_B ≥ 10`. **Required pass rate: 100%.**
2. **Luck-insensitivity test:** fix a chain and run 1,000 event seeds. Rank order between an ethical and an extractive chain must never flip at the Reckoning.
3. **Affordability test:** the max-ethics build for each product must fit the round-1 budget.
4. **Bot win-rate test:** 5,000 simulated games per difficulty. Assert the target ranges in Section 13.3.
5. **Temptation test:** in at least 60% of games, the lowest-E chain leads on **cash** at the end of round 2 (keeps tension real).
6. **Title coverage:** every title must be reachable; no title assigned to more than 30% of simulated players.

### 21.2 Playtest questions
- Did the player understand *why* they won or lost?
- Did the cheap options feel genuinely tempting?
- Could the player name at least two real geopolitical risks afterward?

---

## 22. Audio Design

| Moment | Sound |
|---|---|
| Ambient | Low choir pads + deep ocean drones + distant glass chimes |
| Card hover / flip | Silk rustle + crystalline shimmer |
| Spin the Loom | Brass clicks decelerating, ending on a resonant bell |
| Gem drop | Pitched chimes by mineral (lithium highest, gold warmest) |
| Ethical choice confirm | Rising harmonic swell |
| High-risk choice confirm | Subtle dissonant undertone (felt, not loud) |
| Event draw | Sub-bass hit + cracking stone |
| Reckoning | Slow orchestral build → final chord whose key depends on the player's E (major vs. minor) |

Mute and volume controls are always visible. Captions for all narrative lines.

---

## 23. Accessibility & Performance

- **Reduced Motion mode:** replaces camera flights with cross-fades and disables particles and chromatic aberration.
- **Color-independent risk:** every glow is paired with an icon and a number; risk radar has textured fills.
- **Keyboard navigation** for every choice; focus rings in gilt.
- **Screen-reader text** for all scenes ("Kolwezi site, ethics 62, conflict risk medium").
- **Performance budget:** 60 fps on M1/RTX 2060; adaptive quality tiers (Ultra / High / Lite). Lite mode drops DOF, halves particles and uses baked lighting.
- Initial load < 4 MB before the first interaction; stream heavy assets per stage. Use KTX2 textures and Draco-compressed GLB.

---

## 24. IP & Content Guardrails

- **Original world.** "Veyra" and all Envoys, creatures, ships and buildings are original. Do **not** use names, characters, creatures, logos, materials or locations from any existing film franchise. The bioluminescent, floating-island *style* is the inspiration; no recognizable copyrighted elements are used.
- **Real companies.** In-game suppliers are fictional archetypes. Real companies appear **only** in the opt-in Intel Lens, with data shown as attributed to Sayari, with definitions and dates.
- **Sensitive content.** Artisanal mining, child labor and conflict are depicted with dignity: no gore, no caricature, no playable exploitation mini-games. The game shows consequences without turning suffering into a spectacle.
- **Sourcing.** Every factual claim in dossiers and events carries a source and date (Appendix A). Volatile facts are marked and refreshed.

---

## 25. Build Roadmap

| Phase | Weeks | Deliverables |
|---|---|---|
| **0 · Foundations** | 1–2 | Next.js + R3F scaffold, persistent canvas, camera-rig routing, design tokens, fonts |
| **1 · Engine** | 2–4 | Data JSONs, scoring, events, bots, titles; CI dominance tests |
| **2 · Globe & Atlas** | 3–6 | Veyra globe shader, site lodestones, risk glow, site dossier panels |
| **3 · Stage scenes** | 5–9 | Extraction variants, refinery, forge, passage, market |
| **4 · Rounds & Reveal** | 8–10 | Round loop, Salon of Mirrors, event cinematics |
| **5 · Reckoning & Unveiling** | 10–12 | Balance-scale cinematic, breakdown, counterfactuals, product hero renders, share cards |
| **6 · Multiplayer** | 11–13 | Colyseus rooms, commit-reveal, shared capacity |
| **7 · Live Intelligence** | 12–14 | Tavily Wire, Sayari Intel Lens, server proxy, caching |
| **8 · Polish** | 14–16 | Audio, accessibility, performance tiers, Codex, Daily Expedition |

**MVP cut (4–6 weeks):** solo vs. 3 bots, EV battery card only, 3 rounds, static data, Reckoning + 5 titles, Unveiling render.

---

## Appendix A: Research Sources

*Retrieved December 8, 2026, via web search, Tavily and Sayari. Re-verify volatile (⟳) items before release.*

**Cobalt / DRC**
- IEA Policy Database, "DRC ARECOMS Decision No. 004/2025 – Cobalt Quota System": https://www.iea.org/policies/29138
- Mining Technology, "Congo to lift cobalt export ban and launch quotas": https://www.mining-technology.com/newsletters/congo-to-lift-cobalt-export-ban-and-launch-quotas
- Mining.com / Reuters, "Congo miners urge urgent talks to clear cobalt export backlog": https://www.mining.com/web/congo-miners-urge-urgent-talks-to-clear-cobalt-export-backlog
- Bloomberg Law, "Congo Orders Cobalt Miners to Give Up Unused Export Quotas" (June 30, 2026): https://news.bloomberglaw.com/international-trade/congo-orders-cobalt-miners-to-give-up-unused-export-quotas-2
- Semafor, "DR Congo's cobalt quotas force miners to stockpile, pivot, or pause" (May 2026): https://www.semafor.com/article/05/04/2026/dr-congos-cobalt-quotas-force-miners-to-stockpile-pivot-or-pause

**China export controls**
- Skillings, "China's critical minerals export controls: what is paused and what stays in force" (updated Nov. 25, 2026): https://www.skillings.net/chinas-critical-minerals-export/
- Skillings, China export controls tracker (updated Nov. 14, 2026): https://www.skillings.net/china-export-controls/
- S&P Global, "China bans rare earth exports to 14 European companies" (July 2026): https://www.spglobal.com/energy/en/news-research/latest-news/metals/072426-china-bans-rare-earth-exports-to-14-european-companies
- S&P Global, "FACTBOX: China's export controls weigh on global critical minerals supply" (Sept. 2026): https://www.spglobal.com/energy/en/news-research/latest-news/metals/090926-factbox-chinas-export-controls-weigh-on-global-critical-minerals-supply

**Red Sea / shipping**
- Lloyd's List Intelligence, "Red Sea Brief – 26 November 2026": https://www.lloydslistintelligence.com/resources/blog/red-sea-brief---26-november-2026
- Lloyd's List Intelligence, "Red Sea Brief: 18 September 2026": https://www.lloydslistintelligence.com/resources/blog/red-sea-brief-18-september-2026
- Lloyd's List Intelligence, "Red Sea Brief: 27 August 2026": https://www.lloydslistintelligence.com/resources/blog/red-sea-brief-27-august-2026
- Al-Monitor, "Tankers keep sailing Red Sea despite Houthi threats" (July 2026): https://al-monitor.com/originals/2026/07/tankers-keep-sailing-red-sea-despite-houthi-threats-saudi-oil-lifeline-faces
- Seatrade Maritime, "Is the Red Sea safe?" (Oct. 2026): https://seatrade-maritime.com/containers/is-the-red-sea-safe-

**Indonesian nickel**
- Climate Rights International, "Indonesia: Nickel Industry Threatens Women's Rights" (Oct. 2026): https://cri.org/indonesia-nickel-industry-threatens-womens-rights
- Pulitzer Center, "From Indonesia's Hallowed Forests to Volkswagen's Electric Cars": https://pulitzercenter.org/stories/indonesias-hallowed-forests-volkswagens-electric-cars-dirty-nickel-trail
- Mighty Earth, "The Human & Environmental Toll of Nickel Mining in Indonesia" (May 2026): https://mightyearth.org/wp-content/uploads/2026/05/The-Human-Environmental-Toll-of-Nickel-Mining-in-Indonesia_-May-2026_ME_SB.pdf
- Earthworks, "Indonesia's Nickel Boom Puts People in Harm's Way": https://earthworks.org/blog/new-report-indonesias-nickel-boom-puts-people-in-harms-way

**Myanmar rare earths**
- The Irrawaddy, "Myanmar Rare Earth Exports Surge Amid Illusion of Regime Control": https://www.irrawaddy.com/news/burma/myanmar-rare-earth-exports-surge-amid-illusion-of-regime-control.html
- Stimson Center, "Rare Earth Mining in Myanmar Expands to TNLA-Held Territory" (2026): https://www.stimson.org/2026/rare-earth-mining-in-myanmar-expands-to-tnla-held-territory
- CES Intelligence, "Myanmar 2026 Geopolitical Risk Assessment": https://www.ces-intelligence.com/analysis/myanmar-2026-geopolitical-risk-assessment

**UFLPA / forced labor**
- DHS, "DHS Announces the Addition of 43 Companies to the UFLPA Entity List" (July 31, 2026): https://www.dhs.gov/news/2026/07/31/dhs-announces-addition-43-companies-uflpa-entity-list
- Kharon, "DHS Added 43 Chinese Firms to the UFLPA Entity List": https://www.kharon.com/resources/article/forced-labor/dhs-uflpa-entity-list-additions
- Fredrikson, "Action Needed: New UFLPA Entity List Additions May Affect Your Supply Chain": https://www.fredlaw.com/alert-action-needed-new-uflpa-entity-list-additions-may-affect-your-supply-chain

**Lithium Triangle**
- Climate Home News, "Landmark deal to share Chile's lithium windfall fractures Indigenous communities" (Mar. 2026): https://www.climatechangenews.com/2026/03/18/landmark-deal-to-share-chiles-lithium-windfall-fractures-indigenous-communities
- Rio Times, "Atacama Lithium: US$3 Billion Plan to End Freshwater Use": https://www.riotimesonline.com/novandinos-us3bn-atacama-lithium-bet-hinges-on-water
- Devpolicy Blog, "The Lithium Triangle – land rights and loss in Chile's Atacama Desert" (Apr. 2026): https://devpolicy.org/the-lithium-triangle-land-rights-and-loss-in-chiles-atacama-desert-20260404

**Sayari (Intel Lens)**
- Sayari risk factor catalog (via `lookup_risk_factors`), IDs mapped in Section 18.2
- Sayari entity search, "Zhejiang Huayou Cobalt Co., Ltd." (retrieved Dec. 8, 2026): https://graph.sayari.com/resource/entity/GstlFKZ-29D5gm8p3Xg6mw

**Items stated from general knowledge — verify before release:** Norilsk / Russian diamond sanctions status, Cabo Delgado (Balama) security, Bisie operational status, Mali mining-code enforcement cases, Cobre Panamá, Las Bambas blockades, Panama Canal draft limits, EU Battery Regulation due-diligence timeline.

---

*End of specification.*
