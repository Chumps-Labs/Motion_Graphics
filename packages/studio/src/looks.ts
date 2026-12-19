// The style library, as a model meets it (docs/research/looks.md): the looks in a shuffled order, so the first on the list
// doesn't win by being first; the options for mixing; and the looks used lately, so a model doesn't make every film in the
// one it reached for last time. A film that turned out well is one example, never the way films are made here.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { HOME_DIR } from '@mgs/engine';
import { CAMERAS, CUTS, LOOKS, lookCard, MEDIA, mixCard, PACES, resolveLook, TEXTURES, TYPES, WORLDS, type LookId, type Mix, type Video } from '@mgs/spec';

const USED = join(HOME_DIR, 'looks-used.json');
interface Used { look: string; mix?: Mix; at: string; project?: string }

/** The looks chosen lately, newest first. */
export function looksUsed(n = 6): Used[] {
	try { return (JSON.parse(readFileSync(USED, 'utf8')) as Used[]).slice(0, n); } catch { return []; }
}
/** Notes the look a film is made in: when one is chosen, and when a film is rendered, whoever made it. A film counts once, at its latest. */
export function noteLook(look: string, mix?: Mix, project?: string): void {
	const all = (existsSync(USED) ? looksUsed(50) : []).filter((u) => !project || !u.project || resolve(u.project) !== resolve(project));
	mkdirSync(dirname(USED), { recursive: true });
	writeFileSync(USED, `${JSON.stringify([{ look, ...(mix && Object.keys(mix).length && { mix }), at: new Date().toISOString(), ...(project && { project }) }, ...all].slice(0, 50), null, 1)}\n`);
}

/** What a film counts as among the looks used lately: its look, or where shots have their own, all of them in the order they come ("sketchbook + needlework"). */
export function looksOf(v: Pick<Video, 'style' | 'shots'>): { look?: string; mix?: Mix } {
	if (!v.shots.some((s) => s.style?.look)) return { look: v.style.look, mix: v.style.mix };
	return { look: [...new Set(v.shots.flatMap((s) => s.style?.look ?? v.style.look ?? []))].join(' + ') };
}

/** How many films in a row may share a look and a medium before the checks ask whether it was chosen or only habit. */
const RUN = 2;
/** What to say when the last films were all made as this one is, or nothing. `used` is newest first. */
export function sameAgain(dir: string, look: string | undefined, medium: string, used: { look: string; mix?: Mix; project?: string }[] = looksUsed(12)): string | undefined {
	const others = used.filter((u) => !u.project || resolve(u.project) !== resolve(dir)).slice(0, RUN);
	const one = !!look && look in LOOKS;
	const same = (u: { look: string; mix?: Mix }) => u.look === look && (!one || resolveLook({ look: u.look as LookId, mix: u.mix }).medium.name === medium);
	return others.length === RUN && others.every(same) ? `the last ${RUN} films were made in ${one ? `this look too (${look}, ${medium.toLowerCase()})` : `these looks too (${look})`}` : undefined;
}

/** Every look id, shuffled. */
export function shuffledLooks(random: () => number = Math.random): LookId[] {
	const ids = Object.keys(LOOKS) as LookId[];
	for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
	return ids;
}

/** The looks whose medium the built-in shots can draw. The others are made of custom scenes, so only a model that writes code can make them. */
export const builtInLooks = (): LookId[] => (Object.keys(LOOKS) as LookId[]).filter((id) => MEDIA[LOOKS[id].medium].builtIn);

/** The menu a model chooses from: every look in a shuffled order, the options for mixing, and what was used lately. With `only`, those looks. */
export function lookMenu(random?: () => number, only?: LookId[]): string {
	const used = looksUsed();
	return [
		'# The looks',
		'',
		'Each comes from real launch films (the ids name them) or from a craft with rules of its own. They are in no particular order: none is the default.',
		'',
		...shuffledLooks(random).filter((id) => !only || only.includes(id)).map((id) => `- ${lookCard(id)}`),
		'',
		'# Mixing',
		'',
		'Take a look whole, or swap any of its dimensions for another option, such as "gradient-pop with type serif and pace burst". The options:',
		'',
		mixCard(),
		...(used.length ? ['', '# Used lately', '', `The last films were made in: ${used.map((u) => u.look + (u.mix ? ` (mixed: ${Object.entries(u.mix).map(([k, v]) => `${k} ${v}`).join(', ')})` : '')).join('; ')}. Choose another unless this brief truly calls for one of them, and say why.`] : []),
	].join('\n');
}

/** Whether a mix names only real options. */
export function cleanMix(mix: unknown): Mix | undefined {
	if (!mix || typeof mix !== 'object') return undefined;
	const tables: Record<keyof Mix, Record<string, unknown>> = { medium: MEDIA, world: WORLDS, type: TYPES, pace: PACES, cut: CUTS, camera: CAMERAS, texture: TEXTURES };
	const out: Mix = {};
	for (const [k, v] of Object.entries(mix as Record<string, unknown>)) {
		if (k in tables && typeof v === 'string' && v in tables[k as keyof Mix] && v !== 'classic' && v !== 'bold-left') (out as Record<string, string>)[k] = v;
	}
	return Object.keys(out).length ? out : undefined;
}

/** The library as text, for `mgs looks`: every look, then every option. */
export function looksGuide(): string {
	const dim = (name: string, t: Record<string, { name: string; about: string; from: string[]; practice?: string }>) => [`## ${name}`, '', ...Object.entries(t).filter(([k]) => k !== 'classic' && k !== 'bold-left').map(([k, v]) => `- **${k}** (${v.name}): ${v.about}. From ${[...v.from, ...(v.practice ? [`the craft (${v.practice})`] : [])].join(', ')}.`), ''];
	return [
		'# The style library',
		'',
		'A film is made in one look (`style.look` in video.json), or a mix (`style.mix` swaps any dimension). The looks and their',
		'options come from 32 craft films (docs/research/looks.md) and from crafts launch films rarely use (docs/research/media.md);',
		'the checks and the director hold a film to the range of the films its look comes from. Without a look a film has the plain',
		'classic look. None is the house style: choose for the brief. And none is the limit: for a style that is not here, take it',
		'apart with `mgs guide style` and set `"mix": { "medium": "own" }`.',
		'',
		'## Looks',
		'',
		...(Object.keys(LOOKS) as LookId[]).map((id) => `- ${lookCard(id)}`),
		'',
		...dim('medium', MEDIA), ...dim('world', WORLDS), ...dim('type', TYPES), ...dim('pace', PACES), ...dim('cut', CUTS), ...dim('camera', CAMERAS), ...dim('texture', TEXTURES),
	].join('\n');
}
