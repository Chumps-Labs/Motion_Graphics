# Automatic sound for product films

## Direct a shot

A shot of a mixer can contain a small catch, a motor running under load and a lid clicking home.
Use one cue for each visible event. Reuse the timing and speed functions already driving the picture.
The total duration of a sustained cue may span a cut.

```ts
// video.json uses music.score "auto". The scene imports foley from mgs.
cues: () => [
  foley(0.28, 'small selector knob turning', { duration: 0.2 }),
  foley(0.48, 'selector clicks into a notch'),
  foley(0.5, 'electric motor spins up', {
    duration: 3.5, motion: [0, 0.55, 0.84, 1, 1, 0.82, 0.32, 0],
  }),
]
```

For an event driven by a time function, sample the same function at regular points.
For a continuous turn with discrete notches, reuse the list of contact times from the animation.
The engine never invents a count of detents. The optional speed curve uses values from 0 to 1.
A motor described as starting up or coasting down gets a short ramp if it has a duration but no curve.

## Match and mix

- An exact ID selects the named action. Plain English goes through a deterministic word matcher. A local
  recording can match by its descriptive name. Otherwise the mechanism and material guide the choice.
  Similar mechanisms can share recordings. For example, a camera dial can use a catch recorded on a washer.
  That is an approximation. Use a project recording when the product has its own distinctive sound.
- A project take overrides a shared take with the same name. Different takes alternate in cue order per
  action. The engine can add a second layer for air through a rotor or the short ring of glass on landing.
  Projects may supply their own layer. The engine avoids adding it twice at the same time.
- The mixer treats the attack and tail of a click separately. A soft contact loses brightness and a
  sharp one keeps its leading edge at a lower overall level. This separation follows the principle
  described in [iZotope's guide to transient shaping](https://www.izotope.com/community/blog/6-times-transient-shaping-beats-compression).
  A motor changes playback speed, tone and harmonic content under load. Rubbing and writing retain the
  irregularities in the recording with a speed-dependent filter and control of isolated peaks.
- `role` selects `hero`, `detail` or `bed`. The main action gently lowers the other two groups.
  `energy` sets force, `distance` changes level, brightness and reflections, and `x` sets stereo position.
  A final loudness pass aims for -20 LUFS with true peaks below -1 dBTP. Gain limits keep a scene
  containing only a soft click or ambience from becoming artificially loud.
- Auto and exact Foley scores use recordings alone. Beat and picture scores still accept named recordings.
  Keep exact IDs and the original `foley` score when the source and its natural pitch must remain fixed.

## Share recordings across products

Make a folder for each licensed pack inside `MGS_HOME/sounds`. Place clean, individual WAV, FLAC, OGG, MP3
or M4A files next to a single `collection.json` in that folder. Record the real source and licence for the pack.
Keep any required credits with your project. Only use sounds you can use in the film.

```text
sounds/
  workshop/
    collection.json
    cord zip 01.wav
    cord zip 02.wav
    metal rattle loop.flac
```

```json
{ "source": "In-house workshop recordings", "licence": "own" }
```

Use descriptive filenames with a material or mechanism followed by the action. The matcher looks for
at least two meaningful words, including the last word, with simple English inflection handling.
Numbers group variations. The word `loop` marks a steady recording for repetition. A single
`foley(0.8, 'a short cord zips back')` can find the first two files on successive uses. Name the
sound once for the pack. The project needs no manifest entries for those files. Only selected audio
files enter the auto mix cache. A pack is local to that installation, so include any required recordings
and licence information when sharing the project with another machine.

## Review and limits

Run `pnpm mgs soundtrack <project> -o mix.wav --json`. Inspect `recordings` for the requested phrase,
matched file, source, timing, role, level trim, brightness and motion curve. Review `unmatched` for gaps
and listen to the master alongside the picture. `pnpm mgs check <project>` flags missing actions too.
For a gap, describe a physically plausible sound such as a dry metal rattle. If the action remains
unmatched, add an appropriate collection or leave it silent. A match only means a candidate exists.

This mode consumes timed descriptions and existing physical gestures. It does not read video pixels,
infer all motion from a shot summary or generate audio for every possible object. Negation, uncommon
materials, mixed actions in one phrase and ambiguous names can lead to a missed or incorrect match.
Use short descriptions. For unusual products or precisely engineered signatures, audition the closest
source at normal and low volume before approval.

The [original source ledger](../../packages/engine/assets/foley/manifest.json) and
[additional field recordings](../../packages/engine/assets/foley/field.json) include source locations,
credits and edits. The second set uses the [PDSounds archive](https://pdsounds.tuxfamily.org/license.txt).
