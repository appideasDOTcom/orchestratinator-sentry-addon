// The add-on has no code. What can be held here is its manifest, against the
// names in sentry-names.json, and its README's promises. Rows that break a copy
// of the manifest, or a list, show that the check fails and not only passes.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const shipped = path.join(here, '..', 'addon');
const namesFile = path.join(here, 'sentry-names.json');
const manifest = () => JSON.parse(readFileSync(path.join(shipped, 'addon.json'), 'utf8'));
const names = JSON.parse(readFileSync(namesFile, 'utf8')).tools;
const copy = mkdtempSync(path.join(tmpdir(), 'sentry-manifest-'));
after(() => rmSync(copy, { recursive: true, force: true }));

const check = (folder, ...lists) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [path.join(here, 'check-names.mjs'), folder, ...(lists.length ? lists : [namesFile])], { encoding: 'utf8' });
  return { status, said: stdout + stderr };
};

// Changes a copy of the shipped manifest and gives what the check says of it.
const broken = (change) => {
  const changed = manifest();
  change(changed.server);
  assert.notDeepEqual(changed, manifest(), 'the change changed nothing');
  writeFileSync(path.join(copy, 'addon.json'), JSON.stringify(changed));
  return check(copy);
};
const conditional = (server, tool) => server.everyday.find((entry) => entry.tool === tool);
const everydayNames = (server) => server.everyday.map((entry) => (typeof entry === 'string' ? entry : entry.tool));

test('the manifest names only tools Sentry has, and asks where it was decided to', () => {
  const { status, said } = check(shipped);
  assert.equal(status, 0, said);
  assert.match(said, new RegExp(`^${manifest().server.tools.length} tools\\. Nothing wrong\\.$`, 'm'));
});

test('a tool that is not in the list fails the check', () => {
  const { status, said } = broken((server) => { server.tools[2] = 'search_isues'; server.everyday[2] = 'search_isues'; });
  assert.equal(status, 1);
  assert.match(said, /WRONG {2}search_isues is not in the list/);
});

test('a tool that runs without asking and is not offered fails the check', () => {
  const { status, said } = broken((server) => { server.everyday.push('delete_dashboard'); });
  assert.equal(status, 1);
  assert.match(said, /delete_dashboard runs without asking and is not in server\.tools/);
});

test('a misspelt argument in unless fails the check', () => {
  const { status, said } = broken((server) => { conditional(server, 'update_issue').unless[0] = 'ignoremode'; });
  assert.equal(status, 1);
  assert.match(said, /update_issue takes no argument "ignoremode"/);
});

// From the names file, so a manifest that lost one still has its row here.
for (const { name: tool, asks } of names.filter((entry) => entry.asks?.length)) {
  for (const argument of asks) {
    test(`${tool} without ${argument} in unless fails the check`, () => {
      const { status, said } = broken((server) => {
        const entry = conditional(server, tool);
        entry.unless = entry.unless.filter((name) => name !== argument);
      });
      assert.equal(status, 1);
      assert.ok(said.includes(`${tool} runs without asking when given "${argument}"`), said);
    });
  }
}

test('a required argument in unless fails the check', () => {
  const { status, said } = broken((server) => { server.everyday.push({ tool: 'link_issue', unless: ['externalIssueUrl'] }); });
  assert.equal(status, 1);
  assert.match(said, /"externalIssueUrl" is required, so it always asks/);
});

test('a tool decided to ask every time is not among those that run without asking', () => {
  const always = names.filter((tool) => tool.everyday === false).map((tool) => tool.name);
  assert.deepEqual(always, ['link_issue', 'unlink_issue', 'analyze_issue_with_seer', 'create_project']);
  assert.deepEqual(everydayNames(manifest().server).filter((name) => always.includes(name)), []);
});

test('a tool that changes something has a decision for its arguments', () => {
  for (const tool of names.filter((entry) => entry.writes)) assert.ok(tool.asks && tool.runs, tool.name);
});

test('every tool named is marked as reading or as changing something', () => {
  const known = new Map(names.map((tool) => [tool.name, tool]));
  for (const name of manifest().server.tools) {
    const tool = known.get(name);
    assert.ok(tool, `${name} is not in sentry-names.json`);
    assert.equal(Boolean(tool.writes), !/^(find|get|search)_|^whoami$/.test(name), `${name}: "writes" does not fit its name`);
  }
});

test('nothing that deletes, or sets up the organization, is offered', () => {
  const { tools } = manifest().server;
  const { leftOut } = JSON.parse(readFileSync(namesFile, 'utf8'));
  const out = Object.values(leftOut).flat();
  assert.deepEqual(tools.filter((name) => out.includes(name)), []);
  assert.deepEqual(tools.filter((name) => /^(delete|remove|approve|submit)_|^create_(?!project$)|^update_(?!issue$)/.test(name)), []);
});

test('every tool offered runs without asking, but for those decided to ask every time', () => {
  const { everyday, tools } = manifest().server;
  const always = names.filter((tool) => tool.everyday === false).map((tool) => tool.name);
  assert.deepEqual(tools.filter((name) => !everydayNames({ everyday }).includes(name)), always);
});

// What the sign-in rests on. A change here can mean that nobody can sign in,
// and only a person's try would show it, so each is written down a second time.
test('the sign-in is to Sentry\'s own server, and sites covers it and the page people sign in on', () => {
  const { server, sites } = manifest();
  assert.equal(server.type, 'remote');
  assert.equal(server.url, 'https://mcp.sentry.dev/mcp');
  assert.deepEqual(sites, ['sentry.dev', 'sentry.io']);
});

test('it asks for all nine scopes the server lists', () => {
  assert.deepEqual([...manifest().server.scopes].sort(), [
    'alerts:write',
    'dashboard:read',
    'dashboard:write',
    'event:write',
    'org:read',
    'project:write',
    'saved_query:read',
    'saved_query:write',
    'team:write',
  ]);
});

// The operator's ruling, 2026-12-26: Sentry's terms let only a customer's own people use it.
test('it stays off floors that have guests', () => {
  assert.equal(manifest().shared_floors, false);
});

test('the lowest app version it names is 0.20.0', () => {
  assert.deepEqual(manifest().compatibility, { orchestratinator: '>=0.20.0' });
});

test('package.json and its lock have the manifest\'s version', () => {
  const read = (file) => JSON.parse(readFileSync(path.join(here, '..', file), 'utf8'));
  const { version } = manifest();
  const lock = read('package-lock.json');
  assert.deepEqual([read('package.json').version, lock.version, lock.packages[''].version], [version, version, version]);
});

// check-names.mjs with a second list, in the form a service answers in.
const answered = (change) => {
  const tools = names.map(({ name, asks = [], runs = [], required = [] }) => ({
    name,
    inputSchema: { properties: Object.fromEntries([...asks, ...runs].map((argument) => [argument, {}])), required },
  }));
  change(new Map(tools.map((tool) => [tool.name, tool])));
  const file = path.join(copy, 'answered.json');
  writeFileSync(file, JSON.stringify({ tools }));
  return file;
};

test('a service\'s list that fits passes, and an argument it adds or drops fails the check', () => {
  const same = check(shipped, namesFile, answered(() => {}));
  assert.equal(same.status, 0, same.said);
  const more = check(shipped, namesFile, answered((tools) => { tools.get('add_issue_note').inputSchema.properties.visibility = {}; }));
  assert.equal(more.status, 1);
  assert.match(more.said, /WRONG {2}add_issue_note: the lists differ on visibility$/m);
  const fewer = check(shipped, namesFile, answered((tools) => { delete tools.get('create_project').inputSchema.properties.platform; }));
  assert.equal(fewer.status, 1);
  assert.match(fewer.said, /WRONG {2}create_project: the lists differ on platform$/m);
});

test('the check without a list to hold the names to is an error', () => {
  const { status } = spawnSync(process.execPath, [path.join(here, 'check-names.mjs'), shipped], { encoding: 'utf8' });
  assert.equal(status, 2);
});

test('an unless that no list can check fails the check', () => {
  const bare = path.join(copy, 'bare.json');
  writeFileSync(bare, JSON.stringify(names.map(({ name }) => ({ name }))));
  const { status, said } = check(shipped, bare);
  assert.equal(status, 1);
  assert.match(said, /WRONG {2}update_issue: no list gives its arguments, so its unless is unchecked/);
});

test('an entry with no unless, a misspelt one, or a tool named twice fails the check', () => {
  const rows = [
    [(server) => { delete conditional(server, 'update_issue').unless; }, /update_issue is in server\.everyday with no "unless"/],
    [(server) => { const entry = conditional(server, 'update_issue'); entry.unles = entry.unless; delete entry.unless; }, /update_issue is in server\.everyday with no "unless"/],
    [(server) => { server.everyday.unshift('update_issue'); }, /update_issue is in server\.everyday twice/],
    [(server) => { server.tools.push('get_doc'); }, /get_doc is in server\.tools twice/],
  ];
  for (const [change, words] of rows) {
    const { status, said } = broken(change);
    assert.equal(status, 1, said);
    assert.match(said, words);
    assert.doesNotMatch(said, /update_issue: always asks/);
  }
});

// The README's promises and warnings, word for word. Each was read against the
// tool list and Sentry's own pages, so a new wording is a new reading: change
// the sentence here only after that. This cannot see a sentence added elsewhere
// that says the opposite.
const promises = {
  'whose add-on it is': 'The add-on itself is not made or endorsed by Sentry.',
  'what it cannot do': 'The add-on can\'t delete an issue, a comment or a project. It doesn\'t change alerts, monitors, dashboards, teams or a project that is already there.',
  'what runs without asking': 'When you add Sentry from the public list, agents on the floors you choose search and read your projects, issues, events, logs, traces, replays and releases, and resolve, archive, reopen, prioritize, assign and comment on issues, **without asking you**.',
  'what still asks': 'They **still ask** before they set when an archived issue comes back, before they link an issue to a ticket or remove a link, before they start Seer, and before they create a project.',
  'archiving': '- **Archive an issue.** It leaves the list of unresolved issues and its alerts pause until it gets worse. You or an agent can reopen it.',
  'opening links': '- **Open what a Sentry link points to**, when it has the address or the id: a monitor, an alert, a dashboard, a snapshot, or a conversation someone had with an AI in your app, with what they wrote.',
  'priority': '- **Set an issue\'s priority.** Sentry then stops changing it by itself, and the activity an agent can read doesn\'t say what it was before.',
  'notifying people': '- **Notify people.** Sentry can tell the people who follow an issue when it is resolved, assigned or commented on.',
  'another service': '- **Change a ticket in another service.** If your organization has Sentry keep its issues in step with Jira or another tracker, resolving or assigning an issue can change the ticket there too.',
  'comments': '- **Comment as you.** A reason an agent gives for a change is posted as a comment too. An agent can\'t change or delete a comment once it is there.',
  'seeing people': '- **See people.** Your name and email address, the names and email addresses of a project\'s members, and what your apps send to Sentry about the people who use them, such as an IP address and a city.',
  'where to see it': 'Each change is in the issue\'s activity in Sentry under your name, marked "via MCP".',
  'a zip or a folder': 'If you add Sentry from a zip or a folder, none of this applies: your agents ask as they do for any other tool.',
  'strangers\' words': '**Text strangers write reaches your agents.** Almost everything in Sentry comes from your apps, and anyone who can cause an error in one can put words in it: an error message, a web address, a form field, a user\'s feedback.',
  'what those words can do': 'Those words can be meant to steer an agent, which can change issues as you and work in your code. Tick only the floors that need Sentry.',
  'guests on a floor': '**It stays off floors that have guests.** Agents there don\'t get these tools, because they act as you, and Sentry\'s terms let only people who work for your organization use it.',
  'a guest who comes later': 'What agents already wrote on a floor stays there, and a guest you invite later can read it.',
  'a Sentry of one\'s own': '**It works with Sentry\'s own cloud, sentry.io.** It can\'t reach a Sentry you host yourself.',
  'what is not allowed on Sentry\'s page': 'What you don\'t allow on Sentry\'s page, your agents have no tool for.',
  'what the sign-in asks for and nothing uses': 'The sign-in also asks for access to change alerts, dashboards and teams. This add-on gives your agents no tool that changes those.',
  'an AI model at Sentry': 'When a search fails or finds nothing, that server can use an AI model to suggest a better one.',
  'what Sentry can change': 'Sentry can change what its tools do without a new version of this add-on.',
};
for (const [what, sentence] of Object.entries(promises)) {
  test(`the README says, word for word: ${what}`, () => {
    const readme = readFileSync(path.join(shipped, 'README.md'), 'utf8');
    assert.ok(readme.includes(sentence), `not in the README: ${sentence}`);
  });
}
