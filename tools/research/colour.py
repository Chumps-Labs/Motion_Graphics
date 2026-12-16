"""Colour in the research films, measured (M5.5): how top films spend colour, and how far ours are from them.

Reads frames from each film's contact sheets (frames/timeline_*.jpg, 4 x 4 tiles each, the timestamp label masked) or from a
video, and measures each frame in OKLab, a perceptual colour space:
- neutral: the share of pixels with almost no colour (chroma under 0.03);
- vivid: the share with strong colour (chroma over 0.12);
- hues: how many distinct vivid hues fill at least 2% of the frame;
- ground: the lightness and chroma of the frame's largest flat area (its background);
- sweep: in the smooth parts of the frame, how far the hue travels (a gradient through several colours sweeps far).

    venv-research/Scripts/python tools/research/colour.py --bar               the 32 craft films -> docs/research/colour.json
    venv-research/Scripts/python tools/research/colour.py --video <mp4> ...   our films, by the same measures
"""
import json, math, os, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image

VIDEOS = Path('D:/MotionSaaS/research/videos')
REPO = Path(__file__).resolve().parents[2]


def oklab(rgb):
    """sRGB (0-255, ... x 3) to OKLab."""
    c = rgb.astype(np.float32) / 255
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    l = 0.4122214708 * c[..., 0] + 0.5363325363 * c[..., 1] + 0.0514459929 * c[..., 2]
    m = 0.2119034982 * c[..., 0] + 0.6806995451 * c[..., 1] + 0.1073969566 * c[..., 2]
    s = 0.0883024619 * c[..., 0] + 0.2817188376 * c[..., 1] + 0.6299787005 * c[..., 2]
    l, m, s = np.cbrt(l), np.cbrt(m), np.cbrt(s)
    return np.stack([0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
                     1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
                     0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s], -1)


def tiles(sheet):
    """The frames of a 4 x 4 contact sheet, each without its gutter and its timestamp label."""
    im = np.asarray(Image.open(sheet).convert('RGB'))
    h, w = im.shape[:2]
    out = []
    for r in range(4):
        for c in range(4):
            y0, y1, x0, x1 = int(r * h / 4) + 6, int((r + 1) * h / 4) - 6, int(c * w / 4) + 6, int((c + 1) * w / 4) - 6
            t = im[y0:y1, x0:x1].copy()
            th, tw = t.shape[:2]
            if th < 40 or tw < 40:
                continue
            t = t[: int(th * 0.84)]  # the label sits along the bottom edge
            if t.reshape(-1, 3).std() < 1:  # an empty cell
                continue
            out.append(t)
    return out


def frame_metrics(rgb):
    small = np.asarray(Image.fromarray(rgb).resize((160, int(160 * rgb.shape[0] / rgb.shape[1]))))
    lab = oklab(small)
    L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]
    C = np.hypot(a, b)
    H = np.degrees(np.arctan2(b, a)) % 360
    n = C.size
    vivid = C > 0.12
    # Distinct vivid hues: 30-degree bins that hold at least 2% of the frame.
    hist = np.bincount((H[C > 0.08] // 30).astype(int), minlength=12)
    hues = int((hist >= 0.02 * n).sum())
    # The ground: the most common coarse colour cell.
    q = np.stack([np.round(L * 10), np.round(a * 20), np.round(b * 20)], -1).reshape(-1, 3)
    cells, counts = np.unique(q, axis=0, return_counts=True)
    top = cells[counts.argmax()]
    gmask = (q == top).all(1).reshape(L.shape)
    ground = {'share': round(float(gmask.mean()), 3), 'L': round(float(L[gmask].mean()), 3), 'C': round(float(C[gmask].mean()), 3)}
    # Sweep: in smooth, coloured parts of the frame, the spread of hue (a multi-colour gradient spreads far).
    gy, gx = np.gradient(L)
    smooth = (np.hypot(gx, gy) < 0.01) & (C > 0.04)
    if smooth.mean() > 0.05:
        ang = np.radians(H[smooth])
        R = math.hypot(float(np.cos(ang).mean()), float(np.sin(ang).mean()))
        sweep = round(math.degrees(math.sqrt(max(0.0, -2 * math.log(max(R, 1e-6))))), 1)  # circular spread, degrees
    else:
        sweep = 0.0
    return {'neutral': round(float((C < 0.03).mean()), 3), 'vivid': round(float(vivid.mean()), 3), 'hues': hues, 'ground': ground, 'sweep': sweep, 'smooth_colour': round(float(smooth.mean()), 3), 'L': round(float(L.mean()), 3)}


def film(frames):
    ms = [frame_metrics(f) for f in frames]
    q = lambda v, p: round(float(np.percentile(v, p)), 3)
    get = lambda k: [m[k] for m in ms]
    return {
        'frames': len(ms),
        'neutral share, median': q(get('neutral'), 50),
        'vivid share, median': q(get('vivid'), 50), 'vivid share, 90th percentile': q(get('vivid'), 90),
        'vivid hues a frame, median': q(get('hues'), 50), 'vivid hues a frame, 90th percentile': q(get('hues'), 90),
        'ground chroma, median': q([m['ground']['C'] for m in ms], 50), 'ground chroma, 90th percentile': q([m['ground']['C'] for m in ms], 90),
        'ground lightness, median': q([m['ground']['L'] for m in ms], 50),
        'frames whose ground is coloured (chroma over 0.06)': round(float(np.mean([m['ground']['C'] > 0.06 for m in ms])), 3),
        'hue sweep in smooth colour, 90th percentile': q(get('sweep'), 90),
        'frames with a colour gradient (smooth colour over 20% and sweep over 25 degrees)': round(float(np.mean([m['smooth_colour'] > 0.2 and m['sweep'] > 25 for m in ms])), 3),
        'per_frame': ms,
    }


def video_frames(path, n=32):
    tmp = Path('D:/MotionSaaS/tmp') / f'colour-{Path(path).stem}'
    tmp.mkdir(parents=True, exist_ok=True)
    dur = float(json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'json', path], capture_output=True, text=True).stdout)['format']['duration'])
    frames = []
    for k in range(n):
        out = tmp / f'{k:02d}.png'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{dur * (k + 0.5) / n:.3f}', '-i', path, '-frames:v', '1', '-vf', 'scale=480:-2', str(out)], check=True)
        frames.append(np.asarray(Image.open(out).convert('RGB')))
    return frames


def pooled(films):
    """The set's numbers: medians and 90th percentiles over all frames together."""
    ms = [m for f in films for m in f['per_frame']]
    return film_from_metrics(ms)


def film_from_metrics(ms):
    q = lambda v, p: round(float(np.percentile(v, p)), 3)
    return {
        'frames': len(ms),
        'neutral share, median': q([m['neutral'] for m in ms], 50),
        'vivid share, median': q([m['vivid'] for m in ms], 50), 'vivid share, 90th percentile': q([m['vivid'] for m in ms], 90),
        'vivid hues a frame, median': q([m['hues'] for m in ms], 50), 'vivid hues a frame, 90th percentile': q([m['hues'] for m in ms], 90),
        'ground chroma, median': q([m['ground']['C'] for m in ms], 50), 'ground chroma, 90th percentile': q([m['ground']['C'] for m in ms], 90),
        'ground lightness, median': q([m['ground']['L'] for m in ms], 50),
        'frames whose ground is coloured (chroma over 0.06)': round(float(np.mean([m['ground']['C'] > 0.06 for m in ms])), 3),
        'hue sweep in smooth colour, 90th percentile': q([m['sweep'] for m in ms], 90),
        'frames with a colour gradient (smooth colour over 20% and sweep over 25 degrees)': round(float(np.mean([m['smooth_colour'] > 0.2 and m['sweep'] > 25 for m in ms])), 3),
    }


if __name__ == '__main__':
    args = sys.argv[1:]
    if args and args[0] == '--bar':
        sys.path.insert(0, str(REPO / 'tools' / 'research'))
        from fetch_motion_set import MOTION_SET
        films = {}
        for id in MOTION_SET:
            frames = [t for s in sorted((VIDEOS / id / 'frames').glob('timeline_*.jpg')) for t in tiles(s)]
            films[id] = film(frames)
        out = {'bar': pooled(list(films.values())), 'films': {k: {kk: vv for kk, vv in v.items() if kk != 'per_frame'} for k, v in films.items()}}
        (REPO / 'docs' / 'research' / 'colour.json').write_text(json.dumps(out, indent=1) + '\n', encoding='utf-8')
        print(json.dumps(out['bar'], indent=1))
    elif args and args[0] == '--video':
        for p in args[1:]:
            f = film(video_frames(p))
            print(p, json.dumps({k: v for k, v in f.items() if k != 'per_frame'}))
