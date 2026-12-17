// Colour as top films spend it (M5.5, measured in 32 craft films, docs/research/colour.md): a neutral world, colour in small
// accents, flat grounds, no gradients through several hues. Worked in OKLab, a perceptual space where chroma (how colourful)
// and lightness can be read and capped directly. The engine draws its grounds from here and the checks hold films to it.

export type Rgb = [number, number, number];
export interface Lab { L: number; a: number; b: number }

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gam = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

export const hexRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
export const rgbHex = ([r, g, b]: Rgb) => `#${[r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase()}`;

/** sRGB 0-255 to OKLab. */
export function oklab([r, g, b]: Rgb): Lab {
	const [R, G, B] = [r, g, b].map((v) => lin(v / 255));
	const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
	const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
	const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
	return { L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s };
}

/** OKLab to sRGB 0-255, clipped. */
export function fromLab({ L, a, b }: Lab): Rgb {
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
	return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
		.map((v) => gam(Math.min(1, Math.max(0, v))) * 255) as Rgb;
}

export const chroma = (lab: Lab) => Math.hypot(lab.a, lab.b);
export const hue = (lab: Lab) => (Math.atan2(lab.b, lab.a) * 180 / Math.PI + 360) % 360;
export const chromaOf = (hex: string) => chroma(oklab(hexRgb(hex)));

/** The same colour with its chroma capped: its hue kept as a faint tint. */
export function neutralise(hex: string, maxChroma: number): string {
	const lab = oklab(hexRgb(hex));
	const c = chroma(lab);
	if (c <= maxChroma) return hex.toUpperCase();
	const k = maxChroma / c;
	return rgbHex(fromLab({ L: lab.L, a: lab.a * k, b: lab.b * k }));
}

/**
 * The measured bar (32 craft films, 977 frames; docs/research/colour.md). Grounds are neutral, colour is an accent.
 * Chroma is OKLab chroma: under 0.03 reads as no colour, over 0.12 as vivid.
 */
export const COLOUR = {
	/** paper and ink may carry a hint of the brand's hue, no more: the bar's grounds sit under 0.05 in nine frames of ten */
	paperChroma: 0.012,
	inkChroma: 0.02,
	vivid: 0.12,
	/** a frame is flooded when vivid colour covers this much of it; the bar's most colourful frames (90th percentile) reach 6% */
	flood: 0.4,
	/** the share of a film's time, outside the end card, that may be flooded; the bar: 5% of frames have a coloured ground */
	floodTime: 0.2,
	/** a colour gradient: a smooth, coloured area whose hue travels further than this; the bar: 3% of frames, at most 21 degrees */
	sweep: 25,
} as const;

/** The three grounds a film is drawn on: paper and ink made neutral, the brand colour as it is (used flat, and rarely). */
export function grounds(colours: { primary: string; ink: string; paper: string }): { paper: string; ink: string; brand: string } {
	return { paper: neutralise(colours.paper, COLOUR.paperChroma), ink: neutralise(colours.ink, COLOUR.inkChroma), brand: colours.primary.toUpperCase() };
}

/** Problems with a brand's colours, as the bar sees them: each with what to use instead. */
export function paletteProblems(colours: { primary: string; accent: string; ink: string; paper: string }, owned = false): { colour: string; problem: string; fix: string; level: 'error' | 'warning' }[] {
	const out: { colour: string; problem: string; fix: string; level: 'error' | 'warning' }[] = [];
	const [ink, paper] = [chromaOf(colours.ink), chromaOf(colours.paper)];
	if (ink > 0.05) out.push({ colour: 'ink', level: 'error', problem: `${colours.ink} is a colour, not an ink (chroma ${ink.toFixed(2)}): dark grounds and text in top films are near-neutral`, fix: `use ${neutralise(colours.ink, COLOUR.inkChroma)}, the same hue as a faint tint` });
	if (paper > 0.03) out.push({ colour: 'paper', level: 'error', problem: `${colours.paper} is a colour, not a paper (chroma ${paper.toFixed(2)}): light grounds in top films are near-white`, fix: `use ${neutralise(colours.paper, COLOUR.paperChroma)}` });
	const [p, a] = [oklab(hexRgb(colours.primary)), oklab(hexRgb(colours.accent))];
	const gap = Math.abs(((hue(p) - hue(a) + 540) % 360) - 180);
	const violet = hue(p) >= 255 && hue(p) <= 305 && chroma(p) > 0.18;
	const neon = chroma(a) > 0.12 && ((hue(a) >= 90 && hue(a) <= 235) || hue(a) >= 330 || hue(a) <= 20);
	if (violet && neon) out.push({ colour: 'accent', level: 'error', problem: `${colours.primary} with ${colours.accent} is the electric-violet-and-neon pair of a thousand AI products, not a brand`, fix: `pick one colour that is the brand's own and use it alone; for the accent, a lighter or darker shade of it (such as ${tone(colours.primary, 0.82)})` });
	else if (chroma(p) > 0.13 && chroma(a) > 0.13 && gap > 60) out.push({ colour: 'accent', level: 'warning', problem: `${colours.primary} and ${colours.accent} are two loud colours of different hues: together they shout`, fix: `keep one as the accent for small details, or make the accent a shade of the primary (such as ${tone(colours.primary, 0.82)})` });
	return owned ? out.map((x) => ({ ...x, level: 'warning' as const, problem: `${x.problem} (owned brand colours: a warning only)` })) : out;
}

/** A colour at another lightness, its hue and chroma kept (gamut permitting): a shade of the same colour. */
export function tone(hex: string, L: number): string {
	const lab = oklab(hexRgb(hex));
	return rgbHex(fromLab({ L, a: lab.a, b: lab.b }));
}

/** The hue spread (degrees) of a set of hues, each weighted, on the circle. */
export function hueSpread(hues: number[], weights: number[]): number {
	let x = 0, y = 0, w = 0;
	hues.forEach((h, i) => { x += Math.cos((h * Math.PI) / 180) * weights[i]; y += Math.sin((h * Math.PI) / 180) * weights[i]; w += weights[i]; });
	const R = w ? Math.hypot(x, y) / w : 1;
	return (Math.sqrt(Math.max(0, -2 * Math.log(Math.max(R, 1e-6)))) * 180) / Math.PI;
}

/** CSS gradients in a piece of code whose stops differ in hue: the gradient top films don't use. */
export function hueGradients(code: string): { gradient: string; spread: number; hues: number[] }[] {
	const out: { gradient: string; spread: number; hues: number[] }[] = [];
	for (const m of code.matchAll(/(?:repeating-)?(?:linear|radial|conic)-gradient\(/g)) {
		// The gradient's arguments, to its matching bracket: colour stops like rgba(...) have brackets of their own.
		let depth = 1, i = m.index + m[0].length;
		for (; i < code.length && depth; i++) depth += code[i] === '(' ? 1 : code[i] === ')' ? -1 : 0;
		const body = code.slice(m.index + m[0].length, i - 1);
		const stops = [...body.matchAll(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b|rgba?\([^)]*\)/g)].map((s) => cssRgb(s[0])).filter((c): c is Rgb => !!c);
		const labs = stops.map(oklab).filter((l) => chroma(l) > 0.04);
		if (labs.length < 2) continue;
		const spread = Math.max(...labs.flatMap((x) => labs.map((y) => Math.abs(((hue(x) - hue(y) + 540) % 360) - 180))));
		if (spread > COLOUR.sweep) out.push({ gradient: code.slice(m.index, i).slice(0, 120), spread: Math.round(spread), hues: labs.map(hue) });
	}
	return out;
}
function cssRgb(s: string): Rgb | null {
	if (s.startsWith('#')) return s.length === 4 ? (hexRgb(`#${[...s.slice(1)].map((c) => c + c).join('')}`)) : hexRgb(s);
	const n = s.match(/[\d.]+/g)?.map(Number);
	return n && n.length >= 3 ? [n[0], n[1], n[2]] : null;
}
