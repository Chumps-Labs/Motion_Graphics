// Running a command for the MCP server and the REST API: the same outcomes as the CLI's exit codes, as data.
import { z } from 'zod';
import { SpecError } from '@mgs/spec';
import { inputProblems, type Command, type Context } from '@mgs/studio';

export type Outcome =
	| { status: 'done' | 'problems'; code: 0 | 1; data: unknown; text: string }
	| { status: 'usage'; code: 2; problems: string[] }
	| { status: 'broke'; code: 3; error: string };

export async function runCommand(c: Command, input: unknown, ctx: Context = {}): Promise<Outcome> {
	const parsed = c.input.safeParse(input ?? {});
	if (!parsed.success) return { status: 'usage', code: 2, problems: inputProblems(parsed.error as z.ZodError) };
	try {
		const r = await c.run(parsed.data, ctx);
		return { status: r.code ? 'problems' : 'done', code: r.code, data: r.data, text: r.text };
	} catch (e) {
		if (e instanceof SpecError) return { status: 'problems', code: 1, data: { ok: false, problems: e.problems }, text: e.problems.map((p) => `${p.path}: ${p.problem}${p.fix ? `\n  fix: ${p.fix}` : ''}`).join('\n') };
		return { status: 'broke', code: 3, error: (e as Error).message };
	}
}

/** A command's input as JSON Schema, for tools and endpoints. */
export const schemaOf = (c: Command) => z.toJSONSchema(c.input, { io: 'input' });
