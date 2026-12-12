# Market: what sells, for how much, and where we wedge in

Phase 2 synthesis, 2026-12-10, by the lead (Opus). It is built on the agent drafts in [`market/`](market/),
where every number carries its URL and read date. Numbers repeated here keep a pointer to that draft or a
direct URL. Evidence labels: **HARD** (survey, platform data, official page), **LIST** (read off a pricing
page), **ANECDOTE** (threads, single cases), **EST** (our arithmetic, method shown).

Decisions on money, naming, pricing and anything public belong to the owner. Section 7 is a proposal for
that decision, not a decision.

---

> **Correction, 2026-12-12 (Phase 3).** Section 2 says nobody combines real UI, designed motion, a brand kit, agent access
> and a clear price. **HyperFrames Studio now does most of it**: paste a URL, get a launch video from the real screens,
> with brand kits, storyboard approval and cut-downs per channel. It's free, or $25 a month for Pro
> ([launch video maker](https://hyperframes.studio/tools/product-launch-video-maker),
> [pricing](https://hyperframes.studio/pricing), read 2026-12-12). What it doesn't claim is a fixed scene spec, automatic
> repair, or a quality score against real launch videos. So the wedge is **reliably better videos**, not an empty market,
> and the prices in §7 must be judged against free and $25. [`plan.md`](../plan.md) §2 and §10 respond to this.

## 0. The answer on one page

- **The gap.** Human-made launch videos cost **from $30 on freelance marketplaces to about $25,000 at premium studios, and take 1–6 weeks**. Self-serve AI and template tools
  cost **$15–150 a month** and produce generic output: stock montages, avatars, templates, or generative clips
  that can't show a product's real UI or render text reliably. Nobody sells *agency-grade, UI-exact,
  on-brand launch videos in minutes at a transparent per-video price*, and nobody exposes that to AI agents
  with a stable spec and automatic QA. (§1–2)
- **The wedge.** A *launch-video studio for software teams and their agents*. In: a product URL, screenshots or
  a screen recording, and a one-paragraph brief. Out: a 20–45 s launch video in 16:9 + 9:16 + 1:1 + 4:5, with
  the real UI, the brand's fonts and colours, beat-synced licensed music, and a QA report. One spec drives
  every format and every later feature video. (§5)
- **First buyers.** Software makers who launch often and in public: AI and dev-tool startups, Product Hunt and
  YC launchers, and teams shipping weekly changelogs. Plus **agents**: Claude Code, Cursor and Codex users who
  already ask agents to make videos. (§3, §6)
- **The biggest threat** is not an AI video app. It's **HyperFrames** (HeyGen; Apache-2.0, 98,214 GitHub stars
  in nine months, a CLI, agent skills and a hosted MCP), which already advertises "launch video from your
  website". Second come Jitter (an MCP and an official Claude connector since 2026-12-01) and Tella (agent
  editing plus motion titles since 2026-10-30). Free, generic, agent-native video is taken. The defensible
  layer is **launch-specific quality**: a launch-video grammar tuned to measured hype patterns (Phase 1
  rubric), brand and UI ingestion, and automatic QA. (§2.3)
- **Pricing proposal (owner decides).** Pay per finished launch video ($49), a Pro subscription ($99/mo for
  10 videos) for teams shipping weekly, and metered API/MCP for agents and platforms. No opaque credits:
  credit burn is the most-cited complaint across AI video tools. Estimated cost of goods is under $1 per video
  without generative clips, about $2–5 with them, so margins exceed 90% at these prices. (§7)
- **The proof gap.** Evidence that a launch video *lifts conversion* is weak (Unbounce found no landing-page
  lift across about 35,000 pages; Apple's own App Store example had the video variant losing). Sell speed, cost,
  brand consistency and variants, not lift. Phase 1 measures what drives *attention*, which is the claim we
  can support. (§3.2)

---

## 1. What launch videos cost today

### 1.1 Freelancers (44 priced listings; [`market/prices-freelance.md`](market/prices-freelance.md))

| Length | Custom 2D UI animation | 3D / product | Turnaround |
|---|---|---|---|
| 15–30 s | median ~$700 (n=3, $150–1,000) | median ~$115 (n=6, $50–790, mostly Fiverr gigs) | ~4–7 days |
| 30–60 s | median $900 (n=3, $800–900) | median $325 (n=2) | ~11 days |
| 60–120 s | one point: from $3,500 | no clean data | n/a |
| All USD listings | median ~$975, range $30–6,900 | | |

LIST prices from Fiverr, Contra, Dribbble and Behance (read 2026-12-10). Samples per band are tiny, so these
are anchors, not a distribution. Common buyer complaints: revision limits, scope creep and slow sign-off
(ANECDOTE, community threads cited in the draft).

### 1.2 Agencies and studios (~41 data points; [`market/prices-agency.md`](market/prices-agency.md))

| Tier | Price for a 30–60 s launch video | Turnaround |
|---|---|---|
| Productized subscription | $1,000–2,600/mo with motion included; $3,000–5,000/mo for creative direction | per request |
| Small studio / boutique | ~$1,500–6,000 per video | 10 days – 6 weeks, usually 2 revision rounds |
| Premium launch specialist | ~$8,000–25,000 per hero film with cut-downs (e.g. Pri.promo $8,985 in 7–10 days; Represent Studio from $12,000, 3–4 weeks) | 1–4 weeks |
| Top tier | $18,000–40,000+ per finished minute (vendor figures, unverified) | weeks |

The studios whose work sets the quality bar include Represent Studio, Anyway Studio, B2W, Moonb and
Maverickframe (portfolio links in the draft). Craft research on studio pipelines shows the same arc: 2–6
weeks, 1–2 consolidated review rounds, delivery as a 16:9 master plus 9:16 and 1:1 cut-downs
([`craft/tools-and-pipelines.md`](craft/tools-and-pipelines.md) §2).

**Implication.** The buyer's alternative costs **10–500× a monthly tool subscription** and takes **1–6 weeks**.
Even $49–99 per video is a large discount, *if* the quality is close to studio work. That "if" is why the
Phase 1 rubric is the product's quality bar.

---

## 2. Existing tools and their gaps

34 profiles in [`market/competitors/`](market/competitors/), one per tool, each with pricing, a 1–5 fit
score for launch videos, agent access, traction and gaps. Plus [`_long-list.md`](market/competitors/_long-list.md).

### 2.1 Landscape

| Group | Tools | Price band (LIST) | Good at | Gap for a launch video |
|---|---|---|---|---|
| Template / design | Canva, Jitter, Renderforest, Placeit, Animoto | $9–89/mo | fast, cheap, brand kits (Canva, Jitter) | preset motion that looks like a template; real UI is a pasted screenshot; weak audio; Jitter has no audio |
| Generative video | Runway, Pika, Kling, Luma, Veo / Gemini Omni, Seedance, Higgsfield | $8–300/mo; API ≈ $0.05–0.35 per generated second | cinematic b-roll, abstract hero shots | can't show the real UI or logo faithfully; on-screen text unreliable (Seedance suppresses it); 3–30 s clips; **Sora shut down in 2026** |
| Avatar / repurposing | Synthesia, HeyGen, Pictory, Lumen5, invideo | $14–149/mo + seats | presenter, training and repurposed social video | wrong genre: no kinetic type or UI choreography; stock-footage look |
| Code / API engines | Remotion, HyperFrames, Motion Canvas / Revideo, Shotstack, Creatomate, JSON2Video, Plainly | free engines; APIs $0.05–0.96 per rendered minute; Remotion Automators $0.01/render, $100/mo minimum | deterministic, programmable, agent-friendly | a framework, not a product: no launch grammar, brand ingestion, QA or taste |
| **Direct: launch / product video** | Tella, Hera (YC), Motion by Mosaic (YC W25), Clueso, Rotato, Screen Studio, Arcade, AutoAE, UX Pilot; agent-native indies TeaserKit, Slideshot, LaunchCut | $9–99/mo (Rotato Mac $79–89 one-time) | real UI capture (Tella, Screen Studio, Arcade), or AI motion (Hera, Mosaic, AutoAE), or 3D device shots (Rotato) | **nobody combines** real-UI fidelity + designed motion + brand-exact repeatability + agent access + transparent per-video price + QA |

### 2.2 The gap, from the direct-competitor research
([`market/competitors/_long-list.md`](market/competitors/_long-list.md) and the 9 direct profiles)

- *Real UI, weak motion:* Tella, Screen Studio, Arcade and Clueso capture the actual product, but their motion
  stops at auto-zoom, captions and title cards.
- *Motion, no real UI:* Hera, AutoAE and Mosaic generate motion graphics, but around stock elements or
  approximated UI. Mosaic's HN thread reports repeat runs varying in clip selection: no repeatability.
- *Opaque pricing:* Tella, Mosaic, Hera and Clueso sell credits. Hera publishes no pricing page, and third-party
  figures conflict.
- *Agent access is MCP-only and shallow:* only Rotato has a CLI (gated behind its $199 Mac Premium plan), and
  nobody offers a versioned, documented scene spec an agent can learn from scratch.

### 2.3 Threats, ranked

1. **HyperFrames (HeyGen).** Apache-2.0 "write HTML, render MP4": ~450 blocks, a CLI, 9 agent skills, a Claude
   Code plugin, a hosted MCP and cloud render. It ports Remotion projects. 98,214 stars, created 2026-03-10
   (GitHub API, checked by the lead 2026-12-10). It markets "launch video from your website" and "real-UI
   motion graphics". It is a competitor, **and a candidate engine** for us (no per-render licence). Phase 3
   must render a test in it.
2. **Jitter.** "Figma for motion": brand kits, a Figma import, AI Superagents, an MCP server (beta, all plans)
   and an official Claude connector (2026-12-01). It has no audio, REST API or CLI, and its own AI isn't
   exposed through the MCP.
3. **Tella.** Since 2026-10-30: an editing agent, "Tella Motion" kinetic titles, and Auto Capture, which
   films feature walkthroughs and is aimed explicitly at feature-launch videos. MCP and REST on every plan.
4. **Hera, Motion (Mosaic), AutoAE.** AI motion-graphics generators already pitched at SaaS launches.
5. **Canva.** The default for non-designers, now with MCP, REST and a CLI. Motion is preset-only.

**Platform risk on the generative side:** OpenAI closed the Sora app (2026-04-26) and API (2026-09-24), and
Google is folding Veo into "Gemini Omni" model ids ([`market/competitors/sora.md`](market/competitors/sora.md),
[`veo.md`](market/competitors/veo.md)). Our pipeline must treat generative models as swappable add-ons, never
the core.

---

## 3. Who buys

Full persona cards, with evidence quality marked, are in [`market/buyers-and-channels.md`](market/buyers-and-channels.md).

### 3.1 Personas, ranked for the wedge

| # | Persona | Job to be done | Budget signal | Today's workaround | Fit |
|---|---|---|---|---|---|
| 1 | **Founders of AI / dev-tool / SaaS startups** (pre-seed to Series A, incl. YC and Product Hunt launchers) | "Make our launch look as good as Linear's, this week" | Agency anchors $600–5,000+ vs $0 DIY (ANECDOTE); most video is made in-house: 59% fully in-house, 10% vendor-only (Wyzowl 2026, HARD, n=266) | Screen Studio + Figma + a freelancer; increasingly Claude Code + Remotion skills | **Best**: frequent public launches, high taste, agent-native |
| 2 | **Product marketers at growth-stage SaaS** | A feature video for every release, on brand, in every format | ~40% of companies spent under $5,000 on video production in 2025, ~30% more (Wistia via HubSpot, HARD); Arcade $29–469/mo and HeyGen $149/mo + seats show what teams pay (LIST) | in-house designer, Arcade, Tella, agencies for hero launches | **Strong**: recurring volume (changelogs), seat budgets |
| 3 | **Mobile app developers** | App Store previews and launch reels at exact device specs | ~557K new App Store apps in 2025, ~560K in H1 2026 alone (Appfigures; Sensor Tower via 9to5Mac); low WTP per app | DIY, Rotato, cheap Fiverr gigs | Volume play later; App Store specs are a clean preset |
| 4 | **Agencies (white-label)** | More output per designer | productized subscriptions charge $1,000–5,000/mo | After Effects + templates | Later: needs approvals, white-label, seats |
| 5 | **Agents** acting for 1–3 | "Claude, make the launch video for this release" | Remotion's agent skills reported ~150K installs in ~8 weeks (secondary); MCP servers shipped by HeyGen, Synthesia, Canva, Jitter, invideo, Pictory, Tella, Clueso | Remotion skills, HyperFrames | **Channel, not a separate buyer**: the agent is how personas 1–2 will use us |

### 3.2 What converts, and how good the evidence is

- **Launch video → conversion lift: weak evidence.**
  - Unbounce's analysis of ~35,000 landing pages (published 2021-08-26) found video had minimal or negative impact (HARD).
  - Apple's Product Page Optimization example had the preview-video variant lose (HARD,
    https://developer.apple.com/app-store/product-page-optimization/).
  - The common "20–40% App Store lift" figures are unsourced vendor claims.
  - **Don't lead with lift.**
- **Channels marketers rate** (Wyzowl 2026, HARD, vendor): YouTube 82% use / 69% effective, LinkedIn 70/50,
  Instagram 69/56, TikTok 40/29, X 29/16. 76% of teams adjust aspect ratio per platform (Wistia), so
  multi-format output is table stakes.
- **Attention is measurable.** Phase 1 measures what drives views, likes and outperformance against a
  channel's own baseline ([`hype-corpus.md`](hype-corpus.md)). That is the honest claim: videos built on
  measured attention patterns.

### 3.3 Market-size signals

- Product Hunt: 2,345 launches in Q2 2026, 47% of them AI (Product Hunt's own quarterly report). Third-party
  totals of 80K+ per year include unfeatured submissions; counts conflict.
- App Store: ~557–600K new apps in 2025.
- 91% of businesses use video for marketing; 63% of video marketers have used AI for video, up from 51%
  (Wyzowl 2026, HARD, vendor).
- **EST:** if 5% of Product Hunt's ~9,400 featured launches per year (Q2 × 4) bought one $49 video, that is
  ~$23K/yr. The launch moment alone is a small market. **Recurring feature videos are the revenue**, and the
  launch is the acquisition moment.

---

## 4. Pricing models in the market

| Model | Who uses it | What buyers say |
|---|---|---|
| Credits (monthly pools) | Runway, Pika, Kling, Luma, Higgsfield, HeyGen, invideo, Tella, Hera, Mosaic, Clueso, Seedance/Dreamina | The #1 complaint: credits run out, don't roll over, and burn on failed generations (Trustpilot / Capterra reviews cited in the heygen, invideo, runway and higgsfield profiles) |
| Seats | Canva, Synthesia, HeyGen Business, Tella, invideo | Accepted by teams; poor fit for solo founders |
| Minutes / exports | Pictory, JSON2Video, Shotstack | Several meters at once (Pictory has three) confuse buyers |
| Per render (API) | Remotion Automators ($0.01, $100/mo minimum), Shotstack, Creatomate, Plainly | Natural for developers and agents |
| One-time | Rotato Mac ($79–89) | Loved by indie makers; no recurring revenue |
| MCP access | everyone who has one | Not sold separately: it runs on plan credits with OAuth sign-in |

**Lesson:** a clear **price per finished video** (re-renders included, failed renders free) would stand out
in a market of opaque credits.

---

## 5. Recommendation: the wedge

### 5.1 First product: "Launch Kit"

**One paragraph + a product URL (or screenshots or a screen recording) → a finished launch video, cut for
every channel, in under 15 minutes.**

1. **Brand ingestion:** logo, colours and fonts pulled from the site with a headless browser; OFL substitutes
   where the brand font can't be licensed.
2. **UI capture:** high-res screenshots or recordings of the real product, rebuilt as crisp layers (studios'
   own workflow: [`craft/tools-and-pipelines.md`](craft/tools-and-pipelines.md) §3).
3. **Script and storyboard** from the brief, using Phase 1's launch grammar (hook types, arcs, beat structure).
4. **Render** in a deterministic engine: 16:9 master plus 9:16, 1:1, 4:5 and App Store presets from one spec.
5. **Automatic QA:** legibility, contrast, safe zones, beat sync, and a rubric score from a vision model, with
   auto-repair. Ships with the score.
6. **Follow-on:** the same spec and brand kit turn each later release into a 10–20 s feature video. This is
   the recurring use.

Every step is reachable from the **CLI, MCP and REST** with the same spec, so an agent can run the whole loop.

### 5.2 Why this wedge

- **Price gap:** $49–99 vs $500–25,000 for human work (§1). Self-serve tools can't produce studio-like
  output for this genre (§2).
- **Uncovered combination:** real UI + designed motion + brand repeatability + agents + transparent price +
  QA (§2.2).
- **Taste is the moat, and it's measurable.** HyperFrames and Remotion give anyone an engine. We compete on
  launch-specific craft, tuned against a scored corpus (Phase 1), with QA that enforces it. That compounds
  with every video.
- **The recurring need is real:** teams that ship weekly need a feature video weekly (persona 2). The launch
  wins the account; changelogs keep it.

### 5.3 Not first

Avatars and presenter video (crowded, wrong genre), generic text-to-video (commoditising, platform risk),
a template marketplace (Canva owns it), and a desktop editor (the owner's other product covers editing).

---

## 6. First 100 customers (plan; outreach steps need the owner's OK)

Everything public below (posting, listing, emailing, launching) needs the owner's explicit approval before
it happens. The plan is written so the owner can approve it step by step.

| Step | Target | How | Needs owner OK |
|---|---|---|---|
| 1. Dogfood | 1 | Make our own launch video with the product; it is also the demo | no (internal) |
| 2. Demo gallery | — | 3 demo videos for fictional products (SaaS dashboard, mobile app, dev tool), each scored against the Phase 1 corpus | publishing it: yes |
| 3. Agent channel | 30–40 | MCP server + CLI with a self-describing `guide`; list it in the MCP registries and the Claude / Cursor connector directories; one-line install | listing: yes |
| 4. Launch-day concierge | 20–30 | Offer free launch videos to upcoming Product Hunt / YC launchers in exchange for a credit line and feedback; hand-pick AI and dev-tool makers | outreach: yes |
| 5. Own launch | 20–30 | Launch on Product Hunt and X with a video the product made, plus a before/after against the founders' own drafts | yes |
| 6. Changelog loop | retention | Convert step-4 users to weekly feature videos (the Pro plan) | no |

**Target mix for the first 100:** ~50 founders (persona 1), ~30 PMMs at small SaaS (persona 2), ~20
agent-first developers (persona 5). **Success signal:** ≥30% of launch buyers render a second video
within 30 days.

---

## 7. Pricing proposal (for the owner to decide)

### 7.1 Unit cost (EST)

| Item | Per 30 s video | Basis |
|---|---|---|
| Render compute | ~$0.01–0.03 (×4 aspect ratios ≈ $0.05–0.12) | Remotion's Lambda example: ~$0.017 per 1-minute video ([`remotion.md`](market/competitors/remotion.md)) |
| Engine licence | $0.01 per render if Remotion (Automators; $100/mo minimum); $0 if HyperFrames or our own | Remotion terms, read 2026-12-10 |
| LLM: script, storyboard, QA scoring | ~$0.10–0.60 | EST: a few long-context calls plus 3–6 vision scoring passes |
| Music licence | $0 (own or CC0) to unknown (Epidemic, Soundstripe and Artlist platform APIs are quote-only) | [`craft/sound.md`](craft/sound.md) §5 |
| Optional generative shots | ~$0.10–0.35 per generated second × 3 takes; capped at 5 s per video ≈ $1.5–5 | Runway / Kling / Gemini Omni profiles (derived) |
| **Total** | **< $1 without generative shots; ~$2–5 with** | |

### 7.2 Options

| | A. Hybrid (**recommended**) | B. Subscription only | C. Usage only |
|---|---|---|---|
| Free | 1 watermarked 720p video/month | same | $10 starting credit |
| Entry | **$49 per launch video** (all formats, 1080p, unlimited re-renders for 14 days, no watermark) | $39/mo for 3 videos | $3 per finished video-minute rendered |
| Team | **Pro $99/mo**: 10 videos/mo, brand kits, 4K, MCP/API included | $129/mo for 15 videos | same meter, volume discounts |
| Scale | **Studio $299/mo**: 40 videos, 5 seats, approvals, white-label | $399/mo | enterprise contract |
| API / MCP beyond plans | $2 per finished video (a re-render of the same spec within 24 h is free) | included in plan quotas | the core model |
| Pros | Matches episodic launches **and** weekly changelogs; per-video clarity beats credits | Predictable MRR | Simple for agents and platforms |
| Cons | Two prices to explain | Founders who launch twice a year won't subscribe | Hard to forecast revenue; may feel like credits |

Rules for all options: failed renders never count, re-renders of an approved spec are free for a window,
and no unexplained credit pools.

### 7.3 Decisions needed from the owner

1. Approve the price structure (A, B or C) and the numbers.
2. Billing provider (Stripe or Polar). Billing stays built but switched off until approved.
3. Whether to pursue a music platform licence (Epidemic Sound or Soundstripe API: quotes needed) or launch
   with our own and CC0 music only.
4. Approve each public step in §6 when it comes up.

---

## 8. Risks

| Risk | Mitigation |
|---|---|
| HyperFrames or Remotion add a launch-video vertical | Compete on measured craft, brand/UI ingestion and QA; keep the engine swappable (Phase 3 tests HyperFrames) |
| Remotion changes fees or terms (it can, at its discretion, with 10 days' notice) or 5.0 forces telemetry | Pin 4.x; keep scene specs engine-agnostic; evaluate HyperFrames (Apache-2.0) as primary or fallback |
| Generative model churn (Sora shut down) | Generative shots are optional add-ons behind one interface |
| Music licensing for customer redistribution | Day one: own and CC0 SFX plus a licensed catalogue only once its platform terms are confirmed in writing |
| "Video doesn't convert" objection | Sell speed, cost, consistency and variants; offer A/B variant packs |
| Low willingness to pay among indie founders | Per-launch price for them; recurring revenue comes from teams |

## 9. Evidence gaps

- No per-video spend survey and no persona-segmented survey. WTP is inferred from price lists and anecdotes.
- Several competitor prices are third-party or partial (Hera, Jitter, Kling, Lumen5, Animoto): re-check
  before publishing anything comparative.
- No hands-on test of any competitor's output (no sign-ups without the owner's OK). Fit scores are judgement
  from docs, demos and reviews.
- Product Hunt volume counts conflict across sources.
