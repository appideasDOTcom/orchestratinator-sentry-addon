// The other scripts in scripts/, each run as a person runs it. Those that ask a
// service ask a stand-in on this computer; nothing here leaves it.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const scripts = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts');

const run = (command, args, env = {}) => new Promise((resolve, reject) => {
  const child = spawn(command, args, { env: { ...process.env, ...env } });
  let said = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (data) => { said += data; });
  child.on('error', reject);
  child.on('close', (status) => resolve({ status, said }));
});

// Each row starts a program and waits, so four go at once.
describe('scripts', { concurrency: 4 }, () => {
  for (const number of ['five', '5a', '0', '08', '-1', '']) {
    test(`make-submission refuses "${number}" as a number before it does anything`, async () => {
      // The folder does not exist, so a number that got past the check says so.
      const { status, said } = await run('sh', [path.join(scripts, 'make-submission.sh'), number, '/no-such-folder']);
      assert.equal(status, 2, said);
      assert.match(said, /Give the submission number/);
    });
  }

  test('make-submission takes a number, and then looks for the list', async () => {
    const { status, said } = await run('sh', [path.join(scripts, 'make-submission.sh'), '10', '/no-such-folder']);
    assert.equal(status, 2, said);
    assert.match(said, /No add-ons repository at \/no-such-folder/);
  });

  // A stand-in that answers every request alike, and keeps what it was sent.
  async function standIn(status, answer, use) {
    const got = [];
    const server = http.createServer(async (request, response) => {
      let body = '';
      for await (const part of request) body += part;
      got.push({ url: request.url, headers: request.headers, body });
      response.writeHead(status);
      response.end(answer);
    });
    await new Promise((resolve) => { server.listen(0, '127.0.0.1', resolve); });
    try {
      return { ...await use(`127.0.0.1:${server.address().port}`), got };
    } finally {
      server.closeAllConnections();
      server.close();
    }
  }

  // Sentry's published list, as this repository's own names say it should be.
  const published = (change = () => {}) => {
    const { tools, leftOut } = JSON.parse(readFileSync(path.join(scripts, '..', 'test', 'sentry-names.json'), 'utf8'));
    const list = tools.map(({ name, asks = [], runs = [], required = [] }) => ({
      name,
      inputSchema: { properties: Object.fromEntries([...asks, ...runs].map((argument) => [argument, {}])), required },
    }));
    for (const name of Object.values(leftOut).flat()) list.push({ name, inputSchema: { properties: {} } });
    change(list);
    return JSON.stringify(list);
  };
  const live = (status, answer) => standIn(status, answer, (at) => run(process.execPath, [path.join(scripts, 'check-live.mjs'), `http://${at}/tools.json`]));

  test('check-live passes a published list that fits', async () => {
    const { status, said } = await live(200, published());
    assert.equal(status, 0, said);
    assert.match(said, /^89 tools at /m);
  });
  const changed = {
    'a new tool': [(list) => { list.push({ name: 'delete_issue', inputSchema: {} }); }, /tools nobody has decided on: delete_issue/],
    'a tool of ours gone': [(list) => { list.splice(list.findIndex(({ name }) => name === 'get_doc'), 1); }, /no longer has: get_doc/],
    'a left-out tool gone': [(list) => { list.splice(list.findIndex(({ name }) => name === 'create_dsn'), 1); }, /no longer has: create_dsn/],
    'a new argument on a tool that changes something': [(list) => { list.find(({ name }) => name === 'update_issue').inputSchema.properties.delete = {}; }, /update_issue: the lists differ on delete/],
  };
  for (const [name, [change, words]] of Object.entries(changed)) {
    test(`check-live fails on ${name}`, async () => {
      const { status, said } = await live(200, published(change));
      assert.equal(status, 1, said);
      assert.match(said, words);
    });
  }
  for (const [name, status, answer, words] of [
    ['a refusal', 403, '[]', /answered 403/],
    ['a page that is not JSON', 200, '<html>', /did not answer with JSON/],
    ['an empty list', 200, '[]', /did not answer with a list of tools/],
    ['JSON of another shape', 200, '{"tools":1}', /did not answer with a list of tools/],
    ['JSON that is only words', 200, '"no tools today"', /did not answer with a list of tools/],
  ]) {
    test(`check-live fails on ${name}`, async () => {
      const found = await live(status, answer);
      assert.equal(found.status, 1, found.said);
      assert.match(found.said, words);
    });
  }

  const send = (status, dsn) => standIn(status, '{}', (at) => run(process.execPath, [path.join(scripts, 'send-test-error.mjs')], { SENTRY_TEST_DSN: dsn(at) }));

  test('send-test-error sends whole envelopes to the project of the DSN, and prints no key', async () => {
    const { status, said, got } = await send(200, (at) => `http://examplekey@${at}/42`);
    assert.equal(status, 0, said);
    assert.equal(got.length, 4);
    assert.doesNotMatch(said, /examplekey/);
    for (const { url, headers, body } of got) {
      assert.equal(url, '/api/42/envelope/');
      assert.match(headers['x-sentry-auth'], /sentry_version=7.*sentry_key=examplekey/);
      const [head, item, event] = body.trimEnd().split('\n').map((line) => JSON.parse(line));
      assert.equal(head.event_id, event.event_id);
      assert.equal(item.type, 'event');
      assert.match(event.exception.values[0].value, /^Orchestratinator test: /);
    }
  });
  test('send-test-error stops at a refusal, and without a DSN sends nothing', async () => {
    const refused = await send(403, (at) => `http://examplekey@${at}/42`);
    assert.equal(refused.status, 1);
    assert.match(refused.said, /answered 403/);
    assert.equal(refused.got.length, 1);
    for (const dsn of [() => '', (at) => `http://${at}/42`, (at) => `http://examplekey@${at}/`, () => 'http://examplekey@sentry.example/42']) {
      const none = await send(200, dsn);
      assert.equal(none.status, 2, none.said);
      assert.equal(none.got.length, 0);
    }
  });
});
