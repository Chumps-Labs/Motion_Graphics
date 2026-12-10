# Synthesia
> AI avatar / script-to-video · https://www.synthesia.io · Enterprise-leaning AI presenter video platform (training, comms, sales) · researched 2026-12-10

## Facts
- Company: Synthesia. Founding year and HQ (London) are from general knowledge, not re-verified in this pass.
- Funding: $200M Series E, Jan 2026, led by GV, at $4B valuation (roughly double the $2.1B a year earlier). Total raised reported as ">$300M" (Seedcamp) vs ">$530M" (Sacra); sources conflict. [TechCrunch](https://techcrunch.com/2026/01/26/synthesia-hits-4b-valuation-lets-employees-cash-in), [Synthesia](https://synthesia.io/post/series-e-200-million-4-billion-valuation-future-work), [Sacra](https://sacra.com/research/synthesia) (read 2026-12-10).
- ARR: crossed $100M in Apr 2025 (TechCrunch); company's Series E post says $150M; Sacra cites ~$140M (Feb 2026 engineering post) and projects ~$200M revenue in 2026. Net revenue retention >140% as of Apr 2026 (Sacra, secondary).
- Users: >1M users, 60,000 businesses, 90% of Fortune 100 (via Seedcamp summary of company announcement). Source: [Seedcamp](https://seedcamp.com/?p=18413).
- Target users: L&D, internal comms, sales enablement, marketing at companies. Not launch-video specialists.

## Making a launch video with it today
1. Paste or write a script (or upload a doc/deck); choose an AI avatar (125+ on Starter, 180+ on Pro) or the new "Syren" mode, which auto-handles visuals, voiceover and pacing; "Studio" mode gives word-for-word scripts and scene-by-scene editing.
2. Add slides/screenshots/screen recordings as scene media, apply brand kit (custom fonts and on-brand avatars are Pro features), pick language (160+ translation).
3. Render and share via a link or download (downloads need a paid plan).
Result: a presenter-led explainer, closer to a corporate training/announcement video than a kinetic, UI-driven launch spot. No example launch outputs were fetched; see Synthesia's own gallery on the site. Source: [pricing](https://www.synthesia.io/pricing), [MCP page](https://www.synthesia.io/mcp) (read 2026-12-10).

## Pricing
Credit-based, with a minutes-equivalent allowance. Prices read 2026-12-10 from [synthesia.io/pricing](https://www.synthesia.io/pricing). Pro monthly shows a holiday promo ($49 first month, 9-21 Dec 2026).

| Plan | Monthly | Annual | Limits | Commercial rights | Source |
|---|---|---|---|---|---|
| Basic (free) | $0 | $0 | 500 credits/mo; ~10 min studio video; 9 avatars; Synthesia watermark; no download | Not found on page | pricing |
| Starter | $19 ($9 first month) | $14/mo ($168/yr) | 1,250 credits/mo (15,000/yr); ~12 min/mo; 125+ avatars; 3 personal avatars; 1 editor + 3 guests; 1080p; no watermark | Not found on page | pricing |
| Pro | $89 ($49 first month, promo) | $59/mo ($708/yr) | 6,000 credits/mo (72,000/yr); ~60 min/mo; 180+ avatars; 5 personal avatars; 5 guests; custom fonts, branded video pages | Not found on page | pricing |
| Enterprise | Custom | Custom | Custom; SSO, SCIM | Custom | pricing |

Pricing model: credits that map to rendered minutes, plus seat/guest limits. API usage draws from the same credit balance.

## Fit for launch videos (1-5, my judgement from evidence)
- Brand exactness: 3. Custom fonts, logos and brand kit exist (Pro), but real brand motion identity is limited to slide-style layouts.
- Product UI fidelity: 2. Screenshots/screen recordings can be dropped in, but no UI-aware animation was found.
- Kinetic typography: 1. Not a feature found in sources.
- Motion quality: 2 (avatar realism is high; graphics are template-ish). G2 reviewers mostly praise the "Motion" tool but note limited control: [G2](https://www.g2.com/products/Synthesia/reviews).
- Audio: 3. TTS voiceover in 160+ languages; music/SFX/beat sync not found.
- Lengths/ratios/export: 3. Up to 1080p; Syren videos up to 60 min; aspect-ratio detail not read.
- Speed and cost per video: 3. Fast to render, but allowances are small (G2 reviewer complains of 120 minutes per year).

## Agent and developer access
- REST API with Videos, Templates, Assets, Translations, Dubbing, Webhooks (API Evangelist listing). API pricing page lists Interactive Avatars at $0.10/min (avatar only) or $0.20/min (full stack), Dubbing $0.40/min or $0.80/min with lip-sync; Enterprise custom. Source: [api-pricing](https://www.synthesia.io/api-pricing).
- Official MCP server: https://mcp.synthesia.io/mcp, OAuth sign-in, no API key; works in ChatGPT (plugin) and Claude (custom connector); creating/editing uses plan credits with no extra charge; business admins control team access; only ChatGPT and Claude are "tested". Source: [MCP page](https://www.synthesia.io/mcp), [update](https://www.synthesia.io/updates/create-videos-from-chatgpt-and-claude-with-synthesia-mcp). Sources disagree on whether it is on all plans or paid only, and on beta status.
- Automated-use terms: not found on pages read.
- CLI/SDK: not found.

## Traction signals
- ~$140-150M ARR (company/Sacra), $4B valuation, 60,000 businesses, 90% of Fortune 100 (see Facts). G2 rating 4.6 (many reviews flagged as incentivized). Source: [G2](https://www.g2.com/products/Synthesia/reviews).

## Gaps we could exploit
- G2 cons: expensive, limited avatar expression, whole video re-recorded for small changes, pronunciation inconsistency ([G2 reviews](https://g2.com/products/synthesia/reviews?page=2)).
- Built for presenter/training content, not kinetic typography, product-UI animation or beat-synced launch hype.
- Credits cap minutes tightly (about 12 min/month on Starter).
- MCP only officially supported in ChatGPT and Claude; no CLI.

## Sources
All read 2026-12-10: synthesia.io/pricing, synthesia.io/api-pricing, synthesia.io/mcp, TechCrunch Jan 26 2026, Synthesia Series E post, Sacra, Seedcamp, G2 (URLs above).
