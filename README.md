# motion_saas (working name)

An AI-native motion-graphics studio for product launch videos: SaaS and app launches, feature
announcements, changelog videos, Product Hunt / X / LinkedIn launch posts, landing-page hero loops and
App Store previews. It is an offshoot of Chumps Lab Studio.

Two front doors:
1. **CLI, MCP server and REST API**: any AI agent can drive it end to end (brief → brand kit → script →
   storyboard → render → check → export).
2. **Subscription web app**: for founders and marketers who aren't editors.

> **Status:** one JSON file becomes a finished launch video with sound, in 2D and 3D; any agent can drive it (M4), and the web
> app is built up to its exit test, which waits for the owner (M5, 2026-12-15). See [`docs/plan.md`](docs/plan.md) and [`docs/progress.md`](docs/progress.md).

## Latest showcase

[Watch the December 2026 launch films and style studies](docs/showcase.md), with editable source projects and an index of earlier experiments.

## Original product ads from a brief

[Use one model to direct, code, review and render an unfamiliar product](docs/solo.md). Independent mode starts in a fresh project and records the replies and visual reviews for inspection.

```sh
pnpm mgs solo films/first --seconds 12 --about "Make a 12-second commercial for a fictional instant camera. Show its moving parts in action."
pnpm mgs solo-verify films/first
```

## Product films

[How the fan, washer, perfume and pen were drawn](docs/product-films.md) includes the original contact sheets, shot timings and a local Qwen example. Run `pnpm mgs products` for the catalogue. Use an empty folder for a new project.

```sh
pnpm mgs product films/vela --kind fan --name VELA --line "THE DESK FAN" --finish ocean --intensity 1.1
pnpm mgs sheet films/vela -o vela.jpg
pnpm mgs check films/vela
```

For a different product, `pnpm mgs product films/radio --image radio.png --name ARCO --line "Pocket radio"` makes a landscape and portrait studio reveal from a transparent PNG.

## Try it

You need [Node.js 24 or newer](https://nodejs.org), [pnpm](https://pnpm.io) and [FFmpeg](https://ffmpeg.org) on your PATH.
The first run downloads a headless Chrome (about 120 MB). So far it has only been tested on Windows 11.

```bash
pnpm install
pnpm mgs check examples/tallyport      # finds problems before rendering
pnpm mgs render examples/tallyport     # 16:9 and 9:16 videos; prints where they are
pnpm mgs soundtrack examples/six-ways -o mix.wav  # audition the master without rendering frames
pnpm mgs still examples/tallyport --at 5 -o frame.jpg
pnpm mgs sheet examples/tallyport -o sheet.jpg   # the whole video in one picture
pnpm mgs --help
```

Add `--software` on a computer without a graphics card. Videos, caches and temp files go to `~/.mgs`, or to the folder in
`MGS_HOME`.

**How a video is described:** [`examples/tallyport/video.json`](examples/tallyport/video.json) says what each shot shows and
for how many beats of the music. There are no pixel positions, colours or timings in it: those come from the brand file and
the shot types. Tallyport is a fictional product.

**When the built-in shots can't show an idea,** a shot can be drawn by code in the project folder:
[`docs/scenes.md`](docs/scenes.md) is the guide.

**Sound design** follows the material in each shot. [Shape the sound of a new style](docs/scenes.md#how-each-one-sounds)
or listen to the same project with `soundtrack --original`. [Research and listening notes](docs/research/sound-design.md)
explain the choices and how to check a mix.

**Physical product ads** can use [automatic sound](docs/scenes.md#recorded-sounds). Set `music.score` to `auto`
and describe the action at the instant it happens, e.g. `foley(0.4, 'small dial clicks into a notch')`.
The engine selects field recordings and follows changes in speed, emphasis and distance. Missing sounds
trigger a public-domain archive search. Set `music.discovery` to `online` for additional CC0 searches
on Commons or `offline` to prevent network requests for sound discovery. Use `foley` as the
score for exact recording IDs. [How it works and how to add a collection](docs/research/automatic-foley.md).

![Frames from the example video](docs/assets/m1-tallyport.jpg)

## The web app

`pnpm mgs web`, then open http://127.0.0.1:5100: from a brief to a downloaded video in the browser, with the brand, the
product's screens (from a website or uploaded screenshots), the plan, an editable storyboard, a live preview, renders and
platform exports, and every version of the project kept.

## For AI agents

`pnpm mgs guide` is everything an agent needs, with topics for the files, 3D, custom scenes, craft and the checks. Every
command takes `--json`, and edits take `--dry-run`. The same commands are offered two more ways:

- **MCP** (Claude, ChatGPT, Cursor, Codex and others): add a server that runs `node <this folder>/apps/cli/src/main.ts mcp`.
  The guide comes as the server's instructions, and every command is a tool.
- **HTTP:** `pnpm mgs serve` answers on `http://127.0.0.1:5110/v1` (GET it for the commands; `POST /v1/<command>` with a JSON
  body runs one; renders become jobs at `/v1/jobs/<id>`).

The product's screens come from a public page (`pnpm mgs capture <url> <project>`) or from a screenshot
(`pnpm mgs screenshot <project> <image>`: a local model that can see finds the parts worth showing, or you give them as JSON).

`pnpm mgs library "office chair"` searches free models, HDRIs, materials, icons, fonts and shader code on the internet;
`pnpm mgs use <project> <ref> --as <name>` adds one, fetched when first used and checked for a licence that allows selling.

When nothing in the library fits, make a 3D prop: `pnpm mgs props` lists templates (trophy, gift, lock, rocket, chart...),
`pnpm mgs prop <project> <name> --from <template>` starts one, `pnpm mgs make <project> <name> --about "a coffee cup"` asks a
model for one, and `pnpm mgs look <project> <name>` shows it from eight sides. `pnpm mgs guide props` is how to make them well.

`pnpm mgs plan <project>` writes `video.json` from `brief.md` with a model: by default a local one at
`http://127.0.0.1:8081/v1`, or any OpenAI-compatible endpoint in `MGS_MODEL_URL` (a key, if it needs one, in `MGS_MODEL_KEY`).

For a film in a style of its own (drawn, printed, sewn, built on a table, wet gloss, steel, or one nobody has named), put it into words in `direction.md`, shot by
shot. `pnpm mgs outline <project>` has the model make the shot list from it, and `pnpm mgs write <project> <shot>` has it write that shot's scene: it gets the exact
tools of the medium, its mistakes in plain words, and its own frames to look at. `pnpm mgs guide style` explains the styles and how to direct one.

## Contributing

Run `pnpm check` before a pull request: it type-checks and runs every test (about five minutes, because it renders real
video). The design and its reasons are in [`docs/plan.md`](docs/plan.md). There is no licence file yet, so please ask before
reusing the code elsewhere.

## Where things live

| What | Where |
|---|---|
| The brief (scope and ground rules; authoritative) | [`KICKOFF.md`](KICKOFF.md) |
| **The plan**: engine, scene spec, quality bar, milestones | [`docs/plan.md`](docs/plan.md) |
| How to write custom shots | [`docs/scenes.md`](docs/scenes.md) |
| What may ship: licences | [`docs/legal/licences.md`](docs/legal/licences.md) |
| Renderer test: one scene in three engines | [`bench/engine-test/`](bench/engine-test/) |
| The engine: spec, motion, rendering and sound, project commands | [`packages/`](packages/) |
| The command line | [`apps/cli/`](apps/cli/) |
| Example projects | [`examples/tallyport/`](examples/tallyport/) (shot types), [`examples/tallyport-film/`](examples/tallyport-film/story.md) (a rebuild; the owner prefers the original, apart from its zipper), [`examples/lastgood/`](examples/lastgood/story.md) and [`examples/even/`](examples/even/story.md) (custom scenes, 16:9 and 9:16) |
| Progress log | [`docs/progress.md`](docs/progress.md) |
| Phase reports for the owner | [`docs/reports/`](docs/reports/) |
| Research: Phase 1 hype corpus, Phase 2 craft + market | [`docs/research/`](docs/research/) |
| Research tooling (video analysis, metrics pulls) | [`tools/research/`](tools/research/) |
| Anything borrowed from Chumps Lab Studio, with its origin | [`docs/provenance.md`](docs/provenance.md) |
| Heavy files: research videos, frames, renders, caches, venvs | `D:\MotionSaaS\{research,renders,cache,tmp}` (never in git) |

## Ground rules (short form; KICKOFF.md wins on any conflict)

- No spending, accounts, API keys, public publishing or deploys, or emails without the owner's explicit OK.
- Research footage stays research: never redistributed, and never used in the product, templates or demos.
- `C:\Users\<you>\Desktop\vid_editor_claude` is read-only: copy ideas from it, never write to it.
- Dev servers use ports 5100–5199. Never touch 8080, 4173–4176 or 4190. Never read or print `.env` files.
- Renders and tests run with TEMP/TMP pointed at `D:\MotionSaaS\tmp` and clean up after themselves.
