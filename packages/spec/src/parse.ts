// Parsing with errors an agent can act on: where, what's wrong, and how to fix it.
import type { z } from 'zod';
import { Video, type Shot } from './schema.ts';
import { deviceFor, regionsOf, type Screen, type ScreenMap } from './timeline.ts';

export interface Problem {
	path: string;
	problem: string;
	fix?: string;
}

export class SpecError extends Error {
	problems: Problem[];
	constructor(problems: Problem[]) {
		super(problems.map((p) => `${p.path || 'spec'}: ${p.problem}${p.fix ? ` (${p.fix})` : ''}`).join('\n'));
		this.name = 'SpecError';
		this.problems = problems;
	}
}

const pathOf = (path: PropertyKey[]) => path.map((p) => (typeof p === 'number' ? `[${p}]` : `.${String(p)}`)).join('').replace(/^\./, '');

export function parseWith<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
	const r = schema.safeParse(input);
	if (r.success) return r.data;
	throw new SpecError(r.error.issues.map((i) => {
		const fix = i.code === 'unrecognized_keys' ? `remove ${i.keys.map((k) => `"${k}"`).join(', ')}`
			: i.code === 'invalid_union' && 'options' in i && Array.isArray(i.options) ? `use one of: ${i.options.join(', ')}`
			: i.code === 'invalid_value' ? `use one of: ${i.values.map(String).join(', ')}` : undefined;
		return { path: pathOf(i.path), problem: i.message, fix };
	}));
}

/** Levenshtein distance, for "did you mean". */
function distance(a: string, b: string): number {
	let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; i++) {
		const row = [i];
		for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
		prev = row;
	}
	return prev[b.length];
}

const suggest = (got: string, known: string[]) => {
	const near = known.map((k) => [distance(got, k), k] as const).sort((a, b) => a[0] - b[0])[0];
	return near && near[0] <= Math.max(2, got.length / 3) ? `did you mean "${near[1]}"?` : `use one of: ${known.join(', ') || 'none defined'}`;
};

/** Checks names that the schema can't: screens, regions and shot ids. */
export function checkReferences(video: Video, screens: ScreenMap, props?: string[]): Problem[] {
	const out: Problem[] = [];
	const seen = new Set<string>();
	const screenAt = (path: string, n: string) => {
		if (screens[n]) return screens[n];
		out.push({ path, problem: `no screen called "${n}"`, fix: suggest(n, Object.keys(screens)) });
		return undefined;
	};
	const regionAt = (path: string, screen: Screen, target: string) => {
		const known = [...new Set(screen.regions.flatMap((r) => [r.name, ...(r.group ? [r.group] : [])]))];
		if (!regionsOf(screen, target).length) out.push({ path, problem: `screen "${screen.name}" has no region "${target}"`, fix: suggest(target, known) });
	};
	video.shots.forEach((shot: Shot, i) => {
		const at = `shots[${i}]`;
		if (seen.has(shot.id)) out.push({ path: `${at}.id`, problem: `"${shot.id}" is used twice`, fix: 'give every shot its own id' });
		seen.add(shot.id);
		if (shot.type === 'ui-layers') screenAt(`${at}.screen`, shot.screen);
		if (shot.type === 'end-card' && shot.gather) screenAt(`${at}.gather`, shot.gather);
		if (shot.type === 'metric') {
			// A number that would show rounded says something the brief didn't: 3.5 hours with no decimals reads "4".
			const places = (n: number) => (String(n).split('.')[1] ?? '').length;
			for (const key of ['value', 'from'] as const) if (places(shot[key]) > shot.decimals) out.push({ path: `${at}.${key}`, problem: `${shot[key]} shows as ${shot[key].toFixed(shot.decimals)} with ${shot.decimals} decimals`, fix: `set decimals to ${places(shot[key])}` });
		}
		if (shot.type === 'end-card' && shot.gather && shot.look === '3d') out.push({ path: `${at}.look`, problem: 'a 3D end card can\'t gather a screen into the logo', fix: 'drop `gather`, or use look "2d"' });
		if (shot.type === 'prop' && props && !props.includes(shot.prop)) out.push({ path: `${at}.prop`, problem: `no prop called "${shot.prop}"`, fix: props.length ? suggest(shot.prop, props) : 'make one: mgs prop <project> <name> --from <template>' });
		if (shot.type === 'device') {
			const s = screenAt(`${at}.screen`, shot.screen);
			if (s && shot.move === 'open' && deviceFor(shot.device, s) === 'phone') out.push({ path: `${at}.move`, problem: 'a phone doesn\'t open', fix: 'use move "rise" or "orbit", or device "laptop"' });
		}
		if (shot.type === 'statement' && shot.cards) {
			const s = screenAt(`${at}.cards.screen`, shot.cards.screen);
			if (s) regionAt(`${at}.cards.group`, s, shot.cards.group);
		}
		if (shot.type !== 'ui') return;
		let screen = screenAt(`${at}.screen`, shot.screen);
		shot.actions.forEach((a, j) => {
			const key = 'click' in a ? 'click' : 'zoom';
			for (const region of 'click' in a ? [a.click] : [a.zoom].flat()) if (screen && region !== 'out') regionAt(`${at}.actions[${j}].${key}`, screen, region);
			if ('click' in a && a.to) screen = screenAt(`${at}.actions[${j}].to`, a.to);
		});
	});
	return out;
}

export function parseVideo(input: unknown, screens?: ScreenMap): Video {
	const video = parseWith(Video, input);
	const problems = screens ? checkReferences(video, screens) : [];
	if (problems.length) throw new SpecError(problems);
	return video;
}
