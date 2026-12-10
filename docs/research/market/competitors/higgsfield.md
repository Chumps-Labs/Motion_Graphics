# Higgsfield AI
> Generative AI video/image aggregator + creative studio · https://higgsfield.ai · one subscription (and a pay-per-use API) for Kling, Seedance, Veo, Wan, Nano Banana and its own Soul/Cinema Studio models, aimed at social marketers · researched 2026-12-10

## Facts
- Company: Higgsfield AI; founder/CEO Alex Mashrabov (ex head of generative AI at Snap, co-founded AI Factory), co-founder/CTO Yerzat Dulat (TNW 2026-08-17; TechCrunch 2026-01-15). Platform launched 2025.
- Funding: $80M Series A extension at $1.3B valuation (2026-01-15; Series A total $130M); **$400M Series B at $5.4B valuation led by DST Global (2026-08-17)** (TNW; TechCrunch).
- Positioning: TechCrunch says the product is mainly used by professional social-media marketers. TNW says it "builds on models it does not own", i.e. mostly aggregates third parties; own-brand image/video models exist (Soul 2, Soul Cinema, DoP, Cinema Studio 4.0 appear in its API list), but the API page does not say which are in-house (conflict noted).
- Current model catalogue (API page, list prices, 2026-12): Seedance 2.5 and 2.0, Kling 4.0/3.0/O3/O1/2.6/2.5, Wan 3.0/2.7/2.6, MiniMax H3/Hailuo 2.3, LTX 2.5, Grok Imagine Video 1.5, PixVerse 6, Happy Horse 1.1, MAGI-2, Genjutsu, Cinema Studio 4.0; plus image models (Soul 2, Seedream 5.0 Pro, Ideogram 4.0, Recraft 4.1, Qwen Image 3, Nano Banana Pro via plans). Subscription pages also show Veo 3.1 and Veo 3.1 Lite (Imagine.art, Higgsfield blog). Veo/GPT Image not in the API list I read.
- Seedance 2.5 is distributed through Higgsfield per BytePlus' own Aug 2026 post.
- Products for marketers: Marketing Studio, Ads Studio, Product shots, Graphic ads, agentic products (TNW: agentic users up 42x in 3 months after a May launch). Details of each not independently verified.

## Making a launch video with it today
1. Pick a plan, upload a product shot/logo or screenshot, choose a model (Seedance 2.5 for references + audio, Kling 4.0, Veo 3.1 Lite for cheap, Nano Banana Pro for stills).
2. Generate image first (Nano Banana Pro / Seedream) for layout, then image-to-video; repeat per shot; edit externally.
- Clip length/resolution: depends on the underlying model. Seedance 2.5: up to 30 s, 720p/1080p/4K in credits table (BytePlus; Higgsfield blog). Veo 3.1 Lite: 8 s. Kling 4.0 up to 1080p.
- Consistency across shots: Soul ID-style characters and Keyframes storyboards exist (TNW names Keyframes); real-world consistency depends on model. AI Influencer character sheet is $0.05 via API.
- **Text rendering:** model dependent; Ideogram 4.0 and Recraft 4.1 and Seedream 5.0 Pro are offered for text-in-image; no independent accuracy test found. Video text is as unreliable as the underlying model.
- **Real UI/logo:** image-to-video from uploaded stills; fidelity not verified; small UI text will usually warp.
- Camera control: Cinema Studio (virtual camera/lens controls) and DoP presets are core marketing features; specifics not verified in sources read.
- Native audio: yes on Seedance 2.5, Veo, Kling models that support it.
- Example workflow videos: SaaS animations with Higgsfield Supercomputer https://www.youtube.com/watch?v=dsWDzYNAeuI (4.8k views); "Future of AI Video Ads | SaaS Motion Design" https://www.youtube.com/watch?v=vNbFZc2UDS4 (3.3k views).

## Pricing
| Plan / API | Price | What it buys | Watermark | Commercial rights | Source |
|---|---|---|---|---|---|
| Free | $0 | no monthly credits, limited models, 1 generation at a time | visible watermark possible | **No** | Higgsfield blog (2026-10-24) |
| Starter | $19/mo | 270 credits; Seedream 5.0 Lite, FLUX.2 Pro unlimited | none | Yes | same |
| Plus | $59/mo (about $39-47 annual per sources; conflicting) | 1,200 credits; 365-day Unlimited image models; 7-day Unlimited video windows | none | Yes | same; Imagine.art |
| Ultra | from $129/mo (3,000 credits; 6,000 for $250; 9,000 for $375) | more unlimited windows | none | Yes | same |
| Team / Scale | $79 / $215 per seat; 1,000 / 2,500 credits per seat | 2–9 / 5–15 members | none | Yes | same |
| Enterprise | custom | indemnification, no training on data | – | Yes | Imagine.art |
| API | pay-as-you-go from USD balance, $5 min top-up | per second of output (below) | not found | not found (docs silent) | docs.higgsfield.ai; Higgsfield API page |

Credit costs (subscription): Seedance 2.5 5 s 720p = 35 credits, 1080p = 80; Seedance 2.0 5 s 720p = 30, 1080p = 60, 4K = 130; Veo 3 Fast with audio 8 s 720p = 22; Veo 3 with audio 8 s = 58; Veo 3.1 1080p 8 s = 80; Veo 3.1 Lite 1080p 8 s = 16; Kling 4.0 720p 5 s = 13.75; Wan 3.0 1080p 10 s = 35 (Higgsfield blog; Imagine.art). Credits don't roll over; packs expire in 90 days.

API list prices per second (launch offer: 15% off default): Seedance 2.5 $0.1177; Seedance 2.0 $0.0804; Kling 4.0 $0.1257, Kling 3.0 $0.0714; Wan 3.0 $0.0375; Grok Imagine Video 1.5 $0.08; PixVerse 6 $0.025; Cinema Studio 4.0 $0.2057 (Higgsfield API page).

**Derived cost per finished second** (assume 1 usable in 3 generations):
- Credit value: Starter $19/270 = $0.070; Plus $59/1200 = $0.049; Ultra $129/3000 = $0.043.
- Seedance 2.5 720p = 7 credits/s: Plus $0.344/s raw, **~$1.03 finished**; Ultra $0.30 raw, ~$0.90 finished.
- Veo 3.1 Lite 1080p 8 s = 2 credits/s: Plus $0.098/s raw, ~$0.30 finished.
- Veo 3.1 1080p = 10 credits/s: Plus $0.49/s raw, ~$1.48 finished.
- API Seedance 2.5: $0.1177/s raw, ~$0.35 finished (resolution not stated on page).
- Subscription "unlimited" windows can bring marginal cost near $0 for covered models, but see gaps.

## Fit for launch videos (1–5, judgment from docs and reviews)
- Brand exactness: **2** (reference images, no guarantees).
- Product UI fidelity: **1–2**.
- Kinetic typography: **1** (Graphic ads/Marketplace design tools exist but unverified).
- Motion quality: **4** (can pick best-in-class model per shot).
- Audio: **4** (model dependent).
- Lengths, ratios, export: **4** (up to 30 s with Seedance 2.5, 4K on some).
- Speed and cost: **3** (queue slows in unlimited mode; credits burn fast).

## Agent and developer access
- API: REST + official Python and Node/TypeScript SDKs, webhooks, 20 concurrent requests per key by default (higher on request), per-project keys, usage analytics (Higgsfield API page; docs FAQ).
- **MCP server for Claude Code and Cursor** (API page). A separate Higgsfield MCP connector exists in some Claude environments; I did not call it.
- Billing: USD balance separate from plan credits; failed/NSFW/moderated requests not charged; funds expire after one year; outputs retained 7 days by default, configurable (docs billing page).
- Rate limits and terms on resale: rate limits above; resale terms not found. Provenance: not found.
- Pipeline verdict: **yes, as a single vendor API to reach Seedance 2.5/Kling 4.0/Wan 3.0** for b-roll, at about $0.04–0.12/s raw (~$0.12–0.35 finished). Dependence on a middleman adds margin over BytePlus direct (BytePlus 720p $0.231/s per aggregators vs Higgsfield $0.1177 listed; likely promotional or resolution-dependent; verify).

## Traction signals
- Users: 11M after 5 months, 15M+ at 9 months (TechCrunch 2026-01); 30M+ in 238 countries (TNW 2026-08-17); Sacra cites 32M+ and ~1M paying subscribers by Sep 2026 (via search summary, third-party).
- Revenue: $200M run rate (Jan 2026, company claim); **~$700M ARR (Aug 2026, company claim)**; Sacra estimated $230M in Jan (third party).
- Claims 390 Fortune 500 customers (company claim, TNW).
- Reputation: Forbes (Feb 2026) reported marketing team circulated racist AI content to influencers (via search summary; not opened). TechCrunch notes a controversial viral video.

## Gaps we could exploit
- Billing/"unlimited" distrust: unlimited works only on the website UI, not MCP/CLI/Canvas; unlimited jobs use a slower queue; credits don't roll over; renewals not refundable (Imagine.art). Critical site higgsfieldsucks.com alleges bans and a single video burning 6,000 credits (one-sided, unverified; content not read directly).
- It is an aggregator: no own proven text/UI model, so no exact typography or UI. We can win on deterministic type, UI and brand kit and use Higgsfield only as a generative slot.
- Output is clips, not a finished, brand-consistent video with captions, music beat sync and platform-specific cuts.
- Price opacity: public API docs don't list per-endpoint credit prices (layer3labs/search summary); users learn cost on the Generate button.

## Sources (read 2026-12-10)
- https://higgsfield.ai/blog/higgsfield-pricing-explained (2026-10-24)
- https://higgsfield.ai/higgsfield-api (API prices, SDKs, MCP)
- https://docs.higgsfield.ai/docs/concepts/billing-and-retention.md and https://docs.higgsfield.ai/docs/help/faq
- https://thenextweb.com/news/higgsfield-series-b-400m-5-4bn-valuation-700m-revenue (2026-08-17)
- https://techcrunch.com/2026/01/15/ai-video-startup-higgsfield-founded-by-ex-snap-exec-lands-1.3b-valuation/
- https://www.imagine.art/insights/higgsfield-ai-pricing (third-party)
- https://byteplus.com/en/blog/dreamina-seedance2-5 (Higgsfield listed as access channel)
- https://higgsfieldsucks.com/ (critical advocacy site; title only readable)
- Search summaries: Sacra, SiliconANGLE, BNN Bloomberg, Wikipedia (not opened; Wikipedia fetch returned 404)
- YouTube: https://www.youtube.com/watch?v=dsWDzYNAeuI , https://www.youtube.com/watch?v=vNbFZc2UDS4
