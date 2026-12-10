# Lumen5
> Blog/article-to-video repurposing · https://lumen5.com · Brand-controlled social video for marketing teams, with an API and (per its docs) MCP server · researched 2026-12-10

## Facts
- Company: Lumen5, operating since 2017 (site); Canadian (LinkedIn link), search results point to Vancouver, BC. Not acquired by Shutterstock (partnership only). Sources: [lumen5.com](https://lumen5.com/), [Shutterstock partner page](https://developers.shutterstock.com/developers/lumen5-shutterstock-partner).
- Funding: small, aggregator figures conflict ($250K per CB Insights, $105K grants per Employbl). Low confidence.
- Revenue/ARR: not found. Users: site claims "5,000,000+ companies" (marketing claim, unaudited); logos include Cisco, SAP, PwC, Siemens.
- Target users: marketing, comms, education teams repurposing blogs/articles.

## Making a launch video with it today
1. Paste a blog or release-notes URL (or an idea/script); AI proposes scenes, text overlays and media.
2. Pick a template/brand kit (custom fonts and colours on Starter+), swap media from the stock library or upload, add AI voiceover or music.
3. Export (720p Basic, 1080p Starter+; videos up to 10 min on paid plans).
Result: text-card slideshow with stock media, branded; template-driven look. No launch examples fetched; see Lumen5 case studies on the site. Source: [pricing](https://lumen5.com/pricing/).

## Pricing
Annual-only rates were shown; monthly rates not listed on the page read. Read 2026-12-10 from [lumen5.com/pricing](https://lumen5.com/pricing/).

| Plan | Monthly | Annual (per mo) | Limits | Commercial rights | Source |
|---|---|---|---|---|---|
| Free | $0 | $0 | 5 videos/mo, 2 min, 720p, Lumen5 outro | Not stated | pricing |
| Basic | not listed | $19 | unlimited videos, 10 min, 720p, 240 AI voice min, 12 animation min, no branding | Not stated | pricing |
| Starter | not listed (reviewer cites $79 monthly) | $59 | 1080p, 720 AI voice min, 24 animation min, 1 voice clone, 12 translations | Not stated | pricing; [Capterra review](https://www.capterra.com/p/167719/Lumen5/reviews/) |
| Pro | not listed | $149 | 1080p, 2,160 AI voice min, 60 animation min, 3 voice clones, 3 brand kits, 3 workspaces | Not stated | pricing |
| Team | Custom | Custom | multi-user, unlimited translations/brand kits | Custom | pricing |

Model: unlimited videos; metered AI voice minutes and "animation minutes"; tiered by resolution, brand kits, voice clones.

## Fit for launch videos (1-5, my judgement)
- Brand exactness: 4. Brand kits, custom fonts/colours, uploaded watermark on Pro.
- Product UI fidelity: 1. Text-and-stock layouts; screen recording exists in-app.
- Kinetic typography: 2. Animated text on cards, template-bound.
- Motion quality: 2. Reviewers say videos converge on a similar look ([G2](https://www.g2.com/products/lumen5/reviews?page=3)).
- Audio: 3. 1000+ AI voices, music library; no beat sync found.
- Lengths/ratios/export: 3. Landscape/square/vertical inferred from template filenames (not stated); 1080p max.
- Speed/cost: 3. Fast from URL, but Pro $149/mo annual is pricey.

## Agent and developer access
- Video Creation API (HTTP, Make, Zapier, and MCP server per the developer page): lists workspaces, recipes, templates, voices, brand kits, media; upload files; create/check video requests; webhooks. Auth via `lm5_sk_` API key or OAuth 2.0; scopes `basic:read`, `video:write`. Limits: 300 video requests and 300 uploads per hour per user; completed uploads per cycle 10 Free / 100 paid / 1,000 enterprise. API prices not listed. Source: [developers/api](https://lumen5.com/developers/api) (read 2026-12-10). The homepage does not mention MCP and no third-party confirmation of the MCP server was found; treat as unverified.
- CLI/SDK: not found. Automated-use terms: not read.

## Traction signals
"5M+ companies" (site claim); G2 4.5 from 69 reviews, Capterra 140 reviews (search summary). No revenue found.

## Gaps we could exploit
- Reviewers: limited customisation so outputs look alike; limited audio/image selection; custom AI voice gated to Enterprise; expensive ([G2](https://www.g2.com/products/lumen5/reviews?page=3), [Capterra](https://www.capterra.com/p/167719/Lumen5/reviews/)).
- Repurposing-focused; no product-UI or beat-synced launch format.
- Agent surface appears nascent and docs-light compared with HeyGen/Pictory.
- Stagnant brand perception; 10-minute cap irrelevant to launch spots, but template sameness is a real problem.

## Sources
All read 2026-12-10: lumen5.com, /pricing, /developers/api, Shutterstock developer page, G2, Capterra (URLs above).
