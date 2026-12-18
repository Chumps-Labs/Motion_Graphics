"""How sound and picture fit together in the research films (M5.5, sound).

For each film its soundtrack is measured against the picture we already measured (shot bounds in analysis.json, motion speed
30 times a second in motion.json): do hits land on cuts and on the moments things move, does the sound swell with the speed of
the motion, how much breath comes before a hit, how long it rings, how the level travels through the film, how much lives in
the sub and at the sides, and whether there is a steady beat at all.

    venv-research/Scripts/python tools/research/sound.py --fetch [--keep]     the 32 craft films: sound only, then deleted
    venv-research/Scripts/python tools/research/sound.py <folder> [...]       folders holding audio.* or video.mp4
    venv-research/Scripts/python tools/research/sound.py --summary            docs/research/sound/sound.json

Every share is set against chance: the same test with the picture's times shifted around the film, 300 times. Research only: no
soundtrack leaves the research folder, and only the numbers are kept.
"""
import glob, json, os, subprocess, sys
from pathlib import Path

import numpy as np

REPO = Path(__file__).resolve().parents[2]
VIDEOS = Path('D:/MotionSaaS/research/videos')
CACHE = Path('D:/MotionSaaS/cache')
SR, HOP = 48000, 480          # 10 ms steps
BANDS = {'sub': (20, 60), 'bass': (60, 150), 'low-mid': (150, 500), 'mid': (500, 2000), 'high-mid': (2000, 6000), 'air': (6000, 16000)}
OCTAVES = [31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]


def decode(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-map', '0:a:0', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)


def ebur(path):
    log = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(path), '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True, errors='replace').stderr
    s = log[log.rfind('Summary:'):]
    get = lambda k: next((float(l.split()[1]) for l in s.splitlines() if l.strip().startswith(k)), None)
    return {'lufs': get('I:'), 'lra': get('LRA:'), 'peak': get('Peak:')}


def db(x):
    return 10 * np.log10(np.maximum(x, 1e-12))


def spectrogram(x, n=2048):
    """Power in each 10 ms step, by frequency, of mid and side."""
    w = np.hanning(n)
    steps = max(1, (len(x) - n) // HOP)
    mid, side = (x[:, 0] + x[:, 1]) / 2, (x[:, 0] - x[:, 1]) / 2
    idx = np.arange(n)[None, :] + HOP * np.arange(steps)[:, None]
    out = []
    for s in (mid, side):
        p = np.empty((steps, n // 2 + 1), np.float32)
        for a in range(0, steps, 2000):
            p[a:a + 2000] = np.abs(np.fft.rfft(s[idx[a:a + 2000]] * w, axis=1)) ** 2 / (w ** 2).sum()
        out.append(p)
    return out[0], out[1], np.fft.rfftfreq(n, 1 / SR), (np.arange(steps) * HOP + n / 2) / SR


def band(p, f, lo, hi):
    return p[:, (f >= lo) & (f < hi)].sum(axis=1)


def smooth(v, n):
    return np.convolve(v, np.ones(n) / n, mode='same') if n > 1 else v


def onsets(p, f, t):
    """Sudden rises over all bands (log spectral flux), and how strong each is."""
    from scipy.signal import find_peaks
    edges = np.geomspace(30, 16000, 41)
    e = np.stack([band(p, f, a, b) for a, b in zip(edges[:-1], edges[1:])], axis=1)
    top = np.percentile(e.sum(axis=1), 99) + 1e-12
    l = np.log1p(e / top * 2000)
    flux = np.maximum(0, l[3:] - l[:-3]).mean(axis=1)
    flux = np.concatenate([np.zeros(3), flux])
    floor = smooth(flux, 101)
    peaks, pr = find_peaks(flux - floor, prominence=max(0.05, 0.18 * np.percentile(flux, 99)), distance=6)
    # The flux at step k compares k with k-3, so the sound began about a step and a half before.
    return t[peaks] - 0.015, pr['prominences'], flux


def near(times, marks, window):
    if not len(times) or not len(marks):
        return 0.0
    i = np.searchsorted(marks, times)
    d = np.minimum(np.abs(times - marks[np.clip(i, 0, len(marks) - 1)]), np.abs(times - marks[np.clip(i - 1, 0, len(marks) - 1)]))
    return float((d <= window).mean())


def lift(times, marks, window, total, rnd):
    """The share of picture moments with a sound within `window`, and what chance alone would give."""
    times = np.asarray(times, float)
    if len(times) < 4 or len(marks) < 4:
        return None
    seen = near(times, marks, window)
    chance = float(np.mean([near(np.sort((times + rnd.uniform(0.4, total - 0.4)) % total), marks, window) for _ in range(300)]))
    return {'share': round(seen, 3), 'chance': round(chance, 3), 'n': len(times)}


def follows(speed_t, speed, env_t, env, rnd):
    """How closely the level of the sound follows the speed of the picture, against 300 shifted pairings. Slow trends are taken out."""
    g = np.arange(speed_t[0], min(speed_t[-1], env_t[-1]), 1 / 30)
    if len(g) < 120:
        return None
    a = np.interp(g, speed_t, speed)
    b = np.interp(g, env_t, env)
    de = lambda v: (lambda w: (w - w.mean()) / (w.std() + 1e-9))(smooth(v, 5) - smooth(v, 61))
    a, b = de(np.sqrt(np.maximum(a, 0))), de(b)
    lags = range(-6, 7)
    best = lambda u, v: max(float(np.mean(u[max(0, k):len(u) + min(0, k)] * v[max(0, -k):len(v) - max(0, k)])) for k in lags)
    r = best(a, b)
    null = [best(a, np.roll(b, int(rnd.integers(45, len(b) - 45)))) for _ in range(300)]
    return {'r': round(r, 3), 'chance95': round(float(np.percentile(null, 95)), 3)}


def measure(folder):
    folder = Path(folder)
    src = next((Path(p) for p in glob.glob(str(folder / 'audio.*'))), folder / 'video.mp4')
    if not src.exists():
        return None
    rnd = np.random.default_rng(7)
    x = decode(src)
    if len(x) < SR * 4:
        return None
    total = len(x) / SR
    mid, side, f, t = spectrogram(x)
    p = mid + side
    level = db(p.sum(axis=1))
    loud = np.percentile(level, 95)
    on, strength, flux = onsets(p, f, t)
    strong = on[strength >= np.percentile(strength, 60)] if len(on) else on

    out = {'id': folder.name, 'duration': round(total, 2), **ebur(src)}
    # ---- level through the film
    s = np.array([level[i:i + 40].mean() for i in range(0, len(level) - 40, 40)])
    out['quiet_to_loud_db'] = round(float(np.percentile(s, 95) - np.percentile(s, 10)), 1)
    out['silent_share'] = round(float((level < loud - 40).mean()), 3)
    out['first_second_db'] = round(float(level[:100].mean() - loud), 1)
    thirds = np.array_split(level, 10)
    out['level_by_tenth'] = [round(float(db(np.mean(10 ** (v / 10)))) - float(loud), 1) for v in thirds]
    # ---- spectrum and width
    tot = p.sum()
    out['octaves_db'] = [round(float(db(p[:, (f >= c / 2 ** 0.5) & (f < c * 2 ** 0.5)].sum() / tot)), 1) for c in OCTAVES]
    out['side_to_mid_db'] = {k: round(float(db(band(side, f, *b).sum() / (band(mid, f, *b).sum() + 1e-12))), 1) for k, b in BANDS.items()}
    # ---- hits, and what comes before and after them
    out['onsets_per_s'] = round(len(on) / total, 2)
    out['strong_per_s'] = round(len(strong) / total, 2)
    hits = on[np.argsort(-strength)[:max(6, int(total / 4))]] if len(on) else []
    dips, builds, rings = [], [], []
    for h in hits:
        i = int(round(h * SR / HOP)) - 2
        if i < 120 or i + 150 > len(level):
            continue
        before = np.median(level[i - 120:i - 30])
        dips.append(float(before - level[i - 12:i - 1].mean()))
        builds.append(float(level[i - 12:i - 1].mean() - level[i - 120:i - 90].mean()))
        top = level[i:i + 12].max()
        tail = np.nonzero(level[i:i + 400] < top - 12)[0]
        rings.append(float(tail[0] * HOP / SR) if len(tail) else 4.0)
    if dips:
        out['hit'] = {'n': len(dips), 'breath_share': round(float(np.mean(np.array(dips) >= 6)), 2), 'build_share': round(float(np.mean(np.array(builds) >= 4)), 2), 'ring_s': [round(float(np.percentile(rings, q)), 2) for q in (25, 50, 75)]}
    # sub hits: the lowest octave jumping up from the floor of the two seconds before it
    sub = db(smooth(band(p, f, 20, 60), 5))
    base = np.array([np.percentile(sub[max(0, i - 200):i + 1], 30) for i in range(len(sub))])
    from scipy.signal import find_peaks
    sp, _ = find_peaks(sub, height=np.percentile(sub, 99) - 12, prominence=10, distance=40)
    out['sub_hits_per_min'] = round(len([i for i in sp if sub[i] - base[i] > 10]) / total * 60, 1)
    out['sub_share_of_time'] = round(float((sub > np.percentile(sub, 99) - 18).mean()), 2)
    # ---- is there a beat? How regular the onsets are, at the best period between 60 and 180 BPM.
    fl = flux - smooth(flux, 201)
    ac = np.correlate(fl, fl, 'full')[len(fl) - 1:]
    ac = ac / (ac[0] + 1e-12)
    lo, hi = int(60 / 180 * SR / HOP), int(60 / 60 * SR / HOP)
    k = lo + int(np.argmax(ac[lo:hi]))
    out['beat'] = {'bpm': round(60 / (k * HOP / SR), 1), 'clarity': round(float(ac[k]), 3)}
    # ---- sound against picture
    a = folder / 'analysis.json'
    if a.exists():
        bounds = json.load(open(a, encoding='utf-8'))['shots']['shot_bounds']
        cuts = np.array([b[0] for b in bounds[1:]])
        out['cuts'] = len(cuts)
        out['cut_hit'] = lift(cuts, strong, 0.05, total, rnd)
        out['cut_any'] = lift(cuts, on, 0.05, total, rnd)
        hp = db(band(p, f, 1500, 9000))
        pre = [hp[int(c * 100) - 20:int(c * 100) - 2].mean() - hp[int(c * 100) - 90:int(c * 100) - 50].mean() for c in cuts if 1 < c < total - 1]
        out['swell_into_cut_db'] = round(float(np.median(pre)), 1) if pre else None
    m = folder / 'motion.json'
    if m.exists():
        mo = json.load(open(m, encoding='utf-8'))
        ev = [(e['at'], e['at'] + e['length'] * e['peak_at'], e['at'] + e['length']) for sh in mo['shots'] for e in sh.get('events', []) if 0.15 <= e['length'] <= 2.5]
        if ev:
            for name, col in (('move_starts', 0), ('move_peaks', 1), ('move_lands', 2)):
                out[name] = lift([e[col] for e in ev], on, 0.05, total, rnd)
        sm = mo.get('samples')
        if sm and len(sm['t']) > 100:
            st, sv = np.array(sm['t']), np.array(sm['speed'])
            out['follows'] = {k: follows(st, sv, t, db(band(p, f, *b)), rnd) for k, b in {**BANDS, 'all': (20, 16000)}.items()}
            # What the sound does in the fastest tenth of the film's motion against its stillest third.
            lv = np.interp(st, t, level)
            hv = np.interp(st, t, db(band(p, f, 1500, 9000)))
            fast, still = sv >= np.percentile(sv, 90), sv <= np.percentile(sv, 33)
            out['fast_minus_still_db'] = [round(float(lv[fast].mean() - lv[still].mean()), 1), round(float(hv[fast].mean() - hv[still].mean()), 1)]
    json.dump(out, open(folder / 'sound.json', 'w', encoding='utf-8'), indent=1)
    return out


def fetch(keep):
    sys.path.insert(0, str(Path(__file__).parent))
    from fetch_motion_set import MOTION_SET
    from concurrent.futures import ThreadPoolExecutor
    corpus = {v['id']: v for v in json.load(open(REPO / 'docs/research/corpus.json', encoding='utf-8'))['videos']}
    env = {**os.environ, 'TEMP': 'D:\\MotionSaaS\\tmp', 'TMP': 'D:\\MotionSaaS\\tmp'}
    ytdlp = CACHE / 'venv-research' / 'Scripts' / 'yt-dlp.exe'

    def get(id):
        d = VIDEOS / id
        if (d / 'sound.json').exists() or glob.glob(str(d / 'audio.*')):
            return id, None
        url = next((u['url'] for u in corpus[id]['urls'] if u.get('primary')), corpus[id]['urls'][0]['url'])
        r = subprocess.run([str(ytdlp), '--cache-dir', str(CACHE / 'yt-dlp'), '--js-runtimes', 'node', '--no-playlist', '--no-progress', '-o', str(d / 'audio.%(ext)s'), '-f', 'ba/b[height<=480]/b', url], capture_output=True, text=True, env=env, timeout=900)
        return id, None if glob.glob(str(d / 'audio.*')) else r.stderr.strip()[-200:]

    with ThreadPoolExecutor(3) as pool:
        for id, err in pool.map(get, MOTION_SET):
            if err:
                print(id, 'failed:', err, flush=True); continue
            d = VIDEOS / id
            if not (d / 'sound.json').exists():
                m = measure(d)
                print(id, 'measured' if m else 'no sound', flush=True)
            if not keep:
                for p in glob.glob(str(d / 'audio.*')):
                    os.remove(p)


def summary():
    films = [json.load(open(p, encoding='utf-8')) for p in sorted(glob.glob(str(VIDEOS / '*' / 'sound.json')))]
    out = REPO / 'docs/research/sound'
    out.mkdir(exist_ok=True)
    json.dump({'films': films}, open(out / 'sound.json', 'w', encoding='utf-8'), indent=1)
    print(len(films), 'films')


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if '--fetch' in sys.argv:
        fetch('--keep' in sys.argv)
    if '--summary' in sys.argv:
        summary()
    for a in args:
        print(json.dumps(measure(a), indent=1))
