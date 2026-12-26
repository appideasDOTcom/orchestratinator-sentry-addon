---
name: make-the-addon
description: The path from nothing to a listed Sentry add-on, as the Jira and Trello add-ons learned it. Covers choosing a sign-in or a connector, getting the service's tool list, deciding which tools run without asking, the README, tests, a real run, submissions and the public list. Use when starting the add-on, naming its tools, writing its README, or preparing a version.
---

# Making the add-on

Steps 1 to 5 and the packing in 6 were done here on 2026-12-26. The audit and the
listing are what the Jira and Trello add-ons recorded. Correct it as each step is done here. The rules
are the add-ons repository's REFERENCE.md; this is what it does not say.

The Trello repo is the closest example of a sign-in. For a connector, start from
the list's `template/`, not from the Jira repo's `addon/`, which was replaced.

## 1. Sign-in or connector

Check in this order, from public pages, before any code:

1. Does Sentry document an MCP server that people sign in to?
2. Does it list its tools **by name**? A manifest can only name tools.
3. Can a program register itself with no secret, with PKCE S256 and a return to
   `127.0.0.1`? `node scripts/can-sign-in.mjs <address>` reads this
   from public metadata and signs in to nothing. Its yes is on paper: ask
   `coordinator-2` to run the app's own check. Before believing a no, read which
   part it names.
4. Can the scopes be held to what the tools need, and leave out deleting?
5. Only if one fails: a connector on the public REST API.

## 2. The tool list

Sentry publishes its list, arguments included: `npm run check:live`. Only a signed-in
client sees what a person is really given; `coordinator-2` has the script for that and
the operator presses. Keep the answer in `.captures/`, never in git: it is another
company's text.

- Look in the service's documentation for a longer list at another address or
  query. Jira's plain address hid tools that `?tools=all` names.
- Asking for some of the scopes can fail with no error: with 7 of Trello's 12, the
  page's Accept stayed disabled. Each try costs the operator a press, so don't
  narrow by trial.

## 3. Which tools, and which run without asking

- Name the few that do the job. Leave out any tool that runs other tools by name.
- For each tool that writes, read **every argument** and what it is used for, not
  the description, and never go by the service's `destructiveHint`. Does it
  replace something? Change who can see it? Take anything at all? REFERENCE.md has
  the table.
- `unless` sees which arguments are given, not their values. When one tool chooses
  by an `action` value, one action can't ask while another runs. Report what that
  leaves unasked; don't work round it.
- Write a decision for every argument in a names file and hold the manifest to it
  with a test: `test/sentry-names.json`, `test/check-names.mjs` and
  `test/manifest.test.mjs`. Jira and Trello both missed arguments at first.
- Hold the server's address, scopes and `sites` in a test too: a wrong one can mean
  nobody can sign in.

## 4. The README

- Hold each sentence to the manifest and to what was seen. QA's one high finding on
  Jira was a sentence that promised more than the manifest did.
- It has to say: what runs without asking and what still asks; what an agent can
  change or lose for good; that text other people write reaches agents; that guests
  on a floor act as the person who signed in; that the service can change its tools
  by itself.
- Name no button or menu nobody has seen. Use the words on the service's screens.

## 5. One real use, early

Get there with the smallest thing that works. Jira's connector passed every test
against a stand-in, and search failed on the first real site. Report "passes the
stand-in" and "seen on the real service" separately.

- A person signs in. Runs so far were made by `orchestratinator-desktop-dev`, with
  the add-on from a stand-in list: `everyday` has no effect from a zip or folder.
- The steps are in `docs/testing.md`: what to ask, the tool expected, the answer, and
  whether it should ask.
- Use awkward names: quotes, words of the search language, two things with one name.
- Write only to what the run made, in a place the operator named.
- "Nothing found" can mean a bad key. Prove who is signed in first.
- **Direct calls first, then the app.** `coordinator-2`'s script makes one call with a
  sign-in a person made, so most of what the tools do is known before an agent runs.
  Never open the file that holds the sign-in. Only the app shows prompts.
- Keep each answer in `.captures/run/`, one file a call. **They hold an email, an IP
  address and a DSN**: nothing from them goes in a tracked file unread.
- Judge what an agent changed by `get_issue_activity`: its changes are marked "(via
  MCP)". Setting a value an issue already has leaves no line there.
- With no `query`, `search_issues` looks for `is:unresolved` (its own default). Ask for
  `!is:unresolved` to see the archived and resolved ones. It takes no OR and no brackets.
- Test errors arrive within a minute: `scripts/send-test-error.mjs`.

## 6. Submission, audit, list

1. Raise `version` in `addon.json`. The operator picks the number for the list.
2. Set the same version in `package.json` and its lock (a test holds them together),
   then run the tests, lint, `check:live` and the breakage check. `sh
   scripts/make-submission.sh <n>` packs, bundles, gives both sums and shows what
   differs from the last one.
3. `send_file` it to `orchestratinator-add-ons` and `coordinator-2` with the sums,
   what changed, and what was seen for real and by whom.
4. `appideas-qa` audits before the release.
5. The public list is a pull request, which is git: the operator's, or done with
   their yes for that release. The Jira repo's `release-to-list` skill has the
   steps. **A listed version never changes**, its README included.
6. When it is listed: `README.md` here says "a draft and not on the public list yet", and
   `CLAUDE.md` has the state. Then the operator clears what `docs/testing.md` says is
   still standing in Sentry.

## 7. When something has to change

- **A QA finding.** Change `addon/` only for what QA asked. The README's promises are held
  word for word in `test/manifest.test.mjs`, and `test/breakages.mjs` breaks the same
  words: change all three. Then step 6 with the next submission number.
- **The version.** Before the listing, `coordinator-2` had a changed README keep the
  operator's number, so two archives carried 1.3.0. Name the right one by its sum. After
  the listing, any change needs a new version.
- **`check:live` goes red.** Sentry changed its tools. A new tool: use it or put it in
  `leftOut` with the reason. A new argument: read what it does, then decide whether it
  asks. A tool that is gone: it leaves the manifest, which needs a new version. Never
  edit the names file only to make it green.
- **A new real run** needs the operator to sign in again.
