# Remotion
> Code-based video (React) · https://www.remotion.dev · "Make videos programmatically with React"; source-available engine with a paid licence for companies of 4+ people · researched 2026-12-10

**Engineering due diligence, not legal advice.** Everything below is a reading of Remotion's public pages as fetched on 2026-12-10. Before taking money from customers, get the exact structure confirmed in writing by Remotion (hi@remotion.dev / legal@remotion.dev) or a lawyer.

## Facts
- Remotion AG (Zurich). React framework: compositions are React components, rendered frame by frame in headless Chrome and stitched with FFmpeg. Server rendering, AWS Lambda, Cloud Run, Vercel and client-side (browser/WebCodecs) rendering are all supported. [Terms](https://www.remotion.dev/docs/terms), [Lambda docs](https://www.remotion.dev/docs/lambda/)
- Traction: 78,778 GitHub stars; pushed 2026-12-10; latest release v4.0.549 on 2026-12-07 (GitHub API / npm). **Remotion 5.0 is not released yet** (npm `latest` is still 4.0.549); the 5.0 terms are published as an "upcoming document".
- GitHub licence field reads NOASSERTION: it is a custom licence, not OSI open source. Remotion says so itself: "source-available software, but it is not open source". [FAQ](https://www.remotion.dev/docs/license/faq)
- Agent story: Agent Skills (`npx remotion skills add`, repo `remotion-dev/skills`, 9,096 stars) for Claude Code, Codex, OpenCode etc.; plugins for ChatGPT and Claude Code (`/remotion-create`). The official MCP server (`https://remotion.dev/mcp`) only manages licences (buy, seats, keys); Remotion says you do not need an MCP to make videos. [Skills](https://www.remotion.dev/docs/ai/skills), [MCP](https://www.remotion.dev/docs/ai/mcp)

## Licence and terms
**What a company of 4+ people running a SaaS that renders customers' videos must pay: Remotion for Automators, $0.01 per successful render, $100/month minimum.** The minimum is equivalent to 10,000 renders a month, so at normal early volume the bill is a flat $100/month. [Pricing](https://www.remotion.pro/pricing), [FAQ](https://www.remotion.dev/docs/license/faq)

| Question | Answer (source) |
|---|---|
| Who is free? | Individuals, orgs "with up to 3 people", non-profits (conditions), evaluation. Free users can "launch a SaaS" and automate any number of renders. ([FAQ](https://www.remotion.dev/docs/license/faq)) |
| Headcount | "all personnel, regardless of whether they use" Remotion; contractors, freelancers and founders count; made explicit from 5.0 ([Terms](https://www.remotion.dev/docs/terms), [5.0 changes](https://www.remotion.dev/docs/license/5-0-changes)). 4 or more people means a Company License. |
| Per-render fee | $0.01, billed in increments of 1,000 renders ($10); minimum spend $100/month. Server-side and client-side renders share one allowance. ([Terms](https://www.remotion.dev/docs/terms)) |
| What is a render | "successful generation of a video, audio file, GIF" or image sequence; a sequence is one render whatever the frame count. Failed renders do not count. **Stills do not count (from Nov 2026).** Studio/Player previews do not count. ([FAQ](https://www.remotion.dev/docs/license/faq)) |
| Seat fees | None for developers building an automation. Remotion for Creators is $25/seat/month for people who make videos by hand/with agents in Studio. AI agents themselves need no seat. If both options are on, one combined $100 minimum applies and seat spend counts toward it. |
| Enterprise | Same per-render price, minimum $500/month, signed paperwork, custom terms, Editor Starter free. Optional. |
| Player embedding | For company users, embedding `<Player>` on a website counts as automation and needs Automators at the minimum, even though Player displays are not charged per render. ([Terms](https://www.remotion.dev/docs/terms)) |
| Internal renders | Successful internal-tooling renders are chargeable unless classified as development renders. |
| Over-usage | 30-day grace to raise your declared render count in the dashboard; prorated. Unlicensed use: back-pay plus "10% per month" interest on significant infringement. Fees can change "at its discretion"; Remotion may terminate on 10 days' notice ([Terms](https://www.remotion.dev/docs/terms)). |
| Automatic billing | Optional: app reports renders, you pay afterwards to the cent; a bill more than 2x the previous triggers a review; balances under $30 on cancel need not be paid. ([Automatic billing](https://www.remotion.dev/docs/license/automatic-billing)) |

**Does a scene-spec / agent API on top satisfy their rules? Yes, on the pages as written, provided end users never supply Remotion code.**
- Allowed: third parties "modify parameters of hosted Remotion code (i.e., an abstraction layer ...)". A JSON scene spec interpreted by our own fixed compositions is exactly that. [Terms](https://www.remotion.dev/docs/terms)
- Allowed: services that generate Remotion code with AI and render it; customers may be companies without their own licence; "Allowing end-users to edit Remotion code is permitted" only if our service generated that code. [FAQ](https://www.remotion.dev/docs/license/faq)
- Allowed: drag-and-drop editors, since end users do not edit/upload Remotion code.
- Forbidden: a rendering service where end users "bring/upload their own Remotion code" (needs written approval). A public "upload your Remotion project" API is out. Also forbidden: selling a derivative of Remotion itself.
- If an end user gets direct access to a Remotion codebase, that user needs their own licence. If we offer "export project/code", the export must say it is built with Remotion and link the licence page.
- Customers of the SaaS need no licence of their own and do not count toward our headcount (they only receive media). ([Terms, clarification about partnerships](https://www.remotion.dev/docs/terms))
- Open question for Remotion: an agent that writes arbitrary React/Remotion code per customer, then executes it on our farm, is "AI-generated code" (allowed) but approaches the "bring your own code" line when users can paste/edit code. A closed scene-spec is the safe design.

**Telemetry and licence key.** Server-side telemetry only fires if a `licenseKey` is passed (event = key, IP, production/development flag, no media content). Client-side `renderMediaOnWeb()` always sends telemetry (also the page origin) and it cannot be disabled. **From 5.0 the key becomes mandatory for Automators**; firewalled companies must give Remotion a verifiable monthly report instead. The CLI defaults to development (non-billable); render APIs default to production (`isProduction: false` for dev). Passing `"free-license"` does send an event. [Telemetry](https://www.remotion.dev/docs/license/telemetry)

**Remotion 5.0 (not yet in force).** The new Terms apply to 5.0 and later; staying on 4.0 avoids them. Notable: mandatory telemetry for Automators; headcount wording; the native-desktop clause (abstraction layer required, licence kept for a year after the last release). Lambda default disk rises to 10240 MB. Not fully verified: what the 4.x licence file says for a company-licence customer today.

**Other.** The licence does not cover codec patents (H.264/AAC); that is on us. Remotion does not host rendering; AWS/GCP costs are ours.

### Comparison with the owner's notes (`vid_editor_claude/docs/legal/licensing.md`, 9 Dec 2026)
| Item in notes | Status on 2026-12-10 |
|---|---|
| Automators $0.01/render, $100/month minimum | Unchanged. |
| Free up to 3 people; headcount counts contractors/founders | Unchanged; "all personnel, regardless of use" is explicit. |
| Electron allowed with abstraction layer; 1-year tail on abandoned apps | Confirmed (Terms "Native application distribution"). Still 5.0 only. |
| Passing `"free-license"` sends the ping | Confirmed; it sends an event without a key. |
| Telemetry only when `licenseKey` passed (server-side) | Confirmed for 4.x. **New/changed:** mandatory for Automators from 5.0; client-side always on. |
| **New since the notes** | (1) Stills no longer count (Nov 2026). (2) Renders are bought in packs of 1,000 ($10). (3) Remotion Player embedding by companies = Automators. (4) "Remotion for Creators" $25/seat now explicit for agent-driven local work. (5) Remotion MCP server and `/remotion-license` skill for buying/managing licences. (6) Automatic billing (pay in arrears). (7) Download/export-project attribution rule. (8) End users with code access need their own licence. (9) Internal renders count. (10) 10% per month interest on significant under-licensing. |
| Notes: 5.0 unclear whether it binds free vendors | The Terms define Free License Users separately; automators' minimum "applies only to Company License Users". |

## Pricing (table with sources)
| Item | Price | Source |
|---|---|---|
| Free licence (up to 3 people) | $0 | [pricing](https://www.remotion.pro/pricing) |
| Remotion for Automators | $0.01/render, $100/mo min (10,000 renders) | [pricing](https://www.remotion.pro/pricing) |
| Remotion for Creators | $25/seat/mo | [pricing](https://www.remotion.pro/pricing) |
| Enterprise | min $500/mo, custom | [pricing](https://www.remotion.pro/pricing) |
| Editor Starter (editor template) | Free with Enterprise; standalone price not found | [editor-starter](https://www.remotion.pro/editor-starter) |
| Lambda compute, 1-min video, 2048 MB | about $0.017 (warm) | [cost example](https://www.remotion.dev/docs/lambda/cost-example) |
| Lambda compute, 10-s 4K | about $0.013 | same |
| Lambda compute, 10-min HD remote video | about $0.103 | same |

Lambda figures cover compute only; bandwidth, S3, CloudWatch and the Remotion licence are extra.

**Worked example for us (our own arithmetic):** 2,000 customer videos a month = $100 licence (min) + ~$35 Lambda compute at 1 minute each = about $0.07/video. 50,000 videos = $500 licence + ~$850 compute. Lambda needs the Remotion Chromium layer and has a 15-minute limit and 1,000 default concurrent lambdas per region.

## Rendering model and performance
Headless Chrome screenshots every frame, FFmpeg encodes. Lambda splits a render into parallel chunks then stitches (fast, cheap per render, AWS only); Cloud Run, Vercel sandbox, plain Node/Docker servers also supported. No AV1 on Lambda. Client-side rendering via WebCodecs exists (telemetry forced on). Determinism: frame-addressed React, so output is reproducible if animations are written as functions of the frame. Typical cost per minute of video is cents.

## Fit for launch videos (1-5)
| Criterion | Score | Notes |
|---|---|---|
| Brand exactness | 5 | Full CSS/React; fonts, tokens, SVG, Lottie, Rive, Figma, Spline integrations listed in [resources](https://www.remotion.dev/docs/resources). |
| UI fidelity | 5 | Real HTML/React UIs render pixel-exact; screen recordings and device mockups are easy. |
| Kinetic type | 4 | Strong with code; captions package; quality depends on the component library we write. |
| Motion quality | 4 | Springs, interpolation, R3F/Skia/shaders available; no built-in motion design polish, so craft sits in our components. |
| Audio | 3 | Audio tracks, visualisation, TTS templates; mixing is basic. |
| Formats | 4 | MP4/WebM/GIF/audio/stills/image sequences; ProRes, H.265 supported per docs; patents our problem. |
| Cost per video | 4 | $0.01 licence plus cents of compute, after the $100 floor. |

## Agent and developer access
Agent skills and plugins exist and are good (Claude Code, Codex, OpenCode). There is no first-party hosted render API (Remotion "does not provide a rendering service"). So the "agent-drivable" layer, scene spec, MCP and REST belong to us. Community add-ons exist: make.pictures (MIT, CLI + skills), video-shotcraft, BrewReel, Aeon, remotion-qa ([resources](https://www.remotion.dev/docs/resources)). Editor Starter gives a timeline UI.

## Products built on Remotion
Remotion's showcase page is a JS gallery and I could not extract entries ("not found" for per-product pricing). The curated [resources list](https://www.remotion.dev/docs/resources) names: GitHub Unwrapped, Podcast Maker, Motionly.video, DataVids, Rewind Table, make.pictures (MIT, free), Aeon, BrewReel. Prices not found for these. Midrender (see motion-canvas-revideo.md) uses Revideo, not Remotion. HeyGen's HyperFrames lists a `/remotion-to-hyperframes` port skill, i.e. a Remotion competitor courting Remotion users.

## Traction signals
78.8k stars; daily commits; weekly 4.0.x releases; official agent skills; Remotion's own docs now position Automators explicitly at "prompt-to-video tools" and "video editors", i.e. our category, with a licence price that is trivial next to compute.

## Gaps / what it means for us
- Licence is affordable ($100/mo floor) and our architecture (closed scene spec, optional AI-generated code) fits the stated rules. Biggest risks: (a) 5.0 mandatory telemetry and fee-change rights ("at its discretion", 10-day termination); (b) vendor dependency on a competitor-adjacent licensor; (c) ambiguity if we let customers edit code.
- Mitigations: keep scene spec as the contract; keep an engine-abstraction layer so HyperFrames (Apache-2.0) or our own renderer can substitute; get written confirmation of the scene-spec design; count preview renders as development only with Remotion's blessing.
- Not found: Remotion's written confirmation for our exact design; Editor Starter standalone price.

## Sources
- https://www.remotion.pro/pricing
- https://www.remotion.dev/docs/license/faq
- https://www.remotion.dev/docs/terms
- https://www.remotion.dev/docs/license/telemetry
- https://www.remotion.dev/docs/license/5-0-changes
- https://www.remotion.dev/docs/license/automatic-billing
- https://www.remotion.dev/docs/lambda/ and /lambda/cost-example
- https://www.remotion.dev/docs/ai/ , /ai/skills , /ai/mcp
- https://www.remotion.dev/docs/resources
- https://www.remotion.pro/editor-starter
- GitHub API: remotion-dev/remotion, remotion-dev/skills; npm registry (remotion latest)
- Owner notes: C:\Users\Parth\Desktop\vid_editor_claude\docs\legal\licensing.md (read-only)
