# Mechanical product films

Use this workflow for a fictional, rigid product with moving components. A model specifies surfaces, attachments, joints, sound choices and an edit. Chumps Motion computes transforms and camera fit, builds the meshes, lights them, places the title, measures the visible parts and renders the film. The only hand-written scene code is a shared adapter that reads the JSON. There is no lookup by product name, no supplied product model and no procedural code from the model.

## Run with the configured model

From the repository root use a new directory, and replace the quoted text with your own brief.

```sh
pnpm mgs geometry films/test --seconds 12 --about "Describe the product and its visible action"
pnpm mgs geometry-inspect films/test
pnpm mgs geometry-verify films/test
pnpm mgs solo-review films/test
```

The default duration is 12 whole seconds. The supported range is 10 to 15. Output is 1920 by 1080 at 30 fps. Use `--workers 1` to reduce concurrent rendering or `--draft` to skip motion blur. On a brief, `--dry-run` checks arguments without making a model call or creating a project. A local server at 127.0.0.1 port 8081 is the default. A different configured endpoint will receive the brief, plans and diagnostics, and can receive preview images if it advertises vision. It must support streamed chat and structured JSON. The separate blind review requires vision.

## Run as an external agent

```sh
pnpm mgs geometry-guide --json
pnpm mgs geometry-validate ./assembly.json --json
pnpm mgs geometry films/second --file ./assembly.json
```

The command registry also exposes these operations over MCP and REST. An external agent can generate one version 1 object with `seconds`, `design` and `edit`. The guide returns the complete schema. Validate the data without opening a browser, fix the named part, then build with `--file`. This route makes zero model calls and uses the file's own duration. Keep the JSON as the master. Make a sibling project when experimenting with changes so the original receipts remain intact.

## Coordinate system and timing

- The local design call uses named faceWidth, faceHeight and thickness. The renderer records those three numbers as the size vector without changing them. The review call and external file schema use vectors.
- Sizes are positive [width, height, depth] in millimetres. Origin is the geometric centre. The front of the root looks along positive Z with positive Y up. Local axes follow the mounting surface. A repeated detail has one id for all copies and cannot be a parent.
- The root has parent `world`. Mount subsequent parts to preceding ids using `face`. Offset is in the face plane, measured out from its centre. A positive recess sinks inward. Negative recess leaves a stand-off. Choose `inside` to use the parent centre. The engine places a part against its parent's rectangular envelope. For a curved surface, preview and adjust the recess.
- Put children on the part that moves. For an off-centre rotation, define a hub as the parent and place the component relative to it. Front, top, left and other mounting choices orient all descendants. Roll applies in degrees about the local outward axis.
- Each part has one type of joint. A move sets an absolute target from the last value. The first value is zero. Tracks can overlap on different parts. Animate a return by setting the next target to zero. A hinge pivots at the specified edge on the mounting plane. Slides and presses use millimetres. Rotation uses degrees. For screw motion supply millimetres per full turn. A stepped move interpolates each increment separately.
- A shot sets the focus id or `all`, optional additional ids to keep in view, yaw, pitch, arc, fill and push. The solver fits the requested envelopes in perspective at each sample. The final shot reserves the left column for the brand and line, and must hold for at least 1.8 seconds.

## Building surfaces

The same dimensions define the motion envelope and the generated mesh. A disc is a short solid on the face normal. A ring is open in the centre. A cap is a shallow curved surface. A panel may have a real centred rectangular opening or a round bore. For compound geometry place several panels around a cavity. The engine does not carve a hole in the parent when a child is recessed.

Use `path` for an extruded outline with signed X and Y coordinates. Use `lathe` for a solid of revolution from nonnegative radii and heights. A tube follows a planar path. A loft tapers between two rectangular sections. These operations fit the envelope. Shapes with edges catch highlights in studio lighting. Text, patterns, grooves, knurling and threads are visual treatments. A pattern on a vent does not cut the surface. Glass uses a real-time transparency approximation.

## Interpreting diagnostics

- `geometry-validate` samples joint intervals, endpoints and cuts. It checks references, mount gaps, sibling interference and rest-plane crossings. The travel report compares matching assembly corners to the same pose with just one joint locked. The camera stays the same for each pair. Travel under six pixels at 1080p is flagged as subtle. The result estimates potential motion. Symmetry, blur and occlusion can hide even a large displacement. The collision tests use conservative boxes. They can flag intentional intersections and miss interference between curved parts. They do not simulate forces, cables, airflow or flexible bodies.
- `geometry-inspect` repeats those checks and samples the actual scene. It renders 480 by 270 depth-tested part identifiers, including a second pass without clear covers when needed. At least ten pixels of the moving subtree must appear in at least two samples during each move. A focused part that is absent throughout a shot fails. Tiny details and never-seen parts are warnings. Visibility of a moving assembly cannot prove that viewers can see the motion, particularly on symmetric objects. Read the contact sheet and review the actual movie.
- `original-orbit.jpg` shows the unanimated assembly at eight yaw angles. `original-frames.jpg` shows twelve moments in the film. A vision model can propose replacements for existing parts and an updated edit. A text-only model sees diagnostics when blocking errors exist. An accepted proposal may have accompanying `revised-*` images. The engine keeps the original if a correction introduces more blocking findings.
- `authorship/model.json` identifies the chosen replies. The requests, public answers, inspections, verification and render report remain alongside it. `geometry-verify` compares the saved assembly, adapter, brand and project files to the recorded answers or external file. It checks local consistency. It cannot authenticate an endpoint, detect changes to the renderer, or prove that a video has never been edited.
- Review the MP4 in `final` or `review-only`. A review copy means a check failed and the command returns a failure status. Use the video, inspection, and a separate blind review together. For a real product, verify dimensions, construction and claims against the actual item.

## Evaluating new mechanisms

Use a new directory and a genuinely unfamiliar subject. Preserve the exact prompt and all failed attempts. Record the model version and engine commit. Ask a viewer who has not seen the brief to name the object and describe what changed with the sound off. Inspect the moving part before, during and after contact. Record recognizable identity, mechanical plausibility, motion, framing, legible typography, materials, runtime and manual changes separately. A valid file or a single successful ad does not establish general performance.
