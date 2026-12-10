# Canva
> Template/design video tool (plus AI + MCP/API platform) · https://www.canva.com · The default all-in-one design suite for non-designers, now repositioning as "the design layer" for AI agents · researched 2026-12-10

All sources read 2026-12-10 unless noted. Scores in "Fit" are our judgement from the cited evidence. Canva's own pricing page returned 403 / "unsupported client" to our fetcher, so prices come from dated third-party copies and Canva's own pages seen through search.

## Facts
- Company: Canva Pty Ltd. Founded 2013 by Melanie Perkins, Cliff Obrecht, Cameron Adams. HQ Sydney, Australia. ([CNBC Disruptor 50](https://www.cnbc.com/2026/05/19/canva-cnbc-disruptor-50-ranking.html), read 2026-12-10)
- Funding/valuation: CNBC lists $611.8M raised and a $42B valuation; SetterVC lists $3.09B across 19 rounds (figures disagree between aggregators). $42B was an Aug 2025 employee tender. ([SetterVC](https://settervc.com/company/canva), [Sacra](https://sacra.com/c/canva/))
- Scale: 265M+ monthly active users and 31M+ paid users at end of 2025; $4B ARR; B2B (25+ seats) at $500M ARR. ([TechCrunch 2026-02-18](https://techcrunch.com/2026/02/18/canva-gets-to-4b-in-revenue-as-llm-referral-traffic-rises/))
- Nov 2026: restructuring touching 1,271 staff (~22%); CEO cited first growth slowdown in a decade (reported via [SetterVC](https://settervc.com/company/canva) and [Sacra](https://sacra.com/c/canva/), secondary sources).
- Feb 2026: acquired Cavalry (2D animation) and MangoAI (video-ad optimisation). ([TechCrunch 2026-02-23](https://www.techcrunch.com/2026/02/23/canva-acquires-startups-working-on-animation-and-marketing/))
- Target users: everyone, from solo non-designers to Enterprise.

## Making a launch video with it today
1. Pick a "product launch"/"product animation" video template or start blank in the Video editor (Video 2.0 editor launched Oct 2025, [Canva newsroom](https://www.canva.com/newsroom/news/creative-operating-system/)).
2. Apply Brand Kit (logo, colours, fonts), drop in screen recordings/screenshots, edit text on a layered timeline, pick preset animations/transitions, add stock music.
3. Optional AI: Image-to-Video and "video clips with Canva AI" (8 s, 16:9, Ultra-tier credit; ~5 uses/month on paid plans). ([Novoads](https://novoads.ai/en/blog/canva-pricing), [Canva pricing FAQ](https://www.canva.com/en/pricing/))
4. New (2026-11-23): in Claude/ChatGPT, upload images + brand material, approve a production plan with timings, Canva builds an editable video from templates plus video models (Seedance 2.5 per a secondary report); limited to selected countries, paid Claude plan required for video. ([TutKit](https://www.tutkit.com/en/news/1188-canva-creates-videos-in-claude-and-chatgpt-for-now-only-in-selected-countries))
5. Export MP4 (Free: up to 1080p / 30 min; Pro+: 4K / 2 h, desktop). Uploaded 4K is downscaled to 1080p in the editor. (Canva help via search: [export limits](https://www.canva.com/help/cant-download-design-or-video/))
- Result look: clean, template-driven, preset-animation "social ad" feel. Example tutorials: [Webon product animation, 680K views](https://www.youtube.com/watch?v=8GUQHvhcy2k), [Canva Made Easy launch teaser](https://www.youtube.com/watch?v=WpZcRtQIBu8).

## Pricing
US list, before tax. Pro/Business monthly+annual from Canva's own learn page; others from Oct 2026 archived copies.
| Plan | Monthly | Annual | Limits | Commercial rights | Source |
|---|---|---|---|---|---|
| Free | $0 | $0 | 5GB; no Ultra AI (so no AI video clips); 1080p MP4 export; limited Premium AI | Yes for standard content; premium elements need license | [Novoads](https://novoads.ai/en/blog/canva-pricing) |
| Pro (1 person) | $18 | $144 ($12/mo) | 100GB; ~200 Premium or ~20 Ultra AI uses/mo; 4K export; 5 Brand Kits | Yes | [Canva Pro vs Enterprise](https://www.canva.com/learn/canva-pro-vs-canva-enterprise/) |
| Business (per person) | $25 | $250 ($20.83/mo) | ~2x Pro AI; 100 Brand Kits, approvals | Yes | same |
| Enterprise | Contact sales | Contact sales | 100+ seats suggested; AI output indemnity (Canva Shield) | Yes | same |
| Teams | closed to new sign-ups | | | | [Canva pricing](https://www.canva.com/pricing/) |
Note: a separate third party shows Pro $180/yr in Aug 2026 ([Novoads](https://novoads.ai/en/blog/canva-pricing)); price changes frequently. Canva AI video clips: 5 uses/month on all paid plans.

## Fit for launch videos (1-5)
- Brand exactness: 4. Brand Kit applies logo/colours/fonts; Pro gets 5 kits ([Canva connector page](https://www.canva.com/ai-connector/claude/)). Weakness: generic template look.
- Product UI fidelity: 3. Accepts uploaded screen recordings/screenshots but uploaded 4K is held at 1080p ([Canva help](https://www.canva.com/en_in/help/add-videos/)); no UI-aware animation.
- Kinetic typography: 2. Text animations are presets; reviewers say no keyframes ([FluxNote](https://fluxnote.io/guides/canva-video-editor-review), competitor-published sources also say so; treat as unverified by us).
- Motion quality: 2. Transitions described as clean fades/wipes/slides, no motion blur or 3D ([FluxNote](https://fluxnote.io/guides/canva-video-editor-review)). Cavalry acquisition may lift this later.
- Audio: 3. Stock music library; AI voiceover absence noted by FluxNote (not verified). No beat-sync found.
- Lengths/ratios/export: 5. MP4 up to 2 h, 4K on Pro, GIF, many social sizes, resize via MCP.
- Speed and cost: 4. Minutes for a template video at $12-18/mo; AI clips capped.

## Agent and developer access
- Remote MCP server, GA since 2026-11-23, no waitlist. Tools include generate-design, editing transactions, export (MP4/PDF/PNG), autofill, brand templates, resize, generate-image. Rate limits listed per tool (e.g. export 20 req/min, generate-design 20 req/min; 300 req/min default). ([MCP tools](https://www.canva.dev/docs/apps/mcp/tools/), [newsroom](https://www.canva.com/newsroom/news/canva-mcp-update/))
- REST APIs (Connect) with OpenAPI spec; new design/image generation, background removal, Magic Layers REST APIs; service accounts and API billing; expanded Canva CLI (72% of typed commands in Oct came from agents). Autofill needs Pro+ (Enterprise for some brand-template flows). Price of API use: billing exists, rates not found. ([Canva REST APIs](https://www.canva.dev/docs/connect/), [newsroom](https://www.canva.com/newsroom/news/canva-mcp-update/))
- Terms on automated use: not read in full; not found.
- Limit: video generation in chat is region-limited and uses monthly AI allowance.

## Traction signals
265M MAU, 31M paid, $4B ARR (end 2025); ~500K people signed up via MCP in Oct-Nov 2026; MCP usage +93% Oct vs Sep; MCP ARR up >300% Sep to Oct from a small base. ([TechCrunch](https://techcrunch.com/2026/02/18/canva-gets-to-4b-in-revenue-as-llm-referral-traffic-rises/), [newsroom](https://www.canva.com/newsroom/news/canva-mcp-update/)). Counter-signal: Nov 2026 22% restructuring, growth slowdown.

## Gaps we could exploit
- Motion craft: preset animations, no keyframe/easing control, no 3D camera moves (see FluxNote above); launch videos from Canva look like templates.
- Product UI crispness: UI fidelity capped by 1080p upload handling and no UI-specific animation (cursor, click, zoom-to-feature).
- AI video is generic, 8 s, 5 uses/month; not structured product storytelling.
- Agent path outputs a Canva design, not a deterministic, versionable video spec; cannot render headless from code as a first-class artifact.
- Canva is a horizontal tool; no launch-specific beats (Product Hunt, X/LinkedIn, App Store preview specs) as first-class outputs.

## Sources
All URLs inline above; read 2026-12-10. Not accessible: canva.com/pricing (403 to our fetcher).
