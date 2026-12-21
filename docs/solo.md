# An original film from one model

Run this from the Chumps Motion repository. The command creates a new project and renders a landscape commercial. It uses the model configured for the studio. The local default is an OpenAI-compatible server at `http://127.0.0.1:8081/v1`. It must support streamed chat, JSON schema output and a context large enough for the kit and scene. A vision-capable model can inspect the actual frames. If you configure a remote endpoint, it receives the brief, scene text, check results and any review frames.

```sh
pnpm mgs solo films/first --seconds 12 --about "Make a 12-second commercial for a fictional instant camera. Show its moving parts in action."
pnpm mgs solo-verify films/first
```

Use a new directory for every attempt. `--dry-run` checks the destination and duration without calling a model. Set `--draft` to skip motion blur or `--workers 1` to limit rendering load. The command is also available over MCP and REST. Give it a subject and the single action a viewer should understand. The supported duration is 10 to 15 whole seconds at 30 fps, in 1920 by 1080.

## Division of work

| Author | Work |
| --- | --- |
| Brief author | Supplies the subject, duration and any constraints |
| Configured model | Chooses the fictional brand, colours, mechanism, action times, composition, medium, copy and sound intent. Writes the scene and any revisions |
| Chumps Motion | Supplies drawing and audio APIs, the general scene rules, a clock and the project file format. Measures the frames, reports problems and produces the soundtrack and MP4 |

The engine never looks up a product family for this command. A single custom scene holds the entire timeline, so the model can use one product geometry across multiple views. It can draw with HTML, SVG, shaders or a 3D kit. A request for a particular medium in the treatment does not guarantee the model uses that medium in code.

1. The model writes a treatment. The engine checks the schema and the order of the moments, allowing up to three attempts. It lays out `direction.md`, `video.json`, the brand kit and a plain fallback wordmark from the chosen values. The clock runs at 120 BPM.
2. The model receives its own plan and the engine's function signatures. The independent writer omits complete example scenes, product templates, workshop notes and manual direction. Automatic import repair is off.
3. The writer runs at most eight calls, including the first draft, repairs and up to two visual reviews of passing code. A correction can replace the file or specify exact changes. The engine can apply the changes mechanically. Compiler errors, runtime checks and sampled frames go back to the same model. The latest version that passes the writer checks is retained. If none passes, the engine replays the model's code, checks it again and gives the same model up to five numbered repair calls. These target diagnostics using exact line ranges. Overlapping ranges are rejected. The model supplies every replacement. These optional calls appear as `authorship/repair-*`.
4. The engine replays the recorded replies to check the scene source. It draws a contact sheet, runs the full render checks, mixes with the installed sound resources and exports to `final/`. Check the returned status and findings before using the result. If all retries fail, the drafts and diagnostics remain. When only colour or reading-time errors block an otherwise renderable last candidate, a clearly labelled draft goes in `review-only/`. Its status is still a failure. The generator never substitutes a template.

## Inspect authorship

- `brief.md` is the creative input. `authorship/model.json` identifies the endpoint's reported model.
- `authorship/direction-*-answer.txt` and `authorship/treatment.json` show the model's plan. `direction.md` is the engine's formatted version.
- `authorship/scene-*-request.json` records each conversation submitted to the writer. The JPEGs it was shown are stored beside the request. `scene-*-answer.txt` contains each visible answer. The exchanges exclude credentials and hidden reasoning.
- `written/film/` holds drafts, checks and a review sheet. `scenes/film.tsx` is the accepted scene. `solo-verify` reapplies the model's edits, compares the source with recorded versions and checks the project files against the treatment. It does not execute the scene or contact a model. A match demonstrates consistency with the local record. The files are editable and cannot independently prove who ran the model.
- `authorship/render.json` contains the output path, measured audio level and render findings. Keep the project and logs together. Review them for sensitive client details before sharing.

## Blind review

Run `pnpm mgs solo-review films/first` to have the original configured vision model inspect 24 frames from the exported MP4. The first call receives only the image grid and a neutral observation question. A separate call compares what the viewer could identify with the brief, intended action and brand. The report goes to `authorship/reviews/` without changing the source or video. The command returns status 1 when the result needs review. It reads a single MP4 in `final/` or, if that folder is absent, `review-only/`. It uses two model calls. The first sends frames and the second includes the brief, so check the endpoint before using private work.

This is a diagnostic. Sampling can miss fast actions and a model can infer details that are absent. A separate human viewer should still review the actual movie.

## First local trial

The instant camera example above was tried with Qwen4-35B-A3B. The first treatment placed the last action exactly on the end boundary. The model corrected the timing on its second call. It made eight scene calls, including three with images. The eighth reply supplied a 514-line scene with a camera body, moving lens assembly, viewfinder, flash and animated film plane. Replaying the code from the recorded replies matched the scene used for the review export.

The film did not meet the quality bar. The photo was not clearly visible as it emerged, the framing cut off part of the camera, and the closing copy had too little reading time. In a blind read, the same model described a glossy sphere in a box. It could read the brand but could not verify the instant-photo action. Five further numbered repair calls failed to clear the colour and reading checks.

Treat a plan, a working implementation and a legible demonstration as three separate milestones. A code check cannot tell whether the action is actually on screen.

## Judge generalisation

Separate a working export from an accurate, engaging demonstration. Give the finished video to someone who has not seen the brief. Can they name the object, the action and the visible consequence? Check the contact frame, the motion just before and after, whether parts remain attached, and whether the final copy can be read. Record any mismatch between the plan and the actual footage. Keep failed runs.

For comparisons, fix the engine revision and use unfamiliar subjects with different types of movement. Track first-draft success, repair count, successful exports, time, viewer recognition, mechanical accuracy, material quality and text legibility. Report how many films meet all criteria without manual edits. One successful run on an object is only evidence for that run.

For a product that must match real hardware, supply accurate references through a workflow that accepts them. This command makes a fictional design from text. `mgs product --image` has a separate purpose, a single-view presentation of an existing cutout. `mgs product --kind` reuses the hand-built geometry and cameras of a known family.
