// The guided plan (M5.5, T3): a model is led through the film in stages, each with only the craft it needs for that decision,
// instead of facing the whole guide at once. A weak model is good at intent and at acting on guidance, so it decides what only
// it can (the look, the feeling, the story, the words, which screen shows what) and the harness carries out the rest.
//   0. the look: one of the style library's looks, or a mix, chosen for this brief from all of them in a shuffled order
//   1. treatment: the film's intent, with the codex's treatment, structure, hook, peak and ending entries for that look
//   2. structure: the shot list, with the pace, product, 3D, transition and colour entries and the shot types
//   3. the film: video.json to the treatment and structure, checked, problems sent back; then the director
//   4. a look: the model sees its storyboard strip and proposes changes, which the harness applies and checks
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Brand, LOOKS, MEDIA, parseWith, resolveLook, Screens, Shot, SpecError, Video, type LookId, type Mix, type ScreenMap } from '@mgs/spec';
import { captureScreens } from './capture.ts';
import { craftGuide } from './craft.ts';
import { builtInLooks, cleanMix, lookMenu, noteLook } from './looks.ts';
import { direct } from './direct.ts';
import { guide } from './guide.ts';
import { storyboard } from './make.ts';
import { ask, chat, jsonIn, modelAt, problemsWith, repair, type PlanOpts, withDesign } from './plan.ts';
import { propsOf } from './project.ts';
import { propFrom, templates } from './props.ts';

export interface GuidedStage { name: string; seconds: number; output: unknown; notes: string[] }
export interface GuidedResult { stages: GuidedStage[]; written: string | null; model: string }

const SHOT_TYPES = (): string => Shot.options.map((o) => `- ${(o.shape.type as unknown as { value: string }).value}: ${o.description ?? ''}`).join('\n');

/** How many shots a film of this length has at each pace (the cuts a minute of its films, for 20 to 32 seconds). */
const SHOTS: Record<string, [number, number]> = { 'one-take': [2, 4], calm: [4, 7], steady: [6, 10], brisk: [9, 14], burst: [14, 24] };

export async function guidedPlan(dir: string, o: PlanOpts & { look?: boolean; style?: LookId; onStage?: (name: string, line: string) => void } = {}): Promise<GuidedResult> {
	// A look that is drawn, printed or built would come out as a flat imitation of itself: say so instead.
	if (o.style && !builtInLooks().includes(o.style)) throw new SpecError([{ path: 'look', problem: `the ${LOOKS[o.style].name.toLowerCase()} look is ${MEDIA[LOOKS[o.style].medium].name.toLowerCase()}, which takes custom scenes; the guided plan uses only the built-in shots`, fix: `choose one of: ${builtInLooks().join(', ')}; or have the scenes written (mgs guide style)` }]);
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
		// A small model sometimes answers in prose: ask once more for the JSON alone before giving up.
		const notes: string[] = [];
		let output: unknown;
		try { output = jsonIn(text); } catch {
			notes.push('the first answer had no JSON; asked again');
			const again = [...messages, { role: 'assistant', content: text }, { role: 'user', content: 'Your answer had no JSON object. Answer again with the JSON object only, nothing before or after it.' }];
			try { text = await chat(m.url, m.key, m.model, again, false, schema); } catch { text = await chat(m.url, m.key, m.model, again, false); }
			output = jsonIn(text);
		}
		stages.push({ name, seconds: Math.round((performance.now() - t0) / 1000), output, notes });
		keepLog();
		return output as Record<string, unknown>;
	};

	// 0. The look: every look the built-in shots can draw, shuffled, with what was used lately. The model chooses for this brief. Looks drawn,
	// printed or built by hand need custom scenes, which this plan doesn't write.
	const ids = builtInLooks();
	let lookId: LookId;
	let mix: Mix | undefined;
	if (o.style) { lookId = o.style; stages.push({ name: 'style', seconds: 0, output: { look: lookId, why: 'chosen by the person' }, notes: [] }); keepLog(); }
	else {
		const chosen = await call('style',
			['You are the art director of a short launch film. First you choose what it looks like: one look from the library below, taken whole or mixed with other options, the one that fits THIS product and THIS brief best. Think about what the product is, who it is for, and what it should feel like; then pick. Every look is as good as any other; they suit different films.',
				'Answer with JSON only: {"look": "<look id>", "mix": {"world"?, "type"?, "pace"?, "cut"?, "camera"?, "texture"?} (only the dimensions you swap, or {}), "why": "<two sentences: why this look suits this brief>"}.', '', lookMenu(undefined, ids)].join('\n'),
			context, { type: 'object', properties: { look: { type: 'string', enum: ids }, mix: { type: 'object', properties: Object.fromEntries(['world', 'type', 'pace', 'cut', 'camera', 'texture'].map((k) => [k, { type: 'string' }])) }, why: { type: 'string' } }, required: ['look', 'mix', 'why'] });
		lookId = ids.includes(chosen.look as LookId) ? chosen.look as LookId : ids[Math.floor(Math.random() * ids.length)];
		mix = cleanMix(chosen.mix);
		if (mix?.medium && !MEDIA[mix.medium].builtIn) { delete mix.medium; if (!Object.keys(mix).length) mix = undefined; }
		if (lookId !== chosen.look) stages.at(-1)!.notes.push(`"${String(chosen.look)}" is no look; ${lookId} was taken`);
	}
	if (!o.dryRun) noteLook(lookId, mix, dir);
	const look = resolveLook({ look: lookId, mix });
	const def = LOOKS[lookId];
	const lookText = [`# Your look: ${def.name}${mix ? ` (mixed: ${Object.entries(mix).map(([k, v]) => `${k} ${v}`).join(', ')})` : ''}`, '',
		`${def.feel}. Made of: ${look.medium.name} (${look.medium.about}; believable when: ${look.medium.tells}; fake when: ${look.medium.breaks}). World: ${look.world.name} (${look.world.about}). Type: ${look.type.name} (${look.type.about}). Pace: ${look.pace.name} (${look.pace.about}). Cuts: ${look.cut.name} (${look.cut.about}). Camera: ${look.camera.name} (${look.camera.about}). Texture: ${look.texture.name} (${look.texture.about}).`,
		`Story shapes that suit it: ${def.arcs.join(', ')}.`].join('\n');

	// 1. The treatment.
	const treatment = await call('treatment',
		['You are the director of a short launch film. Before any shot, you write its intent: what it should make people feel, what they must remember, its through-line (what holds the shots together: a thing that travels, one sentence split across cards, a repeated word, a character, one continuous camera, a rhythm that builds; or simply the look), the hero moment, and the shape (arc) of the film.',
			'Known arcs: problem-solution-next-step; one flow demo; feature montage; before-after; teaser (withhold, then reveal); prompt-then-result; manifesto; list; story.',
			'Answer with JSON only: {"feeling","remember","through","hero","arc","opening","ending","pace"}, each a sentence or two.', '', lookText, '', '# What top editors do in this look', '', craftGuide(['treatment', 'structure', 'hook', 'peak', 'ending'], { look: lookId })].join('\n'),
		context, { type: 'object', properties: Object.fromEntries(['feeling', 'remember', 'through', 'hero', 'arc', 'opening', 'ending', 'pace'].map((k) => [k, { type: 'string' }])), required: ['feeling', 'remember', 'through', 'hero', 'arc', 'opening', 'ending', 'pace'] });

	// 2. The structure.
	const [few, many] = SHOTS[look.ids.pace] ?? [6, 9];
	const grounds = look.world.flood >= 0.5 ? `The brand colour may be the ground often in this world (up to ${Math.round(look.world.flood * 100)}% of the film): use it for the shots that carry the idea, paper or ink for the product.` : `Grounds in this world: mostly ${look.world.grounds.default}; the brand colour as a ground for at most ${Math.round(look.world.flood * 100)}% of the film (the end card is free).`;
	const structure = await call('structure',
		['You are the director. Turn the treatment into a shot list: for each shot its type, its role in the story, its length in beats (at 120 beats a minute, 2 beats = 1 second; vary the lengths), its ground (paper, ink or brand), and what the viewer sees.',
			`Pace: ${look.pace.name}: held shots of ${look.pace.flat[0]} to ${look.pace.flat[1]} s, so ${few} to ${many} shots in all. ${grounds} Use 3D (device, prop, the 3D end card) for a hero moment or two at most. At most two shots of the same type in a row.`,
			`Answer with JSON only: {"mood": "bright|calm|driving", "shots": [{"id", "type", "role", "beats", "backdrop", "sees"}]}, ${few} to ${many} shots, 40 to 64 beats in all.`, '', lookText, '', '# The shot types', '', SHOT_TYPES(), '', '# Prop templates a prop shot can use (by name)', '', props, '', '# What top editors do in this look', '', craftGuide(['structure', 'pace', 'product', '3d', 'transition', 'colour'], { look: lookId })].join('\n'),
		[context, '', '## Your treatment', '', JSON.stringify(treatment, null, 1)].join('\n'),
		{ type: 'object', properties: { mood: { type: 'string', enum: ['bright', 'calm', 'driving'] }, shots: { type: 'array', minItems: 2, maxItems: 30, items: { type: 'object', properties: { id: { type: 'string' }, type: { type: 'string', enum: Shot.options.map((o) => (o.shape.type as unknown as { value: string }).value).filter((t) => t !== 'custom' && t !== 'clip') }, role: { type: 'string' }, beats: { type: 'integer' }, backdrop: { type: 'string', enum: ['paper', 'ink', 'brand'] }, sees: { type: 'string' } }, required: ['id', 'type', 'role', 'beats', 'backdrop', 'sees'] } } }, required: ['mood', 'shots'] });
	const plannedProps = ((structure.shots as { type?: string; sees?: string; id?: string }[]) ?? []).filter((s) => s.type === 'prop');
	const names = templates().map((t) => t.name);
	for (const s of plannedProps) {
		const pick = names.find((n) => JSON.stringify(s).toLowerCase().includes(n)) ?? 'gift';
		try { propFrom(dir, pick, pick); stages.at(-1)!.notes.push(`prop "${pick}" made from its template for shot ${s.id}`); } catch { /* there already */ }
	}

	// 3. The film: video.json, checked, problems sent back.
	const propNames = () => Object.keys(propsOf(dir));
	const filmSystem = ['You write video.json for mgs: the JSON of one video and nothing else. Follow the treatment and the shot list exactly; write the words: short lines (1-5 words), one idea per shot, facts from the brief only. Prop shots name a prop by its name: ' + (propNames().join(', ') || 'none') + '.',
		'Use only the built-in shot types (statement, ui, ui-layers, metric, code, device, prop, end-card); never custom or clip. Use screen and region names exactly as listed.',
		`The film is made in the look "${lookId}"${mix ? ` mixed with ${JSON.stringify(mix)}` : ''}: write "style": {"look": "${lookId}"${mix ? `, "mix": ${JSON.stringify(mix)}` : ''}}. The look sets the fonts, grounds, cuts and camera; you write the words for it (${look.type.name.toLowerCase()}: ${look.type.about}).`, '', guide('spec'), '', '# What top editors do in this look', '', craftGuide(['text', 'entrance', 'camera', 'hold', 'colour'], { look: lookId })].join('\n');
	const filmUser = [context, '', '## Your treatment', '', JSON.stringify(treatment, null, 1), '', '## Your shot list', '', JSON.stringify(structure, null, 1)].join('\n');
	const planned = ((structure.shots as unknown[]) ?? []).length;
	let messages: { role: string; content: unknown }[] = [{ role: 'system', content: filmSystem }, { role: 'user', content: filmUser }];
	let video: Video | null = null;
	for (let round = 1; round <= (o.rounds ?? 3); round++) {
		const t0 = performance.now();
		say('film', `round ${round}`);
		let answer: string;
		try { answer = await chat(m.url, m.key, m.model, messages, true); } catch { answer = await chat(m.url, m.key, m.model, messages, false); }
		let found: { video: Video | null; problems: string[] };
		let fixed: string[] = [];
		try { const raw = jsonIn(answer) as Record<string, unknown>; raw.style = { ...(raw.style as object ?? {}), look: lookId, ...(mix && { mix }) }; fixed = repair(raw); found = problemsWith(raw, brand, screens, propNames(), brief); if (found.video) found.problems.push(...followsPlan(found.video, planned)); } catch (e) { found = { video: null, problems: [`the answer was not one JSON object: ${(e as Error).message}`] }; }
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
	if (!o.dryRun) writeFileSync(file, `${JSON.stringify(withDesign(video), null, 2)}\n`);

	// 4. A look: the model sees its storyboard strip and proposes changes.
	if (o.look !== false && m.vision && !o.dryRun) {
		say('look', 'drawing the storyboard');
		const board = await storyboard(dir, { strip: 4 });
		const sheet = readFileSync(board.sheet).toString('base64');
		const t0 = performance.now();
		say('look', 'the model is looking');
		const lookSchema = { type: 'object', properties: { changes: { type: 'array', maxItems: 5, items: { type: 'object', properties: { shot: { type: 'string' }, field: { type: 'string', enum: ['lines', 'caption', 'label', 'cta', 'tagline', 'beats', 'backdrop', 'move'] }, value: {}, why: { type: 'string' } }, required: ['shot', 'field', 'value', 'why'] } } }, required: ['changes'] };
		let look: { changes?: { shot: string; field: string; value: unknown; why: string }[] } = { changes: [] };
		// Asked twice at most: a model looking at a picture sometimes answers in prose.
		const lookAt = async (msgs: { role: string; content: unknown }[]) => { const text = await chat(m.url, m.key, m.model, msgs, false, lookSchema); try { return jsonIn(text); } catch { return jsonIn(await chat(m.url, m.key, m.model, [...msgs, { role: 'assistant', content: text }, { role: 'user', content: 'Your answer had no JSON object. Answer again with the JSON object only: {"changes": [...]}.' }], false, lookSchema)); } };
		try { look = (await lookAt([
			{ role: 'system', content: ['You are the director looking at your film: one row per shot, from its entrance to its exit, left to right. Find what top editors would change: words too long or weak, a shot that sits still, a shot too long or too short, the same ground twice where a change would mark a new section, a hero moment that is not strong enough.', 'Answer with JSON only: {"changes": [{"shot": "<id>", "field": "lines|caption|label|cta|tagline|beats|backdrop|move", "value": <new value>, "why": "<reason>"}]}, at most 5 changes. lines is a list of strings; beats a number; backdrop paper, ink or brand.', '', lookText, '', craftGuide(['hold', 'text', 'pace', 'product'], { look: lookId })].join('\n') },
			{ role: 'user', content: [{ type: 'text', text: `The film, shot by shot: ${video.shots.map((s, i) => `row ${i + 1} = ${s.id} (${s.type}, ${s.beats} beats)`).join('; ')}.\n\nThe current video.json:\n${JSON.stringify(video)}` }, { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${sheet}` } }] },
		])) as typeof look; } catch (e) { stages.push({ name: 'look', seconds: Math.round((performance.now() - t0) / 1000), output: null, notes: [`the model's look gave nothing usable: ${(e as Error).message}`] }); keepLog(); return { stages, written: file, model: m.model }; }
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
		if (kept) { video = direct(checked.video!, src).video; writeFileSync(file, `${JSON.stringify(withDesign(video), null, 2)}\n`); }
		stages.push({ name: 'look', seconds: Math.round((performance.now() - t0) / 1000), output: look, notes: kept ? applied : [`changes not kept: ${checked.problems.join('; ') || 'none valid'}`] });
		keepLog();
	}
	return { stages, written: o.dryRun ? null : file, model: m.model };
}

/**
 * Whether the film is the one that was planned: a small model can answer with a valid but empty film (two shots, a code
 * shot whose before and after are the same) that no per-shot rule catches.
 */
export function followsPlan(video: Video, planned: number): string[] {
	const out: string[] = [];
	const shots = video.shots;
	if (planned && shots.length < Math.max(3, Math.ceil(planned * 0.6))) out.push(`the film has ${shots.length} shots but your shot list has ${planned}: write every shot of the list`);
	const seconds = shots.reduce((n, s) => n + s.beats, 0) * 60 / video.music.bpm;
	if (seconds < 15) out.push(`the film is ${seconds.toFixed(0)} s long; a launch film is 20 to 35 s`);
	if (shots.at(-1)?.type !== 'end-card') out.push('the film does not end on an end-card shot with the next step');
	for (const s of shots) if (s.type === 'code' && s.before.trim() === s.after.trim()) out.push(`shot "${s.id}": the code before and after are the same; show the change the product makes`);
	return out;
}

export type { ScreenMap };
