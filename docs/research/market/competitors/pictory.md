# Pictory
> Script/URL/blog-to-video repurposing · https://pictory.ai · Stock-footage assembly from text, plus hosted MCP and an API · researched 2026-12-10

## Facts
- Company: Pictory, founded 2019 by Vikram Chalana, Abid Mohammed, Vishal Chalana; Seattle area (Bothell, WA on BBB). Source: [BusinessWire seed](https://www.businesswire.com/news/home/20220104005100/en/Pictory-Raises-2.1-Million-Seed-Financing-Led-by-FUSE), [GeekWire](https://www.geekwire.com/2022/seattle-investors-back-new-startup-pictory-that-aims-to-automate-short-form-video-production/).
- Funding: $2.1M seed (Jan 2022, FUSE). CB Insights says $7.72M over 3 rounds; another directory says $4.72M; sources conflict. Source: [CB Insights](https://www.cbinsights.com/company/pictory-1/financials).
- Revenue/ARR: not found. Users: 5,000+ customers within 3 months of launch (2022 press release); no current figure found.
- Target users: marketers, bloggers, educators repurposing text and long video.

## Making a launch video with it today
1. Paste a script, blog or product URL (script/URL videos max 30 min on paid plans), or upload a recording.
2. Pictory builds a storyboard from stock clips (Getty/Storyblocks, 18M clips) with AI voiceover and captions.
3. Edit scenes, apply a brand kit (logo, colours, fonts), music, export up to 1080p. MCP route: connect Claude/ChatGPT and ask it to create a storyboard and render.
Result: a stock-footage montage with captions; generic for software products (see Gaps). No launch examples fetched. Sources: [pricing](https://pictory.ai/pricing), [MCP docs](https://docs.pictory.ai/claude-mcp/overview).

## Pricing
Credits plus video minutes. Read 2026-12-10 from [pictory.ai/pricing](https://pictory.ai/pricing).

| Plan | Monthly | Annual (per mo) | Limits | Commercial rights | Source |
|---|---|---|---|---|---|
| Free trial | $0, 14 days | n/a | 300 credits, up to 10 min, 3 videos, 720p, watermark | Not stated | pricing |
| Starter | $29 | $25 | 2,000 credits / 30 min per month (annual: 24,000 / 360 min per yr); 1080p; 1 brand kit; 5 GB | FAQ: clips, music, voiceovers pre-licensed | pricing |
| Professional | $59 | $35 | 6,000 credits / 90 min per month; 5 brand kits; 2 custom avatars; 20 GB | same | pricing |
| Teams | $199 | $119 | 18,000 credits / 300 min per month; 3+ users; 10 brand kits; 100 GB | same | pricing |
| Enterprise | Custom | Custom | Custom | Custom | pricing |
| API Self-Serve | $99 | $79 | 600 min/mo (7,200/yr incl. 1,440 ElevenLabs min); extra minutes via slider | Not found | [api-pricing](https://pictory.ai/api-pricing) |
| API Enterprise | Custom | Custom | one-time setup fee, billed on minutes used, 3-month onboarding | Custom | api-pricing |

Model: three meters (video minutes, AI credits, ElevenLabs minutes) per a third-party comparison ([Creatify](https://creatify.ai/ja/blog/pictory-pricing-(2026)-plans-credits-and-what-you-ll-actually-pay)). No refunds on subscriptions (pricing FAQ).

## Fit for launch videos (1-5, my judgement)
- Brand exactness: 3. Brand kits (up to 10) with logo, colours, fonts.
- Product UI fidelity: 1. Stock footage, not UI animation; users can upload their own clips.
- Kinetic typography: 1. Caption styles only (inference).
- Motion quality: 2. Stock-clip montage; reviewers call it generic.
- Audio: 3. Premium music library 5k-15k tracks, AI voices incl. ElevenLabs; no beat sync found.
- Lengths/ratios/export: 3. 1080p max, up to 30 min from script.
- Speed/cost: 4. Fast text-to-draft, cheap entry; annual $25-35/mo.

## Agent and developer access
- API: self-serve REST API, usage-billed by video minutes, separate from web plans (web plans include no API). Source: [api-pricing](https://pictory.ai/api-pricing).
- MCP: announced 2025-06-24 as "one of the first AI video MCP servers" (npm package `@pictory/pictory-mcp-server`, tools: templates, create-storyboard, poll job, render-video). Docs now describe a hosted server at https://mcp.pictory.ai/mcp using Pictory sign-in, no API key, for Claude/ChatGPT/Muse. Included on all plans per pricing page. Source: [BusinessWire](https://www.businesswire.com/news/home/20250624026119/en/Pictory-Introduces-One-of-the-Worlds-First-AI-Video-MCP-Servers), [docs](https://docs.pictory.ai/claude-mcp/overview).
- CLI/SDK: not found. Automated-use terms: not read (links to ToS and AUP).

## Traction signals
SOC 2 and GDPR claim on API page; 2022 launch traction only; no current ARR/users found. Capterra and G2 reviews exist ([Capterra](https://www.capterra.com/p/229347/Pictory/reviews/)).

## Gaps we could exploit
- Reviewers: footage "generic", stock-like, hit-or-miss for technical topics ([Unite.AI](https://unite.ai/pictory-review), [DEV](https://dev.to/techsifted/pictory-review-2026-does-ai-video-generation-actually-deliver-1f10)).
- Capterra: slow processing, resizing issues, support delays.
- No real product UI or brand-exact motion; no original generation.
- Three confusing meters; no refunds. MCP is a strength to match or beat.

## Sources
All read 2026-12-10: pictory.ai/pricing, /api-pricing, docs.pictory.ai, BusinessWire, GeekWire, CB Insights, Capterra, Unite.AI, DEV (URLs above).
