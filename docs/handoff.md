# Handoff: M5 (the web app) built up to its exit test, M5.5 (taste) under way

Updated 2026-12-22. Read this, then [`progress.md`](progress.md) (top entry) and [`plan.md`](plan.md). The plan wins on design;
`KICKOFF.md` wins on scope and ground rules.

## Status

- **Done:** Phases 1–3, and milestone M1: spec, engine, six shot types, sound, checks, CLI, one example project.
- **M2, first round:** the owner picked the HyperFrames film. They then chose to rework our tool for one more blind round.
- **M2, second round:** after taking what HyperFrames does better (custom shots, its measured moves and review rules, see
  [`scenes.md`](scenes.md)), the owner picked our Lastgood film over theirs. **M2 is passed.** What won it: motion, effects and the elements made for the video. The music
  is "okayish, but not the best".
- **M3, stopped by the owner** after all seven steps were built: our own music, every format (16:9 and 9:16), a bigger toolkit,
  `mgs capture <url>`, `mgs fix`, phone and code shots, and the demos. Tallyport: the owner prefers the previous version
  (`examples/tallyport`, built-in shot types) to the custom-scene rebuild (`examples/tallyport-film`); only the rebuild's zipper
  effect was better.
- **M3 reopened for 3D** (2026-12-13): `mgs/3d`, the `device` shot, a 3D end card, and 2D and 3D mixed shot by shot. The owner:
  "The mixed one is better." M3 closed.
- **M4 built** (2026-12-13/14): one command layer (`packages/studio/src/api.ts`) behind the CLI, MCP (`mgs mcp`) and HTTP
  (`mgs serve`); new commands `init`, `brand`, `brief`, `plan`, `storyboard`, `preview`, `export`, `guide`. The exit test ran:
  a fresh Claude agent with only `mgs guide` made a Recap film, and the local model planned Recap and Tallyport through
  `mgs plan`. The owner: "Perfect." **M4 is passed.**
- **M5, the web app, started 2026-12-14** on the owner's word: see the plan's "M5" section.
- **M4.5 done** (2026-12-14/15, added by the owner before M5): the asset library (`mgs library`, `mgs use`, `mgs assets`) and
  3D props made to order (19 templates, `mgs props`, `mgs prop --from`, `mgs make --about`, `mgs look`, the `prop` shot type,
  `<Prop>` in scenes, `mgs guide props`). The props gallery for the owner is at `D:\MotionSaaS\m46`.
- **M5 built up to its exit test** (2026-12-15): steps 1-5 (projects and history, the browser API, the web app, screenshots as
  screens, auth, billing and a hosted queue as interfaces, all off). Step 6, the exit test, needs the owner: from a brief to a
  downloaded video in the browser.
- **M5.5, taste, under way since 2026-12-15** (the plan's "M5.5" section; [`progress.md`](progress.md) has each step). The harness must make films that look made by
  top artists, whatever the model. So far: a codex of the craft, a library of looks, seven media with kits and a method for any other style, a score written to the
  picture, and films that change style from shot to shot. The owner called the launch film of 2026-12-19 and the five style films after it perfect.
- **Added 20 to 22 December:** sound that follows each material (`music.design`), recorded sounds (`foley()`, `mgs sounds`), ready-made product films (`mgs product`) and one
  model alone (`mgs solo`). The last two are experiments: don't start a film from them unless the job is exactly theirs.
- **Three rules those days taught:** a render reads the project's files and nothing else; a new default never changes a finished film, it goes into new films' own files; and
  what the engine guesses, it says.
- **M6 is on hold** until the owner is satisfied with M5.5.
- **The end goal, in the owner's words:** "our engine or project should be able to make any of the styles, and that too very well". A film that worked is one example,
  never the house style.
- **To run the web app:** `pnpm mgs web`, then open http://127.0.0.1:5100. Its API is under `/v1`, as with `mgs serve`.
- **The owner is the only judge of quality.** No AI scores or votes, from Claude or the local model.
- **Not done:** the remaining shot types (chart, features, before-after, quote), M5's exit test, the release check (M6),
  pricing. Known weak spots: `mgs fix` only adds beats, so it can push a film past its length; a desktop screen in a 9:16 `ui`
  shot leaves the lower third empty.

## Read in this order

1. `KICKOFF.md` (the brief), then `docs/plan.md` (the design).
2. `README.md` ("Try it"), then `examples/tallyport/video.json`.
3. `packages/spec/src/schema.ts` and `timeline.ts`: what a video is, and how it becomes exact times.
4. `docs/progress.md`: M1 results, and bugs worth remembering.
5. `docs/research/rubric.md` (v0.1) for scoring; `docs/legal/licences.md` for what may ship.

## Commands

`mgs guide` explains them all (`mgs --help` lists them). In short: `init`, `brief`, `brand`, `capture`, `plan`, `inspect`,
`check`, `fix`, `storyboard`, `preview`, `still`, `sheet`, `render`, `export`, `schema`, `screenshot`, `projects`, `new`,
`history`, `restore`, `save`, `library`, `use`, `assets`, `props`, `prop`, `make`, `look`, `looks`, `craft`, `hear`, `soundtrack`, `sounds`, `outline`, `write`, `products`, `product`, `solo`, plus `mcp`,
`serve` and `web`. Projects: `examples/tallyport` (shot types), `examples/tallyport-film`, `examples/lastgood` and `examples/even` (custom scenes,
both formats).

## Open questions after M2

- What decided the owner's choice: the story, the motion, the sound, or something else?
- The films and comparison pages are outside git: round one in `D:\MotionSaaS\m2`, round two in `D:\MotionSaaS\m2b`.
- Speed: try drawing motion-blur samples inside the page instead of taking a screenshot of each.

## Owner decisions (2026-12-12)

- **Pricing:** later. Don't finalise prices.
- **Engines:** Remotion and HyperFrames may both be tested or used. Phase 3 chose our own engine, with Remotion 4.x as the
  fallback.
- **Music:** later. Free music only for now, CC0 or our own, with a record per track.
- **Public steps:** the order is ours to choose; each step still needs the owner's OK when it comes up.
- **Repo:** `https://github.com/ParthVarekar/Motion_Graphics` is public, accepted by the owner. Fast-forward pushes only.
  Commits carry the owner's Gmail address, by choice. The owner approved pushing, and wants it public for now so friends can
  contribute.
- **Long-form research videos:** the gap is accepted.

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
