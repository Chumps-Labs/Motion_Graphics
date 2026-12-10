# Motion Canvas and Revideo
> Code-based video (TypeScript generators) · https://motioncanvas.io · https://docs.re.video · MIT-licensed open-source engines; Revideo is the library fork built for headless/API rendering · researched 2026-12-10

## Facts
| | Motion Canvas | Revideo |
|---|---|---|
| Repo | motion-canvas/motion-canvas | midrender/revideo (formerly redotvideo, havenhq) |
| Licence | MIT (GitHub API) | MIT (GitHub API, README) |
| Stars | 20,871 | 4,273 |
| Last push | 2026-07-02 | 2026-07-15 (docs-only commit; release 0.11.0 on 2026-07-10) |
| Latest release | npm `@motion-canvas/core` 3.17.2; GitHub release v3.17.2 dated 2024-12-14 | npm `@revideo/core` 0.11.0 (2026-07-10) |
| Open issues | not collected | 63 |
- Motion Canvas describes itself as an editor plus TypeScript generator library for "informative vector animations" synchronised with voice-overs, not a replacement for video editors. [docs](https://motioncanvas.io/docs/)
- Revideo is "forked from Motion Canvas", turning the standalone editor into a library with a headless render API and a React player. [docs](https://docs.re.video/), [README](https://raw.githubusercontent.com/midrender/revideo/main/README.md)
- Revideo is now "the engine behind Midrender" (Haven Technologies, Inc.), a commercial AI motion-graphics product. [midrender.com](https://midrender.com)
- Both are about five months since last commit as of 2026-12-10. That is a slowdown, not abandonment; Motion Canvas has had no tagged release for two years.

## Licence and terms
MIT for both: no per-render fees, no seat limits, no end-user-code restriction, modification and SaaS use allowed. Revideo sends anonymous render-count telemetry to PostHog by default; `DISABLE_TELEMETRY=true` turns it off. Dependency licences not audited here.

## Pricing (table with sources)
| Item | Price | Source |
|---|---|---|
| Motion Canvas | free | GitHub |
| Revideo library | free | GitHub |
| Revideo-hosted render API / "Revideo cloud" | not found (README points to self-hosting, e.g. Google Cloud Run example) | README |
| Midrender (product on Revideo) | Free; Pro $20/mo (includes $20 of usage); Business $100/mo; Enterprise by company size | [midrender.com/pricing](https://midrender.com/pricing) |

## Rendering model and performance
- Scenes are TypeScript generator functions (`yield*` timeline) using a 2D canvas scene graph; no React DOM, so no CSS/HTML UI rendering.
- Revideo: `renderVideo()` or a CLI-exposed render endpoint; runs wherever Node plus a headless browser run; parallel worker rendering exists (PR #74); audio and media components with frame-accurate sync. [README](https://raw.githubusercontent.com/midrender/revideo/main/README.md)
- Motion Canvas: rendering normally goes through the editor in the browser; headless rendering is not its design goal ("not intended to be used as a library").
- No performance benchmarks found; no Lambda-style managed distribution found.

## Fit for launch videos (1-5)
| Criterion | Score | Notes |
|---|---|---|
| Brand exactness | 3 | Canvas-drawn text/shapes; fonts and SVG work, but no CSS/HTML, so design-system fidelity needs re-implementation. |
| UI fidelity | 2 | Cannot render real web UI; must redraw as shapes or embed images/video. |
| Kinetic type | 4 | Generator timelines are excellent for text and vector choreography. |
| Motion quality | 4 | Smooth tweening, signals, good for explainers. |
| Audio | 3 | Audio sync supported (Revideo adds export). |
| Formats | 3 | MP4/WebM via FFmpeg. |
| Cost per video | 5 | Compute only. |

## Agent and developer access
Scenes are plain TypeScript, so coding agents can write them; Midrender wraps this in a CLI, MCP (free plan 100 MCP tool calls a week, Pro 1M a week) and visual editor ("It's all code"; reads your project's design system). No official MCP for the open-source library itself was found.

## Traction signals
Motion Canvas has a large audience (20.9k stars). Revideo has a Y Combinator launch page ([YC launch](https://www.ycombinator.com/launches/Kq1-revideo-create-videos-with-code), seen in search results only, not read). Midrender customer logos shown: Dioxus, Revyl.

## Gaps / what it means for us
- Revideo is a viable licence-free base (MIT, headless API, player component) but small and slowing; the maintainer's attention now sits in a closed commercial product that competes directly with an AI motion-graphics tool.
- The canvas scene graph limits UI fidelity, which matters for product launch videos built from real UI. HTML-based engines (Remotion, HyperFrames) are stronger here.
- Verdict: a fork-able fallback or reference for a custom renderer, not a primary base. Midrender is the closest direct competitor in this file (CLI + MCP + editable code + design-system ingestion).
- Not found: Revideo cloud pricing; benchmarks; Midrender render quality samples (not viewed).

## Sources
- https://motioncanvas.io/docs/
- https://docs.re.video/
- https://raw.githubusercontent.com/midrender/revideo/main/README.md
- https://midrender.com and https://midrender.com/pricing
- GitHub API: motion-canvas/motion-canvas, midrender/revideo; npm registry
