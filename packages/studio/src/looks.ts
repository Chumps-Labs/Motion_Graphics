// The style library, as a model meets it (docs/research/looks.md): the looks in a shuffled order, so the first on the list
// doesn't win by being first; the options for mixing; and the looks used lately, so a model doesn't make every film in the
// one it reached for last time.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { HOME_DIR } from '@mgs/engine';
import { CAMERAS, CUTS, LOOKS, lookCard, mixCard, PACES, TEXTURES, TYPES, WORLDS, type LookId, type Mix } from '@mgs/spec';

const USED = join(HOME_DIR, 'looks-used.json');
interface Used { look: string; mix?: Mix; at: string; project?: string }

/** The looks chosen lately, newest first. */
export function looksUsed(n = 6): Used[] {
	try { return (JSON.parse(readFileSync(USED, 'utf8')) as Used[]).slice(0, n); } catch { return []; }
}
/** Notes a look chosen for a film. */
export function noteLook(look: string, mix?: Mix, project?: string): void {
	const all = existsSync(USED) ? looksUsed(50) : [];
	mkdirSync(dirname(USED), { recursive: true });
	writeFileSync(USED, `${JSON.stringify([{ look, ...(mix && Object.keys(mix).length && { mix }), at: new Date().toISOString(), ...(project && { project }) }, ...all].slice(0, 50), null, 1)}\n`);
}

/** Every look id, shuffled. */
export function shuffledLooks(random: () => number = Math.random): LookId[] {
	const ids = Object.keys(LOOKS) as LookId[];
	for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
	return ids;
}

/** The menu a model chooses from: every look in a shuffled order, the options for mixing, and what was used lately. */
export function lookMenu(random?: () => number): string {
	const used = looksUsed();
	return [
		'# The looks',
		'',
		'Each comes from real launch films (the ids name them). They are in no particular order: none is the default.',
		'',
		...shuffledLooks(random).map((id) => `- ${lookCard(id)}`),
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
	const tables: Record<keyof Mix, Record<string, unknown>> = { world: WORLDS, type: TYPES, pace: PACES, cut: CUTS, camera: CAMERAS, texture: TEXTURES };
	const out: Mix = {};
	for (const [k, v] of Object.entries(mix as Record<string, unknown>)) {
		if (k in tables && typeof v === 'string' && v in tables[k as keyof Mix] && v !== 'classic' && v !== 'bold-left') (out as Record<string, string>)[k] = v;
	}
	return Object.keys(out).length ? out : undefined;
}

/** The library as text, for `mgs looks`: every look, then every option. */
export function looksGuide(): string {
	const dim = (name: string, t: Record<string, { name: string; about: string; from: string[] }>) => [`## ${name}`, '', ...Object.entries(t).filter(([k]) => k !== 'classic' && k !== 'bold-left').map(([k, v]) => `- **${k}** (${v.name}): ${v.about}. From ${v.from.join(', ')}.`), ''];
	return [
		'# The style library',
		'',
		'A film is made in one look (`style.look` in video.json), or a mix (`style.mix` swaps any dimension). The looks and their',
		'options come from 32 craft films (docs/research/looks.md); the checks and the director hold a film to the range of the films',
		'its look comes from. Without a look a film has the plain classic look.',
		'',
		'## Looks',
		'',
		...(Object.keys(LOOKS) as LookId[]).map((id) => `- ${lookCard(id)}`),
		'',
		...dim('world', WORLDS), ...dim('type', TYPES), ...dim('pace', PACES), ...dim('cut', CUTS), ...dim('camera', CAMERAS), ...dim('texture', TEXTURES),
	].join('\n');
}
