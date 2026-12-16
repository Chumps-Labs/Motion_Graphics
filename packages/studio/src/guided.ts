// The guided plan (M5.5, T3): a model is led through the film in stages, each with only the craft it needs for that decision,
// instead of facing the whole guide at once. A weak model is good at intent and at acting on guidance, so it decides what only
// it can (the feeling, the story, the words, which screen shows what) and the harness carries out the rest.
//   1. treatment: the film's intent, with the codex's treatment, structure, hook, peak and ending entries
//   2. structure: the shot list, with the pace, product, 3D, transition and colour entries and the shot types
//   3. the film: video.json to the treatment and structure, checked, problems sent back; then the director
//   4. a look: the model sees its storyboard strip and proposes changes, which the harness applies and checks
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Brand, parseWith, Screens, Shot, Video, type ScreenMap } from '@mgs/spec';
import { captureScreens } from './capture.ts';
import { craftGuide } from './craft.ts';
import { direct } from './direct.ts';
import { guide } from './guide.ts';
import { storyboard } from './make.ts';
import { ask, chat, jsonIn, modelAt, problemsWith, repair, type PlanOpts } from './plan.ts';
import { propsOf } from './project.ts';
import { propFrom, templates } from './props.ts';

export interface GuidedStage { name: string; seconds: number; output: unknown; notes: string[] }
export interface GuidedResult { stages: GuidedStage[]; written: string | null; model: string }

const SHOT_TYPES = (): string => Shot.options.map((o) => `- ${(o.shape.type as unknown as { value: string }).value}: ${o.description ?? ''}`).join('\n');

export async function guidedPlan(dir: string, o: PlanOpts & { look?: boolean; onStage?: (name: string, line: string) => void } = {}): Promise<GuidedResult> {
	const m = await modelAt(o);
	const say = o.onStage ?? (() => {});
	const brief = readFileSync(join(dir, 'brief.md'), 'utf8');
	const brand = parseWith(Brand, JSON.parse(readFileSync(join(dir, 'brand.json'), 'utf8')));
	const wanted = existsSync(join(dir, 'screens.json')) ? parseWith(Screens, JSON.parse(readFileSync(join(dir, 'screens.json'), 'utf8'))) : {};
	const { screens } = await captureScreens(dir, wanted);
	const context = ask(brief, brand, screens);
	const props = templates().map((t) => `- ${t.name}: ${t.about}`).join('\n');
	const stages: GuidedStage[] = [];
	// Every stage is written down as it finishes, so a failure later loses nothing.
	const keepLog = () => { if (!o.dryRun) writeFileSync(join(dir, 'guided.json'), `${JSON.stringify({ model: m.model, stages }, null, 1)}\n`); };
	const call = async (name: string, system: string, user: string | unknown[], schema?: unknown) => {
		const t0 = performance.now();
		say(name, 'asking the model');
		const messages = [{ role: 'system', content: system }, { role: 'user', content: user }];
		let text: string;
		try { text = await chat(m.url, m.key, m.model, messages, false, schema); } catch { text = await chat(m.url, m.key, m.model, messages, false); }
		const output = jsonIn(text);
		stages.push({ name, seconds: Math.round((performance.now() - t0) / 1000), output, notes: [] });
		keepLog();
		return output as Record<string, unknown>;
	};

	// 1. The treatment.
	const treatment = await call('treatment',
		['You are the director of a short launch film. Before any shot, you write its intent: what it should make people feel, what they must remember, the one thing (an object, a number, a shape, a screen) that travels through the film and comes back changed, the hero moment, and the shape (arc) of the film.',
			'Known arcs: problem-solution-next-step; one flow demo; feature montage; before-after; teaser (withhold, then reveal); prompt-then-result; manifesto; list.',
			'Answer with JSON only: {"feeling","remember","travels","hero","arc","opening","ending","pace"}, each a sentence or two.', '', '# What top editors do', '', craftGuide(['treatment', 'structure', 'hook', 'peak', 'ending'])].join('\n'),
		context, { type: 'object', properties: Object.fromEntries(['feeling', 'remember', 'travels', 'hero', 'arc', 'opening', 'ending', 'pace'].map((k) => [k, { type: 'string' }])), required: ['feeling', 'remember', 'travels', 'hero', 'arc', 'opening', 'ending', 'pace'] });

	// 2. The structure.
	const structure = await call('structure',
		['You are the director. Turn the treatment into a shot list: for each shot its type, its role in the story, its length in beats (at 120 beats a minute, 2 beats = 1 second; vary the lengths), its ground (paper, ink or brand), and what the viewer sees.',
			'Show the real product (the screens) early and often. Use 3D (device, prop, the 3D end card) for one or two hero moments only. At most two shots of the same type in a row. Keep grounds neutral (paper, ink); the brand colour as a ground once, for the end card.',
			'Answer with JSON only: {"mood": "bright|calm|driving", "shots": [{"id", "type", "role", "beats", "backdrop", "sees"}]}, 6 to 9 shots, 40 to 64 beats in all.', '', '# The shot types', '', SHOT_TYPES(), '', '# Prop templates a prop shot can use (by name)', '', props, '', '# What top editors do', '', craftGuide(['structure', 'pace', 'product', '3d', 'transition', 'colour'])].join('\n'),
		[context, '', '## Your treatment', '', JSON.stringify(treatment, null, 1)].join('\n'));
	const plannedProps = ((structure.shots as { type?: string; sees?: string; id?: string }[]) ?? []).filter((s) => s.type === 'prop');
	const names = templates().map((t) => t.name);
	for (const s of plannedProps) {
		const pick = names.find((n) => JSON.stringify(s).toLowerCase().includes(n)) ?? 'gift';
		try { propFrom(dir, pick, pick); stages.at(-1)!.notes.push(`prop "${pick}" made from its template for shot ${s.id}`); } catch { /* there already */ }
	}

	// 3. The film: video.json, checked, problems sent back.
	const propNames = () => Object.keys(propsOf(dir));
	const filmSystem = ['You write video.json for mgs: the JSON of one video and nothing else. Follow the treatment and the shot list exactly; write the words: short lines (1-5 words), one idea per shot, facts from the brief only. Prop shots name a prop by its name: ' + (propNames().join(', ') || 'none') + '.',
		'Use only the built-in shot types (statement, ui, ui-layers, metric, code, device, prop, end-card); never custom or clip. Use screen and region names exactly as listed.', '', guide('spec'), '', '# What top editors do', '', craftGuide(['text', 'entrance', 'camera', 'hold', 'colour'])].join('\n');
	const filmUser = [context, '', '## Your treatment', '', JSON.stringify(treatment, null, 1), '', '## Your shot list', '', JSON.stringify(structure, null, 1)].join('\n');
	let messages: { role: string; content: unknown }[] = [{ role: 'system', content: filmSystem }, { role: 'user', content: filmUser }];
	let video: Video | null = null;
	for (let round = 1; round <= (o.rounds ?? 3); round++) {
		const t0 = performance.now();
		say('film', `round ${round}`);
		let answer: string;
		try { answer = await chat(m.url, m.key, m.model, messages, true); } catch { answer = await chat(m.url, m.key, m.model, messages, false); }
		let found: { video: Video | null; problems: string[] };
		let fixed: string[] = [];
		try { const raw = jsonIn(answer); fixed = repair(raw); found = problemsWith(raw, brand, screens, propNames(), brief); } catch (e) { found = { video: null, problems: [`the answer was not one JSON object: ${(e as Error).message}`] }; }
		stages.push({ name: `film, round ${round}`, seconds: Math.round((performance.now() - t0) / 1000), output: found.problems, notes: fixed });
		keepLog();
		if (found.video && !found.problems.length) { video = found.video; break; }
		if (found.video) video = found.video;
		messages = [...messages, { role: 'assistant', content: answer }, { role: 'user', content: `The video has these problems:\n${found.problems.map((p) => `- ${p}`).join('\n')}\n\nAnswer with the whole corrected video.json, and nothing else.` }];
	}
	if (!video) return { stages, written: null, model: m.model };

	// The director edits the timing and the grounds as top editors would.
	const src = { brand, screens, props: propsOf(dir) };
	const directed = direct(video, src);
	video = directed.video;
	stages.push({ name: 'director', seconds: 0, output: [...directed.changes, ...directed.grounds], notes: [] });
	keepLog();
	const file = join(dir, 'video.json');
	if (!o.dryRun) writeFileSync(file, `${JSON.stringify(video, null, 2)}\n`);

	// 4. A look: the model sees its storyboard strip and proposes changes.
	if (o.look !== false && m.vision && !o.dryRun) {
		say('look', 'drawing the storyboard');
		const board = await storyboard(dir, { strip: 4 });
		const sheet = readFileSync(board.sheet).toString('base64');
		const t0 = performance.now();
		say('look', 'the model is looking');
		const lookSchema = { type: 'object', properties: { changes: { type: 'array', maxItems: 5, items: { type: 'object', properties: { shot: { type: 'string' }, field: { type: 'string', enum: ['lines', 'caption', 'label', 'cta', 'tagline', 'beats', 'backdrop', 'move'] }, value: {}, why: { type: 'string' } }, required: ['shot', 'field', 'value', 'why'] } } }, required: ['changes'] };
		let look: { changes?: { shot: string; field: string; value: unknown; why: string }[] } = { changes: [] };
		try { look = jsonIn(await chat(m.url, m.key, m.model, [
			{ role: 'system', content: ['You are the director looking at your film: one row per shot, from its entrance to its exit, left to right. Find what top editors would change: words too long or weak, a shot that sits still, a shot too long or too short, the same ground twice where a change would mark a new section, a hero moment that is not strong enough.', 'Answer with JSON only: {"changes": [{"shot": "<id>", "field": "lines|caption|label|cta|tagline|beats|backdrop|move", "value": <new value>, "why": "<reason>"}]}, at most 5 changes. lines is a list of strings; beats a number; backdrop paper, ink or brand.', '', craftGuide(['hold', 'text', 'pace', 'product'])].join('\n') },
			{ role: 'user', content: [{ type: 'text', text: `The film, shot by shot: ${video.shots.map((s, i) => `row ${i + 1} = ${s.id} (${s.type}, ${s.beats} beats)`).join('; ')}.\n\nThe current video.json:\n${JSON.stringify(video)}` }, { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${sheet}` } }] },
		], false, lookSchema)) as typeof look; } catch (e) { stages.push({ name: 'look', seconds: Math.round((performance.now() - t0) / 1000), output: null, notes: [`the model's look gave nothing usable: ${(e as Error).message}`] }); keepLog(); return { stages, written: file, model: m.model }; }
		const allowed = new Set(['lines', 'caption', 'label', 'cta', 'tagline', 'beats', 'backdrop', 'move']);
		const next = structuredClone(video) as unknown as { shots: Record<string, unknown>[] };
		const applied: string[] = [];
		for (const c of look.changes ?? []) {
			const s = next.shots.find((x) => x.id === c.shot);
			if (!s || !allowed.has(c.field) || (c.field !== 'backdrop' && c.field !== 'beats' && !(c.field in s))) continue;
			s[c.field] = c.value;
			applied.push(`${c.shot}.${c.field}: ${JSON.stringify(c.value)} (${c.why})`);
		}
		const checked = problemsWith(next, brand, screens, propNames(), brief);
		const kept = checked.video && !checked.problems.length;
		if (kept) { video = direct(checked.video!, src).video; writeFileSync(file, `${JSON.stringify(video, null, 2)}\n`); }
		stages.push({ name: 'look', seconds: Math.round((performance.now() - t0) / 1000), output: look, notes: kept ? applied : [`changes not kept: ${checked.problems.join('; ') || 'none valid'}`] });
		keepLog();
	}
	return { stages, written: o.dryRun ? null : file, model: m.model };
}

export type { ScreenMap };
