# Getting started

From nothing to a finished video. All commands run from the repository's folder.

## 1. Install

You need [Node.js](https://nodejs.org) 24 or newer, [pnpm](https://pnpm.io) and [FFmpeg](https://ffmpeg.org) on your PATH.

```bash
pnpm install
```

The first command that draws something downloads a headless Chrome. A graphics card makes drawing much faster; without one, add `--software`.

Videos, caches and temporary files go to `~/.mgs`, or to the folder in the `MGS_HOME` environment variable.

## 2. Make a project

```bash
pnpm mgs new my-first-film
```

This writes four files into your projects folder (`~/.mgs/projects/my-first-film`):

| File | What it holds |
|---|---|
| `brief.md` | what the product is, who it is for, and the facts the video may use |
| `brand.json` | name, colours and fonts |
| `logo.svg` | a placeholder logo, to replace |
| `video.json` | the shots: a short starter that renders as it is |

Commands take a project's name, or the path to its folder.

## 3. Tell it about your product

```bash
pnpm mgs brief my-first-film --text "Acme turns a spreadsheet into a dashboard. For small teams."
```

Use only facts that are true: the video should invent nothing. Then edit `brand.json` and the logo (an SVG is best), or take them from a public page with `pnpm mgs brand my-first-film --from https://example.com`.

To show the product itself, turn a public page or a screenshot into a screen the video can zoom into:

```bash
pnpm mgs capture https://example.com my-first-film
```

```bash
pnpm mgs screenshot my-first-film shot.png
```

`pnpm mgs inspect my-first-film` lists the shots, screens and region names a shot can use.

## 4. Write the video

`video.json` lists shots; each has a type and a length in beats of the music. `pnpm mgs guide spec` shows every type with an example, and `pnpm mgs schema video` prints the JSON Schema.

Choose a look for the film (`pnpm mgs looks` lists them) and set it:

```json
"style": { "look": "playful" }
```

Or let a model write it from the brief: `pnpm mgs plan my-first-film` (see [Models](#models)).

## 5. Check and look

```bash
pnpm mgs check my-first-film --quick
```

The quick check takes seconds and needs no browser. Before rendering, run the full check, which draws frames and looks at contrast, safe areas and clutter:

```bash
pnpm mgs check my-first-film
```

`pnpm mgs fix my-first-film` repairs what it safely can. To look at the video without rendering it:

```bash
pnpm mgs sheet my-first-film -o sheet.jpg
```

That is many moments in one picture. `pnpm mgs storyboard my-first-film` gives one frame per shot, and `pnpm mgs preview my-first-film` plays it live with sound.

## 6. Listen

```bash
pnpm mgs hear my-first-film -o sound.png
```

draws the sound under the film's own frames and says what is loud, what is quiet and what looks wrong. `pnpm mgs soundtrack my-first-film -o mix.wav` writes the audio on its own. See [shaping the sound](scenes.md#how-each-one-sounds).

## 7. Render and export

```bash
pnpm mgs render my-first-film
```

It checks first, and prints the path of each MP4. `--force` renders despite errors; `--draft` is faster and rougher.

For a place it will be posted:

```bash
pnpm mgs export my-first-film --preset youtube
```

| Preset | Result |
|---|---|
| `youtube` | 1080p, 16:9 |
| `x` | 16:9, up to 2 min 20 s |
| `linkedin` | 16:9, up to 10 min |
| `reels` | 9:16 for Instagram Reels, TikTok and YouTube Shorts |
| `product-hunt` | 16:9, with a 1270×760 gallery picture |
| `app-store` | 886×1920 app preview, 15 to 30 s |
| `hero-loop` | silent looping MP4 and WebM for a landing page |

## With an AI agent

Open the repository in your coding assistant and ask, for example:

> Run `pnpm mgs guide`, then make a 25-second launch video for our app. The facts are in brief.md.

Every command takes `--json`, and commands that change files take `--dry-run`. MCP and HTTP servers are described in the [README](../README.md#with-an-ai-agent).

## Models

`plan`, `outline`, `write`, `make`, `screenshot` (finding regions), `solo` and `geometry` can use a model. By default that is a local one at `http://127.0.0.1:8081/v1`. Set `MGS_MODEL_URL` for any OpenAI-compatible endpoint, and `MGS_MODEL_KEY` for its key.

## If something goes wrong

| What you see | What to do |
|---|---|
| `ffmpeg` not found | Put FFmpeg on your PATH and open a new terminal. |
| Drawing is very slow, or fails | Try `--software`. |
| A port is in use | `pnpm mgs web --port 5102`. Ports stay in 5100 to 5199. |
| The check reports errors | Each says how to fix it; `pnpm mgs fix` does the safe ones. |
| The disk fills up | Delete `cache` in your `~/.mgs` folder; videos are drawn again when needed. |
| `Unknown command` or an odd option | `pnpm mgs --help`, or `pnpm mgs <command> --help`. |
