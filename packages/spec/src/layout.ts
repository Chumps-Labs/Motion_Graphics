// Geometry that both the renderer and the checker need: canvas sizes, safe areas, where a window sits in each format,
// and how the camera frames a region. All numbers are output pixels. `u` is 1 px on a 1080-wide short side.
import type { Format } from './schema.ts';

export interface Rect { x: number; y: number; w: number; h: number }
/** The world point at the centre of the view, and the zoom. {w/2, h/2, 1} shows the stage as laid out. */
export interface Camera { cx: number; cy: number; z: number }

export interface Frame {
	format: Format;
	w: number;
	h: number;
	u: number;
	/** Text must stay inside this. 9:16 leaves room for app buttons (craft L-4). */
	safe: Rect;
	/** Where headlines above a window go, and their largest size. */
	caption: Rect & { size: number };
	/** Centre and size of the area a zoomed region should fill. */
	focus: Rect;
	/** Smallest legible text (rubric G1, G2). */
	minText: number;
	portrait: boolean;
}

const SIZES: Record<Format, [number, number]> = { '16:9': [1920, 1080], '9:16': [1080, 1920], '1:1': [1080, 1080], '4:5': [1080, 1350] };

export function frameFor(format: Format): Frame {
	const [w, h] = SIZES[format];
	const base = { format, w, h, u: Math.min(w, h) / 1080, portrait: h > w * 1.5 };
	switch (format) {
		case '16:9': return { ...base, safe: { x: 96, y: 54, w: 1728, h: 972 }, caption: { x: 160, y: 66, w: 1600, h: 126, size: 88 }, focus: { x: 180, y: 250, w: 1560, h: 730 }, minText: 32 };
		case '9:16': return { ...base, safe: { x: 60, y: 270, w: 900, h: 978 }, caption: { x: 84, y: 290, w: 840, h: 250, size: 112 }, focus: { x: 70, y: 600, w: 900, h: 640 }, minText: 48 };
		case '1:1': return { ...base, safe: { x: 54, y: 54, w: 972, h: 972 }, caption: { x: 72, y: 62, w: 936, h: 176, size: 84 }, focus: { x: 60, y: 280, w: 960, h: 730 }, minText: 36 };
		case '4:5': return { ...base, safe: { x: 54, y: 68, w: 972, h: 1214 }, caption: { x: 72, y: 84, w: 936, h: 206, size: 92 }, focus: { x: 60, y: 350, w: 960, h: 860 }, minText: 40 };
	}
}

/** The resting place of a window showing a `sw` x `sh` screen. It may run off the bottom, and off the right when tall. */
export function windowRect(f: Frame, sw: number, sh: number, captioned: boolean): Rect {
	const width = f.format === '16:9' ? (captioned ? 1440 : 1500) : f.format === '9:16' ? f.w * 1.42 : f.w * 1.12;
	const w = f.format === '16:9' && !captioned ? Math.min(width, ((f.h * 0.84) / sh) * sw) : width;
	const h = (w / sw) * sh;
	const x = f.format === '16:9' ? (f.w - w) / 2 : 64 * f.u;
	const y = captioned ? f.caption.y + f.caption.h + (f.portrait ? 60 : 48) * f.u : Math.max(f.safe.y, (f.h - h) / 2);
	return { x, y, w, h };
}

/** Where a phone showing a `sw` x `sh` screen stands: as tall as the frame allows under the caption, in the middle. */
export function phoneRect(f: Frame, sw: number, sh: number, captioned: boolean): Rect {
	const top = captioned ? f.caption.y + f.caption.h + 44 * f.u : f.portrait ? f.safe.y + 20 : 70 * f.u;
	const bottom = f.portrait ? 1640 : f.h - 60 * f.u;
	let h = bottom - top;
	let w = (h / sh) * sw;
	if (w > f.w * 0.82) { w = f.w * 0.82; h = (w / sw) * sh; }
	return { x: (f.w - w) / 2, y: top, w, h };
}

export const HOME = (f: Frame): Camera => ({ cx: f.w / 2, cy: f.h / 2, z: 1 });

/** Screen rect (CSS px of the captured page) to stage rect. */
export const toStage = (win: Rect, sw: number, r: Rect): Rect => {
	const s = win.w / sw;
	return { x: win.x + r.x * s, y: win.y + r.y * s, w: r.w * s, h: r.h * s };
};

export const union = (rs: Rect[]): Rect => {
	const [x, y] = [Math.min(...rs.map((r) => r.x)), Math.min(...rs.map((r) => r.y))];
	return { x, y, w: Math.max(...rs.map((r) => r.x + r.w)) - x, h: Math.max(...rs.map((r) => r.y + r.h)) - y };
};

/** Where a stage rect appears on the canvas through a camera. */
export const through = (f: Frame, c: Camera, r: Rect): Rect => ({
	x: (r.x - c.cx) * c.z + f.w / 2, y: (r.y - c.cy) * c.z + f.h / 2, w: r.w * c.z, h: r.h * c.z,
});

/** Fit a stage rect into the focus area. `maxZoom` also respects the captured resolution, so nothing gets blurry. */
export function frameRegion(f: Frame, r: Rect, maxZoom: number): Camera {
	const z = Math.min(maxZoom, 2.8, f.focus.w / r.w, f.focus.h / r.h);
	const [qx, qy] = [f.focus.x + f.focus.w / 2, f.focus.y + f.focus.h / 2];
	return { cx: r.x + r.w / 2 - (qx - f.w / 2) / z, cy: r.y + r.h / 2 - (qy - f.h / 2) / z, z };
}

/** Between two cameras. Zoom changes exponentially, and the centre follows so that one point stays put. */
export function mixCamera(a: Camera, b: Camera, p: number): Camera {
	const z = a.z * (b.z / a.z) ** p;
	const g = Math.abs(b.z / a.z - 1) < 1e-3 ? p : (1 - a.z / z) / (1 - a.z / b.z);
	return { cx: a.cx + (b.cx - a.cx) * g, cy: a.cy + (b.cy - a.cy) * g, z };
}

/** Camera move length (craft T-7), counting distance travelled as well as zoom. */
export function moveSeconds(f: Frame, a: Camera, b: Camera): number {
	const travel = Math.hypot(b.cx - a.cx, b.cy - a.cy) / f.h;
	return Math.min(1.25, Math.max(0.7, 0.6 + 0.55 * Math.abs(Math.log(b.z / a.z)) + 0.25 * travel));
}
