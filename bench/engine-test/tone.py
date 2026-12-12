"""Our own test music: 120 BPM kick, hat, bass pad, and a bright hit on each scene change (2, 6 and 8 s)."""
import numpy as np, wave, sys
SR = 48000; N = SR * 10; t = np.arange(N) / SR; rng = np.random.default_rng(1); x = np.zeros(N)
def put(at, s): i = int(at * SR); x[i:i + len(s)] += s[:N - i]
def env(n, d): return np.exp(-np.arange(n) / SR / d)
for b in range(20):
    n = int(.28 * SR); f = 48 + 90 * np.exp(-np.arange(n) / SR / .03)
    put(b * .5, .55 * np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, .09))
    n = int(.06 * SR); put(b * .5 + .25, .07 * rng.standard_normal(n) * env(n, .015))
for bar, root in enumerate([55, 65.41, 49, 73.42, 55]):
    n = 2 * SR; e = np.minimum(1, np.arange(n) / SR / .05) * np.minimum(1, (n - np.arange(n)) / SR / .2)
    put(bar * 2, sum(.05 * np.sin(2 * np.pi * root * k * np.arange(n) / SR) for k in (1, 2, 3, 4.01)) * e)
for at in (2, 6, 8):
    n = int(.9 * SR); put(at, sum(.12 * np.sin(2 * np.pi * f * np.arange(n) / SR) for f in (880, 1318.5, 1760)) * env(n, .2))
x /= max(1, np.abs(x).max() / .8)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.repeat(x[:, None], 2, 1) * 32767).astype('<i2').tobytes())
