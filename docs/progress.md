# Progress log

Newest first. Phases are defined in [`../KICKOFF.md`](../KICKOFF.md); reports for the owner are in
[`reports/`](reports/).

## 2026-12-22 — a review of the three days before, and what it changed

The owner asked for a hard look at 20 and 21 December's work, for a project that has to last. Five things worked that day and would not have lasted. All are fixed, with tests.

- **A render depends on the project's files alone.** Films on recorded sounds looked for missing ones online during a render, six at a time, so the same film could sound
  different the second time. Now `mgs sounds <project> --find` looks, and what it finds is kept in `sounds/found` with its licence.
- **A sound that is only the nearest says so.** "Live stream starts" poured water. Each recording now says what it really is, the check names every stand-in, and
  descriptions that nothing suits stay silent. Scene writers get the list of recordings to choose from.
- **A film keeps the sound it was made with.** The sound design of 20 December was on for every film ever made. It is now `"design": {}` in the film's own file, and new
  films start with it. The approved launch film is the approved one again (0.99999 the same, and 3 ms earlier: the limiter's delay was a fault).
- **The type check runs again.** 48 errors had come in with the example films and `pnpm check` stopped there. The scenes are held to the terms they are written in, wherever
  the film's folder is, and every push runs the types and the fast tests ([check.yml](../.github/workflows/check.yml)).
- **Templates are a shortcut, not the way in.** The guide began with ready-made product films, and one paragraph on filming products was told to every scene in every style.
  Both now apply only where they belong.
- **Also:** two jobs at once could crash each other over a temp folder.

## 2026-12-20 and 21 — recorded sounds, product films, one model alone

- **Sound design by material** (`packages/engine/src/sound/design.ts`, `foley.ts`): a contact has a body, a texture and a release that belong to what it is made of, and the
  music makes room for it. [How it works](research/sound-design.md).
- **Recorded actions** (`production.ts`, `actions.ts`): 35 kinds of field recording, public domain or CC0, played by name or by description, following the speed of what
  moves. Two scores use them alone: `foley` and `auto`. [How it works](research/automatic-foley.md).
- **Product films** (`mgs product`): a fan, a washer, a perfume, a pen and a photo on a plinth, each a finished film to rename or to learn from ([product-films.md](product-films.md)).
- **One model, alone** (`mgs solo`): it plans, writes, checks and renders one short scene, and keeps every reply ([solo.md](solo.md)). The first local trial, an instant camera,
  did not reach a usable film.

## 2026-12-19 — one film, six styles, made twice

- **The owner's request:** a launch film that "shifts across all these styles", the five proof films' and the dark steel of the film before, 60 to 90 s, with sound
  that "changes according to respective style"; and "the same film with the same direction made by qwen", guided as much as possible, with nothing done for it.
- **Films that change style** ([scenes.md](scenes.md#a-film-that-changes-style)): any shot can have a look of its own (`shots[].style`), with its own colours. It is drawn, heard
  and checked by that look. Before, a film had one look, and the checks would have held a poster to the rules of a white gallery.
- **The sound follows.** Each style is played in a room of its own and the room changes with the cut; one sound can ask for another room, for a picture made of several
  styles at once. A scene can put a pulse under itself alone, stop it dead, and set its loudness against the others. New: a music box (`tine`), and two rooms, a small
  wooden `stage` and `cloth`.
- **Sewing became a medium** (`thread.tsx`, look `needlework`), because a second film needed it: satin that finds its own rows, cross-stitch, cords, buttons, a steel needle.
  Print got paper that tears open (`Torn`), gloss got a wet sheet that runs down over the picture (`Pour`).
- **A small model writes scenes now** (`mgs outline`, `mgs write`). It gets the direction, the exact tools of one medium taken from the code, and a finished example on
  another subject. What it writes is type-checked, run and drawn; what is wrong goes back in words; when nothing is, it sees its own frames beside the direction.
  What we learnt doing it with the local Qwen: it invents functions when it only has prose, and hardly any when it has the declarations. Told to think little, it still
  thinks for ten minutes and writes nothing, so its thinking is stopped and its own notes are handed back. It rewrote 200 lines to close one bracket, so it may answer
  with corrections only. The import it forgot is put in for it, as an editor would. It can't hear that its chords are in minor under a tune in major, so it is told. And
  it sees its own mistakes well: from its first embroidery it found by itself that the window and bars were never sewn.
- **Both films are finished**, 86 s each, outside the repo, and both pass the full check without an error. Qwen's took 105 answers, 43 rounds of notes (in words; no line of
  code was written for it) and 7.4 hours of a laptop's model time: ten scenes, 1,985 lines. What made the difference, in this order: the exact tools with an example; its own
  frames; a note that names the *cause* ("the tone is asked for from 0 to 1, not in px"), not only what looks wrong; and keeping every version, because a scene can get worse
  with each correction and take 15 was better than take 19.
- **Most of what stopped it was ours.** A lamp that went out with `shadows={0}`; stitches remembered by name, not by shape; an error without a line number; a 3D layer that
  wanted more than a width and a height; a `null` among the sounds; letters in SVG measured in a colour they don't have, and by the box around them; single letters timed as
  sentences; a message that said "3.0:1; it needs 3:1". Each one would have stopped a person too. All fixed, with tests. When a 3D picture comes out empty, the harness now says
  where its parts are, and an error in a scene names the file and the line.
- **And one was the director's:** the direction never said the film is in F *major*, so the model chose minor, and a check then told it to bend the right notes.
- **Faults found on the way, fixed:** a rounding error in `snap` gave a sound a value that is no number, and one such value silenced a whole film (scenes now say where, at
  once); a hit without a build-up did the same; a 3D scene left hidden measuring boxes behind when parts left it, and was reported as drawn differently the second time;
  things painted on a canvas counted as standing still; words that are stitched, cut or printed could not be read by the checks (`Said` tells them); and text inside a print
  vanished while its contrast was measured. Three of our own six examples failed our own contrast rule: a test holds them to it now.

## 2026-12-19 — any style, not one

- **The owner's word** on the launch film below: perfect, sound included. And: lock what we did into the engine, "but also make sure that ... every
  single video that we make from here on forth using our engine does not look like this"; it should make any style, very well: drawn stick figures,
  practical effects, shiny pink gradients, and styles nobody has named. "Do not lock yourself to the styles I reference."
- **What was missing:** our twelve looks differed in colour, type, pace and cuts, and still had one hand: crisp shapes gliding over a flat ground. The
  missing dimension is the **medium**: what the picture is made of, and who moves it ([research/media.md](research/media.md), with sources).
- **The library** (`mgs looks`) has seven dimensions now, and sixteen looks. Seven media: screen, real object, liquid gloss, drawn by hand, printed,
  made by hand, and `own`, which is open on purpose. Each says what makes it believable, what gives it away, how often a hand moves it, what draws it
  and what it sounds like.
- **Four kits**, so a scene can be made of something else: `hand.tsx` (lines that swell and boil, handwriting, a figure that acts; `actor.ts` is the
  actor without the ink, for any medium), `gloss.tsx` (wet silk in the brand's colours, glossy balls, and a lens: flare, leak, split, whip, crash zoom),
  `print.tsx` (inks that overprint and miss each other, dots, rollers) and `craft3d.tsx` (card, paper, wood, felt, clay, cotton, foil and thread under
  one lamp and a macro lens, and any font cut out as solid letters).
- **A sound world for each:** five palettes (studio, hall, table, glow, tape), plucked strings, drum skin, paper, clay and bubbles, and `rub`, one thing
  drawn over another: a pen scratches as fast as you see it move. The sounds also play over a beat now. The launch film's own sound did not change
  (0.9999 the same).
- **`mgs guide style`:** nine questions that take any style apart into its causes, then the rules every medium shares.
- **Proved with five films**, all outside the repo, all passing the full check. Four use the kits: a stick figure gives its product legs; three inks
  make a diver and the press runs him into life; pink silk and words the size of the frame; a pop-up book where a paper rocket leaves on its wire.
  The fifth was made with no kit at all, only with the nine questions, in a medium nobody asked for: embroidery. A tangle of thread is pulled straight,
  and the name is sewn up and down from the line.
- **Guards against one house style** ([research/looks.md](research/looks.md#keeping-it-from-narrowing-again-2026-12-19)): nothing of the praised film is a default, its look is one of sixteen, its lessons
  are split into what holds for all films and what belongs to its look, finished renders are remembered, and a third film in a row in one look
  and medium is questioned. Tests hold all of it.
- **Faults found on the way, fixed:** three checks enforced one style's habits (see the same place); a finished film whose score follows the picture was
  reported as too quiet (-16 LUFS is what we aim for there); each piece of card carried its own copy of its material, which filled the graphics
  card until a render died.
- **Open:** looks that are drawn, printed or built need custom scenes, so the guided plan for small models doesn't offer them yet. The film the owner
  calls "OpenHiver" was not found; a link would help.

## 2026-12-19 — sound and picture as one

- **The owner's finding** on the Chumps Motion launch film: funky where it should be serious, and its sound "feels like it's just
  background music"; "the audio and video are one, and the audio should have some intent behind it".
- **Measured why** ([research/sound.md](research/sound.md), `tools/research/sound.py`): the 32 craft films' soundtracks against the
  cuts and motion already measured. Nine films have no steady beat; their sound is written to the picture. Ours had a beat of 0.73 (0 to
  1), a hit on 69% of cuts (theirs: a third), 82 deep notes a minute (theirs: 16), and no relation at all between sound and motion.
- **A second way to score a film:** `"music": { "score": "picture" }`. No track, no samples, no beat. Scenes hand the sound the very
  functions they draw with (`strike`, `air`, `glow`, `tone`, `notches`, `hit`, `gather`): a path's speed is moving air, a light opens a
  chord, an angle clicks as it turns. Instruments are physical models (a material is the spacing and damping of its ring), all in one
  room, tuned to a harmony that turns where the story does; everything, the room too, holds its breath before a big moment. Built-in
  shots are translated, so it works without scenes. Recommended in the looks whose films do it (night UI, hardware night, signal).
- **`mgs hear`:** the sound as a picture, under the film's own frames, with the mistakes numbers can find. Models can't hear; they can look.
- **3D:** `AreaLight` (a studio light whose shape slides over glass and metal) and `TrueTone` (a tone curve that keeps a dark interface's
  greys; the neutral one crushed them).
- **Faster:** headless Chrome drew on a laptop's integrated graphics; it now asks for the real one. What scenes say about their sounds is
  asked once and kept, which saves every command a browser start (about 20 s here).
- **First film made with it** (outside the repo): 48 s, one take, 334 sounds, each with a cause on screen. Loudness range 14 LU, no beat
  (0.00), two deep hits, and sound that follows motion at r = 0.40 (chance 0.16), closer than any of the 32 films.
  Numbers find mistakes; whether it is good is the owner's to say.
- **Open:** scoring takes about 30 s for a 48 s film; the follow measure favours films like this one, where little else moves.

## 2026-12-18 — fonts for a brand film, and two rules for scene writers

- **Fonts:** Fraunces now loads its full file (weight, optical size, and the soft and wonky axes), and Unbounded (OFL) joins
  the type list. Both came from a 40-second brand film made with custom scenes, outside the repo.
- **Learned from that film, now in [scenes.md](scenes.md):** marks that stand inside a word (a caret, a pair of eyes as its
  "oo") take `currentColor`, or the contrast check counts them as background; and text is measured in the page, because a
  canvas ignores variable axes (Fraunces at opsz 36 is about a tenth wider than a canvas measures, which pushed a line off
  its card). The film's reading-time and contrast errors were all real or explained by these two.

## 2026-12-17 — M5.5: a style library instead of one look

- **The owner's finding:** the Chumps Motion teasers (and the Tallyport films before them) copied one or two reference films
  shot for shot, while 32 were researched. Why, in [research/looks.md](research/looks.md): the bar was the median of 32 very
  different films enforced as a rule (it even failed three of them); the codex wrote one style's habits (neutral grounds,
  calm pace, a travelling motif) as laws and cited 15 of the 32 films, Apple for a third; the engine had one look (three
  fonts, three grounds, one statement layout, one cut, one camera); the guided plan demanded "the one thing that travels";
  and my own briefs to agents repeated the averaged rules.
- **The style library** (`packages/spec/src/looks.ts`, `mgs looks`): every one of the 32 films has a style card, and from
  them twelve looks (gallery, night UI, neon edge, gradient pop, colour block, serif manifesto, type essay, hardware night,
  warm material, signal, playful, burst) built from six dimensions that mix freely: world (nine), type (ten), pace (five),
  cut (six), camera (four), texture (six). Every option comes from at least two films. `"style": {"look": "...", "mix": {...}}`.
- **The engine draws each option:** seven new OFL fonts (Instrument Serif, Fraunces, Archivo with its width axis, Anton, Doto,
  Nunito, Space Grotesk); each world's grounds (warm oat, tinted navy, black void with a spotlight, colour blocks, a gradient
  field in the brand's own colours, neon light on black); type by look (case, weight, size, centred or left, serif
  emphasis, greyed tails, typewriter with a block cursor, swaps in place, glow); cuts that dip, blur, glitch and zoom
  through; cameras that push, drift, punch in or tilt; textures of grain, static, dots and ruler lines.
- **The bar is per look:** the director times shots to the look's pace (one take to burst) and the colour check allows the
  world's budget; gradients only in worlds that own them and only through the brand's hues; the slop palette stays an error
  everywhere. The codex is tagged by look (16 new entries from the films never cited); the guided plan chooses the look
  first, from all twelve in a shuffled order with the looks used lately named, and the through-line is one option of six.
- **Tested** ([bench/rounds/variety.md](../bench/rounds/variety.md)): the same Chumps Motion film drawn in all twelve looks
  (`D:\MotionSaaS\bench\looks-12`), and Qwen 4 35B planning the five bench briefs through the guided plan
  (`D:\MotionSaaS\bench\looks-qwen`): five briefs, five looks, most of them mixed, each with a reason naming the product
  and its audience, and through-lines and story shapes of different kinds. Fixed on the way: a number with a word after it
  overflowed; a shot list answered in prose stopped a plan (now a schema, and every stage asks once more); a valid but empty
  film (two shots, a code shot changing "x" to "x") passed (now a film must carry its shot list, last 15 s and end on an end card).

## 2026-12-17 — M5.5: the engine first, colour held to the bar, and the guided plan

- **The bar** is all 32 measured craft films (the owner, 2026-12-16). Round 0 measured against it with the same tool: our films
  almost never speed up out of a shot (2-6% of moves against 26%), hold still twice as long, use shots three times as long and
  flood the frame with colour (vivid colour over 93% of the most colourful frames against 6%; coloured grounds in 17-34% of
  frames against 5%). Both makers shared every gap, so the engine came first.
- **Cuts on motion:** at every cut the last shot's content leaves along a seam, speeding up, and the next arrives the same way;
  `cut` is now the default transition. **Holds stay alive:** held statements, metrics, code and flat end cards push in slowly
  (1.2% a second, never past their layout).
- **The director** (`mgs direct`): edits a plan's lengths as top editors would (tight flat shots, heroes held 4-7 s, no three
  equal lengths in a row, the end given room) and moves flooded brand grounds to paper or ink; each change cites the codex.
- **Colour, measured in the 32 films** ([research/colour.md](research/colour.md)) and enforced: grounds are flat (paper and ink
  made neutral, lightness the only variation), statements, devices and props default to paper, the brand colour is kept for
  the end card; `mgs check` refuses vivid colour flooding the film, gradients through several hues (in frames and in scene
  code) and slop palettes (the electric-violet-and-neon pair, coloured inks), unless brand.json says `"owned": true`.
- **The guided plan** (`mgs plan --guided`): a model is led through treatment, shot list, the film and a look at its own
  storyboard, each stage with only the codex entries it needs. Numbers a metric shows must come from the brief; text on a
  screen is not a fact for the film.
- **Showcase:** a Chumps Motion teaser made by Qwen through the guided plan (`D:\MotionSaaS\showcase\qwen`); a second by an
  Opus agent is in progress.

## 2026-12-16 — M5.5: the craft codex, bench round 0, and a faster way to look

- **The codex (T1):** 60 entries of what top editors, motion designers, 3D artists and colourists do, each as a decision
  (when, what, why, numbers, examples from the research films with times, the mistake to avoid, sources), in
  `packages/studio/craft/`. `mgs craft <decision>` hands a model only the entries for the decision in front of it. See
  [`craft/README.md`](craft/README.md).
- **Motion measured** in 32 short craft films, fetched again with the owner's OK and deleted after: a move lasts about half a
  second (0.23 to 1.33 s); 29% of moves peak early, 44% in the middle, 26% late; a shot holds one main motion; nine in ten
  still moments end within 1.5 s; neighbouring shots differ in length by about half again. See
  [`research/motion.md`](research/motion.md).
- **Bench round 0:** five briefs, each made by the local Qwen and by a Sonnet agent at medium reasoning (the owner dropped
  Antigravity for this). Where the brief has screens, both build similar films; without screens, Qwen falls back to plain
  statements and leaves check errors, while Sonnet writes custom 2D and 3D scenes. Findings:
  [`../bench/rounds/round-0.md`](../bench/rounds/round-0.md); films on `D:\MotionSaaS\bench\round-0\index.html`.
- **Seeing comes first:** no agent watched its own motion. `mgs check --quick` reads the plan without a browser (2 s instead
  of about a minute); `mgs storyboard --strip 5` shows frames across every shot, a row a shot, and `--shots` redraws only
  the ones changed. The guide says how long commands take and what to look for in a strip.
- **Fixes from round 0:** a working `prop` example; canvas sizes stated; `metric` can drop thousands separators; advice on
  code diffs; the card template shows a card's front.

## 2026-12-15 — M5 steps 2-5: the web app

- **`pnpm mgs web`** serves the app and the API on 127.0.0.1:5100: uploads, the project's files with byte ranges, and one
  preview per project. `mgs serve` stays on 5110 for programs.
- **The app** (`apps/web`, React built by esbuild when the server starts): projects, the brief, the brand from a website or a
  logo and colours with contrast notes, screens from a website or uploaded screenshots, the plan, the storyboard with editable
  words, reorder, remove, 2D or 3D, longer or shorter, check and repair, a live preview, render and platform exports with
  downloads, and the history.
- **Screenshots as screens:** the local vision model finds the regions, and the user corrects them by drawing. Agents do the
  same with `mgs screenshot <project> <image>` (or give the regions as JSON, and no model is asked).
- **Auth, billing and a hosted queue** are interfaces in `apps/server/src/rest.ts` (`AUTH`, `BILLING`, `HOSTED` with a
  `JobQueue`), all switched off until the owner approves. Jobs use the local SQLite queue.
- **`brand --from`** now replaces the starter brand, rather than keeping it.
- **Next:** step 6, the owner's test in the browser: from a brief to a downloaded video.

## 2026-12-15 — M4.5 part 2: 3D props made to order

- **19 templates** of everyday launch-video objects. `mgs props` lists them; `mgs prop <project> <name> --from <template>`
  copies one; `mgs make <project> <name> --about "..."` asks a model for one; `mgs look` shows a prop from eight sides.
- **In films:** the `prop` shot type, with turn, spin, rise, float or drop, and `<Prop>` in any 3D scene.
- **`mgs guide props`:** the way to work, rules, recipes, and a reference of every part and material generated from the schema.
- **Proof:** from one sentence and no template, the local Qwen made a cup and a plant in one round each (about 160 s), and
  headphones in two (290 s). The gallery is at D:\MotionSaaS\m46, for the owner.
- **Learned:** a model answer that wasn't streamed and took longer than five minutes hit Node's fetch header timeout, so model
  answers now stream.

## 2026-12-14 — M4.5: the asset library

- **`mgs library <words> [--kind]`** searches free assets on the internet, live: 3D models (glTF; Poly Haven also keeps the
  original Blender files), HDRIs, physical materials, icons, open fonts and GLSL shader code, from Poly Haven, ambientCG, the
  Khronos glTF samples, Iconify, Fontsource and webgl-noise. No account or key anywhere.
- **Only what may be sold:** CC0, MIT, Apache, BSD, ISC and OFL pass; CC-BY with a credit; the rest is refused, with why.
- **Fetched on use, never ahead:** `mgs use <project> <ref> --as <name>` fetches an asset, checks its licence and names it in
  `assets.json`; `assets.lock.json` records each file's address, checksum, licence and credit. Files go to the cache, so a
  render can be made again offline; `mgs assets` lists what a project owes in credits.
- **In scenes:** `<Model>` (any model fitted to a size), `<Hdri>`, `<Material>` in `mgs/3d`; `Icon`, any added font and
  `glsl()` in `mgs`. MCP and the HTTP API offer the three new commands like every other.
- **Proof:** [`examples/library-demo`](../examples/library-demo/brief.md): props from Poly Haven on an ambientCG wood desk in an
  HDRI studio, titles in Space Grotesk, a Lucide icon, and a noise field in GLSL. Only the two JSON files are in the repo.
- **Learned:** a CC0 camera model carried its maker's name, and a film must show no real brands, so the guide now says to look
  at a model before keeping it. Some models have no glTF; a source being down or missing an asset gives a clear error.
- **Checks:** 56 tests; a page load on a saturated machine took over 30 s once, so a page now gets two minutes to load.

## 2026-12-14 — M4.5 added: an asset library on the internet; M5 waits

- **The owner:** do M5 later; first connect as many assets as possible (three.js, WebGL, GLSL, Blender models of all sorts) so
  any AI model can use them, fetched from the internet rather than downloaded ahead. See the plan's "M4.5".

## 2026-12-14 — M5, step 1: projects, versions and a job queue

- **Projects** live in the mgs home folder's `projects/` (`mgs new "<name>"`, `mgs projects`). Commands take a project's name
  there, or any folder.
- **Every edit can be undone:** a command that changes a project first keeps its files (video, brand, brief, screens) as a
  version in `history/`. `mgs history` lists them, `mgs restore` brings one back (keeping what was there), and `mgs save`
  writes one file after checking it: how the web app's editor will save.
- **A job queue** in SQLite (built into Node): plans, renders and exports wait their turn, one at a time, and survive a
  restart. The HTTP API's jobs now go through it.

## 2026-12-14 — M4 passed; M5 starts

- **The owner on the agent-test films** (the fresh Claude agent's Recap, the local model's Recap and Tallyport): "Perfect."
  M4 is passed, and the owner said go for M5, the web app.

## 2026-12-13 — M4: any agent can drive it

- **One command layer:** every command is defined once in `packages/studio/src/api.ts`, with its input as a schema. The CLI,
  the MCP server and the HTTP API are made from that list, so they say and take the same things.
- **New commands:** `init` (a starter that renders as it is), `brand` (shows and checks the kit, or takes it from a page),
  `brief`, `plan`, `storyboard` (one real frame per shot), `preview` (a player page on 5101, with sound), `export` (YouTube,
  X, LinkedIn, Reels and TikTok, Product Hunt, App Store, web hero loop, each checked against the platform's limits), `guide`.
- **`mgs guide`:** what an agent needs with no other docs. The commands, the file reference and the craft, 3D and scene
  chapters are built from the code and `docs/scenes.md`, so they can't go stale.
- **`mgs plan`:** brief to video.json through any OpenAI-compatible model, the local Qwen by default. The answer is held to the
  video schema; what the checks find goes back to the model, and what needs no judgement (formats, a number's decimals) the
  planner repairs itself. On the Tallyport brief, Qwen planned a valid film in about four minutes.
- **MCP and HTTP:** `mgs mcp` (stdio; the guide is its instructions) and `mgs serve` (127.0.0.1:5110; long commands as jobs;
  auth and billing switched off).
- **The exit test ran** on a new brief, Recap (a meeting-notes app): a fresh Claude agent with only `mgs guide` made the whole
  film (brand, app screen, story, a custom scene, 3D where the rules say), and the local model planned Recap and Tallyport
  through `mgs plan`. The agent's notes fixed real gaps: capture now skips what a page's state hides, nested regions give a
  clear error, and the guide explains ui timing, zoom lists and the custom-scene toolkit. **The films wait for the owner.**
- **Checks:** 52 of 52 tests pass.
- **Found on the way:** emphasis ending mid-word ("is *slow*.") put a space before the full stop; the 3D end card misplaced
  its tile in a scaled player; a number like 3.5 with no decimals showed as "4" (now refused by the check).

## 2026-12-13 — The owner's verdict: mixed 2D and 3D is better; M4 starts

- **The mixed Tallyport beat the 2D original,** in the owner's words: "The mixed one is better." 3D in the right shots stays.
- **M3 is closed;** the owner said go for M4.

## 2026-12-13 — 2D and 3D, mixed shot by shot

- **The owner's verdict on the 3D proof:** almost perfect. They asked for 2D and 3D mixed freely in any film, the model making
  it deciding which shots need 3D.
- **3D is now a choice in the video file, not only in code:**
  - `device`: a captured screen on a 3D phone or laptop in a lit studio. `auto` picks the device from the screen's width; moves
    are `rise`, `orbit` and `open` (laptops). Type beside it in 16:9, above it in 9:16.
  - `end-card` with `"look": "3d"`: the same card, with its logo tile built in 3D and the SVG logo raised on it in its own
    colours (a picture logo is printed on the tile). It flies in, lands, turns to face us and catches a light.
  - Custom scenes stay free to use `mgs/3d`, which now also offers `Studio`, `Phone`, `Laptop` and `LogoTile`.
- **The rules a model follows** are in `docs/scenes.md` ("2D or 3D") and in the schema's own descriptions, which `mgs schema`
  prints: 3D for the product as an object and the logo, 2D for what's read or explained, a few big 3D moments per film. The
  checker warns when built-in 3D fills over half a film, and refuses what 3D can't do (a phone that "opens", a 3D card that
  gathers a screen).
- **Example:** [`examples/tallyport-mixed`](../examples/tallyport-mixed/brief.md), the owner's preferred Tallyport with a 3D
  laptop for the product's hero look and a 3D logo tile. 29 s; about 6 minutes to render per format.
- **Tests:** 46 of 46 pass. Test files now run four at a time, and the two-renders test may take 20 minutes: with other apps
  busy on this laptop it ran past the 10-minute limit, though it passes in about 3 minutes on its own.

## 2026-12-13 — M3 reopened: 3D

- **The owner reopened M3 for 3D:** our films looked basic next to what Blender artists make with 3D elements. Anything used must
  be sellable.
- **`mgs/3d`:** a 3D layer for custom scenes, built on three.js and React Three Fiber (MIT). It draws in step with the rest of
  the frame, so it's deterministic and cached like everything else. Studio light without files, glass and metal materials, depth
  of field, bloom, ambient occlusion, a neutral tone curve that keeps brand colours true, captured screens as 3D textures, and
  soft drop shadows. Each mesh's place on screen is mirrored for the checker and the motion blur. See `docs/scenes.md`.
- **Proof:** [`examples/even-3d`](../examples/even-3d/brief.md), 10 s in 16:9 and 9:16: the real app on a 3D phone in a violet
  studio, with the logo's quarters orbiting it in and out of focus; then the quarters fly in as bevelled 3D pieces and lock.
- **Cost:** 3D renders 3 to 5 times slower than 2D (3 min for this 10 s film in 16:9, 5 min in 9:16), and needs 4× rather than 8×
  antialiasing, or a laptop GPU runs out of memory with two browsers at once.
- **Licences:** every new package is MIT, Apache-2.0, ISC, BSD or Zlib. Blender (GPL) stays a tool, not part of the product.
- **Only films with 3D pay for it:** the 3D kit (1.5 MB) is a script of its own, loaded only when a film's scenes import it; the
  page every 2D film loads stays at 710 KB. With it in the page, a busy test run timed out loading pages.
- **Checks:** 45 of 45 tests pass, including one that a 3D frame is the same whenever it's drawn and that its movement is seen.

## 2026-12-13 — M3 stopped by the owner; paused before M4

- **Tallyport: the previous version is better.** The owner's verdict on the rebuild with custom scenes: the zipper effect is the
  only thing they liked; in everything else, the previous version (built-in shot types, [`examples/tallyport`](../examples/tallyport/),
  as rendered for M2) was better. So the Tallyport demo is the previous version. The rebuild stays in
  [`examples/tallyport-film`](../examples/tallyport-film/story.md) as a record, and its zipper is the part worth keeping.
- **The owner stopped M3 here.** All seven steps of the replanned M3 were built. They didn't comment on Lastgood or Even.
- **Paused.** M4 (agents) starts only when the owner says so.
- **Note:** the built-in product shot changed during M3 (no slow drift or click rings, a pointer twice as big), so rendering
  `examples/tallyport` today doesn't reproduce the M2 film exactly. That film is kept in the renders folder.

## 2026-12-13 — The owner's music pick: our own

- **The owner picked our own generated music** (with the new recorded drums). The two recorded tracks sounded like effects only,
  and that was a bug: the scenes' pauses silenced the track everywhere *except* inside the pauses. Fixed, with a test that has a
  pause in it. The page was rebuilt with the tracks audible, in case the owner wants to compare again.
- **Demos use our own music** from now on. A recorded CC0 track stays possible per video.

## 2026-12-13 — M3 under way: every format, and capture from a web address

- **Lastgood in 9:16:** every scene has a vertical layout; text keeps above y 1248, clear of the apps' buttons. Both formats pass
  the checker (warnings only) and render. The 16:9 version is unchanged.
- **`mgs capture <url> <project>`:** a public page becomes a screen with its buttons, cards and pictures as regions, plus a first
  brand kit (name, colours, logo). Saved in the project, so the video stays the same when the site changes. Only public http(s)
  addresses, for the page and everything it loads; nothing on the page is treated as an instruction.
- **Toolkit:** `cameraPath`, `onScreen`, `PageText`, `Flood`, `rounded`, `Svg`; captures record each text's font and colour.
- **`mgs fix <project>`:** the repair loop. It adds beats where copy can't be read in time (rounded so the next reveal stays on a
  downbeat), moves reveals onto the downbeat, and swaps a backdrop when contrast is too low. At most three rounds; the file before
  is kept as `video.before-fix.json`. Words and custom scenes are reported, never changed.
- **Shot types:** `code` (a diff: removed lines turn red and close, added lines open in green) and `"device": "phone"` on `ui`
  shots (a phone frame and a finger instead of a pointer). The built-in product shot lost its slow drift and click rings, and its
  pointer is twice as big.
- **The mobile-app demo:** [`examples/even`](../examples/even/story.md), a bill-splitting app, in 9:16 and 16:9 (25 s). One
  receipt travels: it prints, lands in the app, becomes a pie of four $21.60 slices, and the slices close into the logo. No errors
  from the checker in either format.
- **Tallyport, rebuilt:** [`examples/tallyport-film`](../examples/tallyport-film/story.md), in 16:9 and 9:16 (30 s). Closing
  the books is zipping them shut: the real list's cells turn into teeth and one click zips 214 pairs; the matched pairs stack into
  the logo's three bars. The first Tallyport project stays as the example of the built-in shot types. No problems from the
  checker in either format. **The owner preferred the previous version, except for the zipper** (see the entry above).
- **Temp folders fixed:** every render, still and check left its temp folder behind (215 in an afternoon, about half a GB).
  Two causes: the browser was killed when its graceful close took over 2 s, which it often does, orphaning helpers that held its
  profile; and Node 24's `rmSync` fails at once on a file Windows still holds, whatever its retry options say. Now a stuck close is ended at 5 s together with the
  browser's own helpers (found by parent and start time, so a reused process id can't point at a stranger), removal retries for
  up to 6 s, and each folder names its owner, so the next job sweeps any whose owner has gone. Cost: the full test suite, which
  overloads the machine, takes about 10 minutes instead of 4.
- **Checks:** 44 of 44 tests pass.

## 2026-12-13 — Music: two ways to better, with examples

- **The owner's verdict on the music:** okay, but not the best. They asked for both routes, with examples, and then M3.
- **Our own music** now uses real drum recordings (CC0, `packages/engine/assets/drums`) instead of drums made from noise.
- **Recorded tracks:** a video can use a CC0 track, fitted to its tempo, bars and plan. Two candidates from OpenGameArt: "Funky House"
  (128 BPM, A minor) and "Rhythm Garden" (116 BPM, D minor). Tempo, downbeat and key were measured, and checked against the kicks.
- **Fixed:** FFmpeg's tempo stretch moved sound 18 ms early (now measured and corrected); with dense music the limiter left the mix
  under -14 LUFS (now measured again after limiting).
- **Openverse** showed a bot check after too many searches; I stopped instead of getting around it, and used OpenGameArt's pages.
- **To compare:** `D:\MotionSaaS\m2b\music\index.html`, the Lastgood film with each of the three soundtracks.
- **Checks:** 38 of 38 tests pass.

## 2026-12-13 — M2 passed: the owner picked our film

- **The owner watched both Lastgood films and picked ours over the HyperFrames one.** The page named the makers, since both films
  had been described during the work. **What decided it, in the owner's words:** the motion and effects were better, and so
  were the elements made for the video.
- **What made the difference** in the work: the toolkit and checks taken from HyperFrames (below), shots drawn by code, and the
  engine's own sound, motion blur and frame cache.
- **The music:** "okayish, but not the best". It's the weakest part now. Only the 16:9 version of the film was made and checked.
- **Next:** M3, once the owner says go.

## 2026-12-13 — M2: learning from HyperFrames

- **The owner's call:** HyperFrames' result is still better; take as much from them as the licence allows, and beat it. This
  replaces the second blind round: both films were described while they were being made, so the pick can't be blind any more.
- **Why theirs was better** (how the films are built, not a score): the product works on screen, close up, for a quarter of the
  film; every object turns into the next; titles arrive and stand still; the pointer is large; sounds are recordings. Ours had
  creeping titles, a small product, a small pointer that faded in, and computer tones.
- **Taken from HyperFrames** (Apache-2.0, credited in [`legal/licences.md`](legal/licences.md)):
  - measured moves, rewritten as pure functions of time: springs, matched cuts, five title entrances, the large pointer
    (`packages/motion/src/moves.ts`). Their GSAP code isn't used.
  - their review rules as automatic checks: creeping titles, standstills, an empty first frame. `mgs sheet --cuts` shows every cut.
  - their craft rules, in [`scenes.md`](scenes.md).
  - eight of their sound files, in the film only. Their licence (Pixabay) doesn't allow sharing the files, so they aren't in git.
- **New:** a project can bring recordings, with a source and licence for each.
- **The film** ([`examples/lastgood`](../examples/lastgood/story.md)) is rebuilt: 33.5 s. Two ideas come from the rival film for the
  same brief: the clock that ticks over at the start, and the two durations drawn to scale.
- **Nobody has listened to either film yet.** The sound is only measured.
- **Files:** `D:\MotionSaaS\m2b` (`ours`, `hf`, and `compare`, a page with both).

## 2026-12-13 — M2 rework: custom shots

- **The owner said: rework, one more blind round.** If we lose again, we stop building our own engine, and either build on
  HyperFrames or end the project.
- **New: custom shots.** A shot can be drawn by code in the project folder ([`scenes.md`](scenes.md)). Around it, everything
  stays automatic: sound on the cues, music, motion blur, the frame cache and the checks.
  - Scene code runs only in the browser page, never in Node, and can import only the toolkit and its own project. That isn't a
    full sandbox yet; running strangers' code on a server still needs one.
  - Each scene has its own hash, so an edit redraws only its own seconds.
  - The checker measures scenes as a viewer sees them: text that is covered, masked or moving doesn't count, and a scene that
    remembers anything between frames is an error.
- **Also new:** `mgs sheet` (a whole film in one picture), a transition per shot, silences and a planned home chord in the music,
  two sounds (`alert`, `drop`).
- **Fixed:** peaks could pass the -1 dB limit once the sound was encoded. The mixer now measures the encoded sound.
- **Second round:** a new made-up product and brief; the rival got the same instructions, HyperFrames version and materials as in
  round one.
- **Checks:** type check clean, 31 of 31 tests pass.

## 2026-12-13 — M2 result: we lost. M3 is on hold

- **The owner watched both films without labels and picked film A, the HyperFrames one.** The reason isn't recorded yet. By
  plan §2 we stop and rethink before building more; go or stop is still the owner's call.
- **What the winner does that our spec can't express** (facts about how the films were built, not a score):
  - one number carries the story: $107,377.50 opens the film and comes back as $0.00;
  - one shape carries the visuals: a bar is a payment, then an hour, then part of the logo;
  - drawings made for this product: 214 payments with 82 slipping out of line, and a spreadsheet full of #N/A;
  - each match takes its own amount off the difference, on the beat.
- **How it was made:** a separate Claude agent wrote a one-page film plan, then about 340 lines of HTML and animation code. It
  took about two hours, with many rounds of looking at frames. Ours is 20 lines of JSON using six shot types.
- **Not a clean test of the idea alone:** some of the gap is the script, which our tool could have told better. Both
  soundtracks start from our generated music, so the result says little about the music.
- **The rival's trouble, by its own report:** HyperFrames' motion blur looked uneven on camera moves, so it blended frames in
  FFmpeg, and one segment silently failed to re-render.
- **Checks:** type check clean, 24 of 24 tests pass.

## 2026-12-12 — Phase 4, milestone M2: the quality gate (films made)

- **The owner is the only judge.** No AI scores or votes (plan §7).
- **Our film:** [`examples/tallyport`](../examples/tallyport/video.json), now 29 s, from [`brief.md`](../examples/tallyport/brief.md).
  New in the tool: product pieces streaming past the hook, changes that ripple out from a click with a rising note each,
  region groups, zooms that frame several regions, and an ending where the product's pieces become the logo.
- **The rival:** a separate agent makes the same brief with HyperFrames 0.10.38 and its own skills. It gets the same product
  page, fonts and logo, and our music without the effects. It hasn't seen our film.
- **The comparison:** an unlabelled page with both films in random order, at the same loudness and encoding. It names the
  makers only after the choice.
- **Known weakness:** in 9:16 the two zoomed cards have small labels (19 px); the checker says so.

## 2026-12-12 — Phase 4, milestone M1: engine slice

One JSON file becomes a finished video with sound: [`examples/tallyport`](../examples/tallyport/video.json), 22 s, from the
same file in 16:9, 9:16, 1:1 and 4:5.

| M1 exit test | Result |
|---|---|
| One JSON file renders about 20 s in 16:9 and 9:16 | yes, with no findings from the checker |
| A screen recording plays frame-exact | yes, at 30 fps, 60 fps and variable frame rate (barcode test). The Remotion fallback isn't needed |
| Two software renders match at ≥ 60 dB | yes, 71 dB on the worst frame, compared losslessly |

- **Speed misses the target.** Final quality takes 47–57 s per format for 22 s of video; the plan wants ≤ 30 s for 30 s.
  Draft quality (no motion blur) takes 21–25 s. Nearly all the time is Chrome handing over screenshots, and motion blur needs
  up to 32 of them per frame.
- **Not judged yet:** the music. Its balance and loudness are measured, but nobody has listened to it. That's the owner's.
- **Bugs worth remembering:** Chrome waits for a 60 Hz display unless told not to (`--disable-gpu-vsync`,
  `--disable-frame-rate-limit`). Puppeteer's `close()` can run `taskkill /T` on Windows; renders started from Git Bash died
  without a message about 1 time in 25, so we now close Chrome ourselves. Digits must be sampled once per frame, or motion
  blur smears them.
- **Next:** M2, the quality gate.

## 2026-12-12 — Phase 3: design done

- **Plan:** [`plan.md`](plan.md). Own render engine, closed JSON scene spec timed in beats, sound generated from the
  timeline, checks with automatic repair, quality gate at M2 before the web app. Owner report:
  [`reports/phase-3-design.md`](reports/phase-3-design.md). Licences: [`legal/licences.md`](legal/licences.md).
- **Renderer test** ([`bench/engine-test`](../bench/engine-test/README.md)): one scene in three engines, visually identical.
  30 s video with GPU: ours 22 s, Remotion 29 s, HyperFrames 45 s. Without GPU: 74, 76 and 62 s.
- **Research re-checked on Opus** (`tools/research/recheck.py`): v0's fitted weights don't hold for software launches, so the
  rubric is now v0.1 with equal weights; bar still 3.6. `hype-corpus.md` has the software-only table.
- **Market corrected:** HyperFrames Studio now covers most of the wedge (URL to launch video, brand kits, free or $25/month).
- **Pushed** on the owner's word (2026-12-12). The repo stays public for now so friends can contribute.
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
