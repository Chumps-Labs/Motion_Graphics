// `mgs mcp`: every command as a tool over stdio, for any MCP client (Claude, ChatGPT, Cursor, Codex...). The guide is the
// server's instructions, and each topic of it a resource.
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListResourcesRequestSchema, ListToolsRequestSchema, ReadResourceRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { COMMANDS, commandNamed, guide, TOPICS, type Topic } from '@mgs/studio';
import { runCommand, schemaOf } from './run.ts';

export function mcpServer(): Server {
	const server = new Server({ name: 'mgs', version: '0.1.0' }, { capabilities: { tools: {}, resources: {} }, instructions: guide() });
	server.setRequestHandler(ListToolsRequestSchema, async () => ({
		tools: COMMANDS.map((c) => ({
			name: c.name,
			description: `${c.summary}.${c.edits ? ' It changes files; dryRun shows what would change.' : ''}${c.long ? ' It takes minutes.' : ''}${c.serves ? ' It keeps serving until the MCP server stops.' : ''}`,
			inputSchema: schemaOf(c) as { type: 'object' },
		})),
	}));
	server.setRequestHandler(CallToolRequestSchema, async (req) => {
		const c = commandNamed(req.params.name);
		if (!c) return { isError: true, content: [{ type: 'text', text: `no tool "${req.params.name}"; the tools are ${COMMANDS.map((x) => x.name).join(', ')}` }] };
		const o = await runCommand(c, req.params.arguments);
		if (o.status === 'usage') return { isError: true, content: [{ type: 'text', text: o.problems.join('\n') }] };
		if (o.status === 'broke') return { isError: true, content: [{ type: 'text', text: `something broke: ${o.error}` }] };
		// Text for the model to read, and the data as JSON, for programs.
		return { isError: o.status === 'problems', content: [{ type: 'text', text: o.text }, { type: 'text', text: JSON.stringify(o.data) }] };
	});
	server.setRequestHandler(ListResourcesRequestSchema, async () => ({
		resources: [{ uri: 'mgs://guide', name: 'mgs guide', mimeType: 'text/markdown' }, ...TOPICS.map((t) => ({ uri: `mgs://guide/${t}`, name: `mgs guide ${t}`, mimeType: 'text/markdown' }))],
	}));
	server.setRequestHandler(ReadResourceRequestSchema, async (req) => {
		const topic = req.params.uri.replace(/^mgs:\/\/guide\/?/, '') || undefined;
		if (topic && !TOPICS.includes(topic as Topic)) throw new Error(`no guide topic "${topic}"`);
		return { contents: [{ uri: req.params.uri, mimeType: 'text/markdown', text: guide(topic as Topic | undefined) }] };
	});
	return server;
}

export async function serveMcp(): Promise<void> {
	await mcpServer().connect(new StdioServerTransport());
}
