# Plan: the launch-video studio

Phase 3 design, 2026-12-12, by the lead (Opus). It decides what Phase 4 builds. Evidence: the research in
[`research/`](research/), a re-check of that research ([`_work/recheck.md`](research/_work/recheck.md)), and a renderer
test run for this plan ([`bench/engine-test`](../bench/engine-test/README.md)). Estimates are marked **EST**; craft rule
IDs (E-1, T-5, …) point to [`craft.md`](research/craft.md).

## 1. The plan on one page

- **What we build:** a program that turns a short brief and a product's real UI into a launch video, from a **closed,
  versioned scene spec**. People use a web app; AI agents use a CLI, an MCP server or a REST API. All of them edit the same
  spec through one command layer.
- **Engine:** our own. A motion library of pure functions of time, drawn by headless Chrome and encoded by FFmpeg. In the
  test it was faster than Remotion and HyperFrames on a GPU, about equal without one, and it has no per-render fee. The
  same scene code runs unchanged in both, so either one is a fallback. (§3)
- **Where quality comes from:** shot types with tuned motion, **sound designed from the timeline**, and a checker that
  measures every video, and repairs what fails. (§5–7)
- **The market moved.** HyperFrames Studio now does "paste your URL, get a launch video" with brand kits, a storyboard step
  and cut-downs, free or $25 a month. `market.md` called that combination uncovered; it no longer is. Our case is now
  *better and more reliable videos*, and that has to be proven before we build a web app around it. (§2)
- **So quality comes first.** Milestone 2 is a stop-or-go gate: one finished demo against a HyperFrames
  version of the same brief, without labels. **The owner alone judges.** (§10)

## 2. What we're betting on

HyperFrames gives an agent a blank HTML page, good rules and about 450 ready-made blocks, then depends on how good the agent
is. We bet on the opposite:

| | HyperFrames | Us |
|---|---|---|
| An agent writes | HTML, CSS and animation code | a short JSON spec: what each shot says and shows |
| Motion, timing, layout | the agent's choices, per video | tuned shot types, the same quality every time |
| A weak or cheap model | produces weak videos | can only choose among good options |
| Sound | added by the agent | generated from the timeline: each visible event carries its own cue |
| "Is it good?" | lint and layout checks | checks with automatic repair; a person judges the rest |
| Next release's video | ask the agent again | change the copy and the UI, keep the spec |

**What could prove this wrong:** closed shot types may look samey, or agents plus HyperFrames may already be good enough.
Milestone 2 tests both. If we lose there, we stop and rethink before building the web app.

**Result, 2026-12-13: we lost the first round, then won.** The owner first picked the HyperFrames film without knowing who made it. Details:
[`progress.md`](progress.md).

**The changed bet.** Closed shot types alone can't show an idea that belongs to one product. So a strong agent may now write its
own shots in code ([`scenes.md`](scenes.md)), on an engine that takes care of sound, motion blur, formats, caching and checks. The
shot types stay for common moments and weaker models. The owner then asked us to take what HyperFrames does better, as far as its
licence allows, and beat it. With custom shots and what we learned from HyperFrames, the owner picked our film for the second brief
(both films named on the page).

Not in scope for v1: avatars, text-to-video, a free-form timeline editor, templates to browse.

## 3. Engine choice

| | Own engine (**chosen**) | Remotion 4.x | HyperFrames |
|---|---|---|---|
| 30 s video, 1080p30, laptop GPU | **22 s** | 29 s | 45 s |
| Same, no GPU (like a cheap server) | 74 s | 76 s | **62 s** |
| Output quality | identical to the eye | identical to the eye | identical to the eye |
| Repeatable output (software mode) | within 1 of 255 per pixel | not tested | not tested |
| Motion blur on our motion code | works | works, 10 GB RAM | doesn't detect it |
| Licence | ours | free up to 3 people, then $0.01 per render, $100/month minimum; terms can change | Apache-2.0 |
| Live preview in our web app | same code, no licence | the Player needs the paid licence above 3 people | their player |
| Main risk | we own every bug | fee and telemetry changes (5.0) | daily releases from a direct competitor |

**Why our own:** the render loop is small (about 100 lines in the test), the hard part is the motion library, and that is
ours either way. **What it costs us:** embedded video clips, audio mixing, crash recovery and cloud scaling, which Remotion
gives for free. We copy what we can from Chumps Lab Studio (encoder ladder, audio filter graph, chunk cache).

**Settled in M1 (2026-12-12):** embedded recordings are frame-exact in our engine, so Remotion stays unused.

**How we keep the exit open:** every shot is `draw(t)` with no engine imports. A Remotion adapter (about 40 lines) stays in
the test suite; if our renderer fails the M1 exit test on video clips, we switch to Remotion 4.x, which the owner may use
free.

**Ruled out:** Motion Canvas (no HTML UI, no audio) and raw WebGL/Skia (crisp UI text would have to be rebuilt). **GSAP is
banned** from the product: its free licence excludes no-code animation tools that compete with Webflow, which our web app
could be.

**Generative video** can't show a real UI or render text reliably, costs $0.05–0.35 a second, and a vendor can
vanish (OpenAI closed Sora this year). It's an optional `clip` source behind one interface, **off** until the owner
approves spending. No test was rendered, because that costs money.

## 4. The scene spec

One JSON file per video. Agents write it, the web app edits it, the engine draws it.

```json
{
  "spec": 1,
  "brand": "tallyport",
  "formats": ["16:9", "9:16"],
  "style": { "tone": "saas", "backdrop": "gradient", "transition": "wipe" },
  "music": { "track": "bright-120" },
  "shots": [
    { "id": "hook", "type": "statement", "beats": 4, "lines": ["Month-end close,", "*done by lunch.*"] },
    { "id": "dash", "type": "ui", "beats": 8, "screen": "dashboard", "enter": "tilt",
      "actions": [{ "click": "cash-card" }, { "zoom": "revenue-chart" }] },
    { "id": "depth", "type": "ui-layers", "beats": 4, "screen": "dashboard", "caption": "Every invoice, matched." },
    { "id": "end", "type": "end-card", "beats": 4, "cta": "Close your books at tallyport.example" }
  ]
}
```

**Rules that make weak agents safe**
- **Time is in beats, never seconds.** The music's tempo turns beats into frames, so cuts land on the beat by construction.
- **Targets have names** (`revenue-chart`), taken from the captured screen. Nobody writes pixel positions.
- **Layout is chosen per format** by the shot type. A 9:16 version is a re-layout, not a crop.
- **No colours, fonts, easing or coordinates in the spec.** They come from the brand kit and the style. An `overrides` block
  accepts a short list of exceptions, and the checker reports each one.
- **Versioned and validated:** Zod is the source, JSON Schema is exported, migrations upgrade old specs. Every error names
  the field, the problem and a fix.
- **No code in a spec.** That's also the security model: a hosted server never runs a customer's code.

**Compiling:** `spec + brand + format → timeline`: every element with its box, its motion and its exact frames, plus a list
of events. The renderer, the sound pass and the checker all read this one timeline.

## 5. Motion library

Twelve shot types, built from about twenty shared primitives (mask reveal, count-up, cursor path, camera move, layer
explode, wipe…). Each primitive has tuned defaults, a tone range (corporate, SaaS, playful) and its own sound cue.

| Shot type | Shows | Order |
|---|---|---|
| `statement` | 1–7 words of kinetic type | M1 |
| `ui` | a real screen in a window or tilted in 3D; cursor, clicks, zooms, highlights | M1 |
| `ui-layers` | the screen pulled apart into floating layers | M1 |
| `metric` | one number counting up, with its meaning | M1 |
| `end-card` | logo sting, one clear next step | M1 |
| `device` | phone or laptop mockup with a real screen | M3 |
| `chart` | a chart building itself | M3 |
| `code` | typed code or a terminal, then its result | M3 |
| `features` | 2–4 cards, one per feature | M3 |
| `before-after` | the old way against the new | M3 |
| `clip` | a screen recording, trimmed and framed | M1 (proof), M3 (finish) |
| `quote` | a customer line with a name | M3 |

**Defaults come from the research:** `enter` and `exit` curves (E-1, E-2), exits shorter than entrances (T-2), reading time
for every line (T-5), zoom length by zoom size (T-7), overshoot capped by tone (S-2), slow drift during holds (E-6), and
holds of three seconds or more on hero shots, because top videos are calmer, not faster (craft §0).

**Engine rules learned in the test:** nothing is captured before assets are ready; our own CSS reset; noise seeded by frame;
fixed 30-frame chunks on fresh pages (repeatable output, and a re-render touches only the chunks that changed); motion blur
only on fast frames, with more samples the faster they move; one temp folder per render, always deleted.

## 6. Sound

**Sound gets more effort than the brief suggests.** It has the strongest link to hype among *software* launches (ρ 0.47),
and only 4 of 36 scored above "a music bed". The evidence is thin (six videos carry that correlation), but it is also the
cheapest way to stand out.

- **Effects are automatic.** Every timeline event emits a cue (`whoosh`, `click`, `pop`, `tick`, `riser`, `impact`). The
  mixer places each file so its **peak** lands on the event (B-5), pans it to the element, and keeps to one effect per event.
- **Effects library:** the owner's 206-file CC0 pack, with time-to-peak measured once per file.
- **Music, for now:** our own generated beds (known tempo, so sync is exact; separate stems, so the arrangement can build,
  drop on the reveal and end on the logo), plus CC0 tracks, each with a licence record. A paid catalogue is the owner's later
  decision. **If the beds sound cheap, that decision comes sooner.**
- **Master:** −14 LUFS, at most −1 dBTP, AAC 48 kHz (B-7).
- **Voiceover:** accepts a recorded file in v1, and ducks the music under it. Built-in text-to-speech waits: the local
  option (Kokoro) depends on GPL code we can't ship.

## 7. Checks and repair

`check` runs on the timeline first (no rendering, under 3 s), then on frames.

| Check | Source | If it fails, the repair |
|---|---|---|
| Text overflows, is clipped, or overlaps other content | L-2, Y-1 | shrink one step, re-wrap, move, then shorten the copy |
| Text too small for the format | G1, G2 | enlarge, or zoom into the region |
| Not enough time to read | T-5 | add beats to the shot |
| Contrast too low on the worst frame | C-1 | scrim, then swap to the brand's other text colour |
| Outside safe areas or under app buttons (9:16) | L-2, L-4 | re-layout |
| Reveal, logo or call to action off the downbeat | B-3 | snap to the beat |
| Brand colour drift in the encoded file | engine test | block: it's an engine bug |
| Blank, frozen or flashing frames (over 3 flashes a second) | WCAG 2.3.1 | block |
| Loudness, peaks, silence, codec, size | B-7, §9 | re-mix or re-encode |

Repairs are **typed edits to the spec**, so each one is logged, reversible and visible to the agent. At most three rounds,
then it reports what's left. The renderer test's own scene is the first test case: it cuts words at a zoom's edge and puts
a caption over the UI, and the checker must catch both.

**Who judges (owner's decision, 2026-12-12).** **The owner is the only judge of which video is better.** No AI scores or votes
on quality: not Claude, not the local model. The checker keeps finding faults (text nobody can read, clutter, wrong loudness),
because those are facts, not taste.

**How we keep the comparison fair:** the owner sees unlabelled videos in random order, and the rival version is made by an agent
that hasn't seen ours. The research rubric stays useful as a checklist while making a video. Its numbers no longer decide
anything. (For the record: it uses equal weights since the Phase 3 re-check, because v0's fitted weights don't hold for
software launches.)

## 8. Inputs and planning

- **Brand kit** from a URL: logo, colours with roles, fonts and tone, read by a headless browser and confirmed by the user.
  A site's font is used only if the user says they hold a licence; otherwise the closest open font (OFL) replaces it.
- **Screens:** captured at 3× size together with a map of named regions (cards, charts, buttons). Uploaded screenshots get
  their regions from a vision model. Screens behind a login come from the user's screenshots or recordings; we never ask for
  passwords.
- **Safety:** capture refuses private and local addresses, SVG logos are cleaned, and text found on a site is treated as
  content, never as instructions.
- **Brief → script → storyboard → spec:** an agent that brings its own intelligence writes the spec directly, with `guide`
  and the schema. For the web app, a planner calls any OpenAI-compatible model: the local one now, a paid one later if the
  owner approves. The storyboard is a set of real frames, so approval happens before rendering.

## 9. Architecture

```mermaid
flowchart LR
  A[AI agents] --> CLI & MCP
  W[Web app :5100] --> API
  CLI --> S
  MCP --> S
  API --> S
  subgraph S[studio: one command layer]
    P[projects, history] --- PL[planner] --- BR[brand + capture] --- QA[check + repair]
  end
  S --> SP[spec: schema, compile]
  S --> E[engine: chunks, sound, encode]
  E --> M[motion: shot types, pure draw t]
  W -. live preview .-> M
```

TypeScript monorepo, pnpm, Node 24. Four packages and three apps, no more until something needs it:

| Part | Contents |
|---|---|
| `packages/spec` | Zod schema, JSON Schema, migrations, compile to timeline |
| `packages/motion` | time functions, primitives, shot types, style tokens (React, no engine imports) |
| `packages/engine` | Chrome capture, chunk cache, sound mix, FFmpeg encode, export presets |
| `packages/studio` | command layer: projects, undo history, brand, planner, checks, repair |
| `apps/cli` | `init brand brief plan storyboard render preview check export guide`; `--json` everywhere, `--dry-run` on edits, documented exit codes |
| `apps/server` | REST and MCP over the same commands, port 5110 |
| `apps/web` | projects, brand kit, storyboard editor, preview, renders, history, port 5100 |

- **Projects are folders** (`project.json`, `assets/`, `history/`), so an agent, the web app and git can share them.
  Accounts and jobs use SQLite, which is built into Node.
- **Auth, billing and the render queue** are interfaces with a local implementation and a switch that is **off**.
- **Outputs:** 16:9, 9:16, 1:1 and 4:5, with presets for YouTube, X, LinkedIn, Product Hunt, Reels/TikTok, App Store previews
  and web hero loops (craft §9).

## 10. Milestones

Quality risk first, web app last. Each milestone ends with its test passing.

| | Builds | Done when |
|---|---|---|
| **M1 Engine slice** | spec v1, five shot types, own renderer, automatic sound, static checks, `render` and `check` commands | one JSON file renders a 20 s video in 16:9 and 9:16; a screen recording plays frame-exact inside it; two software renders match at ≥ 60 dB |
| **M2 Quality gate: stop or go** | the SaaS demo, finished properly; the same brief made with HyperFrames by a separate strong agent | **the owner** watches both without labels, picks the better one, and says go or stop |
| **M3 Full library** | see "M3, as replanned" below | the owner approves all three demos (20–45 s, 16:9 and 9:16) |
| **M4 Agents** | full CLI, `guide`, MCP, REST | **a fresh agent with only `guide` makes a valid video that the owner would accept**; repeated with the small local model |
| **M5 Web app** | projects to export in the browser; auth, billing and queue present but off | a non-editor path from brief to download works end to end |
| **M5.5 Taste** | the craft of real editors in the harness: a codex of what they do and why, a bar, guidance at each decision, a director, style packs, building blocks made to the bar, checks against the bar, every model tier | **the owner is satisfied** with films from the weakest and the strongest models |
| **M6 Release check** (on hold until M5.5 passes) | one command: types, tests, golden frames, licence audit | it passes on a clean machine |

### M3, as replanned after M2 (2026-12-13)

M2 was won by motion, effects and pictures made for the one video (the owner's words), so custom shots are now the main tool and
the shot types are for common moments and weaker models. In order:

1. **Music:** a recorded CC0 track can replace our own music, fitted to the video's tempo and plan; our generator gets real drum
   recordings. The owner picks by ear from one film with three soundtracks.
2. **Every format:** custom scenes lay themselves out for 9:16 as well, and the checker covers both. Lastgood in 9:16 first.
3. **A toolkit from what the films needed:** camera paths with straight zooms, floods, rounded lines, live text over captured
   pictures, colour worlds.
4. **The three demos:** SaaS (Tallyport, rebuilt with custom shots), developer tool (Lastgood), and a new mobile app with phone
   screens. Each in 16:9 and 9:16.
5. **URL capture:** `mgs capture <url>` takes screenshots, regions and the brand kit from a public page, with the safety rules in §8.
6. **The repair loop:** typed fixes for what the checker finds, at most three rounds; for custom scenes it reports instead.
7. **Shot types** that the demos keep needing, such as a phone and a code diff.

### M3, step 8: 3D (reopened by the owner, 2026-12-13)

The owner reopened M3: our films are flat next to what Blender artists make with 3D elements. Anything used must be sellable.
Choice: three.js inside our own renderer, not Blender. It's MIT, draws in the same page and frame as everything else (so 2D type,
checks, motion blur and caching keep working), and models know it well. Blender is GPL and a separate world: fine as a tool for
making models, or a server renderer later, if real-time light isn't enough. Proof: [`examples/even-3d`](../examples/even-3d/brief.md).
Next, if the owner likes the look: 3D shots in the demos, a 3D device for the built-in `ui` shot, and extruded 3D type.

The owner then asked for 2D and 3D mixed freely, shot by shot, the model deciding where 3D is needed. Built: the `device` shot
type (a captured screen on a 3D phone or laptop: rise, orbit or open), `"look": "3d"` on the end card (a 3D logo tile, the
SVG logo raised on it), the rules for choosing in `docs/scenes.md` ("2D or 3D"), and a warning when 3D fills most of a film.
Example: [`examples/tallyport-mixed`](../examples/tallyport-mixed/brief.md).

### M3 result (2026-12-13)

The owner stopped M3 after all seven steps were built. The one verdict given: the Tallyport rebuild with custom scenes lost to
the previous version, made with the built-in shot types. Only the rebuild's zipper effect was better. So custom scenes don't win
by default; Lastgood's did, Tallyport's didn't. Paused before M4 until the owner says go.

### M4: agents (started 2026-12-13, on the owner's word)

Any AI agent, and our own planner, can make a video end to end. In order:

1. **One command layer:** each command is defined once in `packages/studio`, with its name, a line on what it does, its input
   as a schema, whether it edits (and so takes `--dry-run`), and a handler that returns JSON. The CLI, the MCP server and the
   REST API are generated from it, so they can't drift apart.
2. **The missing commands:** `init` (a starter project), `brand` (show or check the brand kit; `--from <url>` captures it),
   `brief` (write or show the brief), `plan` (brief to video.json), `storyboard` (one real frame per shot, approved before
   rendering), `preview` (a player page on a local port that plays the film live), `export` (platform presets: YouTube, X,
   LinkedIn, Reels and TikTok, Product Hunt, App Store previews, web hero loops) and `guide`.
3. **`guide`:** everything an agent with no other docs needs: the workflow, the commands, the spec with an example of every
   shot type (built from the schema's own descriptions, so it can't go stale), when to use 2D or 3D, custom scenes and their
   toolkit, the craft rules, what each check means, and the exit codes. Topics: `spec`, `scenes`, `3d`, `craft`.
4. **The planner:** `mgs plan` sends the brief, the guide and the project's screens to any OpenAI-compatible model (the local
   Qwen by default) and gets video.json back. Errors from the schema and the checker go back to the model, at most three
   rounds. A small model uses the built-in shot types only; custom scenes are for agents that can write and look at code.
5. **MCP and REST:** `mgs mcp` serves every command as a tool over stdio, with the guide as its instructions. `apps/server`
   serves the same commands over HTTP on 127.0.0.1:5110; renders run as jobs. Auth and billing are interfaces, switched off.
6. **The exit test:** a fresh Claude agent with only `mgs guide` and a one-paragraph brief for a new fictional product makes a
   video with the CLI; then the local model makes one from the same brief through `mgs plan`. The owner judges both.

**M4 passed (2026-12-14):** the owner called the agent-test films "Perfect." All six steps are built. The exit test ran on a new brief (Recap, a meeting-notes app): the
Claude agent made a complete film with a custom scene, its own app screen and 3D where the rules put it; the local model
planned the same brief, and Tallyport, with the built-in shot types. What the agent found missing went into the tools and the
guide. The films wait for the owner's verdict.

### M4.5: an asset library on the internet (added by the owner, 2026-12-14; M5 waits)

Any model making a video can find and use real assets: 3D models (from Blender and other tools, as glTF), HDRI lighting, PBR
materials, icons, fonts and GLSL shader code. Nothing is shipped or downloaded ahead: an asset is fetched the first time a film
uses it, then kept in the cache, and a lock file in the project records its address, checksum, licence and credit, so a render
can be made again exactly and its licences audited.

- **Sources, all open APIs with no account or key:** Poly Haven (CC0 models, HDRIs, textures; its API terms ask for our
  software's name on every call and a visible "Poly Haven" credit where we show its content), ambientCG (CC0 materials),
  the Khronos glTF sample models (licence per model), Iconify (icon sets, licence per set), Fontsource (open fonts) and GLSL
  code from repositories with known licences (for example stegu's webgl-noise, MIT).
- **Only what may be sold:** CC0, public domain, MIT, Apache-2.0, BSD, ISC and OFL pass; CC-BY passes with an automatic credit;
  anything non-commercial, share-alike, no-derivatives, GPL or unknown is refused, with the reason.
- **Commands:** `mgs assets search <words>` (by kind), `mgs assets add <project> <ref> --as <name>`, `mgs assets <project>`
  (what a project uses, its licences and credits). Projects list theirs in `assets.json`.
- **In scenes:** `<Model>`, `<Hdri>` and `<Material>` in `mgs/3d`; `Icon` and any open font in `mgs`; `glsl()` for shader code.
- **The guide** gets an `assets` chapter, so any agent knows how to look for and use them.

**Part 2, made to order (added by the owner, 2026-12-14):** when no model fits, any AI model, even a weak one, can make a 3D
prop that looks finished and suits the film. A prop is JSON, not code: a list of simple parts (rounded boxes, cylinders,
lathes, extruded shapes, tubes, tori, labels, library models, groups), each with a material preset (glossy, matte, soft,
metal, chrome, gold, glass, glow...) and a brand colour role. Soft edges, physical materials and the studio light come built
in, so numbers are the only thing a model can get wrong, and the schema checks every one.

- **Templates:** about twenty everyday objects of launch videos (trophy, medal, coin, gift, envelope, chat bubble, lock,
  rocket, bulb, gear, toggle, chart, heart, stars, folder, cloud, magnifier, calendar, card), made with care, to copy and change.
- **Commands:** `mgs props` (the templates), `mgs prop <project> <name> --from <template>`, `mgs make <project> <name> --about`
  (a model makes one from a sentence, held to the schema for a few rounds) and `mgs look <project> <name>` (eight views, one
  whole turn, in the brand's colours: look before use).
- **Use:** a `prop` shot (the prop in the studio, with turn, spin, rise, float or drop) or `<Prop name size/>` in any 3D scene.
- **The guide** gets a `props` chapter: the way to work, eight rules for a prop that looks made by a studio, recipes, and a
  reference of every part and material generated from the schema.

### M5: the web app (planned 2026-12-14; after M4.5, on the owner's word)

For founders and marketers who aren't editors: from a brief to a downloaded video, in the browser. In order:

1. **Projects and history:** projects live in the mgs home folder; every edit made through the command layer keeps the version
   before it in `history/`, so any version can be looked at and brought back. Jobs (plans, renders, exports) go through a queue
   stored in SQLite (built into Node), so they survive a restart and run one at a time.
2. **The API for a browser:** uploads (a logo, screenshots, recordings) into a project, the project's pictures and videos back
   out, and job progress. `mgs web` serves the app and the API from one port, 5100; `mgs serve` stays on 5110 for programs.
   **Built 2026-12-15:** `mgs web` on 127.0.0.1:5100 serves the app and the API, uploads, the project's files with byte ranges,
   and one preview per project.
3. **The web app** (`apps/web`, React, built with esbuild like the rest): a list of projects and "New video"; a short form for
   the brief; the brand from a website or from a logo and colours, with the contrast notes; the product's screens from a website
   or uploaded screenshots; "Plan my video", then the storyboard: one real frame per shot, its words editable, shots reordered,
   removed, made 2D or 3D, longer or shorter; a live preview; render and download, with the platform presets; the history.
   **Built 2026-12-15:** `apps/web`, React built by esbuild when the server starts: projects, the brief, the brand from a
   website or a logo and colours with contrast notes, screens from a website or uploaded screenshots, the plan, the storyboard
   with editable words, reorder, remove, 2D or 3D, longer or shorter, check and repair, a live preview, render and platform
   exports with downloads, and the history.
4. **Screenshots as screens:** an uploaded screenshot becomes a screen whose regions the local vision model finds (the user can
   correct them), so `ui` shots can click and zoom on it. **Built 2026-12-15:** the local vision model finds the regions and the
   user corrects them by drawing; agents do the same with `mgs screenshot`.
5. **Auth, billing and a hosted queue:** interfaces with a local version, all switched off until the owner approves.
   **Built 2026-12-15:** `AUTH`, `BILLING` and `HOSTED` (a `JobQueue` like the local one) in `apps/server/src/rest.ts`, all off.
6. **The exit test:** the owner, as someone who isn't an editor, goes from a brief to a downloaded video in the browser.
   This waits for the owner.

### M5.5: Taste, the craft of real editors in the harness (added by the owner, 2026-12-15; M6 on hold until the owner is satisfied)

**The goal, in the owner's words:** videos that look made by top artists in Blender, After Effects, DaVinci Resolve and
Premiere Pro, whichever model drives the harness: a local model like Qwen 4 35B, weaker ones like Gemini, or the best agents
(Claude Code, Codex, Antigravity, OpenCode and others). Models lack taste: how things should move, what effects to use, which
3D assets and how, timing, the flow of a film.

**What models are good at, and what not.** A 35B model writes weak copy and can't write good 3D, WebGL or GLSL. But it reads
a harness well: it understands intent and acts on guidance it is given. So the work is to **capture the essence of what
editors and motion designers actually do, and why, and feed it to the model at the moment it decides**, while the harness
carries out what a model can't make (3D, shaders, effects, exact timing), built by us to a set bar. The same harness lifts
any model; better models simply need less of it.

**What goes wrong today, with evidence:**
- **The guide states rules, not reasons, and all at once.** A weak model gets the whole guide up front and can't tell which
  rule matters for the decision in front of it. The local model's Ledgerly plan (2026-12-15) was 7 statement shots out of 9,
  all about 6 beats, with no product, no 3D, no style and no music choice: a slideshow of text.
- **Models are asked to make things they can't make well.** Abstract custom scenes written by a strong model lost to the
  directed shot types (Tallyport, 2026-12-13); a weak model can't write them at all.
- **There is no stated bar.** The checks catch errors (reading time, contrast), not the distance from top work: rhythm,
  continuity, motion quality, depth, light, flow.

**The principle.** Craft is captured once, from real editors' work and practice, as reasons and decisions a model can act on.
It reaches the model where it decides; it is built into the parts the model uses; and every film is measured against a bar
the owner sets. The owner is the only judge: the bar and every default are the owner's picks.

In order:

1. **Capture the craft: the codex (T1).** What editors, motion designers, 3D artists and colourists actually do, and why,
   gathered from two sources:
   - **Their work:** the 75 reference films in `D:\MotionSaaS\research` (research only, never shipped), measured frame by
     frame (cuts, shot lengths, holds, camera and element speed curves by optical flow, easing shapes, staggers, text timing,
     colour, depth, where the peak falls, sound against picture) and annotated by decision: at this moment the editor cut on
     the motion, held for the payoff, let the light sweep the product, because...
   - **Their practice:** the established craft of each tool and trade: animation principles (anticipation, overlap,
     follow-through, arcs, secondary motion, timing and spacing), editing (cutting on action, match cuts, rhythm, J and L cuts,
     what a cut is for), After Effects practice (graph-editor easing, offsets and staggers, layering, compositing: glow, grain,
     blur and depth used sparingly), Blender practice (product lighting, HDRIs, materials, lens and camera moves, composition),
     Resolve practice (contrast, colour palettes, looks), and sound design. Summarised in our own words with sources; nothing
     copied.

   Each entry is one decision: **the situation, what top editors do, why, how in numbers, an example from the corpus, the
   mistake to avoid, and how to check it.** Output: `docs/craft/` (readable) and a structured file the harness uses. It is the
   one source of taste for everything below.
2. **Set the bar (T2).** **The owner, 2026-12-16: the bar is all 32 measured craft films** (`tools/research/fetch_motion_set.py`);
   ours are not close to them yet. The bar in numbers comes from measuring those films (T1), and every bench film is measured
   with the same tool, so the distance to the bar is a count anyone can re-run; and the bar as a checklist in plain words. Round 0: five fixed briefs (a SaaS dashboard, a mobile app, a
   developer tool, fintech, a consumer device) made today by the local model and by a top agent, shown next to the bar.
3. **Feed it to the model where it decides (T3).** No more whole guide up front. The model first writes a **treatment**: the
   intent of the film (the feeling, the pace, the one thing that travels, the hero moment, what the viewer must remember),
   which is what it is good at. Then each decision comes with only the codex entries for that situation and options with
   their reasons: "shot 3 ends on a big word and shot 4 shows the product; editors here cut on the word's motion into the
   window's arrival, because... options: A, B, C." Blueprints (about eight structures from the corpus's arcs, each a timed
   skeleton of slots) give the film its shape. Tested with Qwen 4 35B and with a weaker model.
4. **Build the craft into the harness where models can't (T4).** What no prompt can make a model do well is done by code
   written from the codex:
   - **the director:** a pass after planning that applies the editing entries (rhythm on musical phrases, variety, the product
     on screen, one hero 3D moment, transitions chosen from both sides of a cut, the hush before the payoff, the end) and says
     why for each change;
   - **style packs:** done as the style library (2026-12-17, after the owner found every film in one look): twelve looks
     from the 32 films, six dimensions a model mixes freely, each drawn by the engine, the bar and the codex held per look
     ([research/looks.md](research/looks.md)). Since 2026-12-19 seventeen looks and a seventh dimension, what the film is made of, with
     kits for drawn, printed, sewn, glossy and handmade films and a method for any other ([research/media.md](research/media.md)), and films
     that change style from shot to shot.
5. **Building blocks made to the bar (T5).** Motion, effects, 3D and shaders made by us, to the bar, and chosen by intent:
   a model that can't write GLSL or a 3D scene still asks for "a light sweep across the product", "glass", "an exploded view",
   "the camera pushes in with weight". Every shot type and primitive is rebuilt with the codex's animation entries; the shot
   types planned but never built (`chart`, `features`, `before-after`, `quote`) and new ones the corpus asks for (3D type,
   product macro) are added; ideas map to props, light rigs and camera moves. Custom scenes get the same parts (`Reveal`,
   `Stagger`, `CameraRig`, `Light`), so a strong agent's free code inherits the taste too. Each part gets a gallery for the
   owner.
6. **Measure every film against the bar (T6), never judged by a model.** Checks from the codex's numbers (linear motion,
   everything starting at once, equal shot lengths, nothing changing for 3 s, too many words, colours or fonts, no product,
   entrances repeated) and readouts a model can act on (speed curves per element, rhythm against the music, energy against
   the blueprint), each with the codex entry that explains the fix. `mgs check` reports them; the director makes the safe ones.
7. **Every model, every agent (T7).** Tiny and weak models: the plan asked as small, schema-held questions, each with its
   codex excerpt and examples. Agents (Claude Code, Codex, Antigravity, OpenCode, Cursor): a packaged playbook (AGENTS.md,
   CLAUDE.md, a skill, MCP) with a staged workflow and stops to look (`mgs direct`: brief, treatment, blueprint, style, fill,
   storyboard, look, check, render) and the codex on call.
8. **Rounds for the owner (T8).** The five briefs again after T3, after T4 and T5, and after T6 and T7, each made by the
   local model, a weaker model and a top agent, on one page without labels next to the bar films. The owner's picks become
   defaults and move the bar, recorded in a taste log. **Done when the owner is satisfied**; the aim is that the local
   model's film stands beside the agent's, and both near the bar.

**Pace, estimated:** T1 two sessions (it is the heart); T2 and T3 one to two; T4 and T5 three to four; T6 and T7 one each;
rounds throughout. About nine to eleven sessions **EST**.

## 11. What "top-notch" means, in numbers

| Measure | Target | Today |
|---|---|---|
| The owner's pick against HyperFrames | ours | **met** on the second brief, after losing the first (M2, 2026-12-13) |
| Hard checks | 0 failures in a delivered video | — |
| Render, 30 s 1080p30, laptop GPU | ≤ 30 s per format | **missed:** about 65–78 s, scaled up from the 22 s demo with motion blur (M1) |
| Render, no GPU | ≤ 90 s per format | 74 s (test scene) |
| Re-render after editing one shot | ≤ 10 s | — |
| Brief to first full draft | ≤ 10 min, with one repair round | — |
| Compute per video, all four formats | ≤ $0.10 | ≈ $0.07 **EST** |
| Model calls per video | ≤ $0.50 | $0.10–0.60 **EST** |
| Brand colour error in the final file | ≤ 2 of 255 | 2 |

Compute **EST**: 74 s on 16 vCPU and 32 GB at AWS Fargate's on-demand price ($0.04048 per vCPU-hour, $0.004445 per
GB-hour) is $0.016 per format, assuming a cloud vCPU matches a laptop thread. Embedded video and motion blur will add to it.

## 12. Licences

What may ship, and what may not, is in [`legal/licences.md`](legal/licences.md). In short: our code plus MIT, BSD and
Apache packages; OFL fonts; CC0 or own sound. Not shipped: GSAP, a GPL FFmpeg, Kokoro's phonemizer, any brand asset. A test
fails the build if a GPL or unknown licence enters the product.

## 13. Risks

| Risk | What we do |
|---|---|
| HyperFrames is already good enough | it won M2's first round; ours won the second, with its rules rebuilt as checks |
| Custom shots are code written by an agent | it runs only in the browser page, with few imports; a real sandbox comes before any hosted version |
| Videos look alike | style tokens, varied compositions per shot type, and a sameness check across our own demos |
| Generated music sounds cheap | **the owner at M2:** okay, but not the best. With recorded drums, the owner picked it over two CC0 tracks (2026-12-13) |
| We flatter ourselves | no AI judges; the owner compares without labels |
| Screen recordings break our renderer | proven in M1, with Remotion as the fallback |
| The rubric rewards the wrong things | 56 videos is a small sample; it's a checklist; the owner decides |

## 14. What needs the owner

Nothing blocks M1. Coming up:
1. **Now:** M5.5, taste (planned 2026-12-15); M6 is on hold until the owner is satisfied. M5 is built up to its exit test,
   which needs the owner (`pnpm mgs web`, then http://127.0.0.1:5100).
2. **Each M5.5 round:** the owner picks between films side by side; those picks become the defaults.
3. **Music:** decided for now: our own generated music, with recorded drums. CC0 tracks remain an option per video.
4. **A paid model key** for the planner, only if the local model isn't good enough (M4).
5. **Name, pricing, and anything public:** after M3, when there is something to show.
