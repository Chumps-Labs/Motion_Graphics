# Progress log

Newest first. Phases are defined in [`../KICKOFF.md`](../KICKOFF.md); reports for the owner are in
[`reports/`](reports/).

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
