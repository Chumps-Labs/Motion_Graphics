// Thread on cloth: one loose lime thread trembles, the needle sews it into stitches, a patch grows row by row out of it,
// two buttons go on for eyes, and the light passes over while the Thing looks around.
import { button, clamp, crossStitch, ease, flow, glow, held, lay, lerp, needle, passes, prog, rand, rub, running, satin, scene, Sewing, strike, tone, type P2, cord } from 'mgs';

const CLOTH = '#1D4236', LIME = '#CBF53A', CREAM = '#FBF3E0', DARK = '#0E2A21', FILL = '#2E6350';
const SEW = 0.5, WORDS = 1.2, PATCH = 1.5, BARS = 3.5, EYES = 5.3, LIGHT = 6.0, LOOK = 7.8;
const NOTE = [0, 4, 2, 9, 7, 12], WHEN = [0, 0.25, 0.5, 0.75, 1.0, 1.5];
const CX = 960, CY = 500, R = 370, LY = 560, TX = 960, TY = 530, TW = 500;
const FULL = [0.144, 0.223, 0.18, 0.31, 0.26, 0.36], NL = 61;
const CW = 13, WH = 7 * CW, X0 = 60, X1 = 1860;
const GMAX = 430; // LY to the top of the ring, so the patch grows whole from the line
const noteAt = (i: number) => BARS + WHEN[i];
const barRise = (t: number, i: number) => ease.pop(clamp((t - noteAt(i)) / 0.22));
const patch = (t: number) => ease.move(clamp((t - PATCH) / 1.9));
const lit = (t: number) => clamp((t - LIGHT) / 1.6);
const sunAt = (t: number) => (x: number) => -2.4 + 3.4 * clamp((t - LIGHT - ((x - 540) / 1440) * 1.1) / 0.36);
const zoomAt = (t: number) => 1 + 0.3 * flow(t, [[0, 0], [3.3, 0], [4.9, 1], [5.3, 1], [7.2, 1], [8.6, 0]]);

const linePts = (t: number): P2[] => {
	const amp = 5 * (1 - clamp(t / 1.6)) + 1.4;
	return Array.from({ length: NL }, (_, i) => [lerp(X0, X1, i / (NL - 1)), LY + amp * Math.sin(i * 0.7 + t * 14) * (rand(i) - 0.2)]);
};

const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
	g.beginPath();
	g.moveTo(x + r, y);
	g.arcTo(x + w, y, x + w, y + h, r);
	g.arcTo(x + w, y + h, x, y + h, r);
	g.arcTo(x, y + h, x, y, r);
	g.arcTo(x, y, x + w, y, r);
	g.closePath();
};

export interface ThingProps {
	t: number; x: number; y: number; w: number;
	look?: [number, number];
	lids?: number;
	bars?: number[];
	eyes?: number;
	fins?: number;
	grow?: number;
	sun?: (x: number) => number;
}

export function Ground({ t }: { t: number }) {
	return <div style={{ position: 'absolute', inset: 0, background: CLOTH, backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0 2px, transparent 2px 7px), repeating-linear-gradient(90deg, rgba(0,0,0,0.14) 0 2px, transparent 2px 7px)', backgroundPosition: `${Math.sin(t * 0.4) * 2}px 0, 0 0` }} />;
}

export function Thing({ t, x, y, w, look = [0, 0], lids = 0, bars = [0, 0, 0, 0, 0, 0], eyes = 1, fins = 0, grow = 1, sun = () => -0.8 }: ThingProps) {
	const hw = w / 2, hh = w * 0.3, base = y + 0.24 * w;
	const lx = look[0] ?? 0, ly = look[1] ?? 0;
	const e = grow * (hh + 60);
	return (
		<Sewing w={1920} h={1080} style={{ position: 'absolute', inset: 0 }} paint={(g) => {
			if (fins > 0) {
				([[-1, 0], [1, 1]] as [number, number][]).forEach(([side]) => {
					const ex = side < 0 ? x - hw : x + hw;
					lay(g, satin(`sew fin ${side}`, (p) => {
						p.beginPath();
						p.moveTo(ex, y);
						p.lineTo(ex + side * 0.15 * w, y + 0.37 * w);
						p.lineTo(ex, y + 0.28 * w);
						p.closePath();
						p.fill();
					}, { angle: Math.PI / 2, pitch: 6, longest: 30 }), { colour: LIME, high: 0.8, sun: (s) => sun(s.x), when: (s) => Math.abs(s.y - y) < hh + 60 });
				});
			}
			lay(g, satin('sew window', (p) => { rr(p, x - hw, y - hh, w, hh * 2, w * 0.07); p.fill(); }, { angle: Math.PI / 2, pitch: 6, longest: 34 }), { colour: CREAM, high: 0.7, pale: 0.2, sun: (s) => sun(s.x), when: (s) => Math.abs(s.y - y) < e });
			FULL.forEach((fh, i) => {
				const k = bars[i] ?? 0;
				if (k < 0.02) return;
				const bx = x - hw + w * (i + 0.5) / 6, h = fh * w;
				lay(g, satin(`sew bar ${i}`, (p) => { rr(p, bx - 0.05 * w, base - h, 0.1 * w, h, 0.02 * w); p.fill(); }, { angle: Math.PI / 2, pitch: 5, longest: 26 }), { colour: CLOTH, high: 0.6, sun: (s) => sun(s.x) - 0.5, when: (s) => s.y > base - h * k });
			});
			const ex = 0.137 * w, er = 0.15 * w, ey = y - 0.285 * w;
			([[-1, clamp(eyes * 2)], [1, clamp(eyes * 2 - 1)]] as [number, number][]).forEach(([side, k]) => {
				if (k <= 0) return;
				const px = x + side * ex, hi = 9 * (1 - k);
				button(g, px, ey, er, CREAM, { thread: LIME, holes: 0, high: hi, sun: sun(px) });
				if (lids > 0.5) {
					g.strokeStyle = DARK;
					g.lineWidth = er * 0.28;
					g.lineCap = 'round';
					g.beginPath();
					g.moveTo(px - er * 0.72, ey);
					g.lineTo(px + er * 0.72, ey);
					g.stroke();
				} else {
					button(g, px + lx * 0.066 * w, ey + ly * 0.066 * w, er * 0.45, DARK, { holes: 0, high: hi + 2, sun: sun(px) - 0.5 });
				}
			});
		}} />
	);
}

export default scene({
	sound: () => [
		strike(0, 'string', { semi: 0, size: 0.8, force: 0.35, ring: 2.4, x: 0.5 }),
		tone(0, 1.4, { level: (t) => 1 - clamp(t / 1.4), pitch: 0, edge: 0.5, x: 0.5, gain: 0.35 }),
		...passes(SEW, SEW + 1.0, (t) => prog(t, SEW, 1.0, ease.expo), 22).flatMap(([at, i]) => [
			strike(at, 'skin', { size: 0.26, force: 0.35 + 0.012 * i, x: 0.15 + 0.7 * (i / 22), ring: 0.3 }),
			strike(at + 0.008, 'steel', { size: 0.08, force: 0.14, x: 0.15 + 0.7 * (i / 22) }),
		]),
		...passes(WORDS, WORDS + 1.0, (t) => clamp((t - WORDS) / 1.0), 14).map(([at, i]) => strike(at, 'felt', { size: 0.16, force: 0.28, x: 0.42 + 0.02 * i })),
		rub(PATCH, PATCH + 1.9, 'cloth', (t) => patch(t), { gain: 1.0, x: 0.5 }),
		...passes(PATCH, PATCH + 1.9, patch, 10).map(([at, i]) => strike(at, 'string', { semi: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16][i], size: 0.5, force: 0.42, ring: 0.8, x: 0.34 + 0.03 * i })),
		...NOTE.map((n, i) => [
			strike(noteAt(i), 'string', { semi: n, size: 0.6, force: 0.6, x: 0.3 + 0.08 * i }),
			strike(noteAt(i), 'skin', { size: 0.2, force: 0.4, x: 0.5, ring: 0.3 }),
		]),
		strike(EYES, 'wood', { size: 0.3, force: 0.7, x: 0.42 }),
		strike(EYES + 0.02, 'plastic', { size: 0.14, force: 0.5, x: 0.42 }),
		strike(EYES + 0.3, 'wood', { size: 0.3, force: 0.7, x: 0.58 }),
		strike(EYES + 0.32, 'plastic', { size: 0.14, force: 0.5, x: 0.58 }),
		glow(LIGHT, LIGHT + 1.6, lit, { tones: [0, 4, 7, 12], gain: 0.45 }),
		...passes(LIGHT, LIGHT + 1.6, lit, 8).map(([at, i]) => strike(at, 'glass', { semi: [12, 16, 19, 24][i % 4], size: 0.1, force: 0.22, x: 0.3 + 0.06 * i })),
		rub(LOOK, 9.0, 'cloth', (t) => 0.05 + (t - LOOK) * 0.08, { gain: 0.85, x: 0.12 }),
		strike(LOOK, 'felt', { size: 0.9, force: 0.28, x: 0.1 }),
		tone(LOOK, 9.0, { level: (t) => clamp((t - LOOK) / 0.4) * (1 - clamp((t - 8.5) / 0.5)), pitch: -12, edge: 0.4, x: 0.1, gain: 0.45 }),
	],
	music: () => ({ chords: [[0, [0, 4, 7, 12]], [5.3, [0, 2, 4, 7]]], energy: [[0, 0], [1.5, 1], [3.5, 2], [6.0, 1], [7.8, 0]] }),
	draw: ({ now, f }) => {
		const t = held(now);
		const z = zoomAt(now);
		const g = GMAX * patch(t);
		const s = sunAt(t);
		const look = [flow(t, [[0, 0], [6.0, 0], [6.5, 0.9], [6.9, -0.7], [7.4, 0.4], [LOOK, -1], [9, -1]]), flow(t, [[0, 0], [6.0, 0], [6.5, -0.2], [6.9, 0.3], [7.4, 0], [LOOK, 0.1], [9, 0.1]])];
		const bars = FULL.map((_, i) => barRise(t, i));
		const eyes = clamp((t - EYES) / 0.3);
		const heavy = prog(t, LOOK, 1.2);
		const sewn = prog(t, SEW, 1.0, ease.expo);
		const pts = linePts(t);
		const idx = Math.min(NL - 1, Math.floor(sewn * (NL - 1)));
		const band = lit(t);
		const bx = lerp(400, 1520, band);
		return (
			<div style={{ position: 'absolute', inset: 0, background: CLOTH }}>
				<Ground t={now} />
				<div style={{ position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: '960px 540px' }}>
					<Sewing w={f.w} h={f.h} cloth={CLOTH} paint={(p) => {
						const tip = t > SEW && t <= SEW + 1.05 ? running(p, pts, { colour: LIME, w: 10, long: 30, gap: 16, drawn: sewn, sun: (s(LY) as unknown as number) || s(1200), high: 0.8 }) : undefined;
						if (t <= SEW) cord(p, pts, 6, LIME, { sun: s(960), high: 0.8 });
						void tip;
						const edge = Math.abs(LY - CY) < R ? Math.sqrt(R * R - (LY - CY) * (LY - CY)) : 0;
						if (g > 4) {
							p.save();
							p.beginPath();
							p.arc(CX, CY, R, 0, Math.PI * 2);
							p.clip();
							p.fillStyle = FILL;
							p.globalAlpha = 0.55 * clamp(g / 120);
							p.fillRect(CX - R, CY - R, R * 2, R * 2);
							p.globalAlpha = 1;
							p.restore();
							lay(p, satin('sew patch fill', (q) => { q.beginPath(); q.arc(CX, CY, R - 30, 0, Math.PI * 2); q.fill(); }, { angle: 0.2, pitch: 7, longest: 40 }), { colour: FILL, high: 0.5, sun: (st) => s(st.x), when: (st) => Math.abs(st.y - LY) < g });
							[0.28, 0.72, 0.46, 0.87, 0.19, 0.63, 0.35, 0.8].forEach((fx, i) => {
								const sx = CX + (fx - 0.5) * 520, sy = CY + (rand(i * 7) - 0.5) * 420;
								if (Math.abs(sy - LY) < g - 60 && Math.hypot(sx - CX, sy - CY) < R - 60) {
									p.fillStyle = CREAM;
									p.beginPath();
									for (let j = 0; j < 10; j++) {
										const a = (j / 10) * Math.PI * 2 - Math.PI / 2, r = j % 2 === 0 ? 9 : 3.5;
										p.lineTo(sx + r * Math.cos(a), sy + r * Math.sin(a));
									}
									p.closePath();
									p.fill();
								}
							});
							lay(p, satin('sew ring', (q) => { q.lineWidth = 56; q.beginPath(); q.arc(CX, CY, R - 28, 0, Math.PI * 2); q.stroke(); }, { angle: Math.PI / 2, pitch: 7, longest: 40 }), { colour: LIME, high: 0.85, pale: 0.15, sun: (st) => s(st.x), when: (st) => Math.abs(st.y - LY) < g });
							void edge;
						}
						crossStitch(p, 'SEW IT', 960, LY + 365, { colour: CREAM, cell: CW, drawn: clamp((t - WORDS) / 1.0), sun: s(960), pale: 0.2 });
						if (band > 0 && band < 1) {
							p.save();
							p.beginPath();
							p.arc(CX, CY, R, 0, Math.PI * 2);
							p.clip();
							const gr = p.createLinearGradient(bx - 170, 0, bx + 170, 0);
							gr.addColorStop(0, 'rgba(251,243,224,0)');
							gr.addColorStop(0.5, 'rgba(251,243,224,0.34)');
							gr.addColorStop(1, 'rgba(251,243,224,0)');
							p.fillStyle = gr;
							p.fillRect(CX - R, CY - R, R * 2, R * 2);
							p.restore();
						}
					}} />
					<Thing t={t} x={TX} y={TY} w={TW} look={[look[0], look[1]]} bars={bars} eyes={eyes} grow={patch(t)} sun={s} />
					<Sewing w={f.w} h={f.h} style={{ position: 'absolute', inset: 0 }} paint={(p) => {
						if (t > SEW && t <= SEW + 1.05) {
							const q = pts[Math.min(NL - 1, idx)];
							needle(p, q[0] + 16, q[1] - 6, -0.12, 210, 0.6);
						} else if (t > PATCH && t < PATCH + 1.9) {
							const top = LY - g, bot = LY + g;
							const up = (t - PATCH) % 0.62 < 0.31;
							const ny = up ? top : bot;
							const nx = 960 + Math.sin((t - PATCH) * 10) * 230;
							needle(p, nx, ny, up ? 0.1 : -0.1, 210, 0.6);
						} else if (t >= BARS && t <= BARS + 1.72) {
							const on = NOTE.findIndex((_, i) => t >= noteAt(i) && t < noteAt(i) + 0.22);
							if (on >= 0) {
								const bxp = TX - TW / 2 + TW * (on + 0.5) / 6;
								const byp = TY + 0.24 * TW - FULL[on] * TW * bars[on];
								needle(p, bxp, byp - 14, -Math.PI / 2, 210, 0.6);
							}
						}
					}} />
				</div>
				{heavy > 0 && <div style={{ position: 'absolute', inset: 0, opacity: heavy * 0.55, background: 'linear-gradient(90deg, rgba(0,0,0,0.85), rgba(0,0,0,0.25) 18%, transparent 38%)', pointerEvents: 'none' }} />}
				{t > WORDS + 0.5 && <div data-text="SEW IT" data-size={WH} style={{ position: 'absolute', left: 960 - CW * 3 * 1.3, top: LY + 365 - WH / 2, width: CW * 6 * 1.3, height: WH, color: 'transparent' }} />}
			</div>
		);
	},
});
