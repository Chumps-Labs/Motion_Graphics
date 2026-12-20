// The Thing: whatever you made. An app window with two eyes on its top edge and six chart bars for a grin. It has this one shape in every style, so a cut
// from one to the next is a change of material and nothing else. All lengths are in widths of its window, from the window's middle.
import { clamp, ease } from 'mgs';

export const TALL = 0.6, CORNER = 0.07;
export const EYE = { dx: 0.137, y: -0.285, r: 0.15, pupil: 0.078, reach: 0.066 };
export const FOOT = 0.24, THICK = 0.1; // the line the bars stand on, and how wide each is
export const HIGH = [0.144, 0.223, 0.18, 0.31, 0.26, 0.36];
export const barX = (i: number) => -0.5 + (i + 0.5) / 6;
export const FIN = [[0.5, 0], [0.65, 0.37], [0.5, 0.28]] as const; // the right one; the left is its mirror

/** The tune: its bars, left to right. Backwards it is the answer, which comes home. */
export const NOTE = [0, 4, 2, 9, 7, 12], WHEN = [0, 0.25, 0.5, 0.75, 1, 1.5];

export type Look = [x: number, y: number];
export interface ThingProps {
	/** seconds; give it held(now) where a hand draws or moves it */
	t: number; x: number; y: number; w: number;
	look?: Look; lids?: number;
	/** how much of its full height each bar has, 0 to 1 and a little over */
	bars?: number[];
	eyes?: number; fins?: number; turn?: number;
}
export const SHUT = [0.2, 0.2, 0.2, 0.2, 0.2, 0.2], FULL = [1, 1, 1, 1, 1, 1];

/** Its bars as it sings: shut before, each one springing up on its note, `stay` high after. `pace` 2 sings twice as fast. */
export const singing = (t: number, at: number, o: { from?: number; stay?: number; pace?: number } = {}): number[] => WHEN.map((d, i) => {
	const { from = 0.2, stay = 1, pace = 1 } = o;
	const s = (t - at - d / pace) * pace;
	if (s < 0) return from;
	const up = 1 - Math.exp(-s * 16) * Math.cos(s * 24);
	return from + (stay - from) * up + 0.16 * Math.exp(-s * 7) * (s < 0.02 ? 0 : 1);
});
/** How hard the whole of it bounces on the notes, 0 to 1: 1 as each lands. */
export const beatOf = (t: number, at: number, pace = 1) => WHEN.reduce((m, d) => { const s = t - at - d / pace; return s < 0 ? m : Math.max(m, Math.exp(-s * 9)); }, 0);
/** A blink at `at`: 0 open, 1 shut. */
export const blink = (t: number, ...ats: number[]) => ats.reduce((m, at) => Math.max(m, 1 - clamp(Math.abs(t - at - 0.07) / 0.075)), 0);
/** Where the eyes look, from stop to stop, quick as eyes are. */
export const looks = (t: number, stops: [at: number, x: number, y: number][]): Look => {
	const i = Math.max(0, stops.findLastIndex((s) => t >= s[0]));
	const [a, b] = [stops[Math.max(0, i - 1)], stops[i]];
	const p = i ? ease.expo(clamp((t - b[0]) / 0.22)) : 1;
	return [a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p];
};
