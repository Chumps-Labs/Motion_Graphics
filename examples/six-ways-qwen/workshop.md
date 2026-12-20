Every style draws the same character, the Thing, with a component of its own, so that `open`, `launch` and `ascent` can put all six side by side. So each of the
six style files (draw, sew, print, build, pour, machine) exports two things besides its scene:

```tsx
export interface ThingProps {
  t: number;                // seconds, already held for things drawn or moved by hand
  x: number; y: number;     // the middle of its window, in px of the frame
  w: number;                // the width of its window, in px. Everything else is measured in w, as the direction's table says
  look?: [number, number];  // where the pupils are: x right, y down, -1 to 1
  lids?: number;            // 0 open, 1 shut
  bars?: number[];          // six numbers, 0 to 1: how much of its full height each bar has
  eyes?: number;            // 0 no eyes yet, 1 there
  fins?: number;            // 0 no fins, 1 there
}
export function Thing(p: ThingProps) { ... }   // only the character, on nothing: a layer as big as the frame, complete in itself
export function Ground({ t }: { t: number }) { ... }   // only this style's background, filling the frame
```

`Thing` must work wherever it is put, with nothing round it: in ink it returns its own `<Sketch>`, in thread its own `<Sewing>` without a cloth, in print its own
passes, in a 3D style its own `<Three>`.

Make the Thing anew in every style file, out of that style's own material: in steel it is steel, in gloss it is gloss. Never bring in another style's Thing to stand
in for it. (`./print` may use `Ground` and `Thing` of `./sew` for the cloth that its first roller covers, and `./build` may use those of `./print` for the poster that
is torn: there the other style is really in the picture.) Only `open`, `launch` and `ascent` bring in all six.

The scene itself uses them too. In a 3D style, `Thing` contains its own `<Three>` layer; let 1 unit be 100 px at z = 0, and look at it from straight ahead and far
away, so that it lands exactly where x, y and w say: `<View f={f} fov={10.29} at={[0, 0, 60]} to={[0, 0, 0]} />`, with the frame's middle (960, 540) at (0, 0).
