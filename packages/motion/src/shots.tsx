// The shot types. Each is a pure function of the timeline and the time since the shot began.
import type { CSSProperties, ReactNode } from 'react';
import type * as Kit3d from './kit3d.tsx';
import { HOME, mixCamera, type Run, type Brand, type Camera, type Rect, type Screen, type TClip, type TCode, type TCustom, type TDevice, type TEnd, type TProp, type Timeline, type TLayers, type TMetric, type TShot, type TStatement, type TUi } from '@mgs/spec';
import { assetUrl, Pic } from './assets.tsx';
import { inks, tint } from './backdrop.tsx';
import { Base, box, Cursor, fill, Regions, tap, windowStyle, type LayerLook } from './window.tsx';
import { clamp, ease, lerp, pop, prog } from './time.ts';
import { Captions, fit, Kinetic, nameWidth, spoken, type Typeset } from './type.tsx';

interface Props<T extends TShot> { tl: Timeline; shot: T; t: number }
export function Shot({ tl, shot, t }: Props<Exclude<TShot, TCustom>>): ReactNode {
	switch (shot.type) {
		case 'statement': return <Statement tl={tl} shot={shot} t={t} />;
		case 'ui': return <Ui tl={tl} shot={shot} t={t} />;
		case 'ui-layers': return <Layers tl={tl} shot={shot} t={t} />;
		case 'metric': return <Metric tl={tl} shot={shot} t={t} />;
		case 'clip': return <Clip tl={tl} shot={shot} t={t} />;
		case 'code': return <Code tl={tl} shot={shot} t={t} />;
		case 'end-card': return <EndCard tl={tl} shot={shot} t={t} />;
		case 'device': { const K = kit3d(); return K && <K.DeviceShot tl={tl} shot={shot as TDevice} t={t} />; }
		case 'prop': { const K = kit3d(); return K && <K.PropShot tl={tl} shot={shot as TProp} t={t} />; }
	}
}

/** The 3D script, which the page loads only for films with 3D. */
const kit3d = () => (window as unknown as { mgs3d?: typeof Kit3d }).mgs3d;

/** The film's type, from its look: face, weight, case, how it enters, how emphasis shows (looks.ts). */
export function typeset(tl: Timeline): Typeset {
	const ty = tl.look.type;
	const font = ty.font === 'brand' ? tl.brand.fonts.display : ty.font;
	const cased = (r: Run[]) => (ty.case === 'as-is' ? r : r.map((x) => ({ ...x, text: ty.case === 'upper' ? x.text.toUpperCase() : x.text.toLowerCase() })));
	return { font, weight: ty.weight, face: { track: ty.track, ...(ty.stretch && { stretch: ty.stretch }) }, leading: ty.leading, enter: ty.enter, by: ty.by, emFont: ty.em === 'serif' ? 'Instrument Serif' : undefined, glow: tl.look.texture.bloom, align: ty.align, scale: ty.scale, cased, em: ty.em };
}
/** The text colour and the emphasis colour a look's type uses on a ground: greyed text with the emphasised words in full,
 * the emphasis in the same colour as a serif, or the emphasis in the accent. */
function typeInks(tl: Timeline, backdrop: 'brand' | 'paper' | 'ink'): { text: string; em: string } {
	const k = inks(tl.brand, backdrop, tl.look.world);
	const how = tl.look.type.em;
	return how === 'grey' ? { text: k.grey, em: k.text } : how === 'serif' ? { text: k.text, em: k.text } : { text: k.text, em: k.em };
}

// ---------------------------------------------------------------- statement
function Statement({ tl, shot, t }: Props<TStatement>) {
	const { frame: f, brand, screens } = tl;
	const ty = typeset(tl);
	const { text, em } = typeInks(tl, shot.backdrop);
	const centre = ty.align === 'center';
	const wide = f.format === '16:9';
	const { cards } = shot;
	const area = wide ? { x: cards ? 110 : 150, y: 140, w: cards ? 1040 : 1620, h: 800 }
		: f.portrait ? { x: 84, y: cards ? 310 : 330, w: 850, h: cards ? 620 : 850 }
		: { x: 80, y: cards ? f.safe.y + 36 : 120 * f.u, w: 920, h: cards ? f.h * 0.48 : f.h - 240 };
	const grow = 1.05; // slow push-in; the type is fitted at its largest, so it never leaves the safe area
	const pushes = tl.look.camera.flat === 'push';
	const fitted = fit(shot.lines.map((l) => ty.cased(l.runs)), { w: area.w / grow, h: area.h / grow }, (wide ? (cards ? 168 : 196) : f.portrait ? 190 : 150) * ty.scale, ty.font, ty.weight, ty.leading, wide && !centre ? 0.7 : 0, ty.face);
	return (
		<>
			{cards && <Stream screen={screens[cards.screen]} regions={cards.regions} brand={brand} t={t} area={wide ? { x: 1120, y: -80, w: 800, h: f.h + 160 } : { x: 90, y: f.portrait ? 960 : f.h * 0.56, w: f.w - 180, h: f.h * 0.6 }} />}
			<div style={{ ...box(area), display: 'flex', flexDirection: 'column', justifyContent: cards && !wide ? 'flex-start' : 'center', alignItems: centre ? 'center' : undefined, transform: pushes ? `scale(${lerp(1, grow, t / (shot.end - shot.start))})` : undefined, transformOrigin: centre ? '50% 50%' : '0 50%' }}>
				<Kinetic fitted={fitted} font={ty.font} weight={ty.weight} t={t} at={shot.lines.map((l) => l.at)} by={ty.by} enter={ty.enter} face={ty.face} emFont={ty.emFont} glow={ty.glow} color={text} em={em} align={ty.align} />
			</div>
		</>
	);
}

/** Pieces of the product flowing past in two tilted columns: a sharp one, and a blurred one further back. */
function Stream({ screen, regions, brand, t, area }: { screen: Screen; regions: string[]; brand: Brand; t: number; area: Rect }) {
	const parts = regions.map((n) => screen.regions.find((r) => r.name === n)!);
	const column = (key: string, w: number, x: number, speed: number, start: number, blur: number, opacity: number) => {
		const k = w / Math.max(...parts.map((r) => r.rect.w));
		const step = Math.max(...parts.map((r) => r.rect.h)) * k + 26;
		const total = step * parts.length;
		// Fast at first, then a steady flow.
		const y = start + speed * t + 260 * prog(t, -0.35, 1.5, ease.expo);
		const count = Math.ceil(area.h / step) + 2;
		return (
			<div key={key} data-m="" style={{ position: 'absolute', left: x, top: 0, width: w, height: area.h, transform: `translateY(${-(y % total)}px)`, filter: blur ? `blur(${blur}px)` : undefined, opacity }}>
				{Array.from({ length: count + parts.length }, (_, i) => {
					const part = parts[i % parts.length];
					return (
						<div key={i} style={{ position: 'absolute', left: ((i * 37) % 5) * 9 - 18, top: i * step, width: w, height: part.rect.h * k, borderRadius: 18, background: '#fff', overflow: 'hidden', boxShadow: '0 26px 50px -22px rgb(4 10 60 / .55)' }}>
							<Pic src={assetUrl(part.layer)} style={{ position: 'absolute', left: (part.pic.x - part.rect.x) * k, top: (part.pic.y - part.rect.y) * k, width: part.pic.w * k, height: part.pic.h * k }} />
						</div>
					);
				})}
			</div>
		);
	};
	return (
		// The fade belongs to the frame, not to the tilted area, or it would cut the columns off at the area's sides.
		<div style={{ ...fill, opacity: clamp((t + 0.35) / 0.4), maskImage: `linear-gradient(180deg, transparent ${area.y + area.h * 0.06}px, #000 ${area.y + area.h * 0.28}px, #000 ${area.y + area.h * 0.74}px, transparent ${area.y + area.h * 0.97}px)` }}>
			<div style={{ ...box(area), perspective: 1500 }}>
				<div style={{ ...fill, transform: 'rotateX(16deg) rotateY(-24deg) rotateZ(5deg)', transformStyle: 'flat' }}>
					{column('far', area.w * 0.62, area.w * 0.56, 70, 90, 5, 0.5)}
					{column('near', area.w * 0.9, 0, 128, 0, 0, 1)}
				</div>
			</div>
		</div>
	);
}

// ---------------------------------------------------------------- the product window
function cameraAt(shot: TUi, home: Camera, t: number): { cam: Camera; spots: Map<string, number>; dim: number } {
	let cam = home;
	let dim = 0;
	const spots = new Map<string, number>();
	for (const m of shot.moves) {
		if (t < m.at) break;
		const p = prog(t, m.at, m.dur, ease.camera);
		cam = mixCamera(m.from, m.to, p);
		const q = prog(t, m.at + m.dur * 0.35, m.dur * 0.65, ease.move);
		for (const [k, v] of spots) spots.set(k, v * (1 - q));
		for (const n of m.spot ?? []) spots.set(n, Math.max(spots.get(n) ?? 0, q));
		dim = lerp(dim, m.spot ? 1 : 0, q);
	}
	return { cam, spots, dim };
}

function Ui({ tl, shot, t }: Props<TUi>) {
	const { frame: f, brand, screens, tone } = tl;
	const ty = typeset(tl);
	const { text, em } = typeInks(tl, shot.backdrop);
	const { cam, spots, dim } = cameraAt(shot, HOME(f), t);
	const p = prog(t, 0.05, 1.05, ease.expo);
	const tilt = shot.enter === 'tilt' ? 1 - prog(t, 0.1, 1.15, ease.move) : 0;
	const springy = pop(tone);
	const s = shot.window.w / screens[shot.screens[0].name].width;
	const at = shot.screens.findLastIndex((x) => t >= x.at);
	const now = shot.screens[at];
	const screen = screens[now.name];
	const before = at > 0 ? screens[shot.screens[at - 1].name] : undefined;
	const pressOf = (region: string, group?: string) => shot.presses.reduce((v, c) => (c.region === region || c.region === group ? Math.max(v, tap(t, c.land + 0.1)) : v), 0);
	const faded = 1 - dim * 0.86;

	// Regions whose picture changed arrive one after another; the rest stay still.
	const changed = now.order;
	const swapped = (name: string) => now.at + changed.indexOf(name) * now.step;
	const first = new Map<string, string>(); // the first region of a group is the card that the others lie on
	for (const r of screen.regions) if (r.group && !first.has(r.group)) first.set(r.group, r.name);
	const look = (name: string, i: number): LayerLook => {
		const start = at === 0 ? shot.regionsAt + Math.min(i, 6) * 0.08 : swapped(name);
		const q = at > 0 && !changed.includes(name) ? 1 : prog(t, start, at ? 0.42 : 0.55, at ? springy : ease.enter);
		const spot = spots.get(name) ?? 0;
		const { group } = screen.regions[i];
		const press = pressOf(name, group);
		const isCard = !!group && first.get(group) === name;
		const lift = group ? 0 : spot * 0.012; // scaling the rows of a list one by one would pull it apart
		return {
			opacity: clamp(q * (at ? 3 : 1.4)) * lerp(faded, 1, spot),
			transform: at ? `scale(${lerp(changed.includes(name) && !isCard ? 0.94 : 1, 1, q) + lift - press * 0.03})` : `translateY(${(1 - q) * 30 * s}px) scale(${1 + lift - press * 0.03})`,
			shadow: !group || isCard ? spot * 0.8 : 0,
			ring: group ? 0 : press,
			flash: at && changed.includes(name) && !isCard ? prog(t, swapped(name), 0.1, ease.linear) - prog(t, swapped(name) + 0.1, 0.6, ease.enter) : 0,
		};
	};
	const settled = { opacity: faded };
	const mask = shot.captions.length ? `linear-gradient(180deg, transparent ${f.caption.y + f.caption.h * 0.86}px, #000 ${f.caption.y + f.caption.h + 26}px)` : undefined;
	const last = shot.presses.at(-1);
	const cursorOn = shot.presses.length && last ? clamp((t - shot.presses[0].at) / 0.2) * (1 - clamp((t - last.land - 0.9) / 0.3)) : 0;
	const cur = cursorAt(shot, t);
	const phone = shot.device === 'phone';
	return (
		<>
			<div style={{ ...fill, maskImage: mask }}>
				<div data-m="" style={{ ...fill, transformOrigin: '0 0', transform: `translate(${f.w / 2 - cam.cx * cam.z}px, ${f.h / 2 - cam.cy * cam.z}px) scale(${cam.z})` }}>
					<div style={{ ...fill, perspective: 2400, perspectiveOrigin: '50% 40%' }}>
						<div data-m="" style={{ ...box(shot.window), transformOrigin: '50% 30%', transform: `translateY(${(1 - p) * f.h * 0.62}px) rotateX(${tilt * 26}deg) rotateY(${tilt * -16}deg) rotateZ(${tilt * 2}deg) scale(${lerp(0.9, 1, p)})` }}>
							<div data-window="" style={{ ...fill, ...(phone ? phoneStyle(shot.window.w) : windowStyle(brand)) }}>
								{before && <Base screen={before} w={shot.window.w} opacity={faded} />}
								<Base screen={screen} w={shot.window.w} opacity={faded * (before ? prog(t, now.at, 0.25, ease.linear) : 1)} />
								{/* The old picture of a changed region stays until its replacement has landed on it. */}
								<Regions screen={screen} w={shot.window.w} brand={brand} look={look} before={before} old={(n) => (changed.includes(n) && t < swapped(n) + 0.05 ? settled : null)} />
								{phone && <div style={{ position: 'absolute', left: '35%', top: shot.window.w * 0.03, width: '30%', height: shot.window.w * 0.085, borderRadius: 99, background: '#0B0D12' }} />}
							</div>
							{cursorOn > 0 && (
								<div data-m="" style={{ position: 'absolute', left: cur.x - shot.window.x, top: cur.y - shot.window.y, opacity: cursorOn, transform: `scale(${1 / cam.z})`, transformOrigin: '0 0' }}>
									{phone ? <Touch w={shot.window.w} press={shot.presses.reduce((v, c) => Math.max(v, tap(t, c.land + 0.1)), 0)} /> : <div style={{ transform: 'scale(1.9)', transformOrigin: '0 0' }}><Cursor brand={brand} press={shot.presses.reduce((v, c) => Math.max(v, tap(t, c.land + 0.1)), 0)} /></div>}
								</div>
							)}
						</div>
					</div>
				</div>
			</div>
			<Captions items={shot.captions} t={t} box={f.caption} max={f.caption.size} font={brand.fonts.display} color={text} em={em} align={f.format === '16:9' ? 'center' : 'left'} type={ty} />
		</>
	);
}

function cursorAt(shot: TUi, t: number): { x: number; y: number } {
	const w = shot.window;
	let from = { x: w.x + w.w * 0.9, y: w.y + w.h * 0.98 };
	for (const c of shot.presses) {
		if (t < c.land) {
			const p = prog(t, c.at, c.land - c.at, ease.move);
			const bend = Math.sin(p * Math.PI) * Math.hypot(c.x - from.x, c.y - from.y) * 0.12; // hands move in arcs
			return { x: lerp(from.x, c.x, p) - bend * 0.5, y: lerp(from.y, c.y, p) - bend };
		}
		from = c;
	}
	return from;
}

/** A phone around a screen: rounded glass in a thin dark bezel. */
const phoneStyle = (w: number): CSSProperties => ({
	borderRadius: w * 0.13, overflow: 'hidden', background: '#fff',
	boxShadow: `0 0 0 ${w * 0.03}px #0B0D12, 0 0 0 ${w * 0.036}px #3A3F49, 0 ${w * 0.12}px ${w * 0.26}px -${w * 0.08}px rgb(0 0 0 / .45)`,
});
/** A finger on glass: a soft circle that presses down. */
const Touch = ({ w, press }: { w: number; press: number }) => {
	const d = w * 0.16 * (1 - press * 0.18);
	return <div style={{ position: 'absolute', left: -d / 2, top: -d / 2, width: d, height: d, borderRadius: '50%', background: 'rgb(255 255 255 / .38)', border: `${w * 0.006}px solid rgb(255 255 255 / .9)`, boxShadow: '0 6px 18px rgb(0 0 0 / .25)' }} />;
};

// ---------------------------------------------------------------- code
const RED_LINE = '#F25F4C', GREEN_LINE = '#3DD68C';
function Code({ tl, shot, t }: Props<TCode>) {
	const { frame: f, brand } = tl;
	const ty = typeset(tl);
	const { text, em } = typeInks(tl, shot.backdrop);
	const wide = f.format === '16:9';
	const top = shot.captions.length ? f.caption.y + f.caption.h + 40 * f.u : f.safe.y + 40 * f.u;
	const panel = { x: f.safe.x + 10, y: top, w: f.safe.w - 20, h: Math.min(f.safe.y + f.safe.h, f.h * (wide ? 0.92 : 0.66)) - top };
	const longest = Math.max(...shot.lines.map((l) => l.text.length + 2), 12);
	const rows = shot.lines.length + (shot.file ? 1.6 : 0);
	// Every letter of a code font is 0.6 em wide; the lines fit the panel both ways.
	const size = Math.min(wide ? 64 : 58, (panel.w - 96) / (longest * 0.6), (panel.h - 80) / (rows * 1.45));
	const lh = size * 1.45;
	panel.h = Math.min(panel.h, rows * lh + size * 2.2 + (shot.file ? lh * 0.6 : 0)); // the panel wraps its code
	const enter = prog(t, 0.05, 0.7, ease.expo);
	const close = (k: number) => prog(t, shot.changeAt + 0.06 + k * 0.09, 0.38, ease.move);
	let y = 0;
	let k = 0;
	const placed = shot.lines.map((l) => {
		const q = l.kind === 'same' ? 1 : close(k++);
		const h = l.kind === 'del' ? lh * (1 - prog(t, shot.changeAt + 0.5, 0.35, ease.move)) : l.kind === 'add' ? lh * q : lh;
		const at = y;
		y += h;
		return { ...l, at, h, q };
	});
	return (
		<>
			<div data-m="" style={{ ...box(panel), borderRadius: 26, background: tint(brand.colours.ink, '#000000', 0.25), boxShadow: '0 40px 90px -30px rgb(0 0 0 / .5)', padding: `${size * 1.1}px ${size * 1.2}px`, overflow: 'hidden', opacity: clamp(enter * 2), transform: `translateY(${(1 - enter) * 80}px)` }}>
				{shot.file && <div data-text={shot.file} data-size={size} style={{ fontFamily: '"JetBrains Mono"', fontSize: size, color: tint(text, brand.colours.ink, 0.45), marginBottom: lh * 0.6 }}>{shot.file}</div>}
				<div style={{ position: 'relative', height: y }}>
					{placed.map((l, i) => {
						if (l.h < 0.5) return null;
						const tone = l.kind === 'del' ? RED_LINE : l.kind === 'add' ? GREEN_LINE : undefined;
						const lit = l.kind === 'same' ? 0 : l.q;
						return (
							<div key={i} style={{ position: 'absolute', left: -size * 0.6, right: -size * 0.6, top: l.at, height: l.h, overflow: 'hidden', background: tone ? tint(brand.colours.ink, tone, 0.22 * lit) : undefined }}>
								<div data-text={l.text.trim() || ' '} data-size={size} style={{ display: 'flex', fontFamily: '"JetBrains Mono"', fontSize: size, lineHeight: `${lh}px`, whiteSpace: 'pre', color: tone && lit > 0.5 ? tone : text, paddingLeft: size * 0.6, textDecoration: l.kind === 'del' && lit > 0.5 ? 'line-through' : undefined }}>
									<span style={{ width: size * 1.2, opacity: lit, color: tone }}>{l.kind === 'del' ? '-' : l.kind === 'add' ? '+' : ' '}</span>{l.text}
								</div>
							</div>
						);
					})}
				</div>
			</div>
			<Captions items={shot.captions} t={t} box={f.caption} max={f.caption.size} font={brand.fonts.display} color={text} em={em} align={wide ? 'center' : 'left'} type={ty} />
		</>
	);
}

// ---------------------------------------------------------------- exploded layers
function Layers({ tl, shot, t }: Props<TLayers>) {
	const { frame: f, brand, screens } = tl;
	const ty = typeset(tl);
	const { text, em } = typeInks(tl, shot.backdrop);
	const screen = screens[shot.screen];
	const wide = f.format === '16:9';
	const p = prog(t, shot.explode, 1.15, ease.camera);
	const turn = clamp((t - shot.explode) / (shot.end - shot.start - shot.explode));
	const arrive = prog(t, 0.1, 0.9, ease.expo);
	const w = wide ? 1080 : f.portrait ? 900 : 820;
	const h = (w / screen.width) * screen.height;
	const home = { x: wide ? f.w / 2 : f.w / 2, y: wide ? f.h / 2 : f.portrait ? 900 : f.h * 0.6 };
	const away = { x: wide ? 1310 : f.w / 2 + 10, y: wide ? 640 : f.portrait ? 1010 : f.h * 0.7 };
	const area = wide ? { x: 110, y: 270, w: 640, h: 540 } : { x: f.caption.x, y: f.caption.y, w: f.caption.w, h: f.caption.h + (f.portrait ? 40 : 60) };
	const fitted = fit(shot.lines.map((l) => ty.cased(l.runs)), area, (wide ? 112 : f.caption.size) * Math.min(1.1, Math.max(0.75, ty.scale)), ty.font, ty.weight, ty.leading, 0, ty.face);
	// Regions further from the viewer rise higher, so a lifted layer never hides the one behind it.
	const depth = (r: Rect) => (r.y + r.h / 2) * 0.87 - (r.x + r.w / 2) * 0.5;
	const card = (r: Screen['regions'][number]) => (r.group ? screen.regions.find((x) => x.group === r.group)! : r); // a group rises as one
	const order = screen.regions.filter((r) => card(r) === r).sort((a, b) => depth(b.rect) - depth(a.rect)).map((r) => r.name);
	const s = w / screen.width;
	return (
		<>
			<div style={{ ...fill, perspective: 2600 }}>
				<div data-m="" style={{ position: 'absolute', left: lerp(home.x, away.x, p) - w / 2, top: lerp(home.y, away.y, p) - h / 2 + (1 - arrive) * f.h * 0.5, width: w, height: h, transformStyle: 'preserve-3d', transform: `rotateX(${p * 52}deg) rotateZ(${p * -30 - turn * 7}deg) scale(${lerp(1, wide ? 0.92 : 0.86, p)})` }}>
					<div data-window="" style={{ ...fill, ...windowStyle(brand) }}>
						<Base screen={screen} w={w} />
						{screen.regions.filter((r) => card(r) === r).map((r) => <div key={r.name} style={{ position: 'absolute', left: r.rect.x * s, top: r.rect.y * s, width: r.rect.w * s, height: r.rect.h * s, borderRadius: 10, background: tint(brand.colours.paper, brand.colours.primary, 0.08), opacity: p }} />)}
					</div>
					<div style={{ ...fill, transformStyle: 'preserve-3d' }}>
						<Regions screen={screen} w={w} brand={brand} look={(name) => {
							const region = screen.regions.find((r) => r.name === name)!;
							const on = card(region);
							const k = order.indexOf(on.name) / Math.max(1, order.length - 1);
							const q = prog(t, shot.explode + (1 - k) * 0.22, 1.05, ease.camera);
							return { transform: `translateZ(${1 + q * w * lerp(0.07, 0.25, k) + (on === region ? 0 : 1 + q * 5)}px)`, shadow: on === region ? q * 0.75 : 0 };
						}} />
					</div>
				</div>
			</div>
			<div style={{ ...box(area), display: 'flex', flexDirection: 'column', justifyContent: wide ? 'center' : 'flex-start' }}>
				<Kinetic fitted={fitted} font={ty.font} weight={ty.weight} t={t} at={shot.lines.map((l) => l.at)} by={ty.by} enter={ty.enter} face={ty.face} emFont={ty.emFont} glow={ty.glow} color={text} em={em} />
			</div>
		</>
	);
}

// ---------------------------------------------------------------- metric
function Metric({ tl, shot, t }: Props<TMetric>) {
	const { frame: f, brand, tone, fps } = tl;
	const ty = typeset(tl);
	const { text, em } = inks(brand, shot.backdrop, tl.look.world);
	const wide = f.format === '16:9';
	const p = prog(t, shot.countAt, shot.countDur, ease.move);
	// Digits change, they don't move: one value per frame, or motion blur would smear two numbers into each other.
	const v = lerp(shot.from, shot.value, prog(Math.round(t * fps) / fps, shot.countAt, shot.countDur, ease.move));
	const show = (n: number) => `${shot.prefix}${n.toLocaleString('en-US', { minimumFractionDigits: shot.decimals, maximumFractionDigits: shot.decimals, useGrouping: shot.grouping !== false })}${shot.suffix}`;
	// Size for the widest number on the way, so the count never changes the layout.
	const widest = show(Math.abs(shot.from) > Math.abs(shot.value) ? shot.from : shot.value);
	const W = wide ? 1500 : f.safe.w - 48;
	const x = wide ? (f.w - W) / 2 : f.safe.x + 24;
	const size = 0.91 * fit([[{ text: widest.replace(/ /g, '\u00a0'), em: false }]], { w: W, h: f.h }, wide ? 400 : f.portrait ? 330 : 300, ty.font, ty.weight, 1.06, 0, ty.face).size;
	const labelWeight = Math.min(560, ty.weight);
	const label = fit([ty.cased(shot.label)], { w: W / 1.04, h: wide ? 160 : 260 }, wide ? 76 : 84, ty.font, labelWeight, 1.12, 0, ty.face);
	const land = shot.countAt + shot.countDur;
	const hit = prog(t, land - 0.06, 0.1, ease.linear) - prog(t, land + 0.04, 0.5, pop(tone));
	const inP = prog(t, 0.1, 0.6, ease.expo);
	const max = Math.max(Math.abs(shot.from), Math.abs(shot.value)) || 1;
	const mid = f.portrait ? 760 : f.h / 2;
	return (
		<div style={{ position: 'absolute', left: x, width: W, top: mid, transform: `translateY(-50%) scale(${lerp(1, 1.04, t / (shot.end - shot.start))})`, transformOrigin: wide ? '50% 50%' : '0 50%', textAlign: wide ? 'center' : 'left' }}>
			<div style={{ overflow: 'hidden', margin: `0 0 ${size * 0.04}px` }}>
				<div data-m="" data-text={show(shot.value)} data-size={size} style={{ fontFamily: `"${ty.font}"`, fontWeight: ty.weight, fontStretch: ty.face.stretch === 'expanded' ? '125%' : undefined, fontSize: size, lineHeight: 1.04, letterSpacing: `${ty.face.track ?? -0.045}em`, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', color: p >= 1 ? em : text, transform: `translateY(${(1 - inP) * 105}%) scale(${1 + hit * 0.045})`, transformOrigin: wide ? '50% 60%' : '0 60%' }}>{show(v)}</div>
			</div>
			<div style={{ height: 14, borderRadius: 9, background: tint(text, brand.colours[shot.backdrop === 'brand' ? 'primary' : shot.backdrop], 0.82), margin: `${size * 0.06}px 0 ${size * 0.15}px`, overflow: 'hidden', opacity: inP }}>
				<div data-m="" style={{ height: '100%', width: `${(Math.abs(v) / max) * 100}%`, borderRadius: 9, background: em }} />
			</div>
			<Kinetic fitted={label} font={ty.font} weight={labelWeight} t={t} at={[shot.countAt + 0.15]} by="word" enter={ty.enter === 'slam' || ty.enter === 'type' ? 'blur' : ty.enter} face={ty.face} emFont={ty.emFont} color={text} em={em} align={wide ? 'center' : 'left'} />
		</div>
	);
}

// ---------------------------------------------------------------- recording
function Clip({ tl, shot, t }: Props<TClip>) {
	const { frame: f, brand, fps } = tl;
	const ty = typeset(tl);
	const { text, em } = typeInks(tl, shot.backdrop);
	const p = prog(t, 0.05, 1.0, ease.expo);
	const n = Math.min(shot.clip.frames - 1, Math.max(0, Math.round(t * fps)));
	return (
		<>
			<div data-m="" data-window="" style={{ ...box(shot.window), ...windowStyle(brand), transform: `translateY(${(1 - p) * f.h * 0.5}px) scale(${lerp(0.94, 1, p)})` }}>
				<Pic src={assetUrl(`${shot.clip.key}/${n}.jpg`)} style={{ width: '100%', height: '100%' }} />
			</div>
			<Captions items={shot.captions} t={t} box={f.caption} max={f.caption.size} font={brand.fonts.display} color={text} em={em} align={f.format === '16:9' ? 'center' : 'left'} type={ty} />
		</>
	);
}

// ---------------------------------------------------------------- ending
function EndCard({ tl, shot, t }: Props<TEnd>) {
	const { frame: f, brand, tone, screens } = tl;
	const ty = typeset(tl);
	const { text } = inks(brand, shot.backdrop, tl.look.world);
	const wide = f.format === '16:9';
	const font = ty.font;
	const springy = pop(tone);
	const icon = wide ? 190 : 210;
	const name = fit([ty.cased([{ text: brand.name, em: false }])], { w: wide ? 1200 : 860, h: 400 }, wide ? 210 : 176, font, ty.weight, 1.06, 0, ty.face);
	const tagWeight = Math.min(520, ty.weight);
	const tag = shot.tagline.length ? fit([ty.cased(shot.tagline)], { w: wide ? 1300 : 860, h: 180 }, wide ? 56 : 62, font, tagWeight, 1.15, 0, ty.face) : null;
	const cta = fit([shot.cta], { w: wide ? 1200 : 780, h: 170 }, wide ? 50 : 56, brand.fonts.body, 600, 1.2);
	const l = prog(t, shot.gather ? shot.logoAt - 0.12 : 0.08, 0.75, springy); // overlaps the last of the pieces, so the frame is never empty
	const ring = prog(t, shot.logoAt, 0.9, ease.enter);
	const c = prog(t, shot.ctaAt, 0.6, springy);
	const button = inks({ ...brand, colours: { ...brand.colours, primary: brand.colours.accent } }, 'brand').text;
	const body = (
		<div style={{ position: 'absolute', left: 0, right: 0, top: f.portrait ? 760 : f.h / 2, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `translateY(-50%) scale(${lerp(1, 1.035, clamp(t / (shot.end - shot.start)))})` }}>
			<div style={{ display: 'flex', flexDirection: wide ? 'row' : 'column', alignItems: 'center', gap: wide ? 46 : 40 }}>
				{/* In 3D the tile is drawn by the 3D script, in this box; the box keeps the layout the same. */}
				{shot.look === '3d' ? <div data-icon3d="" style={{ width: icon, height: icon }} /> : <div data-m="" style={{ position: 'relative', width: icon, height: icon, borderRadius: icon * 0.235, background: '#fff', display: 'grid', placeItems: 'center', boxShadow: '0 34px 70px -22px rgb(0 0 0 / .42)', opacity: clamp(l * (shot.gather ? 9 : 3)), transform: `scale(${lerp(shot.gather ? 0.5 : 0.82, 1, l)}) rotate(${(1 - l) * -8}deg)` }}>
					{shot.gather && ring > 0 && ring < 1 && <div style={{ position: 'absolute', inset: -icon * 1.5 * ring, borderRadius: icon * (0.235 + 0.7 * ring), border: `${lerp(16, 1, ring)}px solid ${text}`, opacity: (1 - ring) * 0.6 }} />}
					<Pic src={assetUrl(brand.logo)} style={{ width: icon * 0.62, height: icon * 0.62, objectFit: 'contain' }} />
				</div>}
				{/* The name's place is kept from the start, or the logo would jump aside when it appears. */}
				<div style={{ width: nameWidth(name, font, ty.weight, ty.face), height: name.size * name.leading * Math.max(1, name.lines.length) }}>
					<Kinetic fitted={name} font={font} weight={ty.weight} t={t} at={[shot.nameAt]} by="letter" enter={ty.enter === 'slam' || ty.enter === 'swap' ? 'rise' : ty.enter} face={ty.face} glow={ty.glow} color={text} em={text} {...(wide ? {} : { align: 'center' as const })} />
				</div>
			</div>
			<div style={{ marginTop: wide ? 34 : 40, minHeight: tag ? tag.lines.length * tag.size * 1.15 : 0 }}>
				{tag && <Kinetic fitted={tag} font={font} weight={tagWeight} t={t} at={[shot.nameAt + 0.35]} by="word" enter={ty.enter === 'type' ? 'type' : 'blur'} face={ty.face} emFont={ty.emFont} color={text} em={text} align="center" />}
			</div>
			<div data-m="" data-text={shot.cta.map((r) => r.text).join('')} data-size={cta.size} style={{ marginTop: wide ? 50 : 60, padding: '0.55em 1.15em', borderRadius: 999, background: brand.colours.accent, color: button, fontFamily: `"${brand.fonts.body}"`, fontWeight: 600, fontSize: cta.size, lineHeight: 1.2, letterSpacing: '-0.02em', textAlign: 'center', whiteSpace: 'pre', opacity: clamp(c * 2.5), transform: `translateY(${(1 - c) * 40}px) scale(${lerp(0.94, 1, c)})` }}>
				{cta.lines.map(spoken).join('\n')}
			</div>
		</div>
	);
	const K = shot.look === '3d' ? kit3d() : undefined;
	if (K) return <>{<K.EndIcon tl={tl} shot={shot} t={t} />}{body}</>;
	if (!shot.gather) return body;
	// Where the logo tile will stand: beside the name when wide, above it otherwise.
	const tile = wide ? { x: f.w / 2 - (name.lines.length ? nameWidth(name, font, ty.weight, ty.face) + 46 + icon : icon) / 2 + icon / 2, y: f.h / 2 - 108 } : { x: f.w / 2, y: (f.portrait ? 760 : f.h / 2) - 250 };
	return (
		<>
			<Gather screen={screens[shot.gather]} f={f} t={t} land={shot.logoAt} to={tile} />
			{body}
		</>
	);
}

/** The product's pieces fly in from all around and shrink into one point, just as the logo lands there. */
function Gather({ screen, f, t, land, to }: { screen: Screen; f: Timeline['frame']; t: number; land: number; to: { x: number; y: number } }) {
	if (t > land + 0.02) return null;
	// Cards and list rows; not bare text, small buttons or the full-height sidebar.
	const cards = screen.regions.filter((r) => (r.group ? screen.regions.find((x) => x.group === r.group) !== r : r.rect.h >= 90 && r.rect.h < screen.height * 0.8)).slice(0, 14);
	return (
		<>
			{cards.map((r, i) => {
				const angle = i * 2.399 + 0.5; // the golden angle spreads any number of cards evenly
				const far = Math.hypot(f.w, f.h) * (0.36 + 0.1 * ((i * 7) % 3));
				const late = i * 0.018;
				const arrive = prog(t, 0.02 + late, 0.55, ease.expo);
				const p = prog(t, land - 0.68 + late * 0.8, 0.7 - late * 0.8, ease.gather);
				const k = (f.portrait ? 1.0 : 1.05) * Math.min(1, 560 / r.rect.w);
				const d = lerp(far * lerp(1.5, 1, arrive), 0, p);
				const spin = angle + p * 1.1;
				return (
					<div key={r.name} data-m="" style={{ position: 'absolute', left: to.x + Math.cos(spin) * d * (f.portrait ? 0.62 : 1) - (r.rect.w * k) / 2, top: to.y + Math.sin(spin) * d * (f.portrait ? 1 : 0.62) - (r.rect.h * k) / 2, width: r.rect.w * k, height: r.rect.h * k, borderRadius: 16, overflow: 'hidden', background: '#fff', boxShadow: '0 30px 60px -24px rgb(4 10 60 / .55)', opacity: clamp(arrive * 2) * (p > 0.97 ? 0 : 1), transform: `rotate(${Math.sin(i * 1.7) * 9 * (1 - p) + p * 50}deg) scale(${lerp(1, 0.1, p)})` }}>
						<Pic src={assetUrl(r.layer)} style={{ position: 'absolute', left: (r.pic.x - r.rect.x) * k, top: (r.pic.y - r.rect.y) * k, width: r.pic.w * k, height: r.pic.h * k }} />
					</div>
				);
			})}
		</>
	);
}
