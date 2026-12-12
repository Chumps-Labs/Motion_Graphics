# Handoff: start of Phase 4 (build)

Updated 2026-12-12, at the end of Phase 3. Read this, then [`plan.md`](plan.md). The plan wins on design; `KICKOFF.md` wins on
scope and ground rules.

## Status

- **Done:** Phases 1–2 (research), Phase 3 (design, engine test, licence register, research re-check).
- **Next:** milestone **M1** in `plan.md` §10. **No product code exists yet**; `bench/engine-test` is a test, not a start.
- **Not done:** the demos, the CLI, MCP, REST and web app, music, pricing, any public step.

## Read in this order

1. `KICKOFF.md` (the brief), then `docs/plan.md` (the design).
2. `bench/engine-test/README.md`: results, and six bugs that became engine rules.
3. `docs/research/craft.md` (rule IDs the plan cites) and `docs/research/rubric.md` (v0.1, equal weights).
4. `docs/legal/licences.md`: what may ship.
5. `docs/reports/`: what the owner has been told.

## Owner decisions (2026-12-12)

- **Pricing:** later. Don't finalise prices.
- **Engines:** Remotion and HyperFrames may both be tested or used. Phase 3 chose our own engine, with Remotion 4.x as the
  fallback.
- **Music:** later. Free music only for now, CC0 or our own, with a record per track.
- **Public steps:** the order is ours to choose; each step still needs the owner's OK when it comes up.
- **Repo:** `https://github.com/ParthVarekar/Motion_Graphics` is public, accepted by the owner. Fast-forward pushes only.
  Commits carry the owner's Gmail address, by choice. **The Phase 3 commits hold competitive strategy: push them only when
  the owner says so.**
- **Long-form research videos:** the gap is accepted.

## Start of M1

1. pnpm workspace, TypeScript, tests; packages `spec`, `motion`, `engine`, `studio` and `apps/cli` (plan §9).
2. **Prove embedded video first:** a screen recording playing frame-exact in our renderer. If that fails, switch the engine
   to Remotion 4.x before building further.
3. Reuse from Chumps Lab Studio (read-only, same owner): `engine/scripts/lib/ffmpeg.ts` (encoder ladder), `pipeline2.ts`
   (chunks, audio graph, loudness) and the CC0 sound pack at `D:\ChumpsLabStudio\library\sfx` (206 files, `catalog.json`).
   Add a line to `provenance.md` for each thing copied.
4. The test scene has two layout faults (a zoom that cuts words, a caption over the UI). Use it as the checker's first
   fixture.

## Constraints that still hold

- No spending, accounts, API keys, public posts, deploys or emails without the owner's explicit OK.
- Ports 5100–5199 only. Never 8080, 4173–4176 or 4190. Never read or print `.env` files.
- `C:\Users\<you>\Desktop\vid_editor_claude` is read-only.
- Heavy files on `D:\MotionSaaS`; TEMP and TMP at `D:\MotionSaaS\tmp`; clean up after every render (headless Chrome leaves
  profile folders behind when a run is killed).
- Research footage never goes into the product, the demos or git. Keep personal details out of committed files.
- Local model (Qwen4, vision): start only with `D:\llama\qwen4\scripts\start.ps1`, no arguments. Stop it before timing
  renders: it takes the GPU memory.
- HyperFrames sends usage data unless `HYPERFRAMES_NO_TELEMETRY=1` is set. Never pass a licence key to Remotion in tests.

## Tools and data

- Research Python: `D:\MotionSaaS\cache\venv-research\Scripts\python.exe` (made with `uv`, no `pip`; add packages with
  `uv pip install --python <that path>`). Set `PYTHONIOENCODING=utf-8`.
- `tools/research/recheck.py` re-tests the rubric evidence. The other scripts are described in `progress.md`.
- Frames and analysis per research video: `D:\MotionSaaS\research\videos\<id>\`.

Paths written as `C:\Users\<you>\...` mean the owner's Windows user folder.
