// The craft codex, loaded and handed out by decision (M5.5). A model is given only the entries for the decision in front of
// it, as reasons it can act on; the whole codex is there for agents that want to read it all.
import { readdirSync, readFileSync } from 'node:fs';
import { Codex, DECISIONS, parseWith, TRADES, type CraftEntry, type Decision } from '@mgs/spec';

const FOLDER = new URL('../craft/', import.meta.url);
let loaded: CraftEntry[] | undefined;
/** Every entry, checked, in trade order. */
export function codex(): CraftEntry[] {
	if (loaded) return loaded;
	const all = readdirSync(FOLDER).filter((f) => f.endsWith('.json')).flatMap((f) => JSON.parse(readFileSync(new URL(f, FOLDER), 'utf8')) as unknown[]);
	const entries = parseWith(Codex, all);
	return (loaded = entries.sort((a, b) => TRADES.indexOf(a.trade) - TRADES.indexOf(b.trade)));
}

/** The entries that guide these decisions. */
export const craftFor = (...decisions: Decision[]) => codex().filter((e) => e.when.some((w) => decisions.includes(w)));

const num = (v: number | string | [number, number]) => (Array.isArray(v) ? `${v[0]} to ${v[1]}` : String(v));
/** One entry as a model reads it best: the situation, what to do and why, the numbers, the mistake. */
export function craftText(e: CraftEntry, o: { sources?: boolean } = {}): string {
	return [
		`### ${e.id} (${e.trade})`,
		`- **When:** ${e.situation}`,
		`- **Do:** ${e.do}`,
		`- **Why:** ${e.why}`,
		...(e.numbers ? [`- **Numbers:** ${Object.entries(e.numbers).map(([k, v]) => `${k}: ${num(v)}`).join('; ')}`] : []),
		...(e.examples?.length ? [`- **Seen in:** ${e.examples.map((x) => `${x.film}${x.at ? ` at ${x.at}` : ''}: ${x.what}`).join('; ')}`] : []),
		`- **Avoid:** ${e.avoid}`,
		...(e.harness ? [`- **Already done by mgs:** ${e.harness}`] : []),
		...(o.sources ? [`- **From:** ${e.sources.join('; ')} (${e.evidence})`] : []),
	].join('\n');
}

/** The codex as Markdown, by decision: all of it, or only the decisions asked for. */
export function craftGuide(decisions: Decision[] = Object.keys(DECISIONS) as Decision[], o: { sources?: boolean } = {}): string {
	const out: string[] = [];
	const shown = new Set<string>();
	for (const d of decisions) {
		const es = craftFor(d).filter((e) => !shown.has(e.id));
		if (!es.length) continue;
		out.push(`## ${d}: ${DECISIONS[d]}`, '', ...es.flatMap((e) => { shown.add(e.id); return [craftText(e, o), '']; }));
	}
	return out.join('\n').trim();
}
