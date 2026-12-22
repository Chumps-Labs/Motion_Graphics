# How the product films were made

The four original films used Chumps Motion's custom scenes. Each shot is a function of time drawn by the engine in a browser. The extra work went into building each object, designing how light travels over it and deciding which detail deserves a close-up. No finished video is used as a background in the new projects. You get editable scenes, material sources, camera moves and sound cues.

For a new mechanism with no supplied scene or product photograph, [let a model design and code an original film](solo.md) with `pnpm mgs solo`. The following examples use the separate family-based workflow.

## When to use these

Every film of one kind has the same shots, cameras and timing. Only the name, line, colour and energy change, so two fan films look like the same
film twice. Use them for a quick study, or as examples of how light, contact and timing are built. A film that should be its own starts with
`pnpm mgs init` and the way of working in `pnpm mgs guide`.

## Give an agent a small job

Run `pnpm mgs products` from the repository root. Pick a matching mechanism, or use a transparent photo. Start in a new or empty directory. The generator already writes the brand, brief, timeline and scenes. Go straight to reviewing the result.

```sh
pnpm mgs product films/vela --kind fan --name VELA --line "THE DESK FAN" --finish ocean --intensity 1.1
pnpm mgs sheet films/vela -o vela.jpg
pnpm mgs check films/vela
pnpm mgs render films/vela --format 16:9 -o films/vela/final
```

An agent that can call a tool can use `product` directly over MCP or REST with the same fields. This route makes no inference call. A person can also ask the configured model to select those fields with `--about`. Its input is the brief and the explicit choices. A supplied photo stays on disk. The model gets no image pixels from this command. A brief sent to a configured remote endpoint leaves the machine.

```sh
pnpm mgs product films/new-vela --about "A tabletop electric fan called Vela. Deep blue lacquer like the sea at dusk. Keep the original copper blades. A restrained but lively breeze. Use the exact caption THE DESK FAN" --dry-run --json
```

Local Qwen4-35B-A3B returned the following direction for that brief. The render used this answer without hand edits. The name, colour and subtitle came from the brief. Qwen matched the family and interpreted the motion. The engine supplied the fan geometry, all four camera moves, the time curves, typography and sound events.

```json
{"kind":"fan","name":"VELA","line":"THE DESK FAN","finish":"ocean","intensity":1.1}
```

![Vela, the blue fan from the Qwen test](assets/product-films/Vela.jpg)

The first four families depict specific fictional products in 16:9. Select them when that shape and action are right for the brief. For an actual product with a different shape, start with the photograph option or build a custom model. A name change cannot recreate someone else's hardware.

| Control | Safe input | Result |
| --- | --- | --- |
| kind | fan, washer, perfume, pen, packshot | Selects a physical design and edit |
| name | 2–12 English letters, numbers and single spaces | Uppercase mark, remeasured for the available space |
| line | 2–32 printable ASCII characters | Prefer two to four words so it reads before the cut |
| finish | original, ocean, forest, graphite, plum, copper | Changes selected materials or the set, preserving separate reflections |
| intensity | 0.6–1.4, default 1 | Drives a family-specific motion parameter and keeps contact times fixed |
| image | Local transparent PNG | Selects packshot and measures its visible bounds |

Explicit fields take precedence over the model. Use `--dry-run --json` before generation when comparing briefs. A dry run can still call the configured model. Copy the returned fields directly to reproduce a choice without sampling again. Unsupported subjects should lead to a photo or a custom build. Review the selected family before using a film for a real brand.

### Prompt for an agent

> Run products first. Match the actual object and action. If the mechanism fits, call product once in a new folder with kind, name, line, finish and intensity. Keep the client's copy exactly when it fits. Invent no technical claims. For a different object use a supplied transparent PNG with image, or ask for the source asset if identity matters. For an original moving mechanism use custom scenes. Read the generated notes.md. Run sheet and check. Inspect the contact frame, the first frame after every cut, and the last two seconds. Correct the smallest relevant parameter, then render. Return the MP4, a contact sheet and the editable project.

### Edit the project

- `product.json` records the original five values. `scenes/direction.ts` drives the picture. Edit the latter for an immediate variation. Update the brand kit, brief and title separately if renaming the project. For a fully consistent new variation, generate a sibling folder using the desired fields.
- `video.json` sets shot order, tempo, frame rate and available formats. Keep this clock intact when changing materials or lettering. Changing a cut also requires changing absolute time offsets inside the scenes.
- `notes.md` in each project lists its design decisions and limitations. The source files and diagrams below show where to change the camera, materials and motion. The logo in the kit is a simple fallback. The product scenes draw their own marks.
- The model route uses the studio's OpenAI-compatible endpoint, local by default. The model must accept streamed chat and the schema format in `plan.ts`. If it cannot, use the five fields directly. The generator validates them before creating anything. Existing films are left intact.

## What made the shots look finished

### 1. Start with the thing the viewer should notice

Choose an action that can be recognised with sound off. Write the four frames you need to prove it. For the fan these were a dial turning through three stops, blades gathering speed, a ribbon lifting, and a complete fan at rest on its base. Draw the whole object first. Crop in on a real part of that object. This keeps the finish, proportions and light identical across different shots.

### 2. Make the material readable at both scales

Build one broad band of diffuse light, a darker reflected flag, a narrower strip of white and a coloured bounce from the set. A bevel sees a different strip than the neighbouring flat face. Chrome has abrupt transitions. Enamel retains colour under a softer highlight. Glass has a second edge, a darker interior, transmitted colour, and a reflected edge that moves independently. Leave one broad quiet region where the eye can rest.

On the fan selector, the knurl uses 92 grooves in close-up and 46 farther out. Each groove has a dark and a light edge. The crown uses 103 low-opacity concentric lines. Reducing the count in wide shots keeps the fine texture from crawling. At the foot, combine a small dark shadow touching the base, a larger soft shadow and an offset cast shadow. Move the tight shadow with the contact, including during a lift.

### 3. Use a shared clock

Write down the contact time and the action that causes it. Drive continuous motion with `t` so it can be sampled through the shutter. Use `now` for a discrete switch, LED or digit that must stay crisp throughout a frame. Use one number for the mechanical contact, any visible reaction and the audio cue. Time is in seconds. At 120 BPM one beat lasts half a second.

For a motor with a target speed change v, time constant k and elapsed time u clamped to zero or above, the speed is `v * (1 - exp(-u / k))`. Its integrated angle is `v * (u - k * (1 - exp(-u / k)))`. Summing these terms lets a selector make several changes while the rotor is still accelerating. The same moment can be drawn twice or in reverse order without drifting. The engine exposes this as `spinUp`.

For a spring-loaded dial, start the move before the click. Smoothly ease towards the step, overshoot a small amount, then release the extra angle. `dialStep` exposes that curve. The pointer can still be settling when the selection light has already changed.

### 4. Give the last shot room

Settle the camera before the viewer needs to read. Fit text with the loaded font via `wide`, including tracking. Reserve a text region away from product edges. Use the actual shape of a signature, a dial marking or a plaque as part of the object. A fabricated technical label can be a misleading claim, so verify every value before publishing.

## Reconstruct each original

### Onda desk fan

![Original desk fan contact sheet](assets/product-films/Onda.jpg)

[Fan source and tuning notes](../packages/studio/products/fan/notes.md) · [Camera and geometry](../packages/studio/products/fan/scenes/studio.tsx) · [Timing](../packages/studio/products/fan/scenes/timing.ts)

At 0–2 s the dial fills the frame. The three detents at 0.46, 1.02 and 1.66 s start motor ramps 20 ms later. At 2–5 s the camera withdraws from the nickel grille as the five copper blades turn. At 5–8.5 s a silk strip pinned to the grille reveals the air. Its wave and the rustling sound share the same rate. At 8.5–12 s the assembled fan turns into the light and the name appears on the left. Intensity changes the ramp and flutter. The final blade speed stays fixed. The original used mixed-case Onda, while the generator sets the name in capitals.

### Veyra W1 washer

![Original front-loading washer contact sheet](assets/product-films/Veyra.jpg)

[Washer source and tuning notes](../packages/studio/products/washer/notes.md) · [Camera and controls](../packages/studio/products/washer/scenes/product.tsx) · [Glass and drum](../packages/studio/products/washer/scenes/drum.ts)

The washer is a procedural shader. Millimetres in the appliance are projected into pixels. The same camera matrix maps SVG markings onto the panel. At 0–5 s the camera travels from 51 degrees off-axis towards the dial. Five 28-degree steps overshoot by 0.78 degrees and settle in 116 ms. The display switches 35 ms before each peak. The start button bottoms at 5.92 s. The drum begins at 7.16 s. The exponential ramp has a 0.59 s time constant at intensity 1. At 9.5–13 s the full appliance and its floor shadow complete the frame. The W1 designation, programs and display values belong to this fictional design.

### Orélle perfume

![Original perfume contact sheet](assets/product-films/Orelle.jpg)

[Perfume source and tuning notes](../packages/studio/products/perfume/notes.md) · [Glass and spray](../packages/studio/products/perfume/scenes/studio.tsx) · [Lettering](../packages/studio/products/perfume/scenes/lettering.tsx)

A highlight travels over a gilt plaque before the cap lifts. Fourteen facets on each shoulder, 57 cap flutes and a second reflected silhouette make the bottle read as cut crystal. The cap releases at 3.05 s. Each pump press at 5.11 and 6.58 s launches a seeded cloud over 243 ms. At the default pressure, 3,020 droplets per burst are grouped into fine strokes, soft vapour and glints. The nozzle follows the button. The liquid oscillates after the glass lands at 9.22 s. The cap closes at 9.89 s. The new lettering accepts ASCII, so the original accented name becomes ORELLE.

### Orlo rollerball

![Original rollerball contact sheet](assets/product-films/Orlo.jpg)

[Pen source and tuning notes](../packages/studio/products/pen/notes.md) · [Texture generator](../packages/studio/products/pen/build-materials.mjs) · [Ink](../packages/studio/products/pen/scenes/ink.tsx)

The pen uses procedurally drawn, cached textures for the turned metal, coloured enamel and cotton stock. Separating steel from paint allows a different finish without colouring the point. After the opening clip and click, the writing shot begins at 3.5 s. Ink starts 0.28 s into that shot, the main stroke ends at 3.88 s, and the pen lands on its dot at 4.22 s. The ink outline and tip share one timed centreline. Pressure changes the stroke width. The shadow softens on lifts. ORLO retains the original calligraphy. Other names use drawn italic capitals and digits within the same time window. Shorter names give the pen more breathing room.

## Bring a different object

```sh
pnpm mgs product films/radio --image ./radio.png --name ARCO --line "Pocket radio" --finish forest
pnpm mgs sheet films/radio --format 9:16 -o portrait.jpg
pnpm mgs check films/radio
```

The [packshot](../packages/studio/products/packshot/notes.md) measures the visible alpha bounds of a local PNG and keeps the original pixels. It starts close, pulls back to a fluted plinth, sweeps light within the silhouette, then holds the name. The same eight-second move is laid out separately in landscape and portrait. Supply a sharp, isolated product with no baked-in floor shadow. This gives one viewing angle. A photograph alone cannot show the back of the product or operate an internal mechanism.

### Build a new mechanism

For an original design, use `mgs guide scenes`. The built-in scene writer now receives the same lighting and motion tools in the own, object, gloss and craft kits. Start with a camera, one body and one working part. Here is a machined selector you can place in a custom scene.

```tsx
import { scene, StudioLight, TurnedPart, dialStep, foley } from 'mgs'

const click = 0.8
export default scene({
  cues: () => [foley(click, 'metal dial clicks into a notch')],
  draw: ({t}) => {
    const angle = dialStep(t - click, .24, 35)
    return <svg viewBox="0 0 1920 1080" width="100%" height="100%">
      <defs>
        <StudioLight id="wall" material="chrome"/>
        <StudioLight id="face" material="nickel" angle={45 + 8 * Math.sin(t)}/>
        <radialGradient id="foot"><stop stopColor="#000"/><stop offset="1" stopOpacity="0"/></radialGradient>
      </defs>
      <rect width="1920" height="1080" fill="#17372e"/>
      <ellipse cx="975" cy="653" rx="508" ry="280" fill="url(#foot)"/>
      <TurnedPart x={960} y={470} radius={355} height={125} view={.62} side="wall" top="face"/>
      <g transform={'translate(960 470) scale(1 .62) rotate(' + angle + ')'}>
        <rect x={-10} y={-330} width={20} height={82} rx={10} fill="#942911"/>
      </g>
    </svg>
  }
})
```

When promoting a new family to the catalogue, store only source scenes and assets, a valid video.json and notes.md under `packages/studio/products/<kind>`. Import the common direction object. Register the family in `packages/studio/src/products.ts`. Define exactly which surfaces can change colour and what intensity means. Add a different name, a dark finish and a maximum-length caption to the visual review. Keep a reference sheet. Run the product tests and the checks below.

## Review before publishing

1. Run `pnpm mgs sheet films/vela --cuts -o cuts.jpg`. Look for jumps in the orientation, contact point or light direction.
2. Run `pnpm mgs still films/vela --at 1.66 -o contact.jpg`. Inspect the pointer, seam, fine lines, lettering and shadow at full size. Repeat a frame before and after a contact.
3. Run `pnpm mgs check films/vela`. Resolve errors. Review small labels and reflections by eye, since automatic checks cannot judge the identity of a real product.
4. Render with motion blur and listen at normal speed. Watch for apparent reverse rotation, strobing grooves, sliding feet and writing that leads the nib. Check the smallest viewing size before posting.
