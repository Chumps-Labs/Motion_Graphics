# Custom shots: how to write a scene

The built-in shot types cover common moments. When a film needs a picture that only makes sense for this one product, use a
`custom` shot: the spec says when it plays and what it's for, and a file in the project folder draws it.

```json
{ "id": "hook", "type": "custom", "beats": 8, "scene": "hook", "shows": "One dot becomes the logo." }
```

```tsx
// scenes/hook.tsx
import { ease, Fill, lerp, prog, scene, Title } from 'mgs';

export default scene({
  cues: ({ b }) => [{ kind: 'impact', at: b(4) }],           // sounds, on the same times as the picture
  music: ({ b }) => ({ hush: [[b(3.5), b(4)]], home: b(4) }), // a gap before the hit, then the home chord
  draw: ({ t, b, c, wide }) => {
    const p = prog(t, b(4) - 0.4, 0.4, ease.exit);
    return (
      <Fill color={c.ink}>
        <div style={{ position: 'absolute', left: lerp(200, 900, p), top: 500, width: 80, height: 80, borderRadius: 40, background: c.accent }} />
        <Title lines="One *dot*." x={120} y={90} w={wide ? 1680 : 840} h={300} size={160} t={t} at={b(1)} color="#fff" em={c.accent} />
      </Fill>
    );
  },
});
```

## Start with the story

1. **Find one thing that travels.** A number, a shape or a line that is there at the start and means something else at the end.
2. **Take the rhythm from the product.** If it does eight checks, give each one a beat.
3. **End each shot on the next one's first picture**, and use `"transition": "cut"`. A button that grows to fill the frame
   becomes the next background.
4. **Write it down first:** one row per shot, with what the viewer sees and what it turns into.

## The rules

- **`draw` depends only on the time it's given.** Frames are drawn in any order, by several browsers at once. Clocks, random
  numbers, timers and the network throw an error. For fixed variety use `rand(n)`.
- **Use `now`, not `t`, for things that change without moving**, like digits. Otherwise motion blur mixes two numbers.
- **Imports:** `mgs`, `react` (no state, no effects) and files in the project folder. SVG, PNG and JPG files can be imported too.
- **No markers needed.** The engine finds everything that moves and adds motion blur. The checker finds every text.
- **Text that's part of a picture** (a mock file, a chart label) goes into `<Scenery>`, so the reading checks skip it.

## What `draw` gets

| | |
|---|---|
| `t`, `now` | seconds since the shot began; `now` holds still for a whole frame |
| `b(n)` | the second of beat n in this shot; `len` is its length |
| `f`, `wide` | the canvas: `f.w`, `f.h`, `f.safe`, `f.minText`; `wide` is true in 16:9 |
| `c`, `brand`, `screens` | brand colours, the brand, and the captured product screens |

## The toolkit

- **Time:** `prog(t, at, seconds, ease.move)` from 0 to 1, `keys(t, [[0, 10], [1, 50]])`, `pop('saas')`, `lerp`, `clamp`. Easings:
  `enter`, `expo`, `exit`, `move`, `camera`, `pop`, `linear`.
- **Type:** `Title` fits its box and arrives by word or letter; `each` gives it another entrance. `Text` is one plain line.
- **Product:** `Product` is the whole window, and can swap to another screen region by region. `Piece` is one region on its own.
  `regionRect` says where a region is, `Cursor` is the pointer, `tap` its press.
- **Frame:** `Fill`, `Camera`, `Logo`, `tint`, `contrast`.
- **Sounds:** `whoosh`, `swish`, `click`, `pop`, `tick`, `riser`, `impact`, `chime`, `confirm`, `bloom`, `note` (climbs with `step`),
  `alert`, `drop` (falls with `step`). `at` is when the sound is loudest.
- **Music:** `energy` (0 sparse to 4 full, over time), `hush` (silences), `home` (the home chord lands here; use a downbeat) and
  `final` (the last chord, at the end of the video).

## Look at it

```bash
pnpm mgs sheet my-project -o sheet.jpg                              # the whole film
pnpm mgs sheet my-project --from 4 --to 5 --every 0.07 -o fast.jpg  # one fast moment
pnpm mgs check my-project                                           # reading time, safe area, size, overlap, contrast
```

Look at every transition closely. Most faults are in the half second between two shots.
