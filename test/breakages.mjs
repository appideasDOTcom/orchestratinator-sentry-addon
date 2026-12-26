// Breaks a copy of this repository in one way at a time, and expects npm test's
// rows to go red each time. A breakage that stays green is a check that does
// not check.
//
//   npm run test:breakages [-- <part of a file's name> ...]
//
// With names, only those files are broken, so parts can run side by side.
//
// It works in a temporary folder, several copies at once, and changes nothing here.
// It ends with 1 when a breakage stays green or its text is no longer there.
// Add a line for each new check.
import { spawn } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = 'test/manifest.test.mjs';
const SCRIPTS = 'test/scripts.test.mjs';
const SIGN_IN = 'test/can-sign-in.test.mjs';
// Each copy's own rows run four at once, so half the cores is enough.
const TOGETHER = Math.max(2, Math.floor(availableParallelism() / 2));
const wanted = process.argv.slice(2);

// For each file: the tests that hold it, then [text there now, text instead].
const breakages = {
  'addon/addon.json': [MANIFEST, [
    ['https://mcp.sentry.dev/mcp', 'https://mcp.sentry.dev/sse'],
    ['"type": "remote"', '"type": "node"'],
    [',\n    "sentry.io"', ''],
    [',\n      "saved_query:write"', ''],
    ['"shared_floors": false', '"shared_floors": true'],
    ['  "shared_floors": false,\n', ''],
    ['>=0.20.0', '>=0.1.0'],
    ['"version": "', '"version": "9'],
    ['"ignoreMode", ', ''],
    [', "ignoreUserWindowMinutes"', ''],
    ['"unless"', '"unles"'],
    [',\n      "create_project"\n', ',\n      "delete_dashboard"\n'],
    ['"tools": [', '"tools": [\n      "create_dsn",'],
    ['"everyday": [\n      "whoami",', '"everyday": ['],
    ['"everyday": [', '"everyday": [\n      "update_issue",'],
    ['"everyday": [', '"everyday": [\n      "create_project",'],
    ['"everyday": [', '"everyday": [\n      "link_issue",'],
    ['"everyday": [', '"everyday": [\n      "analyze_issue_with_seer",'],
  ]],
  'addon/README.md': [MANIFEST, [
    ['They **still ask** before', 'They **do not ask** before'],
    ['The add-on can\'t delete an issue', 'The add-on can delete an issue'],
    ['until it gets worse', 'for good'],
    ['- **See people.**', '- **See issues.**'],
    ['- **Notify people.**', ''],
    ['marked "via MCP"', 'marked "by an agent"'],
    ['- **Open what a Sentry link points to**', ''],
    ['Sentry\'s terms let only', 'Sentry\'s terms let more than'],
    ['An agent can\'t change or delete a comment', 'An agent can change or delete a comment'],
    ['none of this applies', 'this applies too'],
    ['**Text strangers write reaches your agents.**', ''],
    [' Those words can be meant to steer an agent, which can change issues as you and work in your code.', ''],
    ['is not made or endorsed by Sentry', 'is made by Sentry'],
    ['What you don\'t allow on Sentry\'s page, your agents have no tool for. ', ''],
    ['**It stays off floors that have guests.**', ''],
    ['a guest you invite later can read it', 'a guest you invite later can\'t read it'],
    ['It can\'t reach a Sentry you host yourself.', ''],
    ['can use an AI model', 'uses no AI model'],
  ]],
  'package-lock.json': [MANIFEST, [['"version": "', '"version": "9']]],
  'test/check-names.mjs': [MANIFEST, [
    ['for (const name of twice(server.tools)) fault', 'for (const name of []) fault'],
    ['for (const name of twice(entries.map(({ tool }) => tool))) fault', 'for (const name of []) fault'],
    ['if (!Array.isArray(unless)) fault', 'if (false) fault'],
    ['if (!server.tools.includes(name)) fault', 'if (false) fault'],
    ['if (differ.length) fault', 'if (false) fault'],
    ['if (unless.length && !told.length) fault', 'if (false) fault'],
    ['if (!unless.includes(argument)) fault', 'if (false) fault'],
    ['!takes.includes(argument))) fault', 'false)) fault'],
    ['required.includes(argument))) fault', 'false)) fault'],
    ['process.exit(2)', 'process.exit(0)'],
    ['wrong ? 1 : 0', '0'],
  ]],
  'scripts/make-submission.sh': [SCRIPTS, [
    ['\'\' | 0* | *[!0-9]*)', '\'\')'],
    ['0* | ', ''],
  ]],
  'scripts/check-live.mjs': [SCRIPTS, [
    ['if (answer.status !== 200) stop', 'if (false) stop'],
    ['!live.length || ', ''],
    ['if (!Array.isArray(live) ||', 'if (false && !Array.isArray(live) ||'],
    ['if (added.length) say', 'if (false) say'],
    ['if (gone.length) say', 'if (false) say'],
    ['status || added.length || gone.length ? 1 : 0', '0'],
    ['status || added.length', 'added.length'],
    [', namesFile, kept]', ', namesFile]'],
  ]],
  'scripts/send-test-error.mjs': [SCRIPTS, [
    ['!dsn?.username || ', '!dsn || '],
    ['|| !project', ''],
    ['if (dsn.protocol !== \'https:\' && dsn.hostname !== \'127.0.0.1\') stop', 'if (false) stop'],
    ['if (!answer.ok) stop', 'if (false) stop'],
    ['`sent ${id}', '`sent ${dsn.username}'],
    ['.join(\'\\n\')', '.join(\' \')'],
  ]],
  'scripts/can-sign-in.mjs': [SIGN_IN, [
    ['first.status < 400 || ', ''],
    ['first.status < 400 ||', 'first.status !== 401 ||'],
    ['|| first.status >= 500 ', ''],
    ['[408, 429]', '[429]'],
    ['[408, 429]', '[408]'],
    ['|([^\\s,"]+)', ''],
    ['if (!about.every(safe)) stop', 'if (false) stop'],
    [', `${server.origin}/.well-known/oauth-protected-resource`]', ']'],
    ['`${server.origin}/.well-known/oauth-protected-resource${path}`, ', ''],
    ['described.hash || ', ''],
    ['described.username || ', ''],
    ['if (described.search) return described.href === asked.href;', ''],
    ['described.origin === asked.origin && ', ''],
    ['address.pathname.replace(/\\/+$/, \'\')', 'address.pathname'],
    ['`${trimmed(asked)}/`.startsWith(`${trimmed(described)}/`)', 'trimmed(asked).startsWith(trimmed(described))'],
    ['if (!issuer) stop', 'if (false) stop'],
    ['if (!safe(issuer.href)) stop', 'if (false) stop'],
    ['issuer.search || ', ''],
    [' || issuer.hash', ''],
    ['[resource.found.scopes_supported || []].flat()', '(resource.found.scopes_supported || [])'],
    ['  `${issuer.origin}/.well-known/oauth-authorization-server${tail}`,\n', ''],
    ['  `${issuer.origin}${tail}/.well-known/oauth-authorization-server`,\n', ''],
    ['  `${issuer.origin}/.well-known/openid-configuration${tail}`,\n', ''],
    ['  `${issuer.origin}${tail}/.well-known/openid-configuration`,\n', ''],
    ['String(text).replace(/\\/$/, \'\')', 'String(text)'],
    ['unslashed(auth.issuer) === unslashed(namedIssuer)', 'true'],
    [', safe(auth.registration_endpoint)]', ', true]'],
    ['methods === undefined || list(methods)', 'list(methods)'],
    ['list(methods).includes(\'none\')', 'true'],
    ['list(auth.code_challenge_methods_supported).includes(\'S256\')', 'true'],
    ['safe(auth.authorization_endpoint) && !fragment', 'true'],
    [' && !fragment', ''],
    [', safe(auth.token_endpoint)]', ', true]'],
    ['!Array.isArray(responses) || responses.includes(\'code\')', 'true'],
    [', safe(auth.revocation_endpoint)]', ', true]'],
    [', auth.revocation_endpoint]', ']'],
    ['missing ? 1 : 0', '0'],
  ]],
};

const work = mkdtempSync(path.join(tmpdir(), 'sentry-breakages-'));
const queue = Object.entries(breakages).filter(([file]) => !wanted.length || wanted.some((part) => file.includes(part))).flatMap(([file, [tests, changes]]) => changes.map(([now, instead]) => ({ file, tests, now, instead })));
const total = queue.length;
if (!total) { process.stderr.write('No file here has that name.\n'); process.exit(2); }
const say = (line) => process.stdout.write(`${line}\n`);
let wrong = 0;

async function one({ file, tests, now, instead }, number) {
  const copy = path.join(work, String(number));
  mkdirSync(copy);
  for (const part of ['addon', 'scripts', 'test', 'package.json', 'package-lock.json']) {
    cpSync(path.join(root, part), path.join(copy, part), { recursive: true });
  }
  const text = readFileSync(path.join(copy, file), 'utf8');
  if (!text.includes(now)) {
    wrong += 1;
    say(`NOT THERE  ${file}: ${now.trim()}`);
    return;
  }
  writeFileSync(path.join(copy, file), text.replace(now, () => instead));
  // One red row is all a breakage has to show, so the copy stops at the first.
  // A copy that ends badly with no red row is not taken for one.
  const { red, status } = await new Promise((resolve, reject) => {
    let found = false;
    let said = '';
    const child = spawn(process.execPath, ['--test-reporter=tap', tests], { cwd: copy, stdio: ['ignore', 'pipe', 'ignore'] });
    child.stdout.on('data', (data) => {
      said += data;
      if (!found && /^\s*not ok /m.test(said)) { found = true; child.kill(); }
    });
    child.on('error', reject).on('close', (code) => resolve({ red: found, status: code }));
  });
  if (!red && status !== 0) {
    wrong += 1;
    say(`NO ROW     ${file}: ${now.trim()} (ended with ${status})`);
  } else if (!red) {
    wrong += 1;
    say(`GREEN      ${file}: ${now.trim()}`);
  }
}

try {
  await Promise.all(Array.from({ length: TOGETHER }, async () => {
    while (queue.length) await one(queue.shift(), queue.length);
  }));
} finally {
  rmSync(work, { recursive: true, force: true });
}
say(`${total} breakages, ${total - wrong} red.`);
process.exitCode = wrong ? 1 : 0;
