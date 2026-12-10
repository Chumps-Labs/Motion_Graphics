# invideo
> Prompt-to-video, now an agent-driven browser editor and model aggregator · https://invideo.io (consumer product also at ai.invideo.io / invideo.ai) · "Bring your own agent into the edit" · researched 2026-12-10

## Facts
- Company: invideo, led by CEO Sanket Shah (per profile/press results); Indian-founded. Founding year and HQ not verified in this pass.
- Funding: ~$52.5M lifetime, last equity round Series B in 2021 (secondary aggregators; unverified). 2026 activity: acquired GoBo Labs (18 Feb 2026), INR 100 crore film studio JV with Abundantia (aggregator). Source: [yespress](https://yespress.io/invideo), [Tracxn](https://tracxn.com/d/companies/invideo/__e1ECcq_oMH6flwl-IOfHsYiR5J03lOy2lH6Az3uPSnI).
- ARR: unaudited estimates range from $16.6M (FY to Mar 2025) to ~$70M; founder profile site says on track for $50M. Source: [Inc42](https://inc42.com/startups/decoding-genai-startup-invideos-explosive-30-mn-revenue-run-4x-user-growth/).
- Users: company says 50M+ users; directories cite ~7M. Unverified.
- Target users: creators, marketers, small business; now pro-editor and agent users.

## Making a launch video with it today
1. Prompt invideo's agent (Agent One / Agent Two) in the browser, or connect Claude/ChatGPT/Cursor via MCP.
2. Agent drafts a timeline: generated or stock footage, voiceover, captions, music; you watch edits live and can take over the same timeline.
3. Iterate (colour, audio ducking, vertical reformat), then export a render or an editable project for Premiere, Final Cut or DaVinci.
Result: AI-generated or stock b-roll edit with captions; strong for generic promo, not UI-exact. No launch examples fetched. Sources: [MCP page](https://invideo.io/mcp/), [announcement 2026-09-30](https://invideo.io/news/introducing-invideo-mcp/).

## Pricing
Pricing has shifted to seat plus credit and mirrors a model aggregator. Read 2026-12-10 from [invideo.io/pricing](https://invideo.io/pricing/) (monthly prices shown; fetch was partial).

| Plan | Monthly | Annual (per seat/mo) | Limits | Commercial rights | Source |
|---|---|---|---|---|---|
| Basic | $9/seat | $4 | 190 credits/seat; ~59 Nano Banana Pro images; 7 Seedance 2 fast videos; up to 5 editor seats; 100 GB | Not stated | pricing |
| Pro | $30/seat | not stated | 1,000 credits; ~26 Seedance 2 videos; 10 seats, 10 free guests; 300 GB; Agent Two Lite/Pro/Ultra | Not stated | pricing |
| Ultra | $80/seat | shown ~$72 | 3,000 credits; ~78 Seedance 2 videos; 20 seats; 800 GB; cheapest per credit | Not stated | pricing |
| Enterprise | Custom | Custom | | Custom | pricing |

Credits do not roll over; costs "can change without notice" per page. Model: seat plus per-generation credits across 200+ models. Watermark and resolution rules not stated on the page read.

## Fit for launch videos (1-5, my judgement)
- Brand exactness: 2. No brand-kit evidence in sources read.
- Product UI fidelity: 2. Can edit uploaded screen recordings on a real timeline; no UI animation.
- Kinetic typography: 3. MCP page lists motion graphics, titles, keyframes, Bezier easing, word-by-word captions.
- Motion quality: 3. Depends on generative model used (Seedance etc.).
- Audio: 4. Mixing buses, ducking, loudness; generates audio; beat sync not stated.
- Lengths/ratios/export: 4. Vertical reformat, export to NLE formats.
- Speed/cost: 2. Credit burn complaints (see Gaps).

## Agent and developer access
- Official remote MCP server, announced 2026-09-30: Streamable HTTP at mcp.invideo.io/mcp (a newer mcp-v2.invideo.io endpoint appears for ChatGPT), browser sign-in, no API key. Exposes multitrack timeline editing, keyframes, colour grading, audio mixing, version branching, 200+ generation models, export to Premiere/FCP/DaVinci. Clients: Claude, ChatGPT, Claude Code, Codex, Cursor, VS Code, Gemini CLI, Hermes Agent, OpenClaw. Source: [announcement](https://invideo.io/news/introducing-invideo-mcp/), [help](https://help.invideo.io/en/articles/11316042-invideo-model-context-protocol-server).
- Also an "agents" page and "Remote Agents" product ([agents.md](https://invideo.io/agents.md)); MCP credit consumption not documented on pages read.
- No public REST API docs or CLI found. Automated-use terms: not read.

## Traction signals
50M+ users claimed, ARR estimates $16.6M-$70M (see Facts). Trustpilot has many reviews for ai.invideo.io and invideo.io with significant credit complaints.

## Gaps we could exploit
- Trustpilot: credits drained by one failed attempt, hidden per-video cost, audio missing or out of sync, refund refusals ([Trustpilot](https://uk.trustpilot.com/review/ai.invideo.io?page=4), [page 3](https://ie.trustpilot.com/review/ai.invideo.io?page=3)). Fixed-price per finished video is an opening.
- Generic generated footage and no deterministic brand/UI fidelity.
- MCP is the most capable timeline surface among these five; our edge must be launch-specific templates, exact brand assets and deterministic renders.
- Pricing page changes frequently; competitors reprice fast.

## Sources
All read 2026-12-10: invideo.io/pricing, /mcp, /news/introducing-invideo-mcp, help.invideo.io, Inc42, yespress, Tracxn, Trustpilot (URLs above).
