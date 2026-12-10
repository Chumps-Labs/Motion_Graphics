# Agent-drivable video landscape (as of 2026-12-10)
> Which tools let AI agents make videos: MCP servers, CLI-first tools, code-output motion-graphics generators · researched 2026-12-10

Method note: the web-search budget ran out mid-session, so discovery relied on a few searches, the MCP registry search, GitHub API and direct page fetches. Quality ratings are judged from docs and marketing, not from watching output. Lists below are not exhaustive.

## 1. Code-first engines with agent skills (our direct neighbourhood)
| Tool | What it does | Agent surface | Licence / price | Notes |
|---|---|---|---|---|
| **HyperFrames (HeyGen)** | "Write HTML, render MP4". Deterministic HTML/CSS/JS/GSAP to video; free Studio app and web editor; about 450 ready blocks (transitions, kinetic type, captions, charts, maps, 3D); cloud render or own AWS Lambda; ports Remotion projects. | CLI (`hyperframes init/preview/render`), 9 agent skills (`npx skills add heygen-com/hyperframes`), Claude Code plugin, hosted MCP "HyperFrames by HeyGen" in the connector registry (`https://mcp.heygen.com/mcp/hyperframes`) | **Apache-2.0**; 98,211 stars; created 2026-03-10; pushed 2026-12-10. Studio free plan; Pro $25/mo (25,000 credits, premium generative models) | Lists "launch video from your website" and "real-UI motion graphics" as use cases. The most important competitor and also a candidate engine for us (no per-render licence). [GitHub](https://github.com/heygen-com/hyperframes), [pricing text in README](https://github.com/heygen-com/hyperframes) |
| **Remotion** | React video engine | Agent skills (`npx remotion skills add`), ChatGPT/Claude Code plugins; the Remotion MCP only handles licences. | Free up to 3 people; Automators $0.01/render, $100/mo min | See remotion.md. [docs](https://www.remotion.dev/docs/ai/) |
| Community Remotion agent kits | make.pictures (MIT, CLI + skills + ElevenLabs), video-shotcraft (106 shot recipes), BrewReel (storyboard JSON to vertical promo), Aeon, remotion-qa | Skills/CLIs | Mostly free | Listed on Remotion's [resources](https://www.remotion.dev/docs/resources); quality not assessed. |
| **Midrender** (on Revideo) | AI motion graphics, editable by hand in a visual editor; reads your project's design system | CLI + MCP, bring your own agent | Free; Pro $20/mo; Business $100/mo | Closest to "AI motion-graphics generator that outputs code". [midrender.com](https://midrender.com) |
| Motion Canvas / Revideo (OSS) | Generator-based 2D animation | None official | MIT | See motion-canvas-revideo.md. |

## 2. Video-API vendors with MCP/CLI
| Tool | Agent surface | What an agent can do | Price anchor |
|---|---|---|---|
| Shotstack | Hosted MCP (beta, `mcp.shotstack.io`), CLI + skill, Director agent in Studio | Write edit JSON, validate, preview in Studio, render, templates, AI asset generation | 5 to 20 cents/min ([shotstack.md](shotstack.md)) |
| Creatomate | Hosted MCP (`api.creatomate.com/mcp`) | Browse/create/edit templates, render, inspect renders | from $45/mo ([creatomate.md](creatomate.md)) |
| JSON2Video | Remote + local MCP, CLI; in the official MCP Registry | Render/validate movie JSON, templates, media | from about $17/mo ([json2video.md](json2video.md)) |
| Plainly | Official MCP | Fill and render existing After Effects templates | about $0.76 to $0.96/min ([plainly.md](plainly.md)) |

## 3. Generative and avatar video with MCP
| Tool | Agent surface | Output | Price |
|---|---|---|---|
| HeyGen | Hosted MCP (`mcp.heygen.com/mcp/v1/`, OAuth): Video Agent (one-shot prompt to video, multi-turn edit), avatar videos, text/image-to-video (5-30 s), studio scene composition, scene edit plans | Avatar-presenter and generative clips; weak for exact UI/brand | Free (3 watermarked videos); Creator $29/mo; Pro $49/mo; Business $149/mo [pricing](https://www.heygen.com/pricing) |
| Synthesia | MCP/agent docs: not found (docs URL 404). See synthesia.md in this folder for the product. | | |
| Moda | MCP in the registry (`agents.moda.app/mcp`): editable PowerPoints, Meta ads, "motion graphics", brand kits | Design-first, editable | Not found |
| Canva | Registry MCP (`mcp.canva.com/mcp`): search, autofill, export designs | Template-based design/video export | Not assessed |
| Picsart Media Studio | Registry MCP: effects, motion presets, text animations, scene templates | Edits to existing clips | Not found |
| Tella, VideoDB, Adobe | Registry MCPs for screen-recording edit, video search/clip compile, Adobe tools | Editing/analysis rather than authored motion | Not found |
| Higgsfield / treg-style generators | Generative models, not code; not assessed | | |

## 4. Observations
- Three architectures: (a) agent writes code (HTML, React, TS) that a deterministic renderer plays; (b) agent writes declarative JSON for a cloud timeline engine; (c) agent prompts a generative model. Only (a) gives exact brand/UI fidelity; (b) is cheapest; (c) is least controllable.
- The code-first lane moved fast in 2026: HyperFrames reached about 98k stars in nine months and out-stars Remotion (78.8k), with a permissive licence, free apps and its own MCP and cloud render. Remotion has skills but intentionally no hosted MCP for video.
- Every API vendor now ships an MCP; none has code-grade motion. Plainly has the quality but needs a human AE designer.

## 5. Is "agent-drivable launch-video studio" an open position?
**Partly. The generic position is taken; a sharper one is still open.**
- Taken: "agent + HTML/React code + CLI + MCP + skills + editor" (HyperFrames, Midrender, Remotion + community kits). HyperFrames even advertises website-to-launch-video and real-UI motion graphics.
- Likely open (unverified claims, based on what these pages do not mention): launch-video as a vertical with brand ingestion (URL, Figma, design tokens) plus a deterministic, versioned scene spec; pre-built launch-video grammar (release-note, feature-reveal, metric, device-mockup scenes); automated QA (legibility, timing, safe zones, brand check); a hosted REST/MCP render service with usage billing and licence handled; team review and approvals. HyperFrames is free local-first software and an authoring studio; no one found sells the managed "describe the launch, get on-brand, verified video via API" product.
- Risk: HeyGen can add a hosted render API and brand kit quickly; Midrender could move in; Remotion's own licence docs invite "prompt-to-video" builders (so it is a platform, not a rival).
- Implication for engine choice: HyperFrames (Apache-2.0) merits evaluation as an alternative or second engine to avoid Remotion's licence and telemetry exposure; it competes with us at the same time.

## Sources
- https://github.com/heygen-com/hyperframes (and GitHub API)
- https://www.heygen.com/docs/mcp/overview , https://www.heygen.com/pricing
- https://www.remotion.dev/docs/ai/ , /ai/skills , /ai/mcp , /docs/resources
- https://midrender.com , https://midrender.com/pricing
- https://shotstack.io/docs/guide/agents/mcp-server.md
- https://creatomate.com/docs/fundamentals/getting-started/mcp-integration
- https://json2video.com/docs/v2/help-for-ai-agents/mcp-server , https://github.com/json2video/json2video-mcp
- https://help.plainlyvideos.com/docs/mcp-server
- MCP registry search results (Moda, Canva, Picsart, VideoDB, Tella, Adobe, HyperFrames)
