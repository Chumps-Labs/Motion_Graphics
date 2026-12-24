# Contributing

## Set up

Node.js 24 or newer, pnpm and FFmpeg.

```bash
pnpm install
```

## Check your work

```bash
pnpm check
```

type-checks and runs every test, about five minutes because it renders real video. Every push runs the quick half, on Linux: `pnpm typecheck` and `pnpm test:fast`.

## Rules that keep it working

- **A render reads the project's files and nothing else.** No network, no clock, no randomness.
- **A new default never changes a finished film.** It goes into the files new projects start with.
- **What the engine guesses, it says.**
- **Only what may be sold.** Music, sounds, fonts and assets need a licence that allows it. Note where borrowed code or assets came from in [`docs/provenance.md`](docs/provenance.md).
- **No real brands.** Demos use invented products, and no other company's footage is redistributed.
- Dev servers use ports 5100 to 5199. Never read or print an `.env` file.
- Videos, caches and temporary files stay out of git.
- When commands change, run `node tools/docs/commands.mjs`.

## Read first

[`KICKOFF.md`](KICKOFF.md) has the scope and ground rules and wins any disagreement. [`docs/plan.md`](docs/plan.md) has the design, [`docs/handoff.md`](docs/handoff.md) where things stand, and [`docs/architecture.md`](docs/architecture.md) how the parts fit.
