"""Motion in the research films, measured frame by frame (M5.5 T1).

For each film: optical flow 15 times a second at 320 px wide, split into camera motion (pan, zoom) and motion within the
picture; per shot, what kind of shot it is; per motion event, how long it lasts, where its speed peaks and the shape of its
speed curve (the easing that real editors used); and how long the picture holds still.

    venv-research/Scripts/python tools/research/motion.py <video folder> [...]     writes motion.json beside analysis.json
    venv-research/Scripts/python tools/research/motion.py --summary <folders...>  docs/research/motion.json and .md

Speeds are in frame widths per second, so films of any size compare. Research only: no footage leaves the research folder.
"""
import json, math, os, sys
import numpy as np
import cv2

SAMPLE_FPS = int(os.environ.get('MOTION_FPS', '30'))
WIDTH = 320
STILL = 0.006      # below this mean speed (frame widths a second) the picture is holding still
EVENT = 0.03       # a motion event: speed above this, and above a quarter of the shot's peak
PROFILE = 21       # points in a normalised speed curve


def flow_rows(video, bounds):
    cap = cv2.VideoCapture(video)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    step = max(1, round(fps / SAMPLE_FPS))
    dt = step / fps
    cuts = [b[0] for b in bounds[1:]]
    prev, rows, i = None, [], 0
    grid = None
    while True:
        if not cap.grab():
            break
        if i % step == 0:
            ok, frame = cap.retrieve()
            if not ok:
                break
            h = int(frame.shape[0] * WIDTH / frame.shape[1])
            g = cv2.cvtColor(cv2.resize(frame, (WIDTH, h), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
            t = i / fps
            if prev is not None and not any(abs(t - c) < dt * 1.5 for c in cuts):
                f = cv2.calcOpticalFlowFarneback(prev, g, None, 0.5, 3, 15, 3, 5, 1.2, 0)
                fx, fy = f[..., 0], f[..., 1]
                if grid is None:
                    ys, xs = np.mgrid[0:h, 0:WIDTH]
                    rx, ry = xs - WIDTH / 2, ys - h / 2
                    rn = np.hypot(rx, ry) + 1e-6
                    grid = (rx / rn, ry / rn, rn / (WIDTH / 2))
                ux, uy, rr = grid
                mag = np.hypot(fx, fy)
                tx, ty = float(np.median(fx)), float(np.median(fy))
                # A zoom moves points away from the centre in proportion to their distance from it.
                zoom = float(np.median(((fx - tx) * ux + (fy - ty) * uy) / np.maximum(rr, 0.2)))
                local = np.hypot(fx - tx, fy - ty)
                rows.append({
                    't': round(t, 3),
                    'speed': float(mag.mean()) / WIDTH / dt,
                    'pan': math.hypot(tx, ty) / WIDTH / dt,
                    'zoom': zoom / WIDTH / dt,
                    'local': float(np.percentile(local, 90)) / WIDTH / dt,
                    'area': float((mag > 0.35).mean()),
                    'luma': float(g.mean() / 255),
                })
            prev = g
        i += 1
    cap.release()
    return rows


def resample(v, n=PROFILE):
    if len(v) == 1:
        return [1.0] * n
    x = np.linspace(0, len(v) - 1, n)
    return [float(np.interp(p, range(len(v)), v)) for p in x]


def shot_stats(rows, start, end):
    rs = [r for r in rows if start <= r['t'] < end]
    out = {'start': round(start, 2), 'end': round(end, 2), 'length': round(end - start, 2)}
    if len(rs) < 3:
        return {**out, 'kind': 'short'}
    sp = np.array([r['speed'] for r in rs])
    sm = np.convolve(sp, np.ones(3) / 3, mode='same')
    pan = np.median([r['pan'] for r in rs])
    zoom = np.median([r['zoom'] for r in rs])
    local = np.median([r['local'] for r in rs])
    kind = 'still' if sm.mean() < STILL else 'push' if abs(zoom) > 0.004 and abs(zoom) * 3 > pan else 'pan' if pan > 0.01 and pan > local * 0.6 else 'motion'
    # Motion events: runs above the threshold; their speed curve, normalised, is the easing that was used.
    thr = max(EVENT, 0.25 * sm.max())
    events, run = [], []
    for k, v in enumerate(sm):
        if v > thr:
            run.append(k)
        elif run:
            events.append(run); run = []
    if run:
        events.append(run)
    evs = []
    dt = 1 / SAMPLE_FPS
    for e in events:
        a, b = max(0, e[0] - 1), min(len(sm) - 1, e[-1] + 1)
        seg = sm[a:b + 1]
        if len(seg) < 3:
            continue
        peak = int(np.argmax(seg))
        evs.append({'at': round(rs[a]['t'], 2), 'length': round(len(seg) * dt, 2), 'peak_at': round(peak / (len(seg) - 1), 3), 'peak_speed': round(float(seg.max()), 4), 'profile': [round(x / seg.max(), 3) for x in resample(list(seg))]})
    holds, still = [], 0
    for v in sm:
        if v < STILL:
            still += 1
        elif still:
            holds.append(round(still * dt, 2)); still = 0
    if still:
        holds.append(round(still * dt, 2))
    return {**out, 'kind': kind, 'speed': round(float(sm.mean()), 4), 'pan': round(float(pan), 4), 'zoom': round(float(zoom), 4), 'local': round(float(local), 4), 'luma': round(float(np.mean([r['luma'] for r in rs])), 3), 'events': evs, 'holds': holds}


def measure(folder):
    a = json.load(open(os.path.join(folder, 'analysis.json'), encoding='utf-8'))
    video = os.path.join(folder, 'video.mp4')
    if not os.path.exists(video):
        return None
    bounds = a['shots']['shot_bounds']
    rows = flow_rows(video, bounds)
    shots = [shot_stats(rows, s, e) for s, e in bounds]
    # The raw samples too, by column, so the analysis can be refined later without the video (it is deleted after measuring).
    samples = {k: [round(r[k], 4) for r in rows] for k in ('t', 'speed', 'pan', 'zoom', 'local', 'area', 'luma')}
    out = {'id': a['id'], 'duration': a['video']['duration_s'], 'sample_fps': SAMPLE_FPS, 'shots': shots, 'samples': samples}
    json.dump(out, open(os.path.join(folder, 'motion.json'), 'w', encoding='utf-8'), indent=1)
    return out


def refined_events(film):
    """Motion events from the raw samples: peaks found by prominence, each bounded where its speed falls back, at least
    0.2 s long. Each event's speed curve between its bases is its easing; where it peaks says its shape."""
    from scipy.signal import find_peaks, peak_widths
    sm = film.get('samples')
    if not sm:
        return None
    fps = film.get('sample_fps', 30)
    t = np.array(sm['t']); v = np.array(sm['speed'])
    out = []
    for shot in film['shots']:
        m = (t >= shot['start']) & (t < shot['end'])
        x = v[m]
        if len(x) < fps * 0.4:
            continue
        x = np.convolve(x, np.ones(5) / 5, mode='same')
        peaks, props = find_peaks(x, prominence=max(EVENT * 0.7, 0.3 * x.max()), distance=max(2, int(fps * 0.15)))
        if not len(peaks):
            continue
        w = peak_widths(x, peaks, rel_height=0.85)
        for k, pk in enumerate(peaks):
            a, b = int(w[2][k]), int(math.ceil(w[3][k]))
            if (b - a) / fps < 0.2:
                continue
            seg = x[a:b + 1]
            out.append({'length': round((b - a) / fps, 3), 'peak_at': round((pk - a) / max(1, b - a), 3), 'peak_speed': round(float(x[pk]), 4),
                        'camera': bool(np.median(np.array(sm['pan'])[m][a:b + 1]) > 0.5 * np.median(np.array(sm['local'])[m][a:b + 1])),
                        'profile': [round(y / seg.max(), 3) for y in resample(list(seg))]})
    return out


def q(v, ps=(10, 50, 90)):
    return [round(float(np.percentile(v, p)), 3) for p in ps] if len(v) else None


def summary(films, out_dir):
    shots = [s for f in films for s in f['shots'] if s.get('kind') not in (None, 'short')]
    refined = [refined_events(f) for f in films]
    events = [e for r in refined if r for e in r] or [e for s in shots for e in s.get('events', [])]
    with_samples = sum(1 for r in refined if r is not None)
    kinds = {}
    for s in shots:
        kinds[s['kind']] = kinds.get(s['kind'], 0) + s['length']
    total = sum(kinds.values()) or 1
    profile = np.median(np.array([e['profile'] for e in events]), axis=0).tolist() if events else []
    early = [e for e in events if e['peak_at'] < 0.4]
    late = [e for e in events if e['peak_at'] > 0.6]
    s = {
        'films': [f['id'] for f in films],
        'films with raw samples (refined events)': with_samples,
        'events': len(events),
        'shape shares: early peak (ease-out), middle (ease-in-out), late peak (ease-in)': [round(sum(1 for e in events if e['peak_at'] < 0.4) / max(1, len(events)), 3), round(sum(1 for e in events if 0.4 <= e['peak_at'] <= 0.6) / max(1, len(events)), 3), round(sum(1 for e in events if e['peak_at'] > 0.6) / max(1, len(events)), 3)],
        'median speed curve by shape (early, middle, late)': [[round(y, 3) for y in np.median(np.array([e['profile'] for e in events if lo <= e['peak_at'] < hi]), axis=0).tolist()] if any(lo <= e['peak_at'] < hi for e in events) else [] for lo, hi in ((0, 0.4), (0.4, 0.6001), (0.6001, 1.01))],
        'camera events share': round(sum(1 for e in events if e.get('camera')) / max(1, len(events)), 3),
        'shots': len(shots),
        'time share by shot kind': {k: round(v / total, 3) for k, v in sorted(kinds.items())},
        'motion event length s (p10, p50, p90)': q([e['length'] for e in events]),
        'where speed peaks in an event, 0 start to 1 end (p10, p50, p90)': q([e['peak_at'] for e in events]),
        'events peaking early (fast start, slow settle)': round(len(early) / max(1, len(events)), 3),
        'events peaking late (slow start, fast end)': round(len(late) / max(1, len(events)), 3),
        'median speed curve of an event, 21 points': [round(x, 3) for x in profile],
        'hold s (p10, p50, p90)': q([h for s in shots for h in s.get('holds', [])]),
        'shot speed, frame widths a second (p10, p50, p90)': q([s['speed'] for s in shots]),
        'push-in rate where pushing (p10, p50, p90)': q([s['zoom'] for s in shots if s['kind'] == 'push']),
        'events a shot (p10, p50, p90)': q([len(s.get('events', [])) for s in shots]),
    }
    os.makedirs(out_dir, exist_ok=True)
    json.dump(s, open(os.path.join(out_dir, 'motion.json'), 'w', encoding='utf-8'), indent=1)
    return s


if __name__ == '__main__':
    args = sys.argv[1:]
    if args and args[0] == '--summary':
        films = [json.load(open(os.path.join(f, 'motion.json'), encoding='utf-8')) for f in args[2:] if os.path.exists(os.path.join(f, 'motion.json'))]
        print(json.dumps(summary(films, args[1]), indent=1))
    else:
        for f in args:
            r = measure(f)
            print(f, 'no video' if r is None else f"{len(r['shots'])} shots")
