# motion_saas (working name)

An AI-native motion-graphics studio for product launch videos: SaaS and app launches, feature
announcements, changelog videos, Product Hunt / X / LinkedIn launch posts, landing-page hero loops and
App Store previews. It is an offshoot of Chumps Lab Studio.

Two front doors:
1. **CLI, MCP server and REST API**: any AI agent can drive it end to end (brief → brand kit → script →
   storyboard → render → check → export).
2. **Subscription web app**: for founders and marketers who aren't editors.

> **Status:** Phase 1 (hype corpus) and Phase 2 (craft + market) research in progress, started 2026-12-10.
> See [`docs/progress.md`](docs/progress.md).

## Where things live

| What | Where |
|---|---|
| The brief (scope and ground rules; authoritative) | [`KICKOFF.md`](KICKOFF.md) |
| Progress log | [`docs/progress.md`](docs/progress.md) |
| Phase reports for the owner | [`docs/reports/`](docs/reports/) |
| Research: Phase 1 hype corpus, Phase 2 craft + market | [`docs/research/`](docs/research/) |
| Research tooling (video analysis, metrics pulls) | [`tools/research/`](tools/research/) |
| Anything borrowed from Chumps Lab Studio, with its origin | [`docs/provenance.md`](docs/provenance.md) |
| Heavy files: research videos, frames, renders, caches, venvs | `D:\MotionSaaS\{research,renders,cache,tmp}` (never in git) |

## Ground rules (short form; KICKOFF.md wins on any conflict)

- No spending, accounts, API keys, public publishing or deploys, or emails without the owner's explicit OK.
- Research footage stays research: never redistributed, and never used in the product, templates or demos.
- `C:\Users\Parth\Desktop\vid_editor_claude` is read-only: copy ideas from it, never write to it.
- Dev servers use ports 5100–5199. Never touch 8080, 4173–4176 or 4190. Never read or print `.env` files.
- Renders and tests run with TEMP/TMP pointed at `D:\MotionSaaS\tmp` and clean up after themselves.
