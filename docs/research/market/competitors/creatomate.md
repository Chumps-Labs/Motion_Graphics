# Creatomate
> Template-based video and image automation (API, spreadsheets, no-code) · https://creatomate.com · design templates in a cloud editor, render by API/bulk/forms · researched 2026-12-10

## Facts
- Templates are built in a browser editor; JSON-based "RenderScript" can also describe a video from scratch via API. Entry points: spreadsheets (each row a video), shareable forms, Zapier/Make/n8n, REST API, Embed and Preview SDK (Growth plan and above). [intro](https://creatomate.com/docs/api/introduction), [pricing](https://creatomate.com/pricing)
- Free plan: 50 credits, previews up to 480 px. Output kept 30 days.

## Licence and terms
Closed SaaS; ToS not read. Our own rendering is not constrained.

## Pricing (table with sources)
Credits depend on duration and resolution (a 30-s HD 720p 25 fps video is 6.91 credits; an image is 1 credit). [pricing](https://creatomate.com/pricing)

| Plan | Price (annual billing) | Credits/mo | Our derived cost, 30-s 720p video |
|---|---|---|---|
| Essential | $45/mo ($540/yr) | 2,000 | about $0.16 |
| Growth | $108/mo ($1,290/yr) | 10,000 | about $0.075 |
| Beyond | $274/mo ($3,290/yr) | 50,000 | about $0.038 |
The page states 289 / 1,447 / 7,235 "Shorts" per month. Monthly-billing prices not captured (page notes annual is 17% cheaper). 1080p uses more credits (exact multiplier not read).

## Rendering model and performance
Cloud render; the page recommends 1080p for "razor-sharp text". Engine internals and speeds: not found.

## Fit for launch videos (1-5)
| Criterion | Score | Notes |
|---|---|---|
| Brand exactness | 4 | Template editor with fonts, colours, brand assets; reusable across variants. |
| UI fidelity | 2 | Screenshots/clips only. |
| Kinetic type | 3 | Text animation presets; richer than most template tools. |
| Motion quality | 3 | Polished social templates; not bespoke. |
| Audio | 3 | Music, voiceover, auto-subtitles (feature list not fully read). |
| Formats | 4 | Video, GIF, images, many aspect ratios. |
| Cost per video | 4 | 4 to 16 cents for short clips. |

## Agent and developer access
Hosted MCP at `https://api.creatomate.com/mcp` (OAuth, one project per connection): `get_guide`, template list/get/create/update/delete, `create_render`, `get_render`. Publishes AI-readable instructions. [MCP docs](https://creatomate.com/docs/fundamentals/getting-started/mcp-integration)

## Traction signals
Well-known in the no-code automation scene (Zapier/Make/n8n official). Customer counts: not found.

## Gaps / what it means for us
- Mature template-plus-bulk model for repeated social videos, not for bespoke launch videos. An agent can create/edit templates via MCP, which is close to our scene-spec idea but constrained to its editor feature set.
- Pricing anchor: roughly 4 to 16 cents per 30-s clip.

## Sources
- https://creatomate.com/pricing
- https://creatomate.com/docs/api/introduction
- https://creatomate.com/docs/fundamentals/getting-started/mcp-integration
