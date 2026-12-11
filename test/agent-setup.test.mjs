import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const guide = readFileSync(new URL('../agent-setup/prompt.md', import.meta.url), 'utf8');
test('host configuration examples preserve the distinct MCP schemas', () => {
  const examples = [...guide.matchAll(/```json\n([\s\S]*?)\n```/g)].map(match => JSON.parse(match[1]));
  assert.equal(examples.length, 3);
  assert.deepEqual(examples[0].mcp.aiglot, { type: 'remote', url: 'https://mcp.ai-glot.com/mcp', enabled: true });
  assert.deepEqual(examples[1].mcpServers.aiglot, { url: 'https://mcp.ai-glot.com/mcp' });
  assert.deepEqual(examples[2].servers.aiglot, { type: 'http', url: 'https://mcp.ai-glot.com/mcp' });
});
test('setup shell examples never invoke a paid or data-changing AI Glot operation', () => {
  const shell = [...guide.matchAll(/```sh\n([\s\S]*?)\n```/g)].map(match => match[1]).join('\n');
  assert.doesNotMatch(shell, /aiglot\s+(batches|glossaries|api)\b/);
  // One header is allowed: the guest route fetches a file its user paid for
  // with the device code, read from the environment and never written out.
  const withoutGuestResult = shell.replaceAll('-H "Authorization: Bearer $AIGLOT_DEVICE_CODE"', '');
  assert.doesNotMatch(withoutGuestResult, /--key\b|Authorization:|auto.approve|dangerously/);
});
test('the guest upload example prepares a plan without approving or spending', () => {
  const shell = [...guide.matchAll(/```sh\n([\s\S]*?)\n```/g)].map(match => match[1]).join('\n');
  assert.match(shell, /https:\/\/api\.ai-glot\.com\/v1\/guest\/batches/);
  assert.doesNotMatch(shell, /\/approve\b|approve_translation/);
  // The device code is read from the environment, never pasted literally.
  assert.match(shell, /device_code=\$AIGLOT_DEVICE_CODE/);
});
test('the guest route offers both ways on: pay without an account, or an account', () => {
  const shell = [...guide.matchAll(/```sh\n([\s\S]*?)\n```/g)].map(match => match[1]).join('\n');
  // The paid file is fetched from the URL the upload returned, into a file.
  assert.match(shell, /jq -r \.data\.result_url ~\/\.config\/ai-glot\/guest\.json/);
  assert.match(shell, /-o ~\/\.config\/ai-glot\/result\.json/);
  assert.match(guide, /pay once without an account/);
  assert.match(guide, /valid for 24\s+hours|valid 24 hours/);
  assert.doesNotMatch(guide, /2 hours/);
});
test('the guest route never prints a secret', () => {
  const shell = [...guide.matchAll(/```sh\n([\s\S]*?)\n```/g)].map(match => match[1]).join('\n');
  // The CLI route is offered first and keeps the credential out of the conversation.
  assert.match(shell, /@ai-glot\/cli@[\d.]+ guest start/);
  assert.match(shell, /guest connect/);
  // The curl route writes the device code and the token to files, never to stdout.
  assert.match(shell, /-o ~\/\.config\/ai-glot\/guest\.json/);
  assert.match(shell, /-o ~\/\.config\/ai-glot\/token\.json/);
  assert.match(shell, /umask 077/);
});
test('a setup code is redeemed by the CLI, and a refused or unknown one falls back to the usual login', () => {
  assert.match(guide, /aiglot auth login --setup-code/);
  assert.match(guide, /does\s+not know `--setup-code`/);
  assert.match(guide, /never ask for a new code in the chat/);
});
test('chat apps get a route that needs no terminal, Claude a prefilled link', () => {
  const link = guide.match(/\(https:\/\/claude\.ai\/customize\/connectors\?[^)]+\)/)[0].slice(1, -1);
  const url = new URL(link);
  assert.equal(url.searchParams.get('modal'), 'add-custom-connector');
  assert.equal(url.searchParams.get('connectorName'), 'AI Glot');
  assert.equal(url.searchParams.get('connectorUrl'), 'https://mcp.ai-glot.com/mcp');
});
test('the guide stays compact', () => {
  assert.ok(guide.split('\n').length <= 150, 'agent-setup/prompt.md grew past 150 lines');
});
