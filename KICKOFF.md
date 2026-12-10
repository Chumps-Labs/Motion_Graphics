# Kickoff: AI motion-graphics studio for product launch videos

You are the lead engineer and researcher for a new product. You start with no memory of earlier work, so this
brief is everything you get. The owner (the user) decides money, accounts, naming, pricing and anything public.
Everything else is yours to decide. Work autonomously, and use every tool you have: web search, the browser,
subagents and parallel research, the local model, code execution. Work in big parallel batches.

## The product

An AI-native **motion-graphics video maker** whose output matches top-tier agency work:
- product launch videos for SaaS, apps, devices and other products;
- feature announcements, changelog videos, Product Hunt and X/LinkedIn launch posts;
- landing-page hero loops and App Store previews.

It has two front doors:
1. **A CLI, an MCP server and an API** that any AI agent (Claude, ChatGPT, Gemini, Cursor, Codex…) can drive end to
   end: brief → brand kit → script → storyboard → render → check → export.
2. **A subscription web app** for founders and marketers who aren't editors.

It is an offshoot of the owner's other project, **Chumps Lab Studio** (`C:\Users\Parth\Desktop\vid_editor_claude`),
an AI video editor for screen-recorded tutorials. **Read it for reusable parts, but never modify it**: don't edit,
commit or run builds there, and don't touch its task board.
- Worth reading: `docs/README.md`, `docs/dev/architecture.md`, and the Remotion renderer in `engine/src/seq/`.
- Also: the FFmpeg encoder ladder in `engine/scripts/lib/ffmpeg.ts`, the agent CLI in `app/cli/` with `docs/ai/cli.md`, and the checked intent layer for weak models in `docs/ai/intents.md`.
- Also: the style catalogue in `docs/style/`, and the licence audit in `docs/legal/licensing.md` and `THIRD_PARTY_NOTICES.md`.

Copy ideas and code into this repo when they fit, and note where they came from.

## This machine

- **OS and GPU:** Windows 11, RTX 5050 laptop GPU with 8 GB, NVENC available.
- **Code:** goes in this folder, `C:\Users\Parth\Desktop\motion_saas`.
- **Heavy files** (research videos, frames, renders, caches, models, node/python caches) go under `D:\MotionSaaS\` (`research\`, `renders\`, `cache\`, `tmp\`).
  - D: has about **80 GB free** and is shared with the other project, so the research corpus gets at most **15 GB**.
  - Download the lowest resolution that still shows the motion (480-720p), and delete raw videos once their analysis sheet is written.
  - Point `TEMP`/`TMP` at `D:\MotionSaaS\tmp` for renders and tests. A renderer once filled C: with 59 GB of leftover temp folders, so clean up after every render.
- **Local AI:** the owner's local model, Qwen4-35B-A3B, runs on llama.cpp at `http://127.0.0.1:8081` (OpenAI-compatible, vision-capable).
  - **Use it freely, but never reconfigure it or restart it with other flags.**
  - If it's down, start it only with `D:\llama\qwen4\scripts\start.ps1`, with no arguments.
- **Ports and secrets:**
  - Never touch port 8080. Ports 4173-4176 and 4190 belong to the other project, so use 5100-5199.
  - Never read or print any `.env` file. Ask the owner to put keys in place themselves.

## Models for the research phases

You (the main session) run on Opus and do the planning, the judgement calls and every synthesis: why videos are
hyped, the rubric, the market recommendation. Delegate the volume work to subagents on cheaper models, using the
Agent tool's `model` setting:
- **Sonnet:** one subagent per video breakdown sheet (watching frame samples, timing cuts, describing motion and
  sound), and per-competitor market profiles. This needs judgement and vision, not just lookup.
- **Haiku:** bulk lookups: finding candidate videos, collecting view counts, dates, Product Hunt ranks and prices
  with their sources.

Check a sample of every subagent's work yourself before it goes into the corpus, and redo anything thin with
Sonnet or Opus. The rubric is only as good as the sheets under it.

## Phase 1: what makes a launch video hyped (research)

Build an evidence-based corpus of the **most-hyped product and launch videos** from roughly the last 8 years.
1. **Find them.** Cover the famous ones (Apple product films and keynote segments, Linear, Vercel Ship, Arc, Raycast,
   Stripe, Notion, Figma Config, Framer, Rabbit, Humane, Nothing, Teenage Engineering, Tesla reveals, AI-lab model
   launches) and the long tail that drove real results: Product Hunt #1s, YC launch videos, viral X/LinkedIn launch
   posts, top App Store previews.
   - Aim for **at least 60 videos**, across SaaS, consumer apps, dev tools, AI products, hardware and DTC.
2. **Measure the hype with numbers, not reputation:**
   - views and view velocity; like, comment and share ratios; reposts and quote-posts;
   - Product Hunt rank and upvotes; press pickup; signups or waitlist numbers when public.
   Record the source and date of every number.
3. **Break each video down** into a structured sheet:
   - **Structure:** duration, the hook (first 1-3 s), narrative arc, beats per section, shot lengths and cuts per minute.
   - **Motion:** camera language (2D and 3D moves, UI zooms, parallax), how the product UI is treated (device mockups,
     cursor choreography, exploded UI layers, morphs), typography (fonts, kinetic type, sizes, timing), colour,
     transitions, easing and overshoot.
   - **Sound:** music genre and BPM; sound design synced to motion (whooshes, clicks, risers, hits); voiceover or none.
   - **Ending:** the call to action, and the aspect ratio(s).
   Watch them with the browser and with frame samples. Use the vision model and your own eyes.
4. **Explain why they're hyped.** Separate *video craft* from *product, brand, timing, audience and distribution*, and
   watch for survivorship bias by comparing against well-made launch videos that didn't take off.
   - Finish with a ranked list of the craft patterns that measurably correlate with hype, plus anti-patterns.
5. **Deliver:**
   - `docs/research/hype-corpus.md` (the findings);
   - `docs/research/corpus.json` (one record per video, numbers with sources);
   - `docs/research/sheets/<video>.md`;
   - a **rubric** (`docs/research/rubric.md`) that scores any launch video on the patterns that matter. Later phases
     use it as the quality bar.

## Phase 2: how motion graphics are really made, and what sells (research)

1. **Craft.** How top studios and motion designers build these videos:
   - **Tools:** After Effects (and plugins), Cavalry, Rive, Lottie, Jitter, Motion Canvas, Remotion, Blender, Spline, Figma prototypes.
   - **Techniques:** easing curves and their exact values, anticipation and overshoot, staggered reveals, masks and
     mattes, kinetic typography, 2.5D and 3D camera, motion blur, frame rates; UI-to-motion workflows (Figma → AE);
     sound design workflows; typical timings (how long a headline holds, how fast a UI zoom moves).
   - **Write it as rules a program can follow:** easing presets, timing tables, layout grids, type scales, colour rules.
2. **Market.** What sells and for how much:
   - **Prices:** what agencies, studios and freelancers (Contra, Upwork, Fiverr, Dribbble) charge for launch videos, and how long they take.
   - **Existing tools and their gaps:** template tools (Canva, Jitter, Renderforest, Placeit), AI video tools (Runway,
     Pika, Kling, Veo, Higgsfield, Synthesia, HeyGen, Pictory, Lumen5) and code-based ones (Remotion-based products).
   - **Who buys:** buyer personas and channels, which formats convert where, willingness to pay, and pricing models
     (per video, credits, seats, agency plans).
   - **Recommend the wedge:** the first product to sell, the first 100 customers, and a pricing proposal for the owner to decide.
3. **Deliver:** `docs/research/craft.md`, `docs/research/market.md`, with every claim sourced.

## Phase 3: design (decide, then write it down)

Write `docs/plan.md`: architecture, trade-offs, milestones, and what "top-notch" means in measurable terms (rubric
scores, render speed, cost per video).
- **Renderer:** a deterministic code-based motion engine (Remotion/React, Motion Canvas, or your own WebGL/Skia)
  driven by a declarative scene and timeline spec, versus generative video models.
  - The expected answer is a hybrid: a deterministic engine for typography, UI and brand-exact motion, with
    generative clips or images only where they help.
  - Choose with evidence: render a short test in each candidate before deciding.
- **Motion primitives:** build a library of high-quality ones from the research (text reveals, UI zooms, cursor
  choreography, device mockups, 3D UI layer explosions, charts, logo stings, transitions), each with tuned defaults
  and sound cues.
- **Inputs:**
  - a product URL and/or screenshots, plus optional screen recordings;
  - automatic brand-kit extraction (logo, colours, fonts) from the website, done with a headless browser;
  - product UI capture.
- **Pipeline:** brief → script → storyboard (beats with timings) → scene spec → render → automatic QA.
  - The QA checks text overflow, contrast, safe areas, timing against music beats, and **rubric scoring with a vision model**.
  - The pipeline repairs failures automatically, then re-renders.
- **Output and audio:**
  - aspect ratios 16:9, 9:16, 1:1 and 4:5, with platform presets;
  - licensed music and SFX (beat-synced);
  - optional TTS voiceover.
- **Licences.** Check before you build on anything:
  - Remotion needs a paid company licence above a team-size threshold, so read the current terms;
  - FFmpeg must be an LGPL build for distribution;
  - fonts must be OFL;
  - every music, SFX and stock asset licence must allow commercial use in customers' videos.
  Write down what may ship.

## Phase 4: build

A monorepo, local-first:
- **Engine:** the renderer, the motion primitives, and the scene-spec schema (Zod and JSON Schema, versioned).
- **CLI:** `init | brand | brief | plan | storyboard | render | preview | check | export | guide`.
  - Every command takes `--json`; editing commands take `--dry-run`.
  - The CLI is self-describing: `guide` and schema discovery let an agent with no docs learn it.
  - Output is deterministic, and exit codes are clear.
- **MCP server and REST API** over the same command layer, so any AI or subscription can make videos.
- **Web app:** projects, a brand kit, a storyboard editor, preview, renders and history. Auth, billing (Stripe or
  Polar) and a render-job queue are designed in, but **left switched off** until the owner approves.
- **Tests and checks:**
  - unit tests; render snapshot tests (PSNR against golden frames); rubric-score regression tests;
  - a one-command release check;
  - progress logged in `docs/progress.md`.

## Quality bar (definition of done)

1. **Demo videos:** make **3 demo launch videos** end to end from a one-paragraph brief each, for **fictional**
   products (no real brands' logos, footage or assets).
   - One is a SaaS dashboard, one a mobile app, one a dev tool.
   - Each comes in 16:9 and 9:16, 20-45 s long, beat-synced.
2. **Scoring:** score them with the Phase 1 rubric next to the corpus's top videos, and keep improving the
   primitives and pipeline until they score in the corpus's top quartile on craft. Report the scores honestly,
   with frames side by side.
3. **The agent test:** a fresh AI agent that has only the CLI's `guide` output makes a good video without help.
   Run this test.

## Ground rules

- **Never without the owner's explicit OK:** spending money, creating accounts or API keys, publishing or deploying
  anything public, or emailing anyone.
  - Ask in one batch with clear choices, then keep working on everything that doesn't depend on the answers.
  - Free tiers and local tools need no permission.
- **Research videos stay research:**
  - prefer metadata, transcripts, screenshots and frame samples, and keep anything downloaded on D: within the 15 GB budget;
  - never redistribute it, and never put copyrighted footage, music or brand assets into the product, its templates or the demos.
  - Learn patterns, don't clone any one company's video.
- **Git:** run `git init` now and commit often, with clear messages. Create a GitHub repo (private) only after the owner approves.
- **Reporting:** after each phase, write a short report for the owner covering what you found, the decisions you
  made, what needs their call, and the next steps. Then continue without waiting.

**Start now:** set up the repo and `docs/`, then launch Phase 1 and Phase 2 research in parallel.
