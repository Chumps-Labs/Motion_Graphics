# Provenance

Code, ideas and assets copied or adapted into this repo, and where they came from.

Chumps Lab Studio (`C:\Users\<you>\Desktop\vid_editor_claude`, same owner) is **read-only**: we copy
from it, never write to it, build in it, or touch its task board.

| Date | What (in this repo) | Origin | Licence / owner | Notes |
|---|---|---|---|---|
| 2026-12-10 | Licence facts quoted in research briefs (Remotion free licence ≤3 people; system ffmpeg is a GPL build) | `vid_editor_claude/docs/legal/licensing.md` (9 Dec 2026) | same owner | to be re-verified against current official pages in Phase 2/3 |
| 2026-12-12 | FFmpeg and encoder facts in `legal/licences.md`; the plan to reuse the encoder ladder, audio filter graph and chunk cache (nothing copied yet) | `vid_editor_claude/engine/scripts/lib/ffmpeg.ts`, `docs/dev/architecture.md`, `docs/legal/licensing.md` | same owner | copy with a line here when Phase 4 does it |
| 2026-12-12 | Nothing copied; read for comparison | [HyperFrames](https://github.com/heygen-com/hyperframes) docs and skills at 0.10.38 | Apache-2.0 | ideas only |
| 2026-12-12 | Five sound effects in `packages/engine/assets/sfx` | Chumps Lab Studio's library, originally Kenney's "Interface Sounds" ([OpenGameArt](https://opengameart.org/content/interface-sounds)) | CC0-1.0 | listed one by one in `manifest.json`; every other sound is synthesised by our code |
| 2026-12-12 | Order of H.264 encoders in `packages/engine/src/env.ts`; the idea of cached chunks | `vid_editor_claude/engine/scripts/lib/ffmpeg.ts`, `docs/dev/architecture.md` | same owner | rewritten, not copied |
| 2026-12-12 | `packages/motion/src/time.ts` | our own `bench/engine-test/scene/time.ts` | ours | |
| 2026-12-13 | Measured motion values in `packages/motion/src/moves.ts`; the checks `title-creeps`, `still-stretch` and `first-frame`; craft rules in `docs/scenes.md` | [HyperFrames](https://github.com/heygen-com/hyperframes) 0.10.38: skills motion-doctrine, cut-the-curve, oversized-cursor, motion, story and review; components native-notification-pop, per-word-rise, cursor-zoom-follow, whip-pan-cut | Apache-2.0, HeyGen | rewritten; no code copied |
| 2026-12-13 | Eight sounds in the Lastgood film (not in git) | HyperFrames' skill media-use, originally Pixabay | Pixabay Content License | in the film only |
| 2026-12-13 | Two ideas in `examples/lastgood`: the clock that ticks over at the start, and durations drawn to scale | the comparison film our own agent made with HyperFrames for the same brief | ours | redrawn |
| 2026-12-13 | Five drum hits in `packages/engine/assets/drums` | ["52 CC0 drums and synths"](https://opengameart.org/content/52-cc0-drums-and-synths) by fvcalderan, OpenGameArt | CC0 1.0 | trimmed and levelled |
| 2026-12-13 | Two music tracks in `examples/lastgood/music` (not in git) | OpenGameArt: "Funky House" by Of Far Different Nature, "Rhythm Garden" by congusbongus | CC0 1.0 | tempo, downbeat and key measured with our scripts |
