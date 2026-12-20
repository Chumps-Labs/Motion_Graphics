# Chumps Motion showcase

## Latest studies · 19 December 2026

These original renders demonstrate the current style tools and per-shot direction. The two launch films share a brief. Their scene implementations differ. The Qwen version was produced with harness feedback and corrections.

Video links open 720p previews of the original 1080p renders. Source projects contain the editable scene code.

### What changed since the early examples

The earlier projects established the shot pipeline and 2D/3D workflows. The December studies add per-shot media, material-specific motion and sound, and a shared character across six visual worlds. The second launch film tests the same direction with a local Qwen model using the harness feedback loop.


### Launch It

Directed agent · six media in one film. [Source project](../examples/six-ways/) · [Watch preview](assets/showcase/six-ways.mp4)

[![Launch It](assets/showcase/six-ways.jpg)](assets/showcase/six-ways.mp4)

```sh
pnpm mgs check examples/six-ways
pnpm mgs render examples/six-ways
```

### Launch It · Qwen

Local Qwen · same direction, separate scene implementation. [Source project](../examples/six-ways-qwen/) · [Watch preview](assets/showcase/six-ways-qwen.mp4)

[![Launch It · Qwen](assets/showcase/six-ways-qwen.jpg)](assets/showcase/six-ways-qwen.mp4)

```sh
pnpm mgs check examples/six-ways-qwen
pnpm mgs render examples/six-ways-qwen
```

### Give It Legs

Hand-drawn ink. [Source project](../examples/style-ink/) · [Watch preview](assets/showcase/give-it-legs.mp4)

[![Give It Legs](assets/showcase/give-it-legs.jpg)](assets/showcase/give-it-legs.mp4)

```sh
pnpm mgs check examples/style-ink
pnpm mgs render examples/style-ink
```

### Pull One Thread

Embroidery and thread. [Source project](../examples/style-thread/) · [Watch preview](assets/showcase/pull-one-thread.mp4)

[![Pull One Thread](assets/showcase/pull-one-thread.jpg)](assets/showcase/pull-one-thread.mp4)

```sh
pnpm mgs check examples/style-thread
pnpm mgs render examples/style-thread
```

### Twelve a Second

Printed animation. [Source project](../examples/style-print/) · [Watch preview](assets/showcase/twelve-a-second.mp4)

[![Twelve a Second](assets/showcase/twelve-a-second.jpg)](assets/showcase/twelve-a-second.mp4)

```sh
pnpm mgs check examples/style-print
pnpm mgs render examples/style-print
```

### Once Upon a Launch

Handmade materials. [Source project](../examples/style-handmade/) · [Watch preview](assets/showcase/once-upon-a-launch.mp4)

[![Once Upon a Launch](assets/showcase/once-upon-a-launch.jpg)](assets/showcase/once-upon-a-launch.mp4)

```sh
pnpm mgs check examples/style-handmade
pnpm mgs render examples/style-handmade
```

### This One Does Not Whisper

Liquid gloss. [Source project](../examples/style-gloss/) · [Watch preview](assets/showcase/this-one-does-not-whisper.mp4)

[![This One Does Not Whisper](assets/showcase/this-one-does-not-whisper.jpg)](assets/showcase/this-one-does-not-whisper.mp4)

```sh
pnpm mgs check examples/style-gloss
pnpm mgs render examples/style-gloss
```

## Earlier development examples

The original examples remain available for regression checks and to show the development journey. Start with the studies above for the latest visual work. Earlier examples cover built-in shots, custom scenes and the first 3D experiments.

| Example | Stage |
|---|---|
| [Tallyport](../examples/tallyport/) | Initial built-in shots |
| [Tallyport Film](../examples/tallyport-film/) | Custom scene rebuild |
| [Lastgood](../examples/lastgood/) | Directed custom scenes |
| [Even](../examples/even/) | Product storytelling |
| [Even 3D](../examples/even-3d/) | 3D experiments |
| [Tallyport Mixed](../examples/tallyport-mixed/) | Mixed 2D and 3D |
| [Library demo](../examples/library-demo/) | Asset library |

For the development record, see [progress](progress.md). Results depend on the brief and scene implementation. The newer studies add capabilities and visual variety; they do not replace every earlier example.

## Verification

All seven projects passed the quick structural checks, with palette warnings on the launch films, print and gloss. Full checks reported text overlap warnings in the first launch film. A browser startup timeout interrupted the remaining full-check run. The linked previews are the existing December renders.

