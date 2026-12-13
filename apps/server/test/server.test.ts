import assert from 'node:assert/strict';
import test from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { mcpServer } from '../src/mcp.ts';
import { serveRest } from '../src/rest.ts';

test('the REST API lists every command, runs one, and says what is wrong with a call', async () => {
	const api = await serveRest(5198);
	try {
		const list = (await (await fetch(api.url)).json()) as { commands: { name: string; input: { properties: object } }[] };
		assert.ok(['guide', 'plan', 'render', 'export'].every((n) => list.commands.some((c) => c.name === n)));
		const ok = await fetch(`${api.url}/schema`, { method: 'POST', body: '{"of":"brand"}' });
		assert.equal(ok.status, 200);
		assert.equal(((await ok.json()) as { data: { type: string } }).data.type, 'object');
		const bad = await fetch(`${api.url}/check`, { method: 'POST', body: '{"projekt":"x"}' });
		assert.equal(bad.status, 400);
		assert.match(((await bad.json()) as { problems: string[] }).problems.join(), /projekt/);
		assert.equal((await fetch(`${api.url}/guide?topic=nope`)).status, 404);
		assert.match(await (await fetch(`${api.url}/guide?topic=spec`)).text(), /### `device`/);
	} finally {
		api.close();
	}
});

test('the MCP server offers every command as a tool, with the guide as its instructions', async () => {
	const [a, b] = InMemoryTransport.createLinkedPair();
	await mcpServer().connect(a);
	const client = new Client({ name: 'test', version: '1' });
	await client.connect(b);
	try {
		assert.match(client.getInstructions() ?? '', /^# mgs: how to make a video/);
		const { tools } = await client.listTools();
		assert.ok(tools.some((t) => t.name === 'plan' && 'project' in (t.inputSchema.properties ?? {})));
		const r = await client.callTool({ name: 'schema', arguments: { of: 'video' } });
		assert.equal(r.isError, false);
		const bad = await client.callTool({ name: 'render', arguments: {} });
		assert.equal(bad.isError, true);
		assert.match(String(((await client.readResource({ uri: 'mgs://guide/checks' })).contents[0] as { text: string }).text), /reading-time/);
	} finally {
		await client.close();
	}
});
