// `mgs plan`: from the brief to video.json, by any OpenAI-compatible model: the local one by default, a paid one only if the
// owner approves. The model gets the guide, the brief, the brand and the real screen and region names; what the schema, the
// references and the checker find goes back to it, at most a few rounds. A small model uses the built-in shot types only.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { z } from 'zod';
import { join } from 'node:path';
import { Brand, compile, parseWith, Prop, Screens, SpecError, Video, checkReferences, videoJsonSchema, type ScreenMap } from '@mgs/spec';
import { captureScreens } from './capture.ts';
import { checkTimeline } from './check.ts';
import { guide } from './guide.ts';
import { propsOf } from './project.ts';
import { stash } from './store.ts';

export interface PlanOpts {
	/** an OpenAI-compatible endpoint; the default is MGS_MODEL_URL, else the local model */
	url?: string;
	/** model name, for servers that serve several */
	model?: string;
	rounds?: number;
	dryRun?: boolean;
	/** a key for a paid model, from MGS_MODEL_KEY; never printed */
	key?: string;
	onRound?: (n: number, problems: string[]) => void;
}
export interface PlanResult { written: string | null; backup: string | null; rounds: { problems: string[]; repaired: string[] }[]; video: Video | null; model: string; seconds: number }

/** The local model's endpoint, the default for every command that asks a model. */
export const LOCAL = 'http://127.0.0.1:8081/v1';

/** What the model is told: how to make a video (the guide, without code), and what to answer with. */
function system(): string {
	return [
		'You plan launch videos for mgs. You answer with the JSON of one video.json and nothing else: no prose, no code fences.',
		'Use only the built-in shot types (statement, ui, ui-layers, metric, clip, code, device, end-card); never `custom` or `clip`.',
		'Use only facts from the brief; never invent customers, quotes or numbers. Use screen and region names exactly as listed.',
		'',
		guide(), '', guide('spec'), '', guide('3d').replace(/## 3D[\s\S]*$/, ''), '', guide('craft'),
	].join('\n');
}

/** The brief, the brand and the screens, as the model sees them. */
export function ask(brief: string, brand: Brand, screens: ScreenMap): string {
	const list = Object.values(screens).map((s) => {
		const groups = [...new Set(s.regions.flatMap((r) => r.group ?? []))];
		return `- "${s.name}" (${s.width}x${s.height}${s.width < 700 ? ', a phone screen' : ''}): regions ${s.regions.filter((r) => !r.group).map((r) => `"${r.name}"`).join(', ') || 'none'}${groups.length ? `; groups ${groups.map((g) => `"${g}"`).join(', ')}` : ''}; text visible on it (what the screen shows, NOT facts or words for the film): ${s.texts.slice(0, 12).map((t) => `"${t.text}"`).join(', ')}`;
	});
	return [
		'## The brief', '', brief.trim(), '',
		'## The brand', '', `${brand.name}; colours ${Object.entries(brand.colours).map(([k, v]) => `${k} ${v}`).join(', ')}`, '',
		'## The product\'s screens', '', ...(list.length ? list : ['none: show the product with statement and metric shots, and say so in the plan']), '',
		'Write video.json for this brief: formats ["16:9", "9:16"], 20 to 35 seconds.',
	].join('\n');
}

/** A new film starts with the sound design that follows its materials, written into its own file so that it keeps that sound. */
export function withDesign<T>(film: T): T {
	const f = film as { music?: { design?: unknown } };
	f.music = { ...f.music, design: f.music?.design || {} };
	return film;
}

/** The first JSON object in an answer, without fences or reasoning around it. */
/** The JSON object in a model's answer, past any thinking and code fences. */
export function jsonIn(text: string): unknown {
	const body = text.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/```(?:json)?/g, '');
	const [a, b] = [body.indexOf('{'), body.lastIndexOf('}')];
	if (a < 0 || b < a) throw new Error('no JSON in the answer');
	return JSON.parse(body.slice(a, b + 1));
}

/**
 * Repairs that need no judgement, made here rather than asked of the model: small models are poor at small exact edits. The
 * formats are the request's; a number gets the decimals it has, so 3.5 never shows as 4.
 */
export function repair(raw: unknown): string[] {
	if (!raw || typeof raw !== 'object') return [];
	const v = raw as Record<string, unknown>;
	const done: string[] = [];
	if (!('formats' in v)) { v.formats = ['16:9', '9:16']; done.push('formats set to 16:9 and 9:16, as asked'); }
	for (const s of Array.isArray(v.shots) ? (v.shots as Record<string, unknown>[]) : []) {
		if (s?.type !== 'metric') continue;
		const places = Math.min(2, Math.max(...[s.value, s.from].filter((n) => typeof n === 'number').map((n) => (String(n).split('.')[1] ?? '').length), 0));
		if (places > (typeof s.decimals === 'number' ? s.decimals : 0)) { s.decimals = places; done.push(`shot "${s.id}": decimals set to ${places}, so ${s.value} shows as it is`); }
	}
	return done;
}

/** Every problem with a planned video: the schema, the names it uses, and the checks that need no browser. */
export function problemsWith(raw: unknown, brand: Brand, screens: ScreenMap, props: string[] = [], brief?: string): { video: Video | null; problems: string[] } {
	let video: Video;
	try {
		video = parseWith(Video, raw);
	} catch (e) {
		if (e instanceof SpecError) return { video: null, problems: e.problems.map((p) => `${p.path}: ${p.problem}${p.fix ? ` (fix: ${p.fix})` : ''}`) };
		throw e;
	}
	// Numbers are facts: a metric's numbers must come from the brief, or the film invents them.
	if (brief) {
		const inBrief = new Set((brief.replace(/(\d),(\d)/g, '$1$2').match(/\d+(\.\d+)?/g) ?? []).map(Number));
		const made = video.shots.flatMap((s, i) => (s.type === 'metric' ? [[i, s.value], [i, s.from]] as [number, number][] : [])).filter(([, n]) => n !== 0 && !inBrief.has(n));
		if (made.length) return { video, problems: made.map(([i, n]) => `shots[${i}]: the number ${n} is not in the brief: use only numbers the brief gives, or tell this with a statement instead of a metric`) };
	}
	const refs = checkReferences(video, screens, props); // a prop shot may name only a prop the project has
	if (refs.length) return { video, problems: refs.map((p) => `${p.path}: ${p.problem}${p.fix ? ` (fix: ${p.fix})` : ''}`) };
	if (video.shots.some((s) => s.type === 'custom' || s.type === 'clip')) return { video, problems: ['use only built-in shot types: no custom or clip shots'] };
	const found = video.formats.flatMap((f) => checkTimeline(compile(video, f, { brand, screens })));
	return { video, problems: [...new Set(found.filter((x) => x.level === 'error').map((x) => `${x.shot ? `shot "${x.shot}": ` : ''}${x.problem} (fix: ${x.fix})`))] };
}

/** One answer from an OpenAI-compatible model. `schema` holds it to video.json's schema; `other` to another. Content may include pictures. */
export async function chat(url: string, key: string | undefined, model: string, messages: { role: string; content: unknown }[], schema: boolean, other?: unknown, o: { maxTokens?: number; temperature?: number; minutes?: number; /** how much a thinking model may think first, where the server takes it */ effort?: 'off' | 'low' | 'high'; /** stop it when it has thought this many characters and still answered nothing */ thinkMost?: number; /** hears how the answer ended, and how much of it was thinking, in characters; `notes` is what it had thought when it was stopped */ done?: (how: { cut: boolean; thought: number; notes?: string }) => void } = {}): Promise<string> {
	// Streamed: a long answer from a slow local model can take more than the five minutes Node's fetch waits for headers.
	const body = { model, messages, temperature: o.temperature ?? 0.4, ...(o.maxTokens && { max_tokens: o.maxTokens }), ...(o.effort && { reasoning_effort: o.effort }), stream: true, ...(schema || other ? { response_format: { type: 'json_object', schema: other ?? videoJsonSchema() } } : {}) };
	const r = await fetch(`${url}/chat/completions`, { method: 'POST', headers: { 'content-type': 'application/json', ...(key ? { authorization: `Bearer ${key}` } : {}) }, body: JSON.stringify(body), signal: AbortSignal.timeout((o.minutes ?? 20) * 60_000) });
	if (!r.ok || !r.body) throw new Error(`the model answered ${r.status}: ${(await r.text()).slice(0, 300)}`);
	let text = '';
	let rest = '';
	let [cut, thinking] = [false, ''];
	const take = (line: string) => {
		const data = line.trim().replace(/^data:\s*/, '');
		if (!line.trim().startsWith('data:') || data === '[DONE]') return;
		const j = JSON.parse(data) as { choices?: { delta?: { content?: string; reasoning_content?: string }; message?: { content?: string }; finish_reason?: string }[] };
		cut ||= j.choices?.[0]?.finish_reason === 'length';
		thinking += j.choices?.[0]?.delta?.reasoning_content ?? '';
		text += j.choices?.[0]?.delta?.content ?? j.choices?.[0]?.message?.content ?? '';
	};
	const decoder = new TextDecoder();
	for await (const chunk of r.body as AsyncIterable<Uint8Array>) {
		const lines = (rest + decoder.decode(chunk, { stream: true })).split('\n');
		rest = lines.pop() ?? '';
		lines.forEach(take);
		// Leaving the loop closes the connection, which stops the model.
		if (o.thinkMost && !text && thinking.length > o.thinkMost) { o.done?.({ cut: true, thought: thinking.length, notes: thinking }); return ''; }
	}
	take(rest);
	o.done?.({ cut, thought: thinking.length });
	return text;
}

/**
 * An answer from a model that would think until its answer runs out. It may think for `most` characters; then its own notes are handed back to it, and it
 * has to write. Small models given a large task need this: told to think little, they still think for ten minutes and write nothing.
 */
export async function chatWithin(m: { url: string; key?: string; model: string }, messages: { role: string; content: unknown }[], most: number, o: Parameters<typeof chat>[6] = {}): Promise<{ answer: string; cut: boolean; thought: number; stopped: boolean }> {
	let how: { cut: boolean; thought: number; notes?: string } = { cut: false, thought: 0 };
	const done = (h: typeof how) => { how = h; };
	const first = await chat(m.url, m.key, m.model, messages, false, undefined, { ...o, thinkMost: most, done });
	if (!how.notes) return { answer: first, cut: how.cut, thought: how.thought, stopped: false };
	const { notes, thought } = how;
	const more = `\n\nYou have thought about this already. Your own notes:\n\n${notes.trim()}\n\nThat is enough thinking. Answer now, complete.`;
	const last = messages.at(-1)!;
	const content = typeof last.content === 'string' ? last.content + more : [...(last.content as object[]), { type: 'text', text: more.trim() }];
	const answer = await chat(m.url, m.key, m.model, [...messages.slice(0, -1), { ...last, content }], false, undefined, { ...o, effort: 'off', done });
	return { answer, cut: how.cut, thought, stopped: true };
}

/** Plans video.json from brief.md. Writes it only once nothing is left to fix (or with what's left, listed, after the last round). */
export async function plan(dir: string, o: PlanOpts = {}): Promise<PlanResult> {
	const t0 = performance.now();
	const url = (o.url ?? process.env.MGS_MODEL_URL ?? LOCAL).replace(/\/$/, '');
	const key = o.key ?? process.env.MGS_MODEL_KEY;
	const briefFile = join(dir, 'brief.md');
	if (!existsSync(briefFile)) throw new SpecError([{ path: 'brief.md', problem: 'there is no brief to plan from', fix: 'mgs brief <project> --text "..."' }]);
	const brand = parseWith(Brand, JSON.parse(readFileSync(join(dir, 'brand.json'), 'utf8')));
	const wanted = existsSync(join(dir, 'screens.json')) ? parseWith(Screens, JSON.parse(readFileSync(join(dir, 'screens.json'), 'utf8'))) : {};
	const { screens } = await captureScreens(dir, wanted);
	let model = o.model ?? '';
	if (!model) {
		const r = await fetch(`${url}/models`, { headers: key ? { authorization: `Bearer ${key}` } : {}, signal: AbortSignal.timeout(10_000) }).catch(() => null);
		if (!r?.ok) throw new Error(`no model answers at ${url}. Start the local one, or set MGS_MODEL_URL`);
		model = ((await r.json()) as { data?: { id: string }[] }).data?.[0]?.id ?? 'default';
	}
	const messages = [{ role: 'system', content: system() }, { role: 'user', content: ask(readFileSync(briefFile, 'utf8'), brand, screens) }];
	const rounds: PlanResult['rounds'] = [];
	let best: { video: Video | null; problems: string[]; raw: unknown } = { video: null, problems: ['no answer yet'], raw: null };
	let schema = true;
	for (let n = 0; n < (o.rounds ?? 3); n++) {
		let answer: string;
		try {
			answer = await chat(url, key, model, messages, schema);
		} catch (e) {
			if (!schema) throw e;
			schema = false; // the server can't hold the answer to the schema: ask plainly, and let the checks catch what's wrong
			answer = await chat(url, key, model, messages, schema);
		}
		let raw: unknown;
		let repaired: string[] = [];
		let found: { video: Video | null; problems: string[] };
		try {
			raw = jsonIn(answer);
			repaired = repair(raw);
			found = problemsWith(raw, brand, screens, Object.keys(propsOf(dir)), readFileSync(briefFile, 'utf8'));
		} catch (e) {
			raw = null;
			found = { video: null, problems: [`the answer was not one JSON object: ${(e as Error).message}`] };
		}
		rounds.push({ problems: found.problems, repaired });
		o.onRound?.(n + 1, found.problems);
		if (found.video && (!best.video || found.problems.length <= best.problems.length)) best = { ...found, raw };
		if (!found.problems.length) break;
		messages.push({ role: 'assistant', content: answer }, { role: 'user', content: `Your video.json has these problems:\n${found.problems.map((p) => `- ${p}`).join('\n')}\n\nAnswer with the whole corrected video.json, and nothing else.` });
	}
	let written: string | null = null;
	let backup: string | null = null;
	if (best.video && !o.dryRun) {
		const file = join(dir, 'video.json');
		if (existsSync(file)) copyFileSync(file, (backup = join(dir, 'video.before-plan.json')));
		writeFileSync(file, `${JSON.stringify(withDesign(best.raw), null, 2)}\n`);
		written = file;
	}
	return { written, backup, rounds, video: best.video, model, seconds: Math.round((performance.now() - t0) / 100) / 10 };
}

/**
 * Makes a prop with a model: from a line about what it should be, the props guide and the templates, to props/<name>.json,
 * held to the prop schema, with what's wrong sent back for a few rounds. Then look at it.
 */
export async function makeProp(dir: string, name: string, about: string, o: PlanOpts & { force?: boolean } = {}): Promise<{ written: string | null; rounds: { problems: string[] }[]; model: string; seconds: number }> {
	if (!o.force && existsSync(join(dir, 'props', `${name}.json`))) throw new SpecError([{ path: `props/${name}.json`, problem: 'is already there', fix: 'pick another name, or add --force to replace it (the old one is kept in history/files/)' }]);
	const t0 = performance.now();
	const url = (o.url ?? process.env.MGS_MODEL_URL ?? LOCAL).replace(/\/$/, '');
	const key = o.key ?? process.env.MGS_MODEL_KEY;
	const brand = parseWith(Brand, JSON.parse(readFileSync(join(dir, 'brand.json'), 'utf8')));
	let model = o.model ?? '';
	if (!model) {
		const r = await fetch(`${url}/models`, { headers: key ? { authorization: `Bearer ${key}` } : {}, signal: AbortSignal.timeout(10_000) }).catch(() => null);
		if (!r?.ok) throw new Error(`no model answers at ${url}. Start the local one, or set MGS_MODEL_URL`);
		model = ((await r.json()) as { data?: { id: string }[] }).data?.[0]?.id ?? 'default';
	}
	const messages = [
		{ role: 'system', content: ['You make 3D props for mgs. Answer with the JSON of one prop file and nothing else: no prose, no code fences.', 'Follow the rules and recipes below. Start from the closest template and change it; keep parts touching, edges soft, two or three brand colours.', '', guide('props')].join('\n') },
		{ role: 'user', content: `Make a prop: ${about}\nThe brand: ${brand.name}; colours ${Object.entries(brand.colours).map(([k, v]) => `${k} ${v}`).join(', ')}. Use colour roles.` },
	];
	const rounds: { problems: string[] }[] = [];
	let good: unknown = null;
	for (let n = 0; n < (o.rounds ?? 3); n++) {
		let answer: string;
		try { answer = await chat(url, key, model, messages, false, z.toJSONSchema(Prop, { io: 'input' })); } catch { answer = await chat(url, key, model, messages, false); }
		let problems: string[] = [];
		try {
			const raw = jsonIn(answer);
			parseWith(Prop, raw);
			good = raw;
		} catch (e) {
			problems = e instanceof SpecError ? e.problems.map((p) => `${p.path}: ${p.problem}`) : [`the answer was not one JSON object: ${(e as Error).message}`];
		}
		rounds.push({ problems });
		o.onRound?.(n + 1, problems);
		if (!problems.length) break;
		messages.push({ role: 'assistant', content: answer }, { role: 'user', content: `The prop has these problems:\n${problems.map((p) => `- ${p}`).join('\n')}\n\nAnswer with the whole corrected prop, and nothing else.` });
	}
	let written: string | null = null;
	if (good && !o.dryRun) {
		mkdirSync(join(dir, 'props'), { recursive: true });
		stash(dir, `props/${name}.json`); // replaced only with --force, and kept
		written = join(dir, 'props', `${name}.json`);
		writeFileSync(written, `${JSON.stringify(good, null, 1)}\n`);
	}
	return { written, rounds, model, seconds: Math.round((performance.now() - t0) / 100) / 10 };
}

/** The endpoint and model to ask: the given one, else MGS_MODEL_URL, else the local model; and whether it can see pictures. */
export async function modelAt(o: { url?: string; key?: string; model?: string } = {}): Promise<{ url: string; key?: string; model: string; vision: boolean }> {
	const url = (o.url ?? process.env.MGS_MODEL_URL ?? LOCAL).replace(/\/$/, '');
	const key = o.key ?? process.env.MGS_MODEL_KEY;
	const r = await fetch(`${url}/models`, { headers: key ? { authorization: `Bearer ${key}` } : {}, signal: AbortSignal.timeout(10_000) }).catch(() => null);
	if (!r?.ok) throw new Error(`no model answers at ${url}. Start the local one, or set MGS_MODEL_URL`);
	const j = (await r.json()) as { data?: { id: string }[]; models?: { capabilities?: string[] }[] };
	// llama.cpp says what it can do; other servers don't, and a picture is then simply tried.
	const vision = j.models ? j.models.some((m) => m.capabilities?.includes('multimodal')) : true;
	return { url, key, model: o.model ?? j.data?.[0]?.id ?? 'default', vision };
}
