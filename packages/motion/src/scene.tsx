// The toolkit for custom scenes, imported as 'mgs'. A scene is a pure function: the same time always gives the same picture.
// The engine adds what surrounds it: music, sound effects on the cues, motion blur, every format, and the checks.
import { Children, cloneElement, createContext, createElement, forwardRef, Fragment, isValidElement, memo, useContext, useMemo, type CSSProperties, type ReactNode } from 'react';
import type { Brand, CueKind, Frame, MusicMarks, Run, Screen, ScreenMap, Told } from '@mgs/spec';
import { runs } from '@mgs/spec';
import { assetUrl, Pic } from './assets.tsx';
import { contrast, tint } from './backdrop.tsx';
import { Base, Cursor as Pointer, Regions, tap, windowStyle, type LayerLook } from './window.tsx';
import { press, travel, type Entrance, type Stop } from './moves.ts';
import { clamp, ease, lerp, type Ease } from './time.ts';
import { fit, Kinetic, type Fitted, type KineticProps } from './type.tsx';

export { bezier, clamp, ease, lerp, pop, prog, type Ease } from './time.ts';
export * from './moves.ts';
export { contrast, fit, tap, tint };
export type { Brand, Frame, LayerLook, Screen };

// ---------------------------------------------------------------- what a scene is
export interface Setting {
	/** seconds from the start of the shot to its beat n; fractions are fine */
	b: (n: number) => number;
	/** length of the shot in seconds */
	len: number;
	/** the canvas: w, h, safe area, smallest legible text */
	f: Frame;
	/** true in 16:9 */
	wide: boolean;
	brand: Brand;
	/** shorthand for brand.colours */
	c: Brand['colours'];
	/** the captured product screens, by name */
	screens: ScreenMap;
}
export interface Moment extends Setting {
	/** seconds since the shot began */
	t: number;
	/** t, held for a whole frame: use it for things that change but don't move, like digits, or motion blur smears them */
	now: number;
}
export interface Cue { kind: CueKind; /** second at which the sound is loudest */ at: number; gain?: number; /** 0 left, 1 right */ x?: number; /** for notes: how far up the scale; for drops: how far down */ step?: number }
export interface Scene {
	draw: (m: Moment) => ReactNode;
	/** sounds, on the same times the picture uses */
	cues?: (s: Setting) => Cue[];
	/** what the music does under this shot */
	music?: (s: Setting) => MusicMarks;
}
/** Declares a scene; use it as the file's default export. */
export const scene = (s: Scene): Scene => s;
export const tell = (s: Scene, x: Setting): Told => ({ cues: s.cues?.(x) ?? [], music: s.music?.(x) ?? {} });

// ---------------------------------------------------------------- time
/** A value that moves through stops, [time, value], easing between each pair. */
export function keys(t: number, stops: [t: number, v: number][], e: Ease = ease.move): number {
	const i = stops.findLastIndex((s) => t >= s[0]);
	if (i < 0) return stops[0][1];
	if (i === stops.length - 1) return stops[i][1];
	return lerp(stops[i][1], stops[i + 1][1], e((t - stops[i][0]) / (stops[i + 1][0] - stops[i][0])));
}
/** A fixed "random" number from 0 to 1 for item n. */
export const rand = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- type
export interface TitleProps {
	/** one line or several; *stars* mark emphasis */
	lines: string | string[];
	/** the box the text must fit. It shrinks or wraps to fit */
	x: number; y: number; w: number; h: number;
	/** largest size in px */
	size: number;
	t: number;
	/** when each line arrives; one number for all lines */
	at?: number | number[];
	/** when it leaves */
	out?: number;
	by?: KineticProps['by'];
	align?: KineticProps['align'];
	valign?: 'top' | 'middle' | 'bottom';
	color: string;
	/** colour of *emphasised* words */
	em?: string;
	weight?: number;
	font?: string;
	leading?: number;
	/** how it arrives: rise (from a mask), blur, ink, waterfall or slam. Vary it within a film */
	enter?: Entrance;
	/** replaces the rise from a mask: the style of unit i (letter or word), given how far in it is (0..1) and how far gone (0..1) */
	each?: KineticProps['each'];
}
/** Big type that fits its box and arrives letter by letter or word by word. */
export function Title({ lines, x, y, w, h, size, t, at = -1, out, by = 'word', align = 'left', valign = 'top', color, em = color, weight = 650, font = 'Instrument Sans', leading = 1.04, enter, each }: TitleProps) {
	const ls = [lines].flat();
	const ats = Array.isArray(at) ? at : ls.map(() => at);
	const fitted: Fitted = fit(ls.map((l) => runs(l)), { w, h }, size, font, weight, leading, 0.6);
	return (
		<div style={{ position: 'absolute', left: x, top: y, width: w, height: h, display: 'flex', flexDirection: 'column', justifyContent: { top: 'flex-start', middle: 'center', bottom: 'flex-end' }[valign] }}>
			<Kinetic fitted={fitted} font={font} weight={weight} t={t} at={ats} out={out} by={by} color={color} em={em} align={align} enter={enter} each={each} />
		</div>
	);
}

/** A line of text as it stands, for anything that moves its own way. `reads` is the text the viewer ends up with, if this one is still changing. */
export function Text({ children, size, color, weight = 600, font = 'Instrument Sans', track = -0.03, reads, style }: { children: string; size: number; color: string; weight?: number; font?: string; track?: number; reads?: string; style?: CSSProperties }) {
	return <div data-text={reads ?? children} data-size={size} style={{ fontFamily: `"${font}"`, fontWeight: weight, fontSize: size, lineHeight: 1.04, letterSpacing: `${track}em`, color, whiteSpace: 'pre', fontVariantNumeric: 'tabular-nums', ...style }}>{children}</div>;
}

/** Text in here is part of a picture (a mock file, a chart label), not something to read, so the reading checks skip it. */
export const Scenery = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => <div data-scenery="" style={style}>{children}</div>;

// ---------------------------------------------------------------- the product
/** One captured region on its own, `w` px wide. Position it with `style`. */
export function Piece({ screen, region, w, style }: { screen: Screen; region: string; w?: number; style?: CSSProperties }) {
	const r = screen.regions.find((x) => x.name === region);
	if (!r) throw new Error(`screen "${screen.name}" has no region "${region}"; it has: ${screen.regions.map((x) => x.name).join(', ')}`);
	const k = (w ?? r.rect.w) / r.rect.w;
	return (
		<div style={{ width: r.rect.w * k, height: r.rect.h * k, position: 'relative', ...style }}>
			<Pic src={assetUrl(r.layer)} style={{ position: 'absolute', left: (r.pic.x - r.rect.x) * k, top: (r.pic.y - r.rect.y) * k, width: r.pic.w * k, height: r.pic.h * k }} />
		</div>
	);
}

/** Where a region sits inside a product window that is `w` px wide. */
export function regionRect(screen: Screen, region: string, w: number) {
	const r = screen.regions.find((x) => x.name === region)!.rect;
	const k = w / screen.width;
	return { x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k };
}

/**
 * The whole product window, `w` px wide. `look` restyles a region, or hides it with null. To change screens, pass the old one
 * as `before` and say when each region swaps with `swap`: 0 shows the old picture, 1 the new one. `look` hears which it's asked for.
 */
export function Product({ screen, w, brand, look = () => ({}), before, swap, frame = true, style }: {
	screen: Screen; w: number; brand: Brand; look?: (region: string, i: number, old: boolean) => LayerLook | null; before?: Screen; swap?: (region: string) => number; frame?: boolean; style?: CSSProperties;
}) {
	const p = (n: string) => (before && swap ? clamp(swap(n)) : 1);
	return (
		<div data-window="" style={{ position: 'absolute', width: w, height: (screen.height * w) / screen.width, ...(frame ? windowStyle(brand) : {}), ...style }}>
			<Base screen={screen} w={w} />
			<Regions screen={screen} w={w} brand={brand} before={before}
				look={(n, i) => { const l = look(n, i, false); return l && p(n) > 0 ? { ...l, opacity: (l.opacity ?? 1) * clamp(p(n) * 3) } : null; }}
				old={(n) => (p(n) < 1 ? look(n, 0, true) : null)} />
		</div>
	);
}

/** The mouse pointer, with its tip at x, y. `press` goes to 1 as it clicks; `tap(t, at)` gives that. */
export const Cursor = ({ x, y, size = 1, press = 0, brand, style }: { x: number; y: number; size?: number; press?: number; brand: Brand; style?: CSSProperties }) => (
	<div style={{ position: 'absolute', left: x, top: y, transform: `scale(${size})`, transformOrigin: '0 0', ...style }}><Pointer brand={brand} press={press} /></div>
);

/**
 * A large pointer that leads the eye: in from outside the frame, to each stop, a click, and out again. Its tip is at the point.
 * It's big on purpose; a pointer of normal size disappears in a video.
 */
export function Hand({ t, from, stops, clicks = [], exit, size = 134, dark = true }: { t: number; from: { x: number; y: number }; stops: Stop[]; clicks?: number[]; exit?: Stop; size?: number; dark?: boolean }) {
	const at = travel(t, from, stops, exit);
	const down = clicks.reduce((v, c) => Math.max(v, press(t, c)), 0);
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" style={{ position: 'absolute', left: at.x - (size * 5) / 24, top: at.y - (size * 3) / 24, overflow: 'visible', transform: `scale(${1 - 0.16 * down})`, transformOrigin: '21% 14%', filter: `drop-shadow(0 ${size * 0.045}px ${size * 0.06}px rgb(0 0 0 / .3))` }}>
			<path d="M5 3L5 19L9 15L12 22L15 20.5L11.5 14L18 14Z" fill={dark ? '#141414' : '#fff'} stroke={dark ? '#fff' : '#141414'} strokeWidth={1.4} strokeLinejoin="round" strokeLinecap="round" />
		</svg>
	);
}

// ---------------------------------------------------------------- frames and paint
/** A full-frame layer. */
export const Fill = ({ color, children, style }: { color?: string; children?: ReactNode; style?: CSSProperties }) => <div style={{ position: 'absolute', inset: 0, background: color, ...style }}>{children}</div>;

/** A world seen through a camera: the world point cx, cy sits in the middle of the frame, z times as large. */
export const Camera = ({ f, cx = f.w / 2, cy = f.h / 2, z = 1, turn = 0, children }: { f: Frame; cx?: number; cy?: number; z?: number; turn?: number; children: ReactNode }) => (
	<div style={{ position: 'absolute', inset: 0, transformOrigin: '0 0', transform: `translate(${f.w / 2}px, ${f.h / 2}px) rotate(${turn}deg) scale(${z}) translate(${-cx}px, ${-cy}px)` }}>{children}</div>
);

/** The brand's logo mark. */
export const Logo = ({ brand, size, style }: { brand: Brand; size: number; style?: CSSProperties }) => <Pic src={assetUrl(brand.logo)} style={{ width: size, height: size, objectFit: 'contain', ...style }} />;

// ---------------------------------------------------------------- what `import ... from 'react'` gives a scene: no state, no effects
export const react = { Children, cloneElement, createContext, createElement, forwardRef, Fragment, isValidElement, memo, useContext, useMemo };
export type { Run, CSSProperties, ReactNode };
