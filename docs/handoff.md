# Handoff: start of Phase 3 (design)

For the Opus session that continues the project. Written 2026-12-12 at the end of Phase 1 and 2 research.
Phase 3 has **not** started. Read this file, then the files in the order below. Nothing here is a decision
unless it is marked as one.

## Status

- **Done (drafted, committed locally as `227cf79`):** Phase 1 (hype corpus, 77 videos; craft vs hype; rubric
  v0) and Phase 2 (craft rules, market, 34 competitor profiles, prices, buyers).
- **Not done:** Phase 3 design (`docs/plan.md`), all of Phase 4 (build), the three demo videos, the 12 long-form
  video sheets (accepted gap), the music register, pricing, the GitHub push.
- **Synthesis caveat:** the findings, rubric and parts of craft and market were written on Haiku and Sonnet, not
  Opus as KICKOFF specifies. **Re-check `hype-corpus.md` and `rubric.md` before relying on them.**

## Read in this order

1. `KICKOFF.md`: the brief. Phase 3 and the ground rules.
2. `docs/reports/phase-1-2-research.md`: findings, decisions, and the owner decisions at the end.
3. `docs/progress.md`: the top section lists the owner decisions and open items.
4. `docs/research/hype-corpus.md`: what links to hype, with the caveats.
5. `docs/research/rubric.md`: rubric v0 (gates, scorecard, composite, bar ≥ 3.6).
6. `docs/research/craft.md`: craft rules with IDs (F, E, S, T, B, L, Y, C). Also `craft/*.md` and the JSON presets.
7. `docs/research/market.md`: wedge, personas, pricing options (pricing is **not** decided).

## Owner decisions (2026-12-12)

- **Pricing:** decided later. Do not finalise prices. Options are in `market.md` §7.
- **Engines:** Remotion and HyperFrames may both be tested or used. Remotion's licence: free for teams of up to
  3; above that, Automators at $0.01 per render with a $100/month minimum. Remotion 5.0 requires a licence key
  (telemetry) for Automators, and fees can change. HyperFrames is Apache-2.0, a competitor, and also a candidate
  engine. Stay on Remotion 4.x until decided.
- **Music:** decided later. For now, **free music only**, and each track's licence must allow commercial video
  use. Keep a manifest per track (source, licence, URL, retrieval date). Use the owner's CC0 SFX pack first.
- **Public steps:** none are due yet, because there is no product to show. No outreach, listings, emails or posts
  until a demo exists and the owner approves each step.
- **Repo:** `https://github.com/ParthVarekar/Motion_Graphics` is **public** and contains one unrelated "Initial
  commit" (a README). KICKOFF requires a private repo, so **nothing has been pushed**. The owner must choose:
  make it private (then push local `main` without overwriting their commit, no force-push), or accept public.
- **Long-form gap:** accepted. Videos over 240 s have no sheets; they are not used in any correlation.

## Phase 3 (what to produce first)

Write `docs/plan.md` (KICKOFF Phase 3):

1. **Architecture and trade-offs:** the deterministic engine (Remotion or HyperFrames) driven by a versioned
   declarative scene spec, with generative clips only where they help. The motion primitives library, inputs
   (product URL, screenshots, brand extraction with a headless browser), the pipeline (brief → script →
   storyboard → scene spec → render → automatic QA), output presets and audio.
2. **The renderer test:** render the same short scene in both Remotion and HyperFrames before choosing. Record
   render time, output quality, licence and cost per video. This is KICKOFF's "choose with evidence".
3. **Measurable "top-notch":** rubric composite ≥ 3.6 (corpus top quarter); render speed; cost per video. Use the
   rubric as the quality bar for the three demo videos (fictional products: a SaaS dashboard, a mobile app, a dev tool;
   16:9 and 9:16; 20–45 s; beat-synced).
4. **Licence register:** Remotion terms, FFmpeg (the machine's build is GPL: fine for research, not for shipping;
   an LGPL build is needed for distribution), OFL fonts only, and free music/SFX as above.
5. Milestones and what needs owner approval (spending, accounts, public steps, the repo).

## Key facts for the design

- **Craft rules that the corpus supports:** product shown well; a clear ending with a sting or next step;
  designed sound (music alone is not enough). Not supported in this sample: hook as a hype lever, beat-locked
  cutting, pacing, loudness, typography.
- **Pattern tags with the most support** (q ≤ 0.17): `human:hands-on-product`, `vo:pro-narrator`,
  `ease:linear-drift`, `ui:device-mockup`, `vo:dialogue`, `cam:macro`. Negative: `hook:ui-in-motion`,
  `snd:music-only`. All provisional.
- **Easing and layout presets:** `docs/research/craft/motion-presets.json` (144) and `layout-presets.json`.
  M3, Carbon, Apple and Remotion values are verified; the After Effects conversions are derived.
- **Competitors to design against:** HyperFrames (free, agent-native, Apache-2.0), Jitter (Claude connector),
  Tella (agent editing), Hera, Motion/Mosaic. Gap: real UI, designed motion, brand repeatability, agent access and
  a transparent price, together.

Paths written as `C:\Users\<you>\...` mean the owner's Windows user folder. The repo is public, so the
username was replaced. `KICKOFF.md` keeps the original paths because it is the owner's brief.

## Tools and data (all research, not product code)

- Python for research: `D:\MotionSaaS\cache\venv-research\Scripts\python.exe`. Set `PYTHONIOENCODING=utf-8`,
  `TEMP` and `TMP` to `D:\MotionSaaS\tmp`.
- `tools/research/`: `analyze.py` (run, digest, packet, strip, frame, palette, edits, cleanup), `metrics.py`,
  `build_corpus.py`, `correlate.py`, `rate_local.py`, `build_selection.py`, `sheet-brief.md`.
- Frames and analysis JSON for each video: `D:\MotionSaaS\research\videos\<id>\`. Raw videos were deleted after
  their sheets were written (1.3 GB total). Videos can be re-downloaded with `analyze.py run --force`.
- Local model (Qwen4, vision): **stopped** by the research session. If you need it, start it **only** with
  `D:\llama\qwen4\scripts\start.ps1` and no arguments. Never change its flags or config.

## Constraints that still hold (KICKOFF)

- No spending, accounts, API keys, public publishing, deploys or emails without explicit owner OK.
- Ports 5100–5199 for dev servers. Never 8080, 4173–4176 or 4190.
- Never read or print any `.env` file.
- `C:\Users\<you>\Desktop\vid_editor_claude` (Chumps Lab Studio) is read-only. Copy ideas, never write to it.
- Heavy files go to `D:\MotionSaaS\` (research, renders, cache, tmp), not git. Keep TEMP/TMP on D:, and clean up
  renders after each run.
- Research footage is never redistributed, and never used in the product, templates or demos.
- Git: local commits only until the owner decides the repo's visibility.

## Known problems to keep in mind

- The 1–10 craft score is compressed (46 of 61 sheets at 6 or 7). The item scores (1–5) are a little better.
  Use pairwise comparison for v1.
- The hook rating does not predict hype in this sample (ρ = −0.07). It may be too uniform to measure.
- Duration correlates with hype (ρ = 0.47), probably because of brand and format. Don't write a length rule.
- Brand halo: the analysts saw company names.
- Product Hunt and X data are thin. No press or signup data.
- Sheets run 1,500–1,800 words, above the 900-word target.
- Competitor prices change often. Re-verify before any external use.

## Not done yet

Phase 3 design; Phase 4 (CLI, MCP server, REST API, web app, tests, the release check); the three demo videos; the
music register; pricing; the repo push; any public step.
