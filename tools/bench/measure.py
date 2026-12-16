"""A bench round measured with the same tool as the bar (M5.5 T2): how far our films are from the 32 craft films.

    venv-research/Scripts/python tools/bench/measure.py <round>

For each film: its shot bounds from the plan (mgs inspect), motion measured by tools/research/motion.py, then the same
summary as the bar's, per maker. Writes D:\\MotionSaaS\\bench\\<round>\\measured.json and .md. Counts, never scores.
"""
import json, os, shutil, subprocess, sys
from pathlib import Path
import numpy as np

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / 'tools' / 'research'))
import motion  # noqa: E402
from fetch_motion_set import MOTION_SET  # noqa: E402

ROOT = Path(os.environ.get('MGS_BENCH', 'D:/MotionSaaS/bench'))
VIDEOS = Path('D:/MotionSaaS/research/videos')
ENV = {**os.environ, 'TEMP': 'D:\\MotionSaaS\\tmp', 'TMP': 'D:\\MotionSaaS\\tmp'}


def prepare(project: Path, into: Path):
    out = next(iter(sorted((project / 'out').glob('*16x9.mp4'))), None)
    if out is None:
        return None
    r = subprocess.run(['node', str(REPO / 'apps/cli/src/main.ts'), 'inspect', str(project), '--json'], capture_output=True, text=True, env=ENV)
    d = json.loads(r.stdout)
    shots = (d.get('data') or d)['shots']
    into.mkdir(parents=True, exist_ok=True)
    video = into / 'video.mp4'
    if not video.exists():
        shutil.copyfile(out, video)
    bounds = [[s['start'], s['end']] for s in shots]
    json.dump({'id': into.name, 'video': {'duration_s': bounds[-1][1]}, 'shots': {'shot_bounds': bounds}}, open(into / 'analysis.json', 'w'))
    return into


def measures(films):
    """The numbers the bar is read in, for a set of measured films."""
    shots = [s for f in films for s in f['shots'] if s.get('kind') not in (None, 'short')]
    events = [e for f in films for e in (motion.refined_events(f) or [])]
    q = lambda v, p=50: round(float(np.percentile(v, p)), 3) if len(v) else None
    lengths = [s['length'] for f in films for s in f['shots'] if s['length'] > 0.2]
    ratios = [max(a, b) / min(a, b) for f in films for a, b in zip([s['length'] for s in f['shots']], [s['length'] for s in f['shots']][1:]) if min(a, b) > 0]
    still = sum(s['length'] for s in shots if s['kind'] == 'still') / max(1e-9, sum(s['length'] for s in shots))
    holds = [h for s in shots for h in s.get('holds', [])]
    return {
        'films': len(films),
        'move length s, median': q([e['length'] for e in events]),
        'moves a second of film': round(len(events) / max(1e-9, sum(f['shots'][-1]['end'] for f in films)), 3),
        'moves: early, middle, late peak': ' / '.join(f'{round(100 * float(np.mean(x)))}%' for x in ([e['peak_at'] < 0.4 for e in events], [0.4 <= e['peak_at'] <= 0.6 for e in events], [e['peak_at'] > 0.6 for e in events])) if events else None,
        'motions a shot, median': q([len([e for e in (motion.refined_events({**f, 'shots': [s]}) or [])]) for f in films for s in f['shots']]),
        'share of time fully still': round(still, 3),
        'still stretch s, 90th percentile': q(holds, 90),
        'shot length s, median': q(lengths),
        'neighbouring shots differ by, median': q(ratios),
        'neighbouring shots within 10%': round(float(np.mean([r < 1.1 for r in ratios])), 3) if ratios else None,
        'picture speed, median': q([s['speed'] for s in shots]),
    }


def main():
    rnd = sys.argv[1]
    base = ROOT / rnd
    bar = [json.load(open(VIDEOS / i / 'motion.json', encoding='utf-8')) for i in MOTION_SET]
    result = {'bar (32 craft films)': measures(bar)}
    per_film = {}
    for maker in sorted(p.name for p in base.iterdir() if p.is_dir() and p.name in ('qwen', 'sonnet', 'claude', 'opus')):
        films = []
        for brief in sorted(p.name for p in (base / maker).iterdir() if p.is_dir()):
            folder = prepare(base / maker / brief, base / 'measure' / f'{maker}-{brief}')
            if folder is None:
                continue
            if not (folder / 'motion.json').exists():
                motion.measure(str(folder))
            f = json.load(open(folder / 'motion.json', encoding='utf-8'))
            films.append(f)
            per_film[f'{maker} {brief}'] = measures([f])
        result[maker] = measures(films)
    json.dump({'makers': result, 'films': per_film}, open(base / 'measured.json', 'w'), indent=1)
    keys = list(result['bar (32 craft films)'].keys())
    cols = list(result.keys())
    md = [f'# {rnd}, measured against the bar', '', 'Measured with tools/research/motion.py, the same tool as the 32 bar films. Counts, not scores.', '',
          '| Measure | ' + ' | '.join(cols) + ' |', '|---|' + '---|' * len(cols)]
    for k in keys:
        md.append(f'| {k} | ' + ' | '.join(str(result[c].get(k)) for c in cols) + ' |')
    (base / 'measured.md').write_text('\n'.join(md) + '\n', encoding='utf-8')
    print('\n'.join(md))


if __name__ == '__main__':
    main()
