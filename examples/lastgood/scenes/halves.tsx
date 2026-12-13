import { clamp, ease, Fill, lerp, pop, prog, scene, Scenery, Text, Title } from 'mgs';
import { Flood, GREEN, INK, MIST, path, RED, Ring, snake, Svg } from './parts.tsx';
import type { Frame } from 'mgs';

// Commits run from newest to oldest. After each check only [from, from + n) can still hold the bad one.
const LEFT: [n: number, from: number][] = [[146, 0], [73, 73], [37, 73], [19, 91], [10, 91], [5, 96], [3, 96], [2, 97], [1, 98]];
const NAMES: Record<number, string> = { 96: 'New empty state for search', 97: 'Add gift cards to the cart', 98: 'Tidy up payment config', 99: 'Bump the image loader', 100: 'Fix typo on the returns page' };

/** Where everything stands in each format. In 9:16 the commits sit under the count. */
const G = {
	wide: { box: { x: 890, y: 92, w: 940, h: 896 }, list: { x: 880, y: 540, gap: 178, r: 46, one: 62, w: 17 }, name: { dx: 104, size: 72 }, pill: { dx: 104, dy: 92, size: 60 },
		title: { x: 104, y: 84, w: 660, h: 190, size: 84 }, left: { x: 104, y: 686, size: 76 }, pips: { x: 106, y: 820, d: 44 }, secs: { x: 106, y: 890, size: 64 }, solo: { x: 250, y: 480, z: 1.62 } },
	tall: { box: { x: 84, y: 960, w: 900, h: 800 }, list: { x: 150, y: 1110, gap: 86, r: 30, one: 50, w: 12 }, name: { dx: 70, size: 56 }, pill: { dx: 70, dy: 56, size: 48 },
		title: { x: 64, y: 290, w: 880, h: 150, size: 64 }, left: { x: 70, y: 704, size: 56 }, pips: { x: 72, y: 790, d: 34 }, secs: { x: 72, y: 846, size: 48 }, solo: { x: 90, y: 760, z: 1.2 } },
};
/** Where the commits sit while n are left: a snaking line, then a list with names. */
const layouts = (g: (typeof G)['wide']) => LEFT.map(([n]) => {
	if (n > 5) { const s = snake(n, g.box); return { at: s.at, r: Math.min(64, s.pitch * 0.27), w: Math.max(6, s.pitch * 0.1) }; }
	const gap = n > 1 ? g.list.gap : 0;
	return { at: Array.from({ length: n }, (_, i): [number, number] => [g.list.x, g.list.y + (i - (n - 1) / 2) * gap]), r: n === 1 ? g.list.one : g.list.r, w: n === 1 ? g.list.w * 1.4 : g.list.w };
});
const LAYOUT = { wide: layouts(G.wide), tall: layouts(G.tall) };

/** The giant number; the shot before ends on it. */
export const NUMBER = (f: Frame) => (f.format === '16:9' ? { x: 92, y: 290, size: 370 } : { x: 56, y: 440, size: 250 });
const FIRST = 4; // the beat of the first check
const LAST = FIRST + 7;

export default scene({
	cues: ({ b, len }) => [
		...LEFT.slice(1).flatMap((_, i) => [{ kind: 'note' as const, at: b(FIRST + i), gain: 1.5, step: i, x: 0.6 }, { kind: 'pop' as const, at: b(FIRST + i), gain: 0.7, x: 0.62 }, { kind: 'swish' as const, at: b(FIRST + i) + 0.12, gain: 0.6, x: 0.7 }]),
		{ kind: 'impact', at: b(LAST), gain: 1 }, { kind: 'confirm', at: b(LAST) + 0.1, gain: 0.9 },
		{ kind: 'whoosh', at: b(LAST) + 0.65, gain: 0.6 }, { kind: 'whoosh', at: len - 0.1, gain: 0.9 },
	],
	music: ({ b }) => ({ energy: [[0, 2], [b(FIRST + 3), 3], [b(LAST), 4]], hush: [[b(LAST - 0.5), b(LAST)]], home: b(LAST) }),
	draw: ({ t, b, f, len, now, wide }) => {
		const g = wide ? G.wide : G.tall;
		const NUM = NUMBER(f);
		const k = Math.min(8, Math.max(0, LEFT.slice(1).filter((_, i) => now >= b(FIRST + i) - 1e-4).length)); // checks done
		const when = (check: number) => b(FIRST + check - 1);
		const [n, from] = LEFT[k];
		const before = LEFT[Math.max(0, k - 1)];
		const p = k ? prog(t, when(k) + 0.05, 0.4, ease.move) : 1;
		const L = wide ? LAYOUT.wide : LAYOUT.tall;
		const [was, is] = [L[Math.max(0, k - 1)], L[k]];
		const spot = (i: number): [number, number] => { const [a, c] = [was.at[i - before[1]], is.at[i - from]]; return [lerp(a[0], c[0], p), lerp(a[1], c[1], p)]; };
		const r = lerp(was.r, is.r, p);
		const w = lerp(was.w, is.w, p);
		const here = Array.from({ length: n }, (_, i) => from + i);
		const gone = k ? Array.from({ length: before[0] }, (_, i) => before[1] + i).filter((i) => i < from || i >= from + n) : [];
		const out = prog(t, when(k) + 0.06, 0.26, ease.exit);
		const enter = prog(t, 0, 0.5, ease.expo);
		const tested = k < 8 ? from + Math.floor(n / 2) : -1; // the one in the middle gets checked next
		const look = tested >= 0 ? clamp((t - when(k + 1) + 0.2) / 0.16) : 0;
		const hit = k ? Math.exp(-(t - when(k)) / 0.07) : 0;
		const found = k === 8 ? pop('saas')(clamp((t - when(8)) / 0.5)) : 0;
		const flood = prog(t, len - 0.34, 0.34, ease.exit);
		const shown = k >= 5 ? here : [];
		// The last one standing takes the stage.
		const solo = prog(t, when(8) + 0.3, 0.75, ease.camera);
		const zoom = lerp(1, g.solo.z, solo);
		const [sx, sy] = [lerp(g.list.x, g.solo.x, solo), lerp(g.list.y, g.solo.y, solo)];
		const left = { position: 'absolute', inset: 0, transform: `translateX(${solo * -1100}px)`, opacity: 1 - clamp(solo * 5) } as const;
		return (
			<Fill color={INK}>
				<div style={left}>
				<Title lines={['Every check', 'rules out half']} x={g.title.x} y={g.title.y} w={g.title.w} h={g.title.h} size={g.title.size} t={t} at={[0.1, 0.3]} enter="blur" color={GREEN} />
				<div style={{ position: 'absolute', left: NUM.x, top: NUM.y, transformOrigin: '0 60%', transform: `scale(${1 + hit * 0.05})` }}>
					<Text size={NUM.size} font="Inter" color={found ? RED : '#fff'} weight={680} track={-0.055} reads="1" style={{ fontVariantNumeric: 'normal' }}>{String(n)}</Text>
				</div>
				<div style={{ position: 'absolute', left: g.left.x, top: g.left.y }}><Text size={g.left.size} color="#fff" reads="commits left">{n === 1 ? 'commit left' : 'commits left'}</Text></div>
				<div style={{ position: 'absolute', left: g.pips.x, top: g.pips.y, display: 'flex', gap: g.pips.d / 3 }}>
					{Array.from({ length: 8 }, (_, i) => { const on = i < k ? pop('saas')(clamp((t - when(i + 1)) / 0.3)) : 0; return <div key={i} style={{ width: g.pips.d, height: g.pips.d, borderRadius: '50%', border: `${g.pips.d / 6}px solid ${MIST}`, position: 'relative' }}><div style={{ position: 'absolute', inset: -g.pips.d / 6, borderRadius: '50%', background: GREEN, transform: `scale(${on})` }} /></div>; })}
				</div>
				<div style={{ position: 'absolute', left: g.secs.x, top: g.secs.y }}><Scenery><Text size={g.secs.size} color={MIST}>{`${k * 5} seconds`}</Text></Scenery></div>
				</div>
				<div style={{ position: 'absolute', inset: 0, transformOrigin: `${g.list.x}px ${g.list.y}px`, transform: `translate(${sx - g.list.x}px, ${sy - g.list.y}px) scale(${zoom})` }}>
				<Svg f={f}>
					<path d={path(here.map(spot), 30)} fill="none" stroke="#fff" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={enter} />
					{gone.map((i) => { const [x, y] = was.at[i - before[1]]; return <Ring key={i} x={x} y={y} r={was.r * (1 - out)} w={was.w * (1 - out)} color={GREEN} inside={GREEN} />; })}
					{here.map((i, j) => {
						const [x, y] = spot(i);
						const q = k ? 1 : pop('saas')(clamp((t - j * 0.002) / 0.3));
						return <Ring key={i} x={x} y={y} r={r * q * (i === tested ? 1 + look * 0.22 : 1)} w={w} color={k === 8 ? RED : '#fff'} inside={i === tested && look > 0.5 ? '#fff' : INK} />;
					})}
				</Svg>
				{shown.map((i) => { const [x, y] = k === 5 ? is.at[i - from] : spot(i); const q = k === 5 ? prog(t, when(5) + 0.2 + (i - from) * 0.025, 0.24, ease.expo) : 1; return <div key={i} style={{ position: 'absolute', left: x + g.name.dx, top: y - g.name.size * 0.56, opacity: q, transform: `translateX(${(1 - q) * 50}px)` }}>{i === 98 ? <Text size={g.name.size} color="#fff">{NAMES[i]}</Text> : <Scenery><Text size={g.name.size} color="#fff">{NAMES[i]}</Text></Scenery>}</div>; })}
				{found > 0 && <div style={{ position: 'absolute', left: g.list.x + g.pill.dx, top: g.list.y + g.pill.dy, padding: '0.2em 0.5em 0.27em', borderRadius: 99, background: RED, transformOrigin: '0 50%', transform: `scale(${found})` }}><Text size={g.pill.size} color={INK}>Broke it</Text></div>}
				</div>
				{flood > 0 && <Flood f={f} x={sx} y={sy} r={74 * zoom} p={flood} color={RED} />}
			</Fill>
		);
	},
});
