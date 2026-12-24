# Architecture

## From a file to a film

```mermaid
flowchart TD
    subgraph project["a project folder"]
        V["video.json<br>shots and beats"]
        B["brand.json, logo"]
        S["screens, scenes, sounds"]
    end
    V --> C["compile()"]
    B --> C
    S --> C
    C --> T["timeline: exact times, camera moves, sound cues"]
    T --> K["check"]
    T --> P["stage: one page in headless Chrome"]
    T --> A["sound: music, effects, score, recordings"]
    P --> H["one-second chunks"]
    H --> M["FFmpeg: MP4"]
    A --> M
```

`compile()` turns the files into one **timeline**: every time exact and snapped to a frame. The renderer, the sound mixer and the checker all read that same object.

## The parts

| Where | What it holds |
|---|---|
| [`packages/spec`](../packages/spec) | the schema of `video.json` and `brand.json`, the looks, and `compile()` |
| [`packages/motion`](../packages/motion) | what draws a frame: the shot types, each look's kit, and the `mgs` toolkit that custom scenes import |
| [`packages/engine`](../packages/engine) | the stage, the renderer, motion blur, the cache, and all sound |
| [`packages/studio`](../packages/studio) | every command (one list behind the CLI, MCP, HTTP and web), the checks, the guide, projects and their versions |
| [`apps/cli`](../apps/cli) | the `mgs` command line |
| [`apps/server`](../apps/server) | the MCP, HTTP and web servers |
| [`apps/web`](../apps/web) | the web app's pages |

## Drawing

- **A frame is a function of time.** The same time always gives the same picture, so any moment can be drawn alone. Custom scenes cannot use randomness, the clock, timers or the network.
- **Video is drawn in chunks of one second**, each on a freshly loaded page and encoded to its own file. The result does not depend on how many browsers drew it, and after an edit only the chunks it touches are drawn again.
- **Motion blur** comes from averaging sub-frames where things move.

## Sound

`music.score` in `video.json` says how a film is scored:

| `score` | What you hear |
|---|---|
| `beat` (default) | music made for the video's tempo and shots, with effects on the cues |
| `picture` | no loop: what moves, shines and touches on screen makes the sound, tuned to a harmony that turns with the story |
| `foley` | exact recordings at the moments the scene names |
| `auto` | recordings chosen from a description of each action, following its speed and distance |

The mix is measured and limited: about -14 LUFS over a beat or a track, -16 written to picture, -20 for recordings.

## Checking

Some rules read the timeline: reading time, timing, structure. Others look at real frames: contrast, safe areas, clutter and how a frame spends colour. Every finding says how to fix it.

## Versions

Each change made through a command keeps what was there before, in the project's `history` folder. `mgs history` lists them and `mgs restore` brings one back.

## Changing the engine

A command is one entry in [`packages/studio/src/api.ts`](../packages/studio/src/api.ts): the CLI, MCP, HTTP and web app all get it, and `node tools/docs/commands.mjs` puts it in [commands.md](commands.md). Read [CONTRIBUTING.md](../CONTRIBUTING.md) first.
