"""Quality checks on the benchmark outputs. Run after repeat.sh and frames.sh.
  colour   decoded brand colours in the MP4s against the values the scene asked for
  frames   pixel identity between PNG sequences: same engine twice (determinism) and engine against engine
  sync     where the 2.0 s picture cut and the 2.0 s bell land in each MP4
"""
import json, subprocess, sys
from pathlib import Path
import cv2
import numpy as np

W = Path('D:/MotionSaaS/tmp/engine-test'); O = W / 'out'
COLOURS = {'cobalt background': ((60, 60), (27, 52, 232)), 'sun CTA pill': ((572, 666), (255, 198, 46))}


def frame(path, n):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-vf', f'select=eq(n\\,{n})', '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(1080, 1920, 3)


def luma(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-vf', 'scale=96:54', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, 54 * 96).astype(float)


def audio(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32)


def lag_ms(a, ref):
    """Offset of the encoded audio against the source WAV, by cross-correlation over 1-4 s."""
    s = slice(48000, 48000 * 4)
    n = 1 << 19
    c = np.fft.irfft(np.fft.rfft(a[s], n) * np.conj(np.fft.rfft(ref[s], n)), n)
    k = int(np.argmax(c))
    return round((k if k < n // 2 else k - n) / 48, 2)


def compare(a, b):
    fa, fb = sorted(a.glob('*.png')), sorted(b.glob('*.png'))
    same, mx, psnr = 0, 0, []
    for x, y in zip(fa, fb):
        p, q = cv2.imread(str(x)).astype(int), cv2.imread(str(y)).astype(int)
        d = np.abs(p - q)
        same += int(d.max() == 0)
        mx = max(mx, int(d.max()))
        mse = float((d ** 2).mean())
        psnr.append(99.0 if mse == 0 else 10 * np.log10(255 ** 2 / mse))
    return {'frames': len(psnr), 'counts': [len(fa), len(fb)], 'identical': same, 'max_diff': mx,
            'psnr_min': round(min(psnr), 1), 'psnr_median': round(float(np.median(psnr)), 1), 'worst_frame': int(np.argmin(psnr))}


out = {}
ref = audio(W / 'html/assets/beat.wav')
for name in ('own', 'hf', 'remotion', 'own_png'):
    f = O / f'{name}.mp4'
    if not f.exists():
        continue
    im = frame(f, 290)
    y = luma(f)
    cut = int(np.argmax(np.abs(np.diff(y[40:80].mean(1))))) + 41
    out[name] = {'colour': {k: {'got': im[p[1], p[0]].tolist(), 'want': list(c), 'max_channel_error': int(np.abs(im[p[1], p[0]].astype(int) - c).max())} for k, (p, c) in COLOURS.items()},
                 'cut_frame': cut, 'audio_lag_ms': lag_ms(audio(f), ref), 'frames': len(y), 'mb': round(f.stat().st_size / 1e6, 2)}
F = W / 'frames'
if F.exists():
    for a, b in (('own_a', 'own_b'), ('own_soft_a', 'own_soft_b'), ('hf_a', 'hf_b'), ('remotion_a', 'remotion_b'), ('own_a', 'hf_a'), ('own_a', 'remotion_a'), ('hf_a', 'remotion_a')):
        if (F / a).exists() and (F / b).exists():
            out[f'{a} vs {b}'] = compare(F / a, F / b)
(W / 'measure.json').write_text(json.dumps(out, indent=1))
print(json.dumps(out, indent=1))
