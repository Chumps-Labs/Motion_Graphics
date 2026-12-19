// Big type: fitting, wrapping and the mask reveal. Sizes are measured with the real font, so text always fits its box.
import type { CSSProperties } from 'react';
import type { Run } from '@mgs/spec';
import { ENTRANCES, INSTANT, type Entrance } from './moves.ts';
import { clamp, ease, prog } from './time.ts';

const TRACK = -0.035; // em
let ctx: CanvasRenderingContext2D | undefined;
const widths = new Map<string, number>();
/** A face beyond family and weight: its letter spacing (em) and width. */
export interface Face { track?: number; stretch?: 'expanded' }
/** Width of text at size 100, so one measurement serves every size. */
function width(text: string, font: string, weight: number, face: Face = {}): number {
	const track = face.track ?? TRACK;
	const key = `${weight}|${font}|${track}|${face.stretch ?? ''}|${text}`;
	let w = widths.get(key);
	if (w === undefined) {
		ctx ??= document.createElement('canvas').getContext('2d')!;
		ctx.font = `${weight} 100px "${font}"`;
		ctx.fontKerning = 'normal';
		ctx.fontStretch = face.stretch ?? 'normal';
		w = ctx.measureText(text).width + text.length * track * 100;
		widths.set(key, w);
	}
	return w;
}

const wides = new Map<string, number>();
let tape: HTMLSpanElement | undefined;
/**
 * The width of a line at 100 px in any style, measured as the page sets it: the width axis, optical size and spacing (in em) count, which
 * a canvas would miss. `size = room / wide(text, style) * 100` fills a room exactly, so a giant word never runs off the frame by accident.
 */
export function wide(text: string, style: CSSProperties): number {
	const key = `${text}|${JSON.stringify(style)}`;
	let w = wides.get(key);
	if (w === undefined) {
		if (!tape) document.body.appendChild((tape = document.createElement('span')));
		tape.removeAttribute('style');
		Object.assign(tape.style, { ...style, position: 'absolute', left: '0', top: '0', visibility: 'hidden', whiteSpace: 'pre', fontSize: '100px' });
		tape.textContent = text;
		w = tape.getBoundingClientRect().width;
		tape.textContent = '';
		wides.set(key, w);
	}
	return w;
}

/** `glue`: no space before it, as when emphasis ends mid-word: in "is *slow*." the full stop belongs to "slow". */
interface Word { text: string; em: boolean; glue?: boolean }
export interface Fitted { size: number; lines: Word[][]; /** index of the source line each wrapped line came from */ from: number[]; leading: number }

function words(runs: Run[]): Word[] {
	const out: Word[] = [];
	let open = false; // the text so far ends inside a word
	for (const r of runs) {
		for (const part of r.text.split(/(\s+)/)) {
			if (!part) continue;
			if (/^\s+$/.test(part)) { open = false; continue; }
			out.push({ text: part, em: r.em, ...(open ? { glue: true } : {}) });
			open = true;
		}
	}
	return out;
}
/** The words of a line as they read, with spaces only where the text has them. */
export const spoken = (ws: Word[]) => ws.map((w, i) => (i && !w.glue ? ' ' : '') + w.text).join('');
const fits = new Map<string, Fitted>();

/**
 * The largest size at which the lines fit the box. Long lines wrap, and wrapped lines are balanced. With `whole`, lines stay
 * unwrapped as long as that costs no more than this: 0.7 accepts type down to 70% of the maximum size.
 */
export function fit(lines: Run[][], box: { w: number; h: number }, max: number, font: string, weight: number, leading = 1.06, whole = 0, face: Face = {}): Fitted {
	const key = JSON.stringify([lines, box, max, font, weight, leading, whole, face]);
	const hit = fits.get(key);
	if (hit) return hit;
	const all = lines.map(words);
	const space = width(' ', font, weight, face);
	const lineW = (ws: Word[]) => ws.reduce((s, w, i) => s + width(w.text, font, weight, face) + (i && !w.glue ? space : 0), 0);
	const wrap = (ws: Word[], limit: number) => {
		const out: Word[][] = [[]];
		for (const w of ws) {
			const cur = out[out.length - 1];
			if (cur.length && !w.glue && lineW([...cur, w]) > limit) out.push([w]);
			else cur.push(w);
		}
		return out;
	};
	let size = max;
	const unwrapped = Math.min(max, box.h / (all.length * leading), ...all.map((ws) => (box.w / lineW(ws)) * 100));
	if (unwrapped >= max * whole && whole) size = unwrapped * 0.999;
	for (; size > 12; size *= 0.98) {
		const limit = (box.w / size) * 100;
		const rows = all.flatMap((ws) => wrap(ws, limit));
		if (rows.length * size * leading <= box.h && rows.every((r) => lineW(r) <= limit)) break;
	}
	const limit = (box.w / size) * 100;
	const out: Fitted = { size, lines: [], from: [], leading };
	all.forEach((ws, i) => {
		const n = wrap(ws, limit).length;
		let [lo, hi] = [0, limit];
		for (let k = 0; k < 12 && n > 1; k++) {
			const mid = (lo + hi) / 2;
			if (wrap(ws, mid).length > n) lo = mid;
			else hi = mid;
		}
		for (const row of wrap(ws, hi)) {
			out.lines.push(row);
			out.from.push(i);
		}
	});
	fits.set(key, out);
	return out;
}

/** Width in pixels of the first line of fitted text. */
export const nameWidth = (f: Fitted, font: string, weight = 700, face: Face = {}) => (f.lines[0].reduce((s, w) => s + width(w.text, font, weight, face), 0) / 100) * f.size;

export interface KineticProps {
	fitted: Fitted;
	font: string;
	weight: number;
	t: number;
	/** start time of each source line */
	at: number[];
	out?: number;
	by: 'letter' | 'word';
	color: string;
	em: string;
	align?: 'left' | 'center';
	/** how the letters or words arrive; the default rises from a mask */
	enter?: Entrance;
	/** how unit i of n looks when it is p of the way in and `gone` of the way out, in place of rising from a mask */
	each?: (p: number, i: number, n: number, gone: number) => CSSProperties;
	style?: CSSProperties;
	/** letter spacing and width, as the text was fitted with */
	face?: Face;
	/** emphasised words set in this face, in italic (a serif keyword) */
	emFont?: string;
	/** a soft glow of light around the letters, 0 to 1 */
	glow?: number;
}

/** Type that rises out of a mask, letter by letter or word by word (craft T-6), and can leave the same way. */
export function Kinetic({ fitted, font, weight, t, at, out, by: asked, color, em, align = 'left', enter = 'rise', each, style, face = {}, emFont, glow = 0 }: KineticProps) {
	const { size, lines, from, leading } = fitted;
	const by = enter === 'type' ? 'letter' : asked; // typing is by the letter
	const count = lines.reduce((s, l) => s + l.reduce((n, w) => n + (by === 'letter' ? w.text.length : 1), 0), 0);
	const step = Math.min(by === 'letter' ? 0.02 : 0.05, 0.5 / Math.max(1, count)); // the whole group arrives within 0.5 s
	const pace = enter === 'rise' ? undefined : ENTRANCES[enter];
	const instant = INSTANT.has(enter);
	const gone = out === undefined ? 0 : instant ? (t >= out + 0.12 ? 1 : 0) : prog(t, out, pace ? 0.18 : 0.28, pace ? ease.linear : ease.exit);
	const started: Record<number, number> = {};
	const gap = (width(' ', font, weight, face) / 100) * size;
	// The typed text's cursor stands after the last letter typed so far, and blinks once the line is typed.
	let typed = 0;
	if (enter === 'type') {
		const k: Record<number, number> = {};
		lines.forEach((l, li) => { for (const w of l) for (let i = 0; i < [...w.text].length; i++) { const n = k[from[li]] ?? 0; k[from[li]] = n + 1; if (t >= at[from[li]] + ENTRANCES.type.when(n, count)) typed++; } });
	}
	let unitNo = 0;
	const caret = (k: number) => enter === 'type' && k === typed - 1 && (typed < count || Math.floor((t - at[0]) * 1.8) % 2 === 0);
	if (t < Math.min(...at) || gone >= 1) return null;
	return (
		<div data-text={lines.map(spoken).join(' ')} data-size={size} style={{ fontFamily: `"${font}"`, fontWeight: weight, fontSize: size, lineHeight: leading, letterSpacing: `${face.track ?? TRACK}em`, fontStretch: face.stretch === 'expanded' ? '125%' : undefined, color, whiteSpace: 'pre', textShadow: glow ? `0 0 0.08em color-mix(in srgb, currentColor ${Math.round(60 * glow)}%, transparent), 0 0 0.5em color-mix(in srgb, currentColor ${Math.round(45 * glow)}%, transparent)` : undefined, ...style }}>
			{lines.map((line, li) => {
				const src = from[li];
				return (
					<div key={li} style={{ display: 'flex', justifyContent: align === 'center' ? 'center' : 'flex-start', gap: `${gap}px` }}>
						{line.map((w, wi) => {
							const unit = (k: number): CSSProperties => {
								// A title that came into focus leaves the same way: a quick blur, with no travel.
								if (pace) return { display: 'inline-block', ...pace.style(clamp((t - at[src] - pace.when(k, count)) / pace.dur)), ...(gone > 0 && (instant ? { opacity: 0 } : { opacity: 1 - gone, filter: `blur(${gone * 8}px)` })) };
								const p = prog(t, at[src] + k * step, 0.6, ease.expo);
								if (each) return { display: 'inline-block', ...each(p, k, count, gone) };
								return { transform: `translateY(${((1 - p) * 110 - gone * 110).toFixed(3)}%) rotate(${((1 - p) * 5).toFixed(3)}deg)`, transformOrigin: '0 100%', display: 'inline-block' };
							};
							const first = started[src] ?? 0;
							started[src] = first + (by === 'letter' ? w.text.length : 1);
							return (
								// The mask has room for descenders and for the slant of the first letter.
								<span key={wi} style={{ display: 'inline-block', overflow: each || pace ? undefined : 'hidden', padding: `0.08em 0.06em 0.2em`, marginTop: '-0.08em', marginRight: '-0.06em', marginBottom: '-0.2em', marginLeft: w.glue ? `calc(-0.06em - ${gap}px)` : '-0.06em', color: w.em ? em : undefined, ...(w.em && emFont && { fontFamily: `"${emFont}"`, fontStyle: 'italic', fontWeight: 400, letterSpacing: '-0.01em' }) }}>
									{by === 'word' ? <span data-m="" style={unit(first)}>{w.text}</span> : [...w.text].map((ch, i, all) => {
										const prev = all[i - 1];
										const kern = prev ? (width(prev + ch, font, weight, face) - width(prev, font, weight, face) - width(ch, font, weight, face)) / 100 : 0;
										const k = unitNo++;
										return <span key={i} data-m="" style={{ ...unit(first + i), marginLeft: `${kern}em`, ...(enter === 'type' && { position: 'relative' }) }}>{ch}{caret(k) && <span data-scenery="" style={{ position: 'absolute', left: '100%', top: '0.14em', width: '0.56em', height: '0.86em', marginLeft: '0.06em', background: 'currentColor' }} />}</span>;
									})}
								</span>
							);
						})}
					</div>
				);
			})}
		</div>
	);
}

/** A look's type, as a shot sets it (looks.ts): face, weight, case, entrance, how emphasis is shown. */
export interface Typeset { font: string; weight: number; face: Face; leading: number; enter: Entrance; by: 'letter' | 'word'; emFont?: string; glow: number; align: 'left' | 'center'; scale: number; cased: (r: Run[]) => Run[]; em: 'colour' | 'serif' | 'grey' }

/** Headlines that replace each other in the same place. */
export function Captions({ items, t, box, max, font, color, em, align, type }: {
	items: { at: number; runs: Run[] }[]; t: number; box: { x: number; y: number; w: number; h: number }; max: number; font: string; color: string; em: string; align: 'left' | 'center'; type?: Typeset;
}) {
	// Captions keep a working weight and never slam: they are read over the product.
	const face = type?.font ?? font;
	const weight = type ? Math.min(680, Math.max(400, type.weight)) : 680;
	const enter: Entrance = !type ? 'rise' : type.enter === 'slam' ? 'blur' : type.enter;
	return items.map((c, i) => {
		const next = items[i + 1]?.at;
		if (t < c.at || (next !== undefined && t > next + 0.1)) return null;
		const runs = type ? type.cased(c.runs) : c.runs;
		const f = fit([runs], box, max, face, weight, 1.06, 0, type?.face);
		return (
			<div key={i} style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
				<Kinetic fitted={f} font={face} weight={weight} t={t} at={[c.at]} out={next === undefined ? undefined : next - 0.2} by={type?.by ?? 'word'} enter={enter} face={type?.face} emFont={type?.emFont} color={color} em={em} align={align} />
			</div>
		);
	});
}

export const visible = (t: number, at: number, dur = 0.3) => clamp((t - at) / dur);
