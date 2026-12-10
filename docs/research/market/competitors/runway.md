# Runway
> Generative AI video (plus editing, image, audio, API) · https://runway.com · Creative/pro-grade video generation and editing suite, now also a multi-model hub and developer platform with agent (MCP) access · researched 2026-12-10

Confidence note: pricing and model tables below come from Runway's own pages (fetched via a summarising fetcher on 2026-12-10). Reviews and company metrics come from secondary sources and are flagged. No sign-up, no generation was done; output quality claims are from third parties.

## Facts
- Company: Runway AI, Inc., private, headquartered in New York City. Founded 2018 by Cristobal Valenzuela, Alejandro Matamala, Anastasis Germanidis (Wikipedia, read 2026-12-10, https://en.wikipedia.org/wiki/Runway_(company)).
- Funding: $308M round April 2025 (General Atlantic, >$3B valuation); $315M Series E February 2026 at a reported $5.3B valuation (same Wikipedia page).
- Revenue: press reports ARR crossed about $200M around Aug/Sep 2026, up from about $96M at end of 2025 (Sacra estimate; co-CEO quoted via Bloomberg in secondary coverage). Targets of $350M and $450M by year-end appear in different secondary items; unverified. Private company, no audited figures. Sources: https://aiweekly.co/alerts/runway-arr-hits-200m-as-revenue-doubles-in-five-months-targets-350m-by-year-end , https://www.descubre.vc/en/news/runway-reaches-200m-in-arr-driven-by-enterprise-customers-2026-09-08 (both read via search summary 2026-12-10).
- User count: not found.
- Current own models (Dec 2026): Gen-4.5 (text/image to video, announced Dec 2025; $0.12/s API), Gen-4 Turbo (fast image-to-video), Aleph 2.0 (in-context video editing; reported launch May 2026 with Edit Studio), Act-Two (motion capture), Gen-4 Image / Turbo, Ruby (SDR to HDR). Sources: https://docs.dev.runwayml.com/guides/models/ and https://docs.dev.runwayml.com/guides/pricing/ (read 2026-12-10); launch dates from secondary search summaries.
- Hub strategy: the same app and API also resell third-party models: Kling 4.0 / 3.0 / O3, Seedance 2.5 / 2.0, Veo 3.1, Wan 3.0, HappyWan, Grok Imagine Video 1.5, MiniMax H3, Gemini Omni, plus image models (GPT Image 2.x, Nano Banana, Seedream, Ideogram 4.5) (https://docs.dev.runwayml.com/guides/models/).
- Target users: filmmakers, agencies, brands/enterprise (named customers in press: Palo Alto Networks, Dolce & Gabbana; earlier Chime, Robinhood, PayPal), plus developers. Product surfaces include "Runway Ads", "App Studio", Characters, Workflows (https://runway.com/pricing).

## Making a launch video with it today
- Flow: upload product screenshot or logo as an image reference, prompt Gen-4.5 image-to-video (no audio per a secondary review) or pick a hub model with native audio (Seedance 2.5, Veo 3.1, Kling). Stitch shots in the editor. Runway MCP lets an agent do "product URL to launch video" (https://runway.com/news/mcp, 2026-05-27).
- Clip length: Gen-4.5 reported 2 to 10 s (secondary). Kling 4.0 via Runway 3 to 30 s, Seedance 2.5 4 to 30 s at up to 4K (https://docs.dev.runwayml.com/guides/models/). Gen-4.5 duration/resolution are not stated on Runway's models page.
- Resolution: HappyWan/Kling 4.0 listed at 1080p; Seedance 2.5 up to 4K; plans mention 4K upscaling and, on Max, HDR/ProRes/image sequences (https://runway.com/pricing).
- Consistency: Gen-4 family was built around consistent characters/objects across scenes (Wikipedia); Aleph 2.0 edits an existing clip and can propagate one edit across shots (secondary). Gen-4.5 independent coverage notes physics/causality glitches (https://www.datacamp.com/tutorial/runway-gen-4-5 via search summary).
- Text rendering accuracy: not found. Runway's materials do not address on-screen text in video; no independent tests of Gen-4.5 text found. Ideogram 4.5 (legible typography) is available in-app for stills, which could be a text-first workaround.
- Real UI / logo: image-to-video and reference inputs exist, but no evidence found of pixel-exact UI preservation. Assume UI will drift in motion; use as b-roll, not for screens.
- Camera control: prompt based; no verified detail found for Gen-4.5.
- Audio: Gen-4.5 none (secondary); audio via hub models and separate ElevenLabs, Seed Audio, SFX models (https://runway.com/pricing).
- Example outputs: https://www.youtube.com/watch?v=ei2PsDpPbB4 (Introducing Gen-4.5), https://www.youtube.com/watch?v=AwKSrJFvdps (Gen-4.5 image to video), https://www.youtube.com/watch?v=KUHx-2uz_qI (Aleph). Official demos, not independent.

## Pricing
Source: https://runway.com/pricing (read 2026-12-10). Credit price on API: $0.01 per credit.

| Plan | Monthly | Annual (per month) | Credits and what they buy | Resolution / watermark | Commercial rights | Source |
|---|---|---|---|---|---|---|
| Free | $0 | $0 | 125 one-time credits | Not stated | Not stated | runway.com/pricing |
| Standard | $15 | $12 | 625/mo. Gen-4.5 at 12 credits/s = about 52 s of video; Aleph 2.0 28 credits/s = about 22 s | 4K upscaling, no watermark | Not found on page | runway.com/pricing |
| Pro | $35 | $28 | 2,250/mo = about 187 s Gen-4.5 | Unlimited 4K upscaling | Not found | runway.com/pricing |
| Max | $95 | $76 | 9,500/mo = about 791 s Gen-4.5; HDR, ProRes, image sequences | as above | Not found | runway.com/pricing |
| Enterprise | Custom | Custom | Custom | n/a | Custom | runway.com/pricing |

Per-second credit rates on the plan page: Gen-4.5 12 (60 per 5 s), Aleph 2.0 28, HappyWan 20, Kling 4.0 23.6. Credits expire monthly on Standard/Pro; Max rolls over one month; top-ups do not expire, minimum 1,000 credits (price not captured).

Derived cost per second of generated video (Gen-4.5, 12 credits/s):
- Standard monthly: $15 / 625 = $0.024 per credit, x12 = $0.288/s. Annual: $12 / 625 = $0.0192, x12 = $0.230/s.
- Max annual: $76 / 9,500 = $0.0080, x12 = $0.096/s.
- API: $0.12/s flat.
- Finished (usable) second, derived, assuming 3 takes per keeper (assumption, not sourced): API about $0.36/s; Standard monthly about $0.86/s; Max annual about $0.29/s. A 30 s launch video of finished footage is roughly $11 (API) to $26 (Standard monthly) before audio.

## Fit for launch videos (1-5)
- Brand exactness: 2. Image references help, no exact-logo guarantee found.
- Product UI fidelity: 2. No evidence of stable UI; generative drift expected.
- Kinetic typography: 1. No text control evidence; Ideogram only for stills.
- Motion quality: 5. Gen-4.5 claimed top of Artificial Analysis text-to-video leaderboard at launch (Runway claim, https://runwayml.com/research/introducing-runway-gen-4.5 via search summary).
- Audio: 3. Native only via hub models; Gen-4.5 silent.
- Lengths, aspect ratios, export: 4. Up to 30 s via hub models, 4K, ProRes/HDR on Max; aspect ratios per model not fully documented.
- Speed and cost per finished video: 3. Highest per-second price among the four on own models; complaints about credit burn.

## Agent and developer access
- API: https://docs.dev.runwayml.com/guides/pricing/ - gen4.5 $0.12/s; gen4_turbo $0.05/s; aleph2 $0.28/s (56-credit minimum); veo3.1 $0.40/s with audio, $0.20 without; veo3.1_fast $0.15 / $0.10. Third-party models listed (kling3.0/4, seedance2.5, wan3, etc.) with resolution-dependent rates.
- SDKs: Node `@runwayml/sdk`, Python `runwayml` (docs home, read 2026-12-10). Recipes endpoints named: product_ad, product_swap, product_ugc, multi_shot_video, ad_localization.
- MCP: Runway MCP (creative generation tied to plan, no API key, launched 2026-05-27, https://runway.com/news/mcp) and a separate Runway Dev MCP (Sept 2026, https://runway.com/news/company-news/runway-dev-mcp). A Claude Code plugin "runway-api" is listed (874 installs per marketplace page seen in search summary).
- Rate limits: tiers 1 to 5 by purchased amount. Tier 1: $100/mo cap, 1 concurrent video, 50 video gens/day; Tier 2 ($50 purchased): $500, 3 concurrent, 500/day; Tier 3: 5 concurrent, 1,000/day; Tier 4 ($1,000 purchased): 10 concurrent, 5,000/day; Tier 5 ($5,000): 20, 25,000/day. No requests-per-minute limit (https://docs.dev.runwayml.com/usage/tiers/).
- Terms on automated or resold use: not found; read the API terms before building a reseller product.
- Verdict: yes, callable from a pipeline for b-roll or hero shots. Gen-4.5 at $0.12/s, Gen-4 Turbo at $0.05/s for cheap drafts. 10 s hero shot about $1.20 per take.

## Traction signals
- ARR about $200M (Aug/Sep 2026, press/Sacra, see Facts). Net revenue retention above 300% reported in one secondary item (unverified).
- $5.3B valuation Feb 2026.
- Gen-4.5 intro video 125k YouTube views; Gen-4.5 image-to-video 594k (YouTube search, 2026-12-10).
- Claude marketplace plugin 874 installs (as above).

## Gaps we could exploit
- Credit burn and failed generations: Trustpilot reviewers describe one prompt consuming over half of a Standard plan's credits and no refunds for failed output (https://ca.trustpilot.com/review/runway.ai, via search summary; individual anecdotes, regional scores vary).
- No evidence of reliable on-screen text or exact UI; founders must composite real UI and type themselves, which is our deterministic layer.
- Silent Gen-4.5 means separate audio steps.
- General-purpose creative tool; a launch-specific template flow (brand kit, UI capture, captions, aspect-ratio exports) is not Runway's core, although "Runway Ads" and product_ad recipes show it is moving that way.
- Gen-4.5 physics and causality glitches reported by independent coverage.

## Sources
All read 2026-12-10.
- https://runway.com/pricing
- https://docs.dev.runwayml.com/guides/pricing/
- https://docs.dev.runwayml.com/guides/models/
- https://docs.dev.runwayml.com/
- https://docs.dev.runwayml.com/usage/tiers/
- https://en.wikipedia.org/wiki/Runway_(company)
- https://runway.com/news/mcp
- https://aiweekly.co/alerts/runway-arr-hits-200m-as-revenue-doubles-in-five-months-targets-350m-by-year-end
- https://www.descubre.vc/en/news/runway-reaches-200m-in-arr-driven-by-enterprise-customers-2026-09-08
- https://ca.trustpilot.com/review/runway.ai
- https://www.datacamp.com/tutorial/runway-gen-4-5
- YouTube: https://www.youtube.com/watch?v=ei2PsDpPbB4 , https://www.youtube.com/watch?v=AwKSrJFvdps , https://www.youtube.com/watch?v=KUHx-2uz_qI
