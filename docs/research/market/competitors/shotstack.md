# Shotstack
> Cloud video-editing API · https://shotstack.io · JSON "edit" (timeline/tracks/clips) rendered in the cloud, plus embeddable editor, AI generation and an agent/MCP layer · researched 2026-12-10

## Facts
- An edit is JSON (timeline of tracks and clips plus output spec); the same edit is rendered by the Edit API, opened in Studio, or saved as a template with `{{MERGE}}` fields. [docs](https://shotstack.io/docs/guide/)
- Outputs: mp4, gif, mp3, jpg, png, bmp; resolutions from preview to 4K. [core concepts](https://shotstack.io/docs/guide/getting-started/core-concepts/)
- Claims "over 100,000 businesses from 119 countries" (marketing, unverified). [pricing](https://shotstack.io/pricing/)
- Adds AI image/video/voice/music generation inside renders, charged per model.

## Licence and terms
Hosted API: terms of service not read. White-label editor / Studio SDK is source-available under PolyForm Shield (NOASSERTION in GitHub API, 63 stars), which forbids competing products; so it is not a base for us. [pricing FAQ](https://shotstack.io/pricing/)

## Pricing (table with sources)
| Plan | Price | Minutes | Per minute |
|---|---|---|---|
| Pay as you go | $10 once | 50 | 20 cents |
| Starter | $39/mo | 250 | 15.6 cents |
| Pro | $99/mo | 750 | 13.2 cents |
| Scale | $199/mo | 2,000 | 10 cents |
| Volume | $499/mo | 10,000 | 5 cents |
Source: https://shotstack.io/pricing/ . Minutes are counted by the second, rounded down. Max 1080p on Pay-as-you-go/Starter, 4K on Pro and above. Concurrent renders 5 to 100. Free sandbox with watermark. AI examples: 5-s MiniMax clip 38 cents; 1,000 characters ElevenLabs voice 6 cents. A 30-second video costs 2.5 to 10 cents (our arithmetic).

## Rendering model and performance
Cloud renders in parallel with webhooks and CDN delivery; queue states `queued/fetching/rendering/saving/done/failed`. Engine internals (FFmpeg-based or browser) not stated on pages read. No render-time benchmarks found.

## Fit for launch videos (1-5)
| Criterion | Score | Notes |
|---|---|---|
| Brand exactness | 3 | Fonts from a set list, rich-text/HTML asset, images; not a design-system engine. |
| UI fidelity | 2 | Compose screenshots/video clips; no live UI rendering. |
| Kinetic type | 2 | Text animations and effects limited to presets. |
| Motion quality | 2 | Timeline editor look (transitions, Ken Burns, overlays), not bespoke motion design. |
| Audio | 4 | Voice, music, soundtrack tracks, AI TTS. |
| Formats | 4 | Video/GIF/image/audio up to 4K. |
| Cost per video | 5 | Cents. |

## Agent and developer access
Strongest agent surface in the API group: hosted MCP server at `https://mcp.shotstack.io/` (Streamable HTTP, OAuth or API key; beta) with `render_video`, templates CRUD, `generate_asset`, `quote_generation`, inline Studio canvas; also CLI + skill for Claude Code/Codex/Gemini CLI, "Director" agent in Studio, schema check before render, `llms.txt`. [MCP docs](https://shotstack.io/docs/guide/agents/mcp-server.md), [agents](https://shotstack.io/docs/guide/agents/)

## Traction signals
Many logos/integrations (Make, Zapier, n8n); active 2026 docs (help article dated 2026-08-12). No revenue data found.

## Gaps / what it means for us
- Closest in shape to our "declarative scene spec + MCP + REST", but its spec is a generic editor timeline, so it cannot produce code-grade motion graphics. That is our differentiation.
- Its price per minute (5 to 20 cents) is a useful ceiling for what customers will compare us to; our compute (Lambda about 1.7 cents/min plus licence) is competitive.
- Its JSON-with-schema-check-and-preview agent loop is a good pattern to copy.

## Sources
- https://shotstack.io/pricing/
- https://shotstack.io/docs/guide/ , /guide/agents/ , /guide/agents/mcp-server.md , /guide/getting-started/core-concepts/
- https://help.shotstack.io/en/articles/16332341-using-shotstack-agents-cli-mcp-server
- GitHub API: shotstack/shotstack-studio-sdk
