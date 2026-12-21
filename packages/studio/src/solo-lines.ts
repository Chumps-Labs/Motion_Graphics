// A small model often copies a large source block incorrectly. Let it address lines
// instead. A bad range rejects the entire answer. No fuzzy matching or code synthesis.
import { z } from 'zod';

const Edits = z.strictObject({ changes: z.array(z.strictObject({
	first: z.int().positive(), last: z.int().positive(), replacement: z.string(),
})).min(1).max(24) });
export const lineSchema = z.toJSONSchema(Edits);

export function applyLines(source:string, value:unknown) {
	const { changes } = Edits.parse(value);
	const lines = source.trimEnd().split('\n');
	let boundary = lines.length+1;
	for(const {first,last,replacement} of changes.sort((a,b)=>b.first-a.first)) {
		if(first>last || last>=boundary) throw new Error('Replacements overlap or are outside the source.');
		const text = replacement.replace(/\r\n/g,'\n').replace(/\n$/,'');
		lines.splice(first-1,last-first+1,...(text ? text.split('\n'):[]));
		boundary=first;
	}
	return lines.join('\n')+'\n';
}

/** Give the compiler locations with context. Include enclosing code for multiline expressions. */
export function linePrompt(code:string, problems:string[]) {
	const all=code.trimEnd().split('\n');
	const marks=problems.flatMap(p=>{ const m=/\.tsx?:(\d+):/.exec(p);return m?[Number(m[1])]:[]; });
	const numbered=all.map((line,i)=>String(i+1).padStart(4)+' | '+line);
	const source=numbered.filter((_,i)=>!marks.length || marks.some(n=>Math.abs(n-i-1)<=30) || i<6);
	return [
		'Repair your own scene using only the compiler or renderer diagnostics below. Preserve your design, animation and sound.',
		...problems,
		'Your source is numbered. When lines are omitted there will be gaps in the numbers. Look at both ends of each expression.',
		...source,
		'Reply with JSON containing changes. Each change has first, last (inclusive line numbers, starting at 1), and replacement (complete replacement lines without numbers). Use short, disjoint edits. To replace one line, first and last are equal. Address the root causes. Never disable type or runtime checks.',
	].join('\n');
}
