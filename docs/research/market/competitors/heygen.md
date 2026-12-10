# HeyGen
> AI avatar / script-to-video · https://www.heygen.com · "Identity-first" AI video: avatars, translation, Video Agent, agent-native (MCP, CLI, open-source HyperFrames) · researched 2026-12-10

## Facts
- Company: HeyGen, HQ Los Angeles (press dateline); CEO Joshua Xu. Founding year not found in pages read.
- Funding: reported $68M-$74.6M total; last priced round $60M Series A, June 2024, ~$500M valuation (secondary sources; investors reportedly Benchmark, Thrive, others). No 2026 round found. Source: [Sacra](https://sacra.com/research/heygen/), search summary (read 2026-12-10).
- ARR: company says it passed $200M ARR on 2026-06-25, doubling in eight months. Sacra estimated $95M in Sep 2025 and $57.5M end of 2024. Company-reported, unaudited. Source: [HeyGen blog](https://www.heygen.com/blog/heygen-surpasses-200m-arr).
- Users: 30M+ users in 196 countries, 118M+ videos created, 85% of Fortune 100 (company).
- Target users: marketers, sales, creators, L&D; localisation.

## Making a launch video with it today
1. Prompt the Video Agent (or MCP from Claude/ChatGPT) or write a script and pick a stock/photo/digital-twin avatar.
2. Agent produces scenes, B-roll, captions, music; apply brand kit (logo, colours, fonts) and glossary.
3. Upload product screen recordings/screenshots as media; export (Creator up to 1080p, Pro/Business up to 4K).
Result: a presenter-led or B-roll video; the agent makes generic scenes, not pixel-exact UI animation (inference; no launch examples fetched). Sources: [HeyGen MCP page](https://www.heygen.com/mcp), [pricing](https://www.heygen.com/pricing).

## Pricing
Credit-based; heavy "premium credit" metering. Read 2026-12-10 from [heygen.com/pricing](https://www.heygen.com/pricing). Fetch extract was partial; verify tiers.

| Plan | Monthly | Annual | Limits | Commercial rights | Source |
|---|---|---|---|---|---|
| Free | $0 | n/a | 3 videos/mo, 1 min max, watermark | Not stated | pricing |
| Creator | $29 | $24/mo | 600 credits; 30 min max; up to 1080p; no watermark | Not stated | pricing |
| Pro | $49 (1,000 credits) | not listed | 30 min max; up to 4K; higher credit tiers to 100,000 at $4,300/mo | Not stated | pricing |
| Business | $149 + $20/seat/mo | not listed | 1,500 credits; 60 min max; 4K | Not stated | pricing |
| Enterprise | Custom | Custom | Tailored; no length limit | Custom | pricing |
| API pay-as-you-go | from $5 | n/a | separate API balance; Video Agent from $0.0333/sec | Not found | [API pricing](https://www.heygen.com/api-pricing) (search summary) |

Model: monthly credits (no rollover), per-seat add-ons on Business, usage-based API.

## Fit for launch videos (1-5, my judgement)
- Brand exactness: 3. Brand kit and glossary in MCP; no evidence of exact brand motion systems.
- Product UI fidelity: 2. Screen recordings can be added; no UI-aware animation found.
- Kinetic typography: 2. Captions and agent-generated text; no dedicated kinetic type found.
- Motion quality: 3. Strong avatars; B-roll quality varies.
- Audio: 3. Voice cloning/design, music via Video Agent; beat sync not found.
- Lengths/ratios/export: 4. Up to 4K, long videos, translation to 175+ languages.
- Speed/cost: 3. Fast, but credit burn is the top complaint.

## Agent and developer access
- REST API, CLI, remote MCP (three interfaces per [developers.heygen.com](https://developers.heygen.com); "every endpoint ships with an MCP server, llms.txt, typed schemas").
- MCP server: https://mcp.heygen.com/mcp/v1/, OAuth, no API key; tools include Video Agent, avatars/twins, voices, translation/lipsync, AI clipping, templates/batch, brand kit; clients: ChatGPT, Claude, Claude Code, Codex, Cursor, Gemini CLI, Grok, Lovable, Manus, Superhuman. Renders use web-plan premium credits, no separate API charge (MCP page); regional pricing pages conflict on billing. Source: [HeyGen MCP](https://www.heygen.com/mcp).
- HyperFrames: open-source (Apache 2.0) agentic video framework, 21,600 GitHub stars in first month (company claim, same blog as ARR). Relevant direct competitor to a code-driven motion approach.
- Terms on automated use: not read.

## Traction signals
$200M ARR, 30M users (company); roughly break-even per press ([Upstarts](https://www.upstartsmedia.com/p/exclusive-heygen-200m-arr-without-burn)); Trustpilot 4.2 across ~5,258 reviews (third-party blog cite, unverified).

## Gaps we could exploit
- Credit anxiety: Trustpilot/Capterra reviewers report credits consumed by failed or mispronounced renders, and a no-carryover change ([Trustpilot](https://www.trustpilot.com/review/heygen.com?page=9), [Capterra](https://www.capterra.com/p/10015133/HeyGen/reviews/)). Predictable per-video pricing is an opening.
- Support responsiveness is the most consistent complaint.
- Avatar-first: weak for UI-faithful product demos and brand-exact kinetic type.
- HyperFrames shows code-first video is becoming a battleground; need a stronger launch-specific vertical.

## Sources
All read 2026-12-10: heygen.com/pricing, /mcp, /blog/heygen-surpasses-200m-arr, developers.heygen.com, Sacra, Upstarts Media, Trustpilot, Capterra (URLs above).
