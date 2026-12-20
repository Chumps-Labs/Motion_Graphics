# Licences: what may ship

Engineering due diligence, 2026-12-12, not legal advice. "Ship" means it's in something a customer downloads, or in a
customer's video. Running a tool on our own server is not shipping it. Facts were read on the linked pages or in the installed
packages on the date given. Older findings come from [`../research/craft/sound.md`](../research/craft/sound.md) §5,
[`../research/market/competitors/remotion.md`](../research/market/competitors/remotion.md) and the owner's audit of Chumps Lab
Studio (9 Dec 2026, read-only).

## Software

| Item | Licence | Ship? | Rule |
|---|---|---|---|
| Our code | all rights reserved until the owner chooses | yes | the repo is **public without a LICENSE file**: people can read it but have no right to reuse it. The owner picks the licence |
| React, esbuild, Zod and similar | MIT, BSD, ISC, Apache-2.0 | yes | keep the notices |
| Headless Chrome (`chrome-headless-shell`) | BSD plus third-party notices | download on first run | never bundle |
| FFmpeg | LGPL or **GPL**, depending on the build | LGPL build only | this PC's build is GPL: fine for our own renders and servers, not for an installer. Use the sibling project's encoder ladder, which needs no GPL encoder |
| H.264 | patents (Via LA) | check before volume sales | hardware and operating-system encoders are covered by their vendors |
| Remotion 4.x | source-available; free up to 3 people ([FAQ](https://www.remotion.dev/docs/license/faq), read 2026-12-12) | **not in the product** | development and test fallback. Above 3 people: $0.01 per render, $100/month minimum. Never pass a licence key in tests: that turns telemetry on |
| HyperFrames 0.10 | Apache-2.0 ([copy](third-party/hyperframes-LICENSE.txt)) | its measured values and craft rules, yes; its code, no | `packages/motion/src/moves.ts` is our own code built on its numbers, and says so in the file. Anything else taken needs its notice and a line in `provenance.md`. Telemetry is on by default: set `HYPERFRAMES_NO_TELEMETRY=1` |
| three.js 0.187, React Three Fiber 9, drei 10 | MIT (read in the installed packages, 2026-12-13) | yes | the 3D layer, `mgs/3d`. drei also installs rapier (Apache-2.0), mediapipe (Apache-2.0) and others we don't use; every package it brings is MIT, Apache-2.0, ISC, BSD or Zlib |
| postprocessing 6, @react-three/postprocessing 3, n8ao | Zlib, MIT, ISC | yes | depth of field, bloom, ambient occlusion and tone curves for 3D |
| The asset library (`mgs library`, `mgs use`) | per asset: CC0, MIT, Apache-2.0, BSD, ISC, OFL pass; CC-BY passes with a credit; NC, ND, SA, GPL, MPL and unknown are refused | fetched on use, never shipped | sources read 2026-12-14: Poly Haven (CC0; its API terms allow commercial use with no key, ask for our software's name in the user agent and a visible "Poly Haven" credit where we show its content), ambientCG (CC0), Khronos glTF samples (licence per model, from each model's metadata), Iconify (licence per icon set), Fontsource (per font, nearly all OFL), webgl-noise (MIT). A free licence covers copyright, not trademarks: a model of a real product can still carry its maker's name |
| **Blender** | GPL-3.0 | a tool, not part of the product | fine for making models on our own machines (what Blender outputs is ours), or as a renderer on our own servers. Not inside anything we ship: scripts that drive it count as GPL when distributed |
| **GSAP** | Webflow's [Standard licence](https://gsap.com/community/standard-license/) (read 2026-12-12) | **no** | it bars use in tools that let people build animations without code in competition with Webflow. Most HyperFrames blocks load it |
| Kokoro text-to-speech | Apache-2.0, but its phonemizer and espeak-ng are **GPL** | **no** | revisit with a permissive phonemizer |
| Qwen4 local model | the user's own server | never bundled | development only |

## Fonts, sound, pictures

The [product Foley library](../../packages/engine/assets/foley/manifest.json) includes edited recordings from
PDSounds via Wikimedia Commons and the PDSounds archive (public domain) and Freesound (CC0 1.0). The manifest identifies each source,
author, licence, edit, and contact point. See the [source notes](../research/product-foley.md#source-ledger).
Project recordings supplied separately need their own permissions.

| Item | Licence | In customers' videos? | Rule |
|---|---|---|---|
| Inter, Geist, Manrope, Space Grotesk, IBM Plex, Instrument Serif, JetBrains Mono, Fraunces, Archivo, Anton, Doto, Nunito, Unbounded, Shantell Sans, Caveat | OFL 1.1 | yes | include the licence text when the font files ship; never sell the font by itself |
| A customer's brand font | theirs | only if they confirm they hold a licence | otherwise use the closest OFL font |
| Sound effects (owner's 206 files) | CC0 or our own, per `catalog.json` | yes | keep source, author, URL and licence per file |
| HyperFrames' bundled sounds | [Pixabay Content License](https://pixabay.com/service/license-summary/) (terms checked 2026-12-13) | yes, mixed into a film | the files may not be shared on their own, so they never go into git or the product. `examples/lastgood` lists them in `sounds/manifest.json`; without them our own effects play |
| CC0 music tracks ("Funky House", "Rhythm Garden") | CC0 1.0, as stated on their OpenGameArt pages (read 2026-12-13) | yes | recorded per project in `music/manifest.json` (title, creator, source, licence); the files stay out of git because of their size |
| Drum hits in our generated music | CC0 1.0, ["52 CC0 drums and synths"](https://opengameart.org/content/52-cc0-drums-and-synths) by fvcalderan | yes | five files in `packages/engine/assets/drums`, with a manifest |
| Our generated music | ours | yes | record the generator version and seed |
| Free music from others | **CC0 only** for now | yes, per track | a record per track: source, licence, URL, date, and a copy of the licence text. CC-BY would force a credit into every customer's video. "Free" libraries (Pixabay, Mixkit, YouTube Audio Library) don't grant a platform the right to pass tracks on |
| Paid music catalogue | by quote | owner's decision | Epidemic Sound or Soundstripe have platform terms; contacting them needs the owner's OK |
| Generative clips | by vendor | off | check output rights and the customer-use clause per vendor first |
| Research videos, their music, frames and logos | their owners | **never** | research only, on D:, not in git |
| Demo videos | fictional products, our own UI | yes | no real logos, names or footage |

## Enforced by the build

1. The licence test fails on GPL, AGPL, unknown or custom licences in the product's dependency tree, and on any `gsap` or
   `@remotion/*` package outside `bench/` and tests.
2. Every audio and font file needs a manifest entry, or the build fails.
3. Each exported video stores its asset list, so any track can be traced later.
