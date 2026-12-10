# Plainly
> After Effects template automation (cloud rendering) · https://www.plainlyvideos.com · upload After Effects projects, fill dynamic layers via API/CSV/integrations · researched 2026-12-10

## Facts
- Renders After Effects templates "natively in the cloud"; you design the template in AE, upload, then generate variants; an AE plugin connects AE to Plainly. Layer scripting adds conditional rendering and time rules. Over 12 native integrations plus REST API. [pricing FAQ](https://www.plainlyvideos.com/pricing), [home](https://www.plainlyvideos.com/)
- Users: in-house teams, agencies, software companies; use cases include sports, news, signage, localisation, personalised video. Based in London (Plainly LTD).

## Licence and terms
Closed SaaS. Whether the customer needs their own Adobe licences for templates: not found. Third-party plugin/font handling: not found.

## Pricing (table with sources)
| Plan | Price (billed yearly) | Minutes/mo | Per minute (derived) | Storage |
|---|---|---|---|---|
| Explorer | $48/mo ($579/yr) | 50 | about $0.96 | 1 GB |
| Team | $94/mo ($1,129/yr) | 100 | about $0.94 | 2 GB |
| Pro | $182/mo ($2,179/yr) | 200 | about $0.91 | 5 GB |
| Enterprise | $455/mo ($5,459/yr) | 600 | about $0.76 | 15 GB |
Source: https://www.plainlyvideos.com/pricing . Seconds exported are counted, not render time. 14-day free trial; unlimited team members; an Unlimited plan exists (price not shown); dedicated render nodes optional.

## Rendering model and performance
Adobe After Effects in cloud render farm; queue-based. Typical turnaround: not found. 72h/24h figures on the page relate to retention, not speed.

## Fit for launch videos (1-5)
| Criterion | Score | Notes |
|---|---|---|
| Brand exactness | 5 | Whatever the AE designer builds. |
| UI fidelity | 4 | Compose UI captures/video in AE; no live UI. |
| Kinetic type | 5 | Full AE text animation. |
| Motion quality | 5 | Highest ceiling in this group. |
| Audio | 4 | AE audio layers. |
| Formats | 4 | AE outputs. |
| Cost per video | 2 | About $0.75 to $0.96 per minute, plus an AE designer. |

## Agent and developer access
Official MCP server (GitHub `plainly-videos/mcp-server`, 6 stars, pushed 2026-09-21): `list_renderable_items`, `get_renderable_items_details`, `render_item`, `check_render_status`. Agents fill parameters of existing templates; they cannot author motion. [help](https://help.plainlyvideos.com/docs/mcp-server)

## Traction signals
Testimonials: BrokerChooser, Eterlast, BurdaForward, Plug. Counts not found.

## Gaps / what it means for us
Shows the high-quality end of "template + data" and its price (about 5 to 10 times API video rivals). It needs a human AE designer per template; an agent that can author motion itself removes that bottleneck, which is our opening.

## Sources
- https://www.plainlyvideos.com/pricing
- https://www.plainlyvideos.com/
- https://help.plainlyvideos.com/docs/mcp-server
- https://github.com/plainly-videos/mcp-server
