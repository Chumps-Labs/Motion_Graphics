# JSON2Video
> Video editing API (JSON movie spec) · https://json2video.com · simple JSON-to-MP4 API with templates, TTS, subtitles and an MCP server · researched 2026-12-10

## Facts
- A "movie JSON" (scenes, elements, transitions) is POSTed to `/v2/movies`; status polled; templates take variables. Includes text-to-speech, subtitles, component libraries/SDKs. No native AI image/video/avatar generation. [pricing FAQ](https://json2video.com/pricing/)
- Max video length 30 min on paid plans. Resolution does not change credit cost: 1 credit per second, 4K included.

## Licence and terms
Closed SaaS; ToS not read. Sold via PayPro Global / Paddle as merchant. Refund only within 24 h of first payment and under 10% used.

## Pricing (table with sources)
| Plan | Price | Output | Per minute (derived) |
|---|---|---|---|
| Pre-paid top-up | $49.95 once | 7,200 credits (120 min) | about $0.42 |
| Hobby (yearly) | $16.63/mo ($199.50/yr) | 50 min | about $0.33 |
| Professional (monthly) | $49.95/mo | 200 min | about $0.25 |
| Professional (yearly) | $33.30/mo ($399.60/yr) | 200 min | about $0.17 |
| Startup | $99.95/mo | 500 min | about $0.20 |
Source: https://json2video.com/pricing/ (the page mixes yearly and monthly displays; verify before relying). Free plan adds a watermark. Subscription credits expire monthly; pre-paid do not. External TTS may cost extra.

## Rendering model and performance
Cloud rendering, queue/poll model. Engine details and speed: not found.

## Fit for launch videos (1-5)
| Criterion | Score | Notes |
|---|---|---|
| Brand exactness | 2 | Basic fonts/colours/templates. |
| UI fidelity | 1 | Image/video composition only. |
| Kinetic type | 2 | Basic text and transitions. |
| Motion quality | 2 | Slideshow/explainer look. |
| Audio | 3 | TTS voiceovers, music. |
| Formats | 3 | MP4 up to 4K. |
| Cost per video | 4 | 17 to 42 cents per minute. |

## Agent and developer access
Official MCP: remote `https://mcp.json2video.com/mcp` (OAuth, Claude/ChatGPT/Cursor/etc.; listed in the official MCP Registry as `com.json2video/mcp`) and local `@json2video/cli` over stdio. Tools: `render_video`, `check_status`, `validate_movie`, template list/get/save, `get_example`, `get_help`, media CRUD, `get_account`. [MCP docs](https://json2video.com/docs/v2/help-for-ai-agents/mcp-server), [GitHub](https://github.com/json2video/json2video-mcp) (1 star, pushed 2026-12-02).

## Traction signals
Weak public signals (1-star MCP repo). Used in n8n/Make-style automations (not sourced).

## Gaps / what it means for us
Cheap and agent-friendly, but a low quality ceiling. Useful as a pattern: `validate_movie` offline validation and `get_help` self-serve docs make agent loops robust; we should ship the same.

## Sources
- https://json2video.com/pricing/
- https://json2video.com/docs/v2/help-for-ai-agents/mcp-server
- https://github.com/json2video/json2video-mcp
