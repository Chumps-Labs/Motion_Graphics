// "Pull one thread." Embroidery, made with no kit: every mark on the cloth is a stitch, drawn as a small twisted rope that shines across its
// length and not along it. A tangle is pulled into a line, and two words grow out of the line. See treatment.md for why.
import { clamp, ease, flow, held, lerp, passes, rand, rub, scene, strike, tone, type P2 } from 'mgs';

const CLOTH = '#1D4236', LIME = '#CBF53A', CREAM = '#FBF3E0';
const PULL = 1.95, TIGHT = 2.5, BITE = 3.4, GROW = 4.0, DONE = 6.6, LEN = 9;
const LINE = 486; // where the thread runs, and where the words meet
const BIG = 1.12; // the work is drawn a little larger than the frame, so the camera can come close
const OVER = 80; // and goes on above it, so the camera can look up

// ---------------------------------------------------------------- colour and light
type Rgb = [number, number, number];
const rgb = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
const mix = (a: Rgb, b: Rgb, p: number): Rgb => [0, 1, 2].map((i) => Math.round(lerp(a[i], b[i], p))) as Rgb;
const css = (c: Rgb, a = 1) => `rgb(${c.join(' ')} / ${a})`;
const WHITE: Rgb = [255, 252, 240], BLACK: Rgb = [6, 8, 12];

/** One stitch from a to b, `w` thick. `sun` is the way the light comes from, in radians: thread shines when it lies across it. */
function stitch(g: CanvasRenderingContext2D, a: P2, b: P2, w: number, colour: Rgb, sun: number, o: { high?: number; seed?: number; /** paler thread throws light back from every side */ pale?: number } = {}) {
	const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
	const l = Math.hypot(dx, dy);
	if (l < 0.5) return;
	const turn = Math.atan2(dy, dx);
	const shine = Math.abs(Math.sin(turn - sun)) ** 5;
	const [nx, ny] = [-dy / l, dx / l]; // across it
	const up = nx * Math.cos(sun) + ny * Math.sin(sun) > 0 ? 1 : -1; // the side the light is on
	const line = (off: number, width: number, style: string, cut = 0) => { g.strokeStyle = style; g.lineWidth = width; g.beginPath(); g.moveTo(a[0] + nx * off + (dx / l) * cut, a[1] + ny * off + (dy / l) * cut); g.lineTo(b[0] + nx * off - (dx / l) * cut, b[1] + ny * off - (dy / l) * cut); g.stroke(); };
	g.lineCap = 'round';
	g.strokeStyle = 'rgb(0 0 0 / .5)';
	g.lineWidth = w;
	const h = o.high ?? 1;
	g.beginPath(); g.moveTo(a[0] + 1.5 * h, a[1] + 2.6 * h); g.lineTo(b[0] + 1.5 * h, b[1] + 2.6 * h); g.stroke();
	const tint = 0.92 + 0.16 * rand(o.seed ?? a[0] * 0.37 + a[1]);
	const pale = o.pale ?? 0;
	const base = mix(BLACK, colour, clamp((0.62 + pale + 0.3 * shine) * tint));
	line(0, w, css(mix(BLACK, base, 0.66)));
	line(up * w * 0.1, w * 0.76, css(mix(BLACK, colour, clamp((0.78 + pale + 0.24 * shine) * tint))), w * 0.2);
	line(up * w * 0.22, w * 0.26, css(mix(colour, WHITE, 0.25 + 0.6 * shine), 0.35 + 0.6 * shine), w * 0.5);
	if (w > 4) { // the twist of the strands
		g.strokeStyle = css(mix(BLACK, colour, 0.35), 0.4);
		g.lineWidth = 0.9;
		g.beginPath();
		for (let s = w * 0.5; s < l - w * 0.3; s += w * 0.62) { const [x, y] = [a[0] + (dx / l) * s, a[1] + (dy / l) * s]; g.moveTo(x - nx * w * 0.42 - (dx / l) * w * 0.26, y - ny * w * 0.42 - (dy / l) * w * 0.26); g.lineTo(x + nx * w * 0.42 + (dx / l) * w * 0.26, y + ny * w * 0.42 + (dy / l) * w * 0.26); }
		g.stroke();
	}
}
/** A loose thread through points, laid down a short piece at a time, so it lies over itself with a shadow. */
function cord(g: CanvasRenderingContext2D, pts: P2[], w: number, colour: Rgb, sun: number, high = 1.6) {
	const [lx, ly] = [Math.cos(sun), Math.sin(sun)];
	const path = (from: number, to: number, ox: number, oy: number, width: number, style: string) => { g.strokeStyle = style; g.lineWidth = width; g.beginPath(); for (let i = from; i <= to; i++) g[i === from ? 'moveTo' : 'lineTo'](pts[i][0] + ox, pts[i][1] + oy); g.stroke(); };
	g.lineJoin = g.lineCap = 'round';
	for (let i = 0; i + 1 < pts.length; i += 5) {
		const [a, b] = [Math.max(0, i - 1), Math.min(pts.length - 1, i + 6)];
		const turn = Math.atan2(pts[b][1] - pts[a][1], pts[b][0] - pts[a][0]);
		const shine = Math.abs(Math.sin(turn - sun)) ** 3;
		path(a, b, 1.6 * high, 2.8 * high, w * 1.05, 'rgb(0 0 0 / .34)');
		path(a, b, 0, 0, w, css(mix(BLACK, colour, 0.46)));
		path(a, b, lx * w * 0.1, ly * w * 0.1, w * 0.72, css(mix(BLACK, colour, 0.8 + 0.2 * shine)));
		path(a, b, lx * w * 0.24, ly * w * 0.24, w * 0.22, css(mix(colour, WHITE, 0.3 + 0.5 * shine), 0.5 + 0.5 * shine));
		g.strokeStyle = css(mix(BLACK, colour, 0.4), 0.5);
		g.lineWidth = 1;
		g.beginPath();
		for (let j = a; j < b; j++) {
			const [dx, dy] = [pts[j + 1][0] - pts[j][0], pts[j + 1][1] - pts[j][1]];
			const l = Math.hypot(dx, dy) || 1;
			for (let s = 0; s < l; s += w * 0.7) { const [x, y] = [pts[j][0] + (dx / l) * s, pts[j][1] + (dy / l) * s]; g.moveTo(x + (dy / l) * w * 0.4 - (dx / l) * w * 0.25, y - (dx / l) * w * 0.4 - (dy / l) * w * 0.25); g.lineTo(x - (dy / l) * w * 0.4 + (dx / l) * w * 0.25, y + (dx / l) * w * 0.4 + (dy / l) * w * 0.25); }
		}
		g.stroke();
	}
}

let cloth: HTMLCanvasElement | undefined;
/** Twill: every thread goes over two and under two, one further along in each row, which draws the slanting ribs. */
function twill(): HTMLCanvasElement {
	if (cloth) return cloth;
	const [w, h] = [Math.round(1920 * BIG), Math.round((1080 + OVER) * BIG)];
	cloth = document.createElement('canvas');
	[cloth.width, cloth.height] = [w, h];
	const g = cloth.getContext('2d')!;
	const d = g.createImageData(w, h);
	const c = rgb(CLOTH);
	const P = 5;
	for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
		const [u, v] = [Math.floor(x / P), Math.floor(y / P)];
		const over = (u + v) % 4 < 2;
		const [fx, fy] = [(x % P) / P - 0.4, (y % P) / P - 0.4];
		const round = over ? 1 - 2.6 * fx * fx : 0.72 - 1.9 * fy * fy;
		const worn = 0.94 + 0.12 * rand(over ? u * 7.1 : v * 3.7) + 0.05 * Math.sin(x * 0.004 + Math.sin(y * 0.006) * 2);
		const far = 1.06 - 0.3 * Math.hypot((x / w - 0.42) * 1.2, (y / h - 0.4) * 1.1) ** 1.6; // the window is at the upper left
		const k = (0.5 + 0.78 * round) * worn * far;
		for (let j = 0; j < 3; j++) d.data[i + j] = c[j] * k + 5 * (rand(x * 1.3 + y * 7.7) - 0.5);
		d.data[i + 3] = 255;
	}
	g.putImageData(d, 0, 0);
	return cloth;
}

// ---------------------------------------------------------------- the words, as satin stitch
interface St { a: P2; b: P2; /** how far from the line its row is, in px */ row: number; seed: number; /** one of several in a run: its ends lie on its neighbours, not on the cloth */ split: boolean }
const sewn = new Map<string, St[]>();
/** The stitches that fill a word: rows `pitch` apart at a small angle, cut where a letter ends, long runs split as a hand splits them. */
function satin(word: string, up: boolean, grow: number, pitch: number, angle: number, longest: number): St[] {
	const key = `${word}${grow}${angle}`;
	const was = sewn.get(key);
	if (was) return was;
	const [w, h] = [1920, 620];
	const c = document.createElement('canvas');
	[c.width, c.height] = [w, h];
	const g = c.getContext('2d', { willReadFrequently: true })!;
	g.font = '900 100px "Unbounded"';
	const size = (1500 / g.measureText(word).width) * 100;
	g.font = `900 ${size}px "Unbounded"`;
	g.textAlign = 'center';
	const cap = g.measureText(word).actualBoundingBoxAscent;
	const base = up ? h - 60 : 40 + cap; // the side that meets the line
	g.lineJoin = 'round';
	g.lineWidth = grow * 2;
	if (grow) g.strokeText(word, w / 2, base);
	g.fillText(word, w / 2, base);
	const a = g.getImageData(0, 0, w, h).data;
	const ink = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && a[(Math.round(y) * w + Math.round(x)) * 4 + 3] > 127;
	const [cs, sn] = [Math.cos(angle), Math.sin(angle)];
	const top = up ? LINE - 36 - base : LINE + 36 - 40;
	const out: St[] = [];
	const R = Math.hypot(w, h) / 2;
	for (let v = -R, r = 0; v < R; v += pitch, r++) {
		let from = NaN;
		for (let u = -R; u <= R; u += 2) {
			const [x, y] = [w / 2 + u * cs - v * sn, h / 2 + u * sn + v * cs];
			const on = ink(x, y);
			if (on && Number.isNaN(from)) from = u;
			if ((!on || u + 2 > R) && !Number.isNaN(from)) {
				const n = Math.max(1, Math.ceil((u - from) / longest));
				const shift = n > 1 ? (rand(r * 3.1) - 0.5) * 0.5 : 0;
				for (let k = 0; k < n; k++) {
					const cut = (q: number) => (q <= 0 ? from : q >= n ? u : lerp(from, u, (q + shift) / n));
					const rag = () => (rand(r * 5.3 + k + u) - 0.5) * 2.4;
					const at = (q: number, lap = 0): P2 => { const uu = cut(q) + (q <= 0 || q >= n ? rag() : lap); return [w / 2 + uu * cs - v * sn, h / 2 + uu * sn + v * cs + top]; };
					const s: St = { a: at(k, -5), b: at(k + 1, 5), row: 0, seed: r * 13 + k, split: n > 1 };
					s.row = Math.abs((s.a[1] + s.b[1]) / 2 - LINE);
					out.push(s);
				}
				from = NaN;
			}
		}
	}
	out.sort((p, q) => p.row - q.row);
	sewn.set(key, out);
	return out;
}
const REACH = 262; // the farthest row
const grown = (k: number) => REACH * flow(k, [[GROW, 0], [GROW + 0.8, 0.14], [GROW + 1.8, 0.56], [DONE - 0.05, 1.06]]);

// ---------------------------------------------------------------- cross-stitch on the weave
const FONT: Record<string, string> = { A: '01110100011000111111100011000110001', D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', G: '01110100011000010111100011000101110', H: '10001100011000111111100011000110001', I: '11111001000010000100001000010011111', L: '10000100001000010000100001000011111', N: '10001110011010110011100011000110001', O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000', R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110' };
const CELL = 12;
const widthOf = (s: string) => (s.length * 6 - 1) * CELL;
/** The crosses of a line, in the order a hand makes them: letter by letter, column by column. */
const crosses = (s: string, y: number): P2[] => [...s].flatMap((ch, i) => (FONT[ch] ? Array.from({ length: 35 }, (_, n) => [n % 5, Math.floor(n / 5)]).filter(([c, r]) => FONT[ch][r * 5 + c] === '1').sort((p, q) => p[0] - q[0] || p[1] - q[1]).map(([c, r]): P2 => [960 - widthOf(s) / 2 + (i * 6 + c) * CELL, y + r * CELL]) : []));
const SAY = [{ text: 'IT STARTS AS A TANGLE', at: 0.12, by: 1.1, out: PULL - 0.02 }, { text: 'PULL ONE THREAD', at: PULL + 0.12, by: 0.55, out: BITE + 0.25 }];

// ---------------------------------------------------------------- the thread itself
const N = 1500;
const messy = (s: number, k: number): P2 => {
	const a = s * 88 + 2.4 * Math.sin(s * 31) + 1.3 * Math.sin(s * 77 + 2);
	const r = 150 + 105 * Math.sin(s * 17.3 + 1) + 62 * Math.sin(s * 41 + 0.6) + 24 * Math.sin(s * 97);
	const out = clamp((s - 0.965) / 0.035) ** 1.4; // the end that the needle has
	return [lerp(905 + Math.cos(a) * r * 1.62 + 150 * Math.sin(s * 11.1) + 4 * Math.sin(k * 1.7 + s * 9), 1500, out), lerp(LINE - 45 + Math.sin(a * 0.97 + 0.4) * r * 1.02 + 70 * Math.cos(s * 19.3) + 4 * Math.cos(k * 1.3 + s * 7), LINE + 40, out)];
};
/** How straight each point of the thread is: the end in the needle's hand goes first. */
const straight = (s: number, k: number) => ease.move(clamp(((k - PULL) / (TIGHT - PULL)) * 2.1 - (1 - s) * 1.1));
const tremble = (s: number, k: number) => (k < TIGHT ? 0 : 46 * Math.sin(Math.PI * s) * Math.cos((k - TIGHT) * 27) * Math.exp(-(k - TIGHT) * 4.6));
const threadAt = (k: number): P2[] => Array.from({ length: N + 1 }, (_, i) => { const s = i / N; const q = straight(s, k); const [x, y] = messy(s, k); return [lerp(x, lerp(-80, 2010, s), q), lerp(y, LINE, q) + tremble(s, k)]; });
/** How far the running stitch has come, 0 to 1 across. */
const bitten = (k: number) => clamp((k - BITE) / (GROW - BITE + 0.05)) ** 1.5;
const BITES = 27;

/** The needle: steel, with the thread in its eye. `tip` is where it points. */
function needle(g: CanvasRenderingContext2D, tip: P2, turn: number, l = 190) {
	g.save();
	g.translate(tip[0], tip[1]);
	g.rotate(turn);
	const body = (dy: number) => { g.beginPath(); g.moveTo(0, dy); g.quadraticCurveTo(-l * 0.3, -5.5 + dy, -l, -5 + dy); g.quadraticCurveTo(-l - 9, dy, -l, 5 + dy); g.quadraticCurveTo(-l * 0.3, 5.5 + dy, 0, dy); g.closePath(); };
	g.fillStyle = 'rgb(0 0 0 / .4)'; body(11); g.fill();
	const s = g.createLinearGradient(0, -6, 0, 6);
	[[0, '#F6F8FB'], [0.3, '#FFFFFF'], [0.5, '#8A93A3'], [0.75, '#3E4552'], [1, '#A7B0BF']].forEach(([a, c]) => s.addColorStop(a as number, c as string));
	g.fillStyle = s; body(0); g.fill();
	g.fillStyle = '#14161D'; g.beginPath(); g.ellipse(-l + 17, 0, 12, 1.9, 0, 0, 7); g.fill();
	g.restore();
}

/** Where each word's needle is: it runs from end to end along the row being sewn. */
const shuttle = (k: number, up: boolean): P2 => { const p = (((k - GROW) * 2.6 + (up ? 0 : 1)) % 2 + 2) % 2; const x = lerp(210, 1710, p < 1 ? ease.move(p) : ease.move(2 - p)); return [x, LINE + (up ? -1 : 1) * (34 + grown(k))]; };

function paint(g: CanvasRenderingContext2D, k: number) {
	g.setTransform(1, 0, 0, 1, 0, 0);
	g.drawImage(twill(), 0, 0);
	g.setTransform(BIG, 0, 0, BIG, 0, OVER * BIG);
	// The window light stands still while the work is done; then it comes round, and the letters catch it one after another.
	const sun = -2.05;
	const late = (x: number) => -2.3 + 0.73 * ease.move(clamp((k - DONE - 0.35 - (x / 1920) * 1.25) / 0.6));
	const [lime, cream] = [rgb(LIME), rgb(CREAM)];

	const r = grown(k);
	if (k >= GROW) for (const up of [true, false]) {
		const word = up ? 'CHUMPS' : 'MOTION';
		for (const s of satin(word, up, 13, 5.8, up ? 1.25 : 1.9, 34)) if (s.row < r + 14) stitch(g, s.a, s.b, 6.4, cream, late(s.a[0]), { seed: s.seed, high: 1, pale: 0.2 });
		// Laid from the top down, or every row of the upper word would lie in the shadow of the next.
		const fill = satin(word, up, 0, 5.6, up ? -0.16 : 0.16, 88);
		for (const s of up ? [...fill].reverse() : fill) if (s.row < r) stitch(g, s.a, s.b, 6.6, s.row > r - 16 && k < DONE ? mix(lime, WHITE, 0.3) : lime, late((s.a[0] + s.b[0]) / 2), { seed: s.seed, high: s.split ? 0.12 : 0.8 });
	}

	// the line itself: loose, then tight, then bitten into the cloth from the left
	const b = bitten(k);
	if (b < 1) { const all = threadAt(k); cord(g, all.filter((p) => b === 0 || p[0] > lerp(-80, 2010, b)), 9, lime, sun, k < TIGHT ? 2.2 : 3); }
	if (b > 0) for (let i = 0; i < BITES; i++) { const x = 60 + i * (1800 / BITES); if (x < lerp(-80, 2010, b)) stitch(g, [x, LINE + (rand(i) - 0.5) * 2], [x + 42, LINE + (rand(i + 5) - 0.5) * 2], 9, k >= GROW ? cream : lime, sun, { seed: i }); }

	for (const s of SAY) {
		const xs = crosses(s.text, 905);
		const n = Math.round(xs.length * clamp((k - s.at) / s.by));
		const left = Math.round(xs.length * clamp((k - s.out) / 0.24)); // unpicked from the start
		for (let i = left; i < n; i++) { const [x, y] = xs[i]; const m = CELL * 0.5 - 0.6; stitch(g, [x - m, y + m], [x + m, y - m], 4, cream, sun, { high: 0.6, seed: i, pale: 0.2 }); stitch(g, [x - m, y - m], [x + m, y + m], 4, cream, sun, { high: 0.8, seed: i + 0.5, pale: 0.2 }); }
	}

	if (k < BITE) { const all = threadAt(k); const e = all[N]; const turn = lerp(-0.3, 0, clamp((k - PULL) / 0.2)); needle(g, [e[0] + 172 * Math.cos(turn), e[1] + 172 * Math.sin(turn)], turn); }
	else if (k < GROW) needle(g, [lerp(-80, 2010, b) + 60, LINE + 14 * Math.sin(k * 60)], 0.16);
	else if (k < DONE) for (const up of [true, false]) {
		const [x, y] = shuttle(k, up);
		const right = ((((k - GROW) * 2.6 + (up ? 0 : 1)) % 2) + 2) % 2 < 1;
		const tail: P2 = [x + (right ? -170 : 170), y + (up ? -26 : 26)];
		cord(g, Array.from({ length: 15 }, (_, i) => { const q = i / 14; const from = shuttle(k - 0.36, up); return [lerp(from[0], tail[0], q), lerp(from[1], tail[1], q) + (up ? -1 : 1) * 34 * Math.sin(q * Math.PI)] as P2; }), 6, lime, sun, 4);
		needle(g, [x, y], (right ? 0 : Math.PI) + (up ? 0.15 : -0.15) * (right ? 1 : -1));
	}
}

export default scene({
	sound: ({ len }) => {
		const letters = SAY.flatMap((s) => [...s.text].flatMap((ch, i) => (ch === ' ' ? [] : [{ at: s.at + (s.by * i) / s.text.length, x: 0.5 + ((i / s.text.length - 0.5) * widthOf(s.text)) / 1920, i }])));
		const ladder = [0, 4, 7, 12, 16, 19, 24, 28, 31, 36, 40, 43];
		const rows = passes(GROW, DONE, (t) => grown(t) / REACH, 24);
		const turns = passes(GROW, DONE, (t) => (t - GROW) * 2.6, 7);
		return [
			rub(0, PULL, 'cloth', (t) => 0.06 * t + 0.012 * Math.sin(t * 7), { gain: 1.2, x: 0.5 }),
			...letters.flatMap(({ at, x, i }) => [strike(at, 'skin', { semi: 24 + (i % 3) * 2, size: 0.24, force: 0.36, ring: 0.5, x }), strike(at + 0.02, 'paper', { size: 0.12, force: 0.2, x })]),
			// The pull: a rub that gets faster and a note that gets tighter, and then the string it has become.
			rub(PULL, TIGHT, 'cloth', (t) => [0.5 + 0.45 * ((t - PULL) / (TIGHT - PULL)) ** 2, 0.45], { gain: 1.8 }),
			tone(PULL + 0.1, TIGHT, { level: (t) => 0.34 * clamp((t - PULL - 0.1) / 0.35) ** 1.5, pitch: (t) => -12 + 12 * clamp((t - PULL - 0.1) / (TIGHT - PULL - 0.1)) ** 2, edge: 0.5 }),
			strike(TIGHT, 'string', { semi: 0, size: 1, force: 1, ring: 2.4 }), strike(TIGHT, 'string', { semi: 12, size: 0.8, force: 0.6, ring: 1.6 }), strike(TIGHT, 'skin', { size: 0.95, force: 0.7 }),
			// The line bites: a drum for each stitch, as fast as they come.
			...passes(BITE, GROW, (t) => bitten(t), BITES).flatMap(([at, i]) => [strike(at, 'skin', { semi: 12 + [0, 7][i % 2], size: 0.4, force: 0.5, ring: 0.5, x: 0.05 + 0.9 * (i / BITES) }), strike(at + 0.008, 'paper', { size: 0.2, force: 0.15, x: 0.05 + 0.9 * (i / BITES) })]),
			rub(GROW, DONE, 'cloth', (t) => 1.5 * (grown(t) / REACH), { gain: 1.1, x: 0.5 }),
			...rows.flatMap(([at, i]) => [strike(at, 'string', { semi: ladder[Math.min(11, Math.floor(i / 2))], size: 0.75 - i * 0.018, force: 0.42 + 0.012 * i, ring: 1, x: 0.34 }), strike(at + 0.03, 'string', { semi: ladder[Math.min(11, Math.floor(i / 2))] - 12, size: 0.9 - i * 0.015, force: 0.36 + 0.01 * i, ring: 1, x: 0.66 })]),
			...turns.map(([at, i]) => strike(at, 'wood', { semi: 24 + (i % 2) * 5, size: 0.35, force: 0.45, ring: 0.5, x: i % 2 ? 0.12 : 0.88 })),
			// Snip.
			strike(DONE + 0.04, 'steel', { size: 0.1, force: 0.6, ring: 0.3, x: 0.6 }), strike(DONE + 0.11, 'steel', { size: 0.07, force: 0.75, ring: 0.3, x: 0.6 }),
			...[0, 7, 12, 16, 19, 24, 28].map((n, i) => strike(DONE + 0.3 + i * 0.03, 'string', { semi: n, size: 0.95 - i * 0.07, force: 0.75, ring: 2.4, x: 0.35 + 0.05 * i })),
			...[24, 28, 31, 36, 40, 43].map((n, i) => strike(DONE + 0.62 + i * 0.19, 'glass', { semi: n, size: 0.3, force: 0.24, ring: 1.2, x: 0.18 + 0.13 * i })),
		].filter((h) => h.at < len);
	},
	music: () => ({ chords: [[0, [0, 7, 12]], [TIGHT, [0, 7, 12, 16, 19]]], energy: [[0, 0]], final: DONE + 0.3 }),
	draw: ({ t, now }) => {
		const k = held(now);
		const z = flow(t, [[0, 1.12], [PULL, 1.09], [TIGHT + 0.1, 1], [GROW, 1.02], [DONE, 1], [LEN, 1.035]]);
		const w = 1920 * BIG, h = (1080 + OVER) * BIG;
		return (
			<div style={{ position: 'absolute', inset: 0, background: CLOTH, overflow: 'hidden' }}>
				<canvas width={Math.round(w)} height={Math.round(h)} ref={(el) => { if (el) paint(el.getContext('2d')!, k); }} style={{ position: 'absolute', left: 0, top: -OVER, width: 1920, height: 1080 + OVER, transform: `translateY(${flow(t, [[BITE, 0], [DONE, 540 - LINE]]).toFixed(2)}px) scale(${z})`, transformOrigin: '50% 45%' }} />
				{SAY.map((s) => k >= s.at + s.by * 0.5 && k < s.out && <div key={s.text} data-text={s.text} data-size={77} style={{ position: 'absolute', left: 960 - widthOf(s.text) / 2, top: 900, width: widthOf(s.text), height: 77, color: 'transparent', fontSize: 77 }} />)}
			</div>
		);
	},
});
