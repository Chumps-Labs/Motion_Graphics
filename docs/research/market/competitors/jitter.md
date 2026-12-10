# Jitter
> Web motion-design tool (template + AI + MCP) · https://jitter.video · "Figma for motion": browser animation editor with Figma import, now with AI Superagents and an MCP server · researched 2026-12-10

All sources read 2026-12-10 unless noted. Scores are our judgement from cited evidence.

## Facts
- Company: Jitter (legal name varies in directories). Founders Etienne Albert and Sebastien Robaszkiewicz, YC W20, HQ Paris. ([YC](https://www.ycombinator.com/companies/jitter))
- Funding: small. Dealroom shows $125K YC seed Mar 2020; CB Insights shows ~$500K total; another directory says $150K. ([Dealroom](https://app.dealroom.co/companies/jitter_1), [CB Insights](https://www.cbinsights.com/company/jitter))
- Team: ~21 people per a directory (low reliability). (company-data aggregator snippet returned by search for jitter.video; low reliability, no stable URL)
- Revenue/users: "over 20,000 creative teams" (company homepage claim, [jitter.video](https://jitter.video)); Figma plugin used by "300,000+ designers" (per [MakerStack](https://makerstack.co/reviews/jitter-review/), secondary). Revenue: not found.
- Target users: product/brand designers and marketing teams, motion without After Effects.

## Making a launch video with it today
1. Import frames from Figma (plugin) or build on the infinite canvas; or start from one of 300+ templates.
2. Animate layers with presets/easing, kinetic text, blend modes, gradients, path morphing; no heavy keyframing needed ([MakerStack](https://makerstack.co/reviews/jitter-review/)).
3. Optional AI: Brainstorm (mood-based intro), Superagents (resize, translate, remix, generate motion), Image-to-Video (Pro+). AI output lands as editable layers. ([Help Center](https://help.jitter.video/en/articles/15656969-animate-with-ai-superagents), [RefTrove](https://reftrove.com/resources/jitter))
4. Or drive it from Claude/ChatGPT via the MCP connector (see below), then polish in the editor.
5. Export MP4/WebM/ProRes, GIF, Lottie, transparent, frame-by-frame, batch (tiered).
- Result look: crisp vector motion, designer-grade, brand-exact if assets come from Figma. Example templates on [jitter.video](https://jitter.video) ("The Track: Promo Reel", "Counter" templates). Tutorials: [SaaS motion graphics with Figma + Jitter, 11K views](https://www.youtube.com/watch?v=pbFpqYPbg1o).

## Pricing
Prices on jitter.video render blank to scrapers; figures below are from third-party trackers read 2026-12-10 (PricingSaaS checked 2026-12-07, Recaply 2026-11-08, ButterMotion 2026-10-26). MakerStack lists different, apparently stale prices ($18/$22), ignore.
| Plan | Monthly | Annual (per editor/mo) | Limits | Commercial rights | Source |
|---|---|---|---|---|---|
| Free | $0 | $0 | 3 workspace files, 720p/30fps, watermark, 20MB upload, limited AI | Not stated on pricing page | [Jitter pricing](https://jitter.video/pricing/) |
| Pro | $19 | $15 | 1080p/60, no watermark, ProRes/WebM, Image-to-Video, standard AI credits, up to 10 editors | not found | [PricingSaaS](https://pricingsaas.com/companies/jitter) |
| Max | $49 | $35 | 4K/120fps, transparent + frame-by-frame + batch export, Brand Kits, 2x Pro AI, up to 50 editors | not found | same |
| Ultra | $89 | $59 | 3x Max AI credits | not found | same |
| Enterprise | custom | custom | SSO/SCIM, account manager | | [Jitter pricing](https://jitter.video/pricing/) |
Credit counts are not published (only relative multiples). 72-hour refund. ([RefTrove](https://reftrove.com/resources/jitter)). Commercial-rights language: not found on the pricing page; check ToS.

## Fit for launch videos (1-5)
- Brand exactness: 5. Figma import of real vectors/fonts; Brand Kits (beta, Nov 2026, colours/type/easing) (Jitter LinkedIn post 2026-11-10, quoted in an aggregator snippet; see also [Jitter pricing](https://jitter.video/pricing/)).
- Product UI fidelity: 4. Vector import keeps UI crisp; can import images/video; no automatic UI-to-animation.
- Kinetic typography: 4. By word/line/letter with easing ([MakerStack](https://makerstack.co/reviews/jitter-review/)); counter and type-repeater templates.
- Motion quality: 4. Designer-controlled easing, path morphing, blend modes; reviewers say less powerful than After Effects for VFX ([G2 via search](https://www.g2.com/products/jitter-jitter/reviews)).
- Audio: 2. No audio library, VO or beat sync found in sources read (not found, not proof of absence).
- Lengths/ratios/export: 4. Video, GIF, Lottie, ProRes, 4K/120; any artboard size; batch export on Max. No length limit found.
- Speed and cost: 3. Fast for a designer ($15-35/editor/mo), but needs a designer and a Figma source; AI credits opaque.

## Agent and developer access
- MCP server `https://mcp.jitter.video` (beta, all plans, OAuth). Tools include create_file, list_files, applyConf/searchConf (edit layouts, content, motion), screenshotNode, create_media_upload, get_export_url, brand-kit/team-library tools. Official Claude connector listed 2026-12-01; works in ChatGPT, Notion, other custom-MCP clients. Limits: Jitter's native credit-spending AI (Superagents, Image-to-Video) is not exposed via MCP; moving files between workspaces unavailable. ([Help Center](https://help.jitter.video/en/articles/17600405-connect-jitter-to-your-ai-assistant-with-the-mcp-server), [Claude marketplace](https://claude.com/marketplace/connectors/jitter), [changelog 2026-10-20](https://jitter.video/changelog/2026-10-20-jitter-mcp), [changelog 2026-12-01](https://jitter.video/changelog/2026-12-01-jitter-claude-connector/))
- Public REST API/CLI/SDK: not found. API pricing: not found. Terms on automation: not read.

## Traction signals
20,000+ creative teams (company claim); ~1.16M monthly web visits (same aggregator snippet, low reliability); G2 4.6/5 from 15 reviews ([G2 compare via search](https://www.g2.com/compare/adobe-after-effects-vs-jitter-jitter)); Jitter MCP launch post drew 160 LinkedIn reactions (company post, vanity metric).

## Gaps we could exploit
- Jitter is the closest competitor to our idea (MCP + brand kits + templates + AI). Its weak points: no public REST/CLI; MCP excludes its own AI; no audio/music/VO or beat sync found; no launch-video-specific structure (hero loop, Product Hunt/App Store specs) beyond generic templates.
- Opaque AI credits (relative multiples only) and per-editor pricing; Max ($35+) needed for 4K/transparent.
- Needs a designer and Figma source; founders without Figma get templates only. Reviewers cite glitchy image loading ([G2 summary via search](https://www.g2.com/products/jitter-jitter/reviews)).
- Output is a hosted proprietary file; no deterministic code/spec the agent can diff and re-render.

## Sources
All inline; read 2026-12-10. Reddit threads were not found.
