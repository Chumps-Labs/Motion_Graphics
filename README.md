<p align="center"><img src="docs/assets/readme/banner.png" alt="Chumps Motion" width="640"></p>

<p align="center"><b>Launch videos and motion graphics from a text file.</b><br>
You, or an AI agent, write what each shot shows. Chumps Motion draws it, scores it, checks it and renders it.</p>

## Made with it

<table>
<tr>
<td width="33%"><a href="docs/assets/showcase/six-ways.mp4"><img src="docs/assets/showcase/six-ways.jpg" alt="Launch It"></a><br><sub><b>Launch It</b> · six media in one film</sub></td>
<td width="33%"><a href="docs/assets/showcase/give-it-legs.mp4"><img src="docs/assets/showcase/give-it-legs.jpg" alt="Give It Legs"></a><br><sub><b>Give It Legs</b> · hand-drawn ink</sub></td>
<td width="33%"><a href="docs/assets/showcase/pull-one-thread.mp4"><img src="docs/assets/showcase/pull-one-thread.jpg" alt="Pull One Thread"></a><br><sub><b>Pull One Thread</b> · embroidery</sub></td>
</tr>
<tr>
<td><a href="docs/assets/showcase/twelve-a-second.mp4"><img src="docs/assets/showcase/twelve-a-second.jpg" alt="Twelve a Second"></a><br><sub><b>Twelve a Second</b> · printed animation</sub></td>
<td><a href="docs/assets/showcase/once-upon-a-launch.mp4"><img src="docs/assets/showcase/once-upon-a-launch.jpg" alt="Once Upon a Launch"></a><br><sub><b>Once Upon a Launch</b> · handmade materials</sub></td>
<td><a href="docs/assets/showcase/this-one-does-not-whisper.mp4"><img src="docs/assets/showcase/this-one-does-not-whisper.jpg" alt="This One Does Not Whisper"></a><br><sub><b>This One Does Not Whisper</b> · liquid gloss</sub></td>
</tr>
</table>

Click a picture to watch it. These are original renders made with this repository, and their editable source is in [`examples/`](examples/). More in [the showcase](docs/showcase.md).

## What it does

- **One file describes a video.** `video.json` lists the shots and how many beats each lasts. Colours and fonts come from the brand file. There are no pixel positions and no timeline to drag.
- **Every format from the same file:** 16:9, 9:16, 1:1 and 4:5, with music and sound effects.
- **It checks like an editor:** words gone before they can be read, low contrast, text outside the safe area, sound mistakes. Each problem says how to fix it.
- **Not one house style.** 17 looks built from 8 kinds of medium, mix your own, or write a shot in code.
- **A style of its own, drafted by a model:** describe the film shot by shot in `direction.md`, and `mgs outline` and `mgs write` draft the shot list and each scene.
- **Free assets and 3D props,** licence-checked: `mgs library` finds them, `mgs use` adds one, `mgs make` models a prop from a description.
- **Any agent can drive it:** a command line, an MCP server and an HTTP API, with a built-in guide the agent reads first. There is also a web app.

## Quick start

You need [Node.js](https://nodejs.org) 24 or newer, [pnpm](https://pnpm.io) and [FFmpeg](https://ffmpeg.org) on your PATH. The first run downloads a headless Chrome. So far it has only been tested on Windows 11.

```bash
git clone https://github.com/ParthVarekar/Motion_Graphics.git
cd Motion_Graphics
pnpm install
pnpm mgs new my-first-film
pnpm mgs check my-first-film
pnpm mgs render my-first-film
```

`new` makes a starter project that renders as it is, and `render` prints where the MP4s went. **Next: [Getting started](docs/getting-started.md)** takes it from there.

## A video, described

```json
{
  "spec": 1,
  "title": "Acme launch",
  "formats": ["16:9", "9:16"],
  "music": { "bpm": 120, "mood": "bright" },
  "style": { "look": "playful" },
  "shots": [
    { "id": "hook", "type": "statement", "beats": 8, "lines": ["The old way", "is *slow*."] },
    { "id": "end", "type": "end-card", "beats": 8, "cta": "Try it at acme.example" }
  ]
}
```

Built-in shot types: `statement`, `ui`, `ui-layers`, `metric`, `clip`, `code`, `device`, `prop` and `end-card`. When none of them can show the idea, a shot is [`custom`](docs/scenes.md): a few lines of code that draw it.

## How it works

```mermaid
flowchart LR
    V["video.json"] --> T["timeline<br>(exact times)"]
    B["brand.json + logo"] --> T
    T --> C["check"]
    T --> P["headless Chrome<br>draws frames"]
    T --> A["music and sound"]
    P --> M["MP4"]
    A --> M
```

The timeline is the one plan the checker, the renderer and the sound all read. Details: [docs/architecture.md](docs/architecture.md).

## With an AI agent

Tell your agent to run `pnpm mgs guide` and then make the video you describe. Or add it as an MCP server, so every command is a tool:

```json
{
  "mcpServers": {
    "chumps-motion": { "command": "node", "args": ["/path/to/Motion_Graphics/apps/cli/src/main.ts", "mcp"] }
  }
}
```

- **HTTP:** `pnpm mgs serve` answers on `http://127.0.0.1:5110/v1`.
- **Web app:** `pnpm mgs web`, then open `http://127.0.0.1:5100`.
- **Commands that use a model** (`plan`, `outline`, `write`, `make` and others) use a local one at `http://127.0.0.1:8081/v1`, or any OpenAI-compatible endpoint in `MGS_MODEL_URL`, with its key in `MGS_MODEL_KEY`.

## Documentation

| | |
|---|---|
| [Getting started](docs/getting-started.md) | install, your first video, exporting it |
| [Commands](docs/commands.md) | every command and option |
| [Custom scenes](docs/scenes.md) | draw your own shots, and [shape their sound](docs/scenes.md#how-each-one-sounds) |
| [Architecture](docs/architecture.md) | how the engine is put together |
| [All documentation](docs/README.md) | product films, mechanical ads, licences, research and the design record |

## Status

The engine, the command line, the MCP and HTTP servers, the checks and the sound work. The web app is built but has not been through its user test. Some parts are experiments, marked as such in their guides. The package is still named `motion_saas`.

## Contributing and licence

See [CONTRIBUTING.md](CONTRIBUTING.md). There is no licence file yet, so please ask before reusing the code elsewhere. What the engine is built from, and what may ship in a video: [docs/legal/licences.md](docs/legal/licences.md).

Chumps Motion is a sibling of Chumps Lab Studio, a video editor for screen-recorded tutorials.
