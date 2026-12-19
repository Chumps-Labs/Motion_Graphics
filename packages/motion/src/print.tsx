// Ink on paper: a picture built from a few flat inks, one pass at a time, as a risograph or a screen print is. What makes it look printed:
// each ink is see-through and overprints the last, no two passes line up, solids are speckled where the ink missed, tones are dots, and a
// second print of the same picture is never the same print. Printed animation is one print after another, 8 to 12 a second.
import { useId, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { clamp } from './time.ts';

const rnd = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

const sheets = new Map<string, HTMLCanvasElement>();
/** Uncoated stock: a little uneven, with fibres in it. Each is made once. */
function sheet(w: number, h: number, colour: string, seed: number): HTMLCanvasElement {
	const key = `${w} ${h} ${colour} ${seed}`;
	let c = sheets.get(key);
	if (c) return c;
	c = document.createElement('canvas');
	[c.width, c.height] = [Math.round(w / 1.5), Math.round(h / 1.5)];
	const g = c.getContext('2d')!;
	g.fillStyle = colour;
	g.fillRect(0, 0, c.width, c.height);
	const d = g.getImageData(0, 0, c.width, c.height);
	let s = (seed * 2654435761) >>> 0 || 1;
	for (let i = 0; i < d.data.length; i += 4) { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; const v = (s / 4294967296 - 0.5) * 9; d.data[i] += v; d.data[i + 1] += v; d.data[i + 2] += v; }
	g.putImageData(d, 0, 0);
	for (let i = 0; i < (c.width * c.height) / 5200; i++) { const [x, y, a, l] = [rnd(i + seed) * c.width, rnd(i + seed + 0.5) * c.height, rnd(i * 3 + seed) * 6.28, 3 + rnd(i * 7) * 9]; g.strokeStyle = `rgb(${i % 3 ? '90 70 50' : '255 255 255'} / ${0.04 + 0.07 * rnd(i * 5)})`; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + 0.6) * l * 1.8, y + Math.sin(a + 0.6) * l * 1.8); g.stroke(); }
	if (sheets.size > 24) sheets.clear();
	sheets.set(key, c);
	return c;
}
/** The sheet itself. Put `Pass`es on it. Another `seed` is another sheet of the same stock. */
export function Stock({ w, h, colour = '#F3EDE0', seed = 1, children, style }: { w: number; h: number; colour?: string; seed?: number; children?: ReactNode; style?: CSSProperties }) {
	const ref = useRef<HTMLCanvasElement>(null);
	useLayoutEffect(() => { ref.current!.getContext('2d')!.drawImage(sheet(w, h, colour, seed), 0, 0); }, [colour, seed, w, h]);
	return <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, isolation: 'isolate', ...style }}><canvas ref={ref} width={Math.round(w / 1.5)} height={Math.round(h / 1.5)} style={{ position: 'absolute', inset: 0, width: w, height: h }} />{children}</div>;
}

/**
 * One ink, pressed onto the sheet. Draw its shapes inside in black; white takes no ink, so white on black is knocked out. `off` is how far
 * this pass missed its place, px and degrees; `to` how much of the width a `Roller` has inked so far. Inks multiply, so two make a third:
 * plan the overlaps.
 */
export function Pass({ ink, children, off = [0, 0, 0], to, seed = 1, worn = 1, style }: { ink: string; children: ReactNode; off?: [x: number, y: number, turn?: number]; /** [from, to], 0 to 1 across */ to?: [number, number]; seed?: number; /** how speckled the solids are: 0 not at all, 1 a good print, 2 a tired drum */ worn?: number; style?: CSSProperties }) {
	const id = useId().replace(/[^a-z0-9]/gi, '');
	if (to && to[1] - to[0] < 0.002) return null;
	const [r, g, b] = [1, 3, 5].map((i) => parseInt(ink.slice(i, i + 2), 16) / 255);
	return (
		<div style={{ position: 'absolute', inset: 0, mixBlendMode: 'multiply', transform: `translate(${off[0]}px, ${off[1]}px) rotate(${off[2] ?? 0}deg)`, filter: `url(#p${id})`, clipPath: to && `inset(0 ${((1 - to[1]) * 100).toFixed(2)}% 0 ${(to[0] * 100).toFixed(2)}%)`, ...style }}>
			<svg width={0} height={0} style={{ position: 'absolute' }}><filter id={`p${id}`} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
				<feColorMatrix in="SourceGraphic" values={`0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  -0.3334 -0.3334 -0.3334 1 0`} result="i" />
				<feTurbulence type="fractalNoise" baseFrequency="0.62" numOctaves={2} seed={seed} result="fine" />
				<feColorMatrix in="fine" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -6.5 ${5.75 - 0.8 * worn}`} result="m1" />
				<feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves={3} seed={seed + 31} result="cloud" />
				<feColorMatrix in="cloud" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${-1.5 * worn} ${1 + 0.86 * worn}`} result="m2" />
				<feComposite in="i" in2="m1" operator="in" result="a" /><feComposite in="a" in2="m2" operator="in" />
			</filter></svg>
			{children}
		</div>
	);
}

/** A tone as dots, the size of each from `tone` (0 paper to 1 solid) at its place (0..1, 0..1). `angle` differs for each ink, or the dots clash. Black, for a `Pass`. */
export function Dots({ w, h, tone, pitch = 13, angle = 45, style }: { w: number; h: number; tone: (x: number, y: number) => number; pitch?: number; angle?: number; style?: CSSProperties }) {
	const ref = useRef<HTMLCanvasElement>(null);
	useLayoutEffect(() => {
		const g = ref.current!.getContext('2d')!;
		g.clearRect(0, 0, w, h);
		g.fillStyle = '#000';
		const a = (angle * Math.PI) / 180;
		const [c, s] = [Math.cos(a), Math.sin(a)];
		const far = Math.hypot(w, h) / 2 + pitch;
		g.beginPath();
		for (let u = -far; u < far; u += pitch) for (let v = -far; v < far; v += pitch) {
			const [x, y] = [w / 2 + u * c - v * s, h / 2 + u * s + v * c];
			if (x < -pitch || y < -pitch || x > w + pitch || y > h + pitch) continue;
			const r = pitch * 0.78 * Math.sqrt(clamp(tone(x / w, y / h)));
			if (r < 0.5) continue;
			g.moveTo(x + r, y);
			g.arc(x, y, r, 0, 6.2832);
		}
		g.fill();
	});
	return <canvas ref={ref} width={Math.round(w)} height={Math.round(h)} style={{ position: 'absolute', left: 0, top: 0, ...style }} />;
}

/** How far a pass misses its place, the same every time for the same `sheet` and `pass`: a few px and a fraction of a degree. */
export const misprint = (sheet: number, pass: number, k = 1): [number, number, number] => [(rnd(sheet * 13 + pass * 7) - 0.5) * 11 * k, (rnd(sheet * 17 + pass * 5 + 2) - 0.5) * 9 * k, (rnd(sheet * 19 + pass * 3 + 4) - 0.5) * 0.7 * k];

let grit: string | undefined;
/** The roller that lays a pass down, standing across the sheet at `x` and wet with its ink: what it has passed is printed. It turns as it goes. */
export function Roller({ x, h, ink, r = 105 }: { x: number; h: number; ink: string; r?: number }) {
	if (!grit) {
		const c = document.createElement('canvas');
		[c.width, c.height] = [512, 512];
		const g = c.getContext('2d')!;
		for (let i = 0; i < 2600; i++) { g.fillStyle = `rgb(${i % 2 ? '255 255 255' : '0 0 0'} / ${0.05 + 0.16 * rnd(i)})`; g.fillRect(rnd(i + 0.3) * 512, rnd(i + 0.6) * 512, 1 + rnd(i + 0.1) * 3, 3 + rnd(i + 0.8) * 26); }
		grit = c.toDataURL();
	}
	const shade = (k: number, to: string) => `color-mix(in oklab, ${ink} ${k}%, ${to})`;
	return (
		<div data-m="" style={{ position: 'absolute', left: x - r, top: -60, width: r * 2, height: h + 120, background: `linear-gradient(90deg, ${shade(38, '#000')}, ${shade(82, '#000')} 16%, ${ink} 30%, ${shade(52, '#fff')} 38%, ${ink} 47%, ${shade(88, '#000')} 70%, ${shade(60, '#000')} 88%, ${shade(30, '#000')})`, boxShadow: '-26px 0 50px -8px rgb(0 0 0 / .42), 34px 0 60px -10px rgb(0 0 0 / .5)' }}>
			<div style={{ position: 'absolute', inset: 0, backgroundImage: `url(${grit})`, backgroundPositionX: `${(x * 1.02) % 512}px`, opacity: 0.75, maskImage: 'linear-gradient(90deg, transparent, #000 20% 80%, transparent)' }} />
		</div>
	);
}
