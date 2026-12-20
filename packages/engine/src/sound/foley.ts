// A second performance underneath the pitched voice. An object excites its support,
// then the mechanism, fibres or droplets settle. No recordings or free-running noise bed.
import type { Heard } from '@mgs/spec';
import type { Character, Treatment } from './design.ts';
import { filter, noise, random, SR, type Stereo } from './dsp.ts';
import { reader } from './voices.ts';

type Contact = Extract<Heard, { kind: 'strike' }>;
type Motion = Extract<Heard, { kind: 'air' | 'rub' }>;
const tau = 2 * Math.PI;

// The support (case, platen, desk, frame...) has its own scale, independent of musical key.
const support: Record<Character, { hz: number; decay: number; bite: number; grain: number; depth: number }> = {
	interface:  { hz: 510, decay: 0.009, bite: 3600, grain: 0.16, depth: 0.38 },
	mechanical: { hz: 166, decay: 0.046, bite: 5100, grain: 0.78, depth: 1.06 },
	liquid:     { hz: 260, decay: 0.036, bite: 2100, grain: 0.34, depth: 0.74 },
	ink:        { hz: 405, decay: 0.014, bite: 3200, grain: 0.72, depth: 0.48 },
	print:      { hz: 178, decay: 0.032, bite: 2400, grain: 0.88, depth: 1.04 },
	craft:      { hz: 218, decay: 0.033, bite: 1550, grain: 0.7, depth: 0.93 },
	thread:     { hz: 319, decay: 0.017, bite: 2650, grain: 0.66, depth: 0.55 },
};

// A new material can keep the articulation of a known one while changing its scale,
// damping and surface texture. The score and the key stay the same.
function surface(d: Treatment) {
	const p = support[d.character];
	return { ...p, hz: d.resonanceHz ?? p.hz, decay: d.decayMs === undefined ? p.decay : d.decayMs / 1000, bite: d.textureHz ?? p.bite };
}

export function contact(x: Stereo, h: Contact, d: Treatment, pitch: number): Stereo {
	const rnd = random(d.seed + 1337);
	const force = Math.max(0, Math.min(1, h.force));
	const size = Math.max(0, Math.min(1, h.size));
	const p = surface(d);
	const tuned = h.semi !== undefined || h.tone !== undefined;
	const sustain = tuned || h.of === 'tine' || h.of === 'felt';
	const scale = (0.42 + 0.9 * size) * (0.95 + rnd() * 0.1);
	const hz = p.hz / scale;
	const loud = (0.08 + force ** 1.25) * (sustain ? 0.58 : 1);
	const body = d.body * p.depth * loud;
	const detail = d.detail * p.grain * loud;
	const decay = p.decay * (0.7 + 0.55 * size);
	const melody = sustain && force > 0.38 && h.ring > 0.25 && pitch < 3600;
	const n = Math.ceil(Math.max(melody ? 0.54 : 0, 0.12 + 6 * decay) * SR);
	// Allow a latch to settle after a very short ring, without stretching the note.
	if (x.l.length < n) {
		const pad = (a: Float32Array) => { const b = new Float32Array(n); b.set(a); return b; };
		x = { l: pad(x.l), r: pad(x.r) };
	}
	const dry = (sustain ? 0.94 : h.of === 'paper' ? 0.63 : 0.72) * d.trim;
	for (let i = 0; i < x.l.length; i++) { x.l[i] *= dry; x.r[i] *= dry; }
	const y = new Float32Array(n);
	// Short damped resonances. A bent pitch has a different motion from a static bell.
	const mode = (at: number, f: number, life: number, a: number, bend = 0) => {
		const start = Math.round(at * SR);
		const end = Math.min(n, start + Math.ceil(6 * life * SR));
		let ph = 0;
		const fall = Math.exp(-1 / (life * SR));
		let g = a;
		for (let i = start; i < end; i++) {
			const t = (i - start) / SR;
			ph += tau * f * (1 + bend * Math.exp(-t / (life * 0.36))) / SR;
			y[i] += Math.sin(ph) * g * Math.min(1, t / 0.0012, (end - i) / 80);
			g *= fall;
		}
	};
	// A contact and its tiny rebounds share the same band, with different widths.
	const grit = (at: number, life: number, f: number, a: number) => {
		const start = Math.round(at * SR);
		const v = filter(noise(life * 5, rnd), 'band', f * (0.8 + rnd() * 0.4), 0.85);
		for (let i = 0; i < v.length && i + start < n; i++) {
			y[i + start] += a * v[i] * Math.exp(-i / (life * SR)) * Math.min(1, i / 12, (v.length - i) / 40);
		}
	};
	mode(0, hz, decay, body * 0.26, 0.28);
	mode(0.001, hz * 1.81, decay * 0.48, body * 0.105, 0.08);
	if (melody) {
		// Resonance of the sounding board. Support the motif one octave down when
		// the note is high, without adding another melody or shifting its attack.
		const base = pitch > 320 ? pitch * 0.5 : pitch;
		const length = Math.min(0.105, 0.042 + h.ring * 0.04);
		mode(0.004, base, length, loud * d.body * 0.102, 0.007);
		mode(0.007, base * 2.001, length * 0.6, loud * d.body * 0.052, -0.004);
	}
	grit(0, 0.004 + size * 0.006, p.bite, detail * 0.67);
	const release = 0.012 + scale * (0.013 + rnd() * 0.017);
	switch (d.character) {
		case 'mechanical':
			// Spring catches the housing after the initial metal contact.
			mode(release, hz * 3.2, 0.016, detail * 0.13, -0.09);
			grit(release, 0.006, 3200, detail * 0.55);
			grit(release + rnd() * 0.009, 0.004, 6800, detail * 0.21);
			break;
		case 'liquid':
			for (let j = 0; j < 3; j++) mode(0.003 + j * release * 0.7, hz * (1.5 + 2.7 * rnd()), 0.022, d.detail * loud * 0.09 / (1 + j), -0.54);
			break;
		case 'print':
			grit(release, 0.013, 1400, detail * 0.48);
			mode(release + 0.008, hz * 0.78, 0.021, body * 0.115);
			grit(release * 2, 0.005, 3900, detail * 0.17);
			break;
		case 'craft':
			mode(release, hz * 1.42, 0.013, body * 0.073, 0.2);
			grit(release, 0.018, 790, detail * 0.5);
			break;
		case 'thread':
		case 'ink':
			for (let j = 0; j < 7; j++) grit(0.003 + release * (j + rnd()) / 6, 0.0025, p.bite * (1.4 - j * 0.13), detail * 0.36 * (1 - j / 9));
			if (d.character === 'thread') mode(release, hz * 2.35, 0.011, detail * 0.092, -0.32);
			break;
		case 'interface':
			mode(0.004, hz * 1.27, 0.008, 0.035 * d.detail * loud, -0.16);
	}
	for (let i = 0; i < n; i++) {
		const s = y[i] * d.trim;
		x.l[i] += s;
		x.r[i] += s;
	}
	return x;
}

/** A coherent centre to the stereo rush, with texture modulated by travel.
 * Stationary intervals stay quiet. The material never runs on an independent loop. */
export function movement(x: Stereo, h: Motion, d: Treatment): Stereo {
	const rnd = random(d.seed + 79);
	const speed = reader(h.speed, h.rate);
	const air = h.kind === 'air';
	const size = air ? h.size : 0.4;
	const p = surface(d);
	const sec = x.l.length / SR;
	const sweep = (t: number) => Math.min(1, Math.max(0, speed(t) / (air ? 2.8 : 1.4)));
	const low = filter(noise(sec, rnd), 'band', t => (80 + p.hz * 0.46 + sweep(t) * 190) / (size + 0.55), 0.85);
	const grain = filter(noise(sec, rnd), 'band', t => p.bite * (0.28 + 0.62 * sweep(t)), 1.4);
	const smooth = d.character === 'liquid' || d.character === 'interface';
	const dry = air ? 0.48 : 0.49;
	const cutoff = air ? 5300 + 2300 * (1 - size) : 6400;
	const l = filter(x.l, 'low', cutoff);
	const r = filter(x.r, 'low', cutoff);
	let tooth = 0, catchAt = 0, rough = 0, want = 0, ph = 0;
	for (let i = 0; i < x.l.length; i++) {
		const t = i / SR;
		const v = sweep(t);
		tooth += v * (smooth ? 21 : d.character === 'mechanical' ? 115 : 370) / SR;
		if (tooth >= catchAt) { catchAt = tooth + 0.35 + rnd(); want = rnd() ** 3; }
		rough += (want - rough) * (smooth ? 0.007 : 0.052);
		ph += (tau / SR) * (p.hz * (0.49 + 1.14 * v)) / (0.64 + size);
		const pitched = Math.sin(ph) * (smooth ? 0.035 : d.character === 'mechanical' ? 0.022 : 0);
		const close = grain[i] * (0.045 + rough * 0.32) * p.grain;
		const envelope = v * Math.min(1, t / 0.014, (sec - t) / 0.023);
		const supportNoise = low[i] * (air ? 0.69 : 0.17) * d.body;
		const mid = envelope * (supportNoise + (close + pitched) * d.detail);
		x.l[i] = l[i] * dry + mid;
		x.r[i] = r[i] * dry + mid;
	}
	return x;
}
