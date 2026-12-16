# Showcase: the Chumps Motion teaser (2026-12-17)

The same brief, brand (Chumps Lab's own, `"owned": true`) and two real screens (Chumps Lab Studio's editor, from its own
screenshot; Chumps Motion's storyboard page, captured), made twice. Films: `D:\MotionSaaS\showcase\index.html`.

- **Qwen 4 35B through `mgs plan --guided`:** about 36 s, built-in shots only. The treatment was strong (a yellow line that
  travels and returns changed, a teaser that withholds, a hush before the reveal), but built-in shots could not draw the line,
  so the film opens on a still window. The harness caught an invented number and rushed captions; the director gave words room.
  Its look at its own storyboard answered in prose, not JSON, twice.
- **An Opus 5.5 agent at max effort:** 24 s, five custom scenes (2D and 3D), the red playhead travelling through the film.

## What held the makers back, for the next work

| Found by | Problem | Status |
|---|---|---|
| Opus | the engine's seam moved a custom scene's own ground, showing the black stage | fixed: seams are opt-in for custom scenes (`seams: 'engine'`) |
| Opus | a swish at every cut, even into a deliberate silence | fixed: no engine swish where a custom scene meets a cut |
| Opus | text carried across a cut is judged as new, unread copy; contrast measured over its hidden part | open |
| Opus | no 3D version of the layered screen (`ui-layers`); built by hand in three.js | open: a T5 building block |
| Opus | no helper to place 2D text against a 3D point, or to measure text width | open: T5 |
| Opus | screens are only as sharp as their source; no resolution check in custom scenes | open |
| Both | brand names inside captured screens ("Ledgerly", our test project, may be a real company's name) | open: a check for names on screens |
| Opus | agents can't hear the music: a readable summary of each section would help | open |
| Opus | every look is slow (a sheet or still 60-90 s; `check --quick` about 55 s once custom scenes exist, as it builds them) | open |
| Opus | render workers are chosen by RAM, not by free GPU memory while a local model holds most of it | open |
| Qwen | the treatment asked for a drawn, travelling line no built-in shot can make | open: T5 parts for weak models |
| Qwen | its look at the storyboard answers in prose | open: a simpler, smaller question |
