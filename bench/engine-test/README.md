# Renderer test: one scene, three engines

Phase 3 evidence for the engine choice in [`docs/plan.md`](../../docs/plan.md) §3. Run 2026-12-12 on the owner's laptop
(Core 7 240H, 10 cores / 16 threads, 24 GB RAM, RTX 5050 8 GB, Windows 11, local LLM stopped).

**The method.** [`scene/Scene.tsx`](scene/Scene.tsx) is one React function of time: kinetic type, a WebGL background, a
live DOM dashboard in CSS 3D, a cursor click and UI zoom, exploded layers with backdrop blur, and a logo ending. Three
hosts draw it without changes, so any difference comes from the engine:

| Host | Version | How it drives the scene |
|---|---|---|
| Remotion | 4.0.549 | `<Scene t={frame / fps}/>` |
| HyperFrames | 0.10.38 | a timeline object on `window.__timelines` (no GSAP) |
| Our own loop | [`hosts/own/render.mjs`](hosts/own/render.mjs), about 100 lines | `window.__seek(t)`, headless Chrome screenshots, FFmpeg |

1920×1080, 30 fps, x264 CRF 16. Product, copy, colours and music are ours; "Tallyport" is fictional.

![The same six frames from each engine](../../docs/assets/engine-test.jpg)

## Speed

Wall-clock seconds, including start-up and (for Remotion) bundling.

| | 10 s video, GPU (median of 3) | 30 s video, GPU (median of 2–3) | 30 s video, no GPU (1 run) | Peak memory, 30 s GPU |
|---|---|---|---|---|
| **Our loop** (6 workers, fixed chunks) | **7.8** (8.8 with chunks) | **21.9** | 73.6 | 5.1 GB |
| Remotion (concurrency 8) | 13.0 | 29.2 | 76.5 | 4.8 GB |
| HyperFrames (auto, 6 workers) | 22.1 | 44.7 | **62.1** | 4.8 GB |

- With a GPU our loop is 1.3× faster than Remotion and 2× faster than HyperFrames. Without one, all three are close and
  HyperFrames leads.
- More workers stop helping after 3 (ours) or 4 (Remotion) on this machine.
- The first two rounds of repeats are excluded: other work was running on the machine then. All runs are in
  [`results.jsonl`](results.jsonl).

## Quality

| Check | Our loop | Remotion | HyperFrames |
|---|---|---|---|
| Brand colour error after encoding (0–255, worst channel) | 2 | 2, only with `--color-space=bt709` | 2 |
| Cut lands on the right frame | yes | yes | yes |
| Audio offset | 0 ms | 0 ms | 0 ms |
| Same engine, two runs, different worker counts (lowest PSNR) | 60 dB GPU, **85 dB software** (max difference 1 of 255), with fixed chunks | 61 dB GPU | 44 dB GPU |
| Motion blur, 180° shutter, 8 samples, 10 s video | works, 35 s | works, 34 s, 10 GB RAM | **finds no movers** in React-driven motion |

- **Between engines:** median 90–99 dB PSNR, lowest 42 dB (a few frames where sub-pixel text differs). Visually identical.
- **None is bit-identical.** What Chrome drew before a frame changes a few pixels of the next. Fixed 30-frame chunks, each
  on a fresh page, remove nearly all of it.

## Bugs found on the way, now engine rules

| Bug (all in our code) | Rule for the engine |
|---|---|
| Fonts finished loading after a worker had seeked, and the page jumped back to t = 0: one wrong frame | Capture nothing until assets are ready; loading never changes the time |
| A 15 px layout shift between hosts: one host's CSS reset leaked in | The engine ships its own reset |
| Film grain differed between hosts: `floor(t × 30)` rounds both ways | Seed noise by frame number |
| JPEG frames are BT.601; tagging them BT.709 shifts brand colours | Convert the matrix, then check a known colour in the output |
| Render deadlocked: the worker with the earliest frames waited for a queue only it could drain | Limit how far ahead a worker may run, not the queue size |
| Killed and crashed runs leave Chrome profiles in TEMP (47 after one afternoon) | One temp folder per render, deleted on exit and swept at start |

## Run it

```bash
npm install
mkdir -p public && D:/MotionSaaS/cache/venv-research/Scripts/python.exe tone.py public/beat.wav
npx hyperframes browser ensure && npx remotion browser ensure
node build.mjs && bash repeat.sh && bash frames.sh
D:/MotionSaaS/cache/venv-research/Scripts/python.exe measure.py
```

Outputs go to `D:\MotionSaaS\tmp\engine-test`. This folder is a test, not product code.

## Not tested

Embedded video clips (screen recordings), 60 fps, 4K, long videos, and cloud rendering. Embedded clips are the main
open risk of an own engine, and the first thing milestone M1 must prove.
