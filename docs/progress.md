# Progress log

Newest first. Phases are defined in [`../KICKOFF.md`](../KICKOFF.md); reports for the owner are in
[`reports/`](reports/).

## 2026-12-12 — Phase 3: design done

- **Plan:** [`plan.md`](plan.md). Own render engine, closed JSON scene spec timed in beats, sound generated from the
  timeline, checks with automatic repair, quality gate at M2 before the web app. Owner report:
  [`reports/phase-3-design.md`](reports/phase-3-design.md). Licences: [`legal/licences.md`](legal/licences.md).
- **Renderer test** ([`bench/engine-test`](../bench/engine-test/README.md)): one scene in three engines, visually identical.
  30 s video with GPU: ours 22 s, Remotion 29 s, HyperFrames 45 s. Without GPU: 74, 76 and 62 s.
- **Research re-checked on Opus** (`tools/research/recheck.py`): v0's fitted weights don't hold for software launches, so the
  rubric is now v0.1 with equal weights; bar still 3.6. `hype-corpus.md` has the software-only table.
- **Market corrected:** HyperFrames Studio now covers most of the wedge (URL to launch video, brand kits, free or $25/month).
- **Not pushed:** the plan contains competitive strategy and the repo is public. Owner decides.
- **Next:** M1, starting with embedded video in our renderer.

## 2026-12-12 — Owner decisions and handoff

- Pricing decided later. Both Remotion and HyperFrames may be tested. Music decided later; free music only for now,
  with a licence manifest. Public steps: none due yet (no product). Long-form gap accepted.
- Repo `ParthVarekar/Motion_Graphics` is **public** with one unrelated commit (README). KICKOFF requires private,
  owner accepted public (2026-12-12). Merged with the existing README commit and pushed (no force-push).
- Phase 3 not started. Next session: read `docs/handoff.md`.

## 2026-12-12 — Phase 1 and 2 research drafted

- **Done:** 62 breakdown sheets (61 short videos plus the Sora pilot); local second rating of 74 videos;
  correlations (`_work/correlations.md`); `hype-corpus.md`, `rubric.md` (v0) and the owner report
  (`docs/reports/phase-1-2-research.md`). Raw videos deleted after their sheets; frames and JSON kept.
- **Deferred:** sheets for 12 long-form videos (> 240 s), not used in any correlation.
- **Dropped:** three keynote sections (downloads failed).
- **Caveat:** the findings and rubric were written on Haiku, and craft and market on Sonnet. KICKOFF assigns
  synthesis to Opus; re-check before Phase 3.
- **Next:** Phase 3 design (`docs/plan.md`) on Opus, after the owner's calls in the report.

## 2026-12-12 — Sheets restarted at a lower cost per video

- The first waves hit the 5-hour usage limit (about 160–185K tokens per sheet, 40+ tool calls each).
  Now: `analyze.py packet --id <id>` writes `packet.md` with rules, template, tags and measurements; one agent
  per video, prompt "Read <packet.md> and follow it exactly"; 3 steps (packet, all images, write).
- `rate_local.py --all` gives a second blind rating of every video with the local Qwen model (free; server
  on :8081 via `D:\llama\qwen4\scripts\start.ps1`). Output: `research/_work/local_ratings/`.
- Three keynote sections (Vision Pro, M1, Rabbit) are dropped: section downloads failed; craft-only anyway.

## 2026-12-11 — Phase 1: breakdown sheets in progress

- 74 of 77 videos analysed (the last three keynote sections were running).
- Sheets: pilot (Sora) done; the rest being written by Sonnet subagents in waves of 8.
- `market.md` (Phase 2 synthesis) drafted; `craft.md` not yet merged from the four drafts in `research/craft/`.

## 2026-12-10 — Setup, discovery, tooling

- Repo, schema, pattern vocabulary, sheet template.
- Discovery by Haiku agents: 6 candidate lists → corpus of 77 videos
  (`research/_work/selection.json`, built by `tools/research/build_selection.py`; edit that file, not the JSON).
- Phase 2 drafts by Sonnet/Haiku agents: 4 craft notes, 34 competitor profiles, price and buyer research.
- Analysis tooling (`tools/research/`): `analyze.py`, `metrics.py`, `build_corpus.py`, `sheet-brief.md`.

## How to resume Phase 1

Python for research tools: `D:\MotionSaaS\cache\venv-research\Scripts\python.exe` (set
`TEMP`/`TMP` to `D:\MotionSaaS\tmp`, `PYTHONIOENCODING=utf-8`).

1. **Missing analyses:** ids in `selection.json` with no `D:\MotionSaaS\research\videos\<id>\analysis.json`.
   Run `analyze.py batch --manifest <json list of {id,url,section?}>`. An interrupted run leaves a `.lock`
   file in the video folder that makes later runs skip it: delete it first.
2. **Missing sheets:** ids with no `research/sheets/<id>.md`. One Sonnet subagent each:
   "Write the breakdown sheet for `<id>`; follow `tools/research/sheet-brief.md` exactly." Long videos
   (> 240 s) go last: they are events, not launch films.
3. `analyze.py digest --id <id>` prints what an analyst sees; popularity numbers are deliberately hidden.
4. `build_corpus.py` rebuilds `corpus.json`, scores hype and fills each sheet's hype table.
5. After a sheet is reviewed: `analyze.py cleanup --id <id>` deletes the raw video (keeps frames and JSON).

## Known gotchas

- YouTube captions: never request `en.*` (it matches auto-translated tracks and returns HTTP 429).
- Section downloads through ffmpeg can fail; `analyze.py` falls back to a full ≤480p download and a local cut.
- Web search has a per-turn budget shared by all agents; discovery agents ran out of it.
- Subscription usage limits can stop agents mid-task (it happened once); resume them with `SendMessage`.
- The shot detector misses text-card swaps and instant UI changes; the `edits` block catches them.
