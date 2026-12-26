// Holds the add-on to the tool list Sentry publishes, as it is right now. It
// signs in to nothing. A signed-in person may be given fewer tools than this.
//
//   node scripts/check-live.mjs [<the list's address>]
//
// It ends with 1 when the add-on names a tool or an argument Sentry no longer
// has, when a tool that changes something takes an argument nobody has decided
// on, or when Sentry has a tool that is neither used nor left out on purpose.
// The answer is another company's text, so it is not kept.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TIMEOUT_MS = 30000;
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const address = process.argv[2] || 'https://mcp.sentry.dev/.mcp/tools.json';
const namesFile = path.join(root, 'test', 'sentry-names.json');
const say = (line) => process.stdout.write(`${line}\n`);
const stop = (line) => { say(`WRONG  ${line}`); process.exit(1); };

let text;
try {
  const answer = await fetch(address, { redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (answer.status !== 200) stop(`${address} answered ${answer.status}`);
  text = await answer.text();
} catch (error) {
  stop(`${address} could not be read: ${error.message}`);
}
let live;
try {
  live = JSON.parse(text);
} catch {
  stop(`${address} did not answer with JSON`);
}
if (!Array.isArray(live) || !live.length || !live.every((tool) => tool?.name && tool.inputSchema)) {
  stop(`${address} did not answer with a list of tools`);
}
// A folder of its own for each run, so that two at once don't share a file.
const folder = mkdtempSync(path.join(tmpdir(), 'sentry-live-'));
const kept = path.join(folder, 'tools.json');
writeFileSync(kept, text);

const { status, stdout, stderr } = spawnSync(process.execPath, [path.join(root, 'test', 'check-names.mjs'), path.join(root, 'addon'), namesFile, kept], { encoding: 'utf8' });
rmSync(folder, { recursive: true, force: true });
process.stdout.write(stdout + stderr);

const { tools, leftOut } = JSON.parse(readFileSync(namesFile, 'utf8'));
const decided = new Set([...tools.map(({ name }) => name), ...Object.values(leftOut).flat()]);
const has = new Set(live.map(({ name }) => name));
const added = [...has].filter((name) => !decided.has(name));
const gone = [...decided].filter((name) => !has.has(name));
if (added.length) say(`WRONG  Sentry has tools nobody has decided on: ${added.join(', ')}`);
if (gone.length) say(`WRONG  Sentry no longer has: ${gone.join(', ')}`);
say(`${has.size} tools at ${address}`);
process.exitCode = status || added.length || gone.length ? 1 : 0;
