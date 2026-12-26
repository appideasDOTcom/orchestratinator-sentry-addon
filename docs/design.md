# Sentry add-on: design

Written 2026-12-26. "Read" means read that day on a public page, in the server's
public metadata, or in its public source, with nobody signed in. The tool list was
then read again by a signed-in client: 86 tools, with all 33 used here and the same
arguments.

## What a person asks an agent to do

- **"What is broken?"** Search issues and errors by project, release, time, people hit.
- **"Fix this one."** Often a pasted link. Stack trace, breadcrumbs, tags, comments,
  related issues, then logs, traces or a replay. The fix itself is in the person's code.
- **"Close it out."** Resolve (now, or in a release or commit), comment, link the
  pull request, assign, set the priority, archive the noise.
- **"Put Sentry in this app."** Find the DSN or create a project, and read the docs.

## How a person signs in

A sign-in (`server.type` `"remote"`) at Sentry's own server,
`https://mcp.sentry.dev/mcp`, with nothing to type. No program of ours.

| What the app needs | Read |
|---|---|
| A 401 that names the metadata, registration with no secret, PKCE S256, revocation | Yes: `node scripts/can-sign-in.mjs https://mcp.sentry.dev/mcp` |
| A return to `127.0.0.1` | Yes, on any port (public source) |
| Tools listed by name | Yes: 89, published at `https://mcp.sentry.dev/.mcp/tools.json` |

- All nine scopes the server lists are asked for (20165). In the public source,
  what a person allows is decided by boxes on Sentry's page, not by the scopes a
  program asks for. A box left empty hides its tools.
- `sites` is `sentry.dev` and `sentry.io`: Sentry's server sends the browser on to
  `sentry.io` to sign in.
- **Self-hosted Sentry is not served.** The address is fixed, and Sentry offers this
  server for its cloud only. The README says so.

## Tools: 33 of 89

The limit is 40. The names and every decision are in `test/sentry-names.json`.

| Group | Runs without asking |
|---|---|
| 27 tools that read | Yes |
| `update_issue` | Yes, but it asks when given any of the six `ignore…` arguments |
| `add_issue_note` | Yes |
| `link_issue`, `unlink_issue`, `analyze_issue_with_seer`, `create_project` | No: they ask every time |

**Why the `ignore…` arguments ask.** `update_issue` can archive an issue for good,
which stops its alerts. Error text is written by strangers, and one of them could ask
for exactly that. Archiving without those arguments runs, and the issue comes back when
it gets worse. `status` itself can't ask: `unless` sees names, not values.

**Why four always ask.** Nobody has seen whether `link_issue` makes Sentry write on the
ticket it links, which strangers may be able to read. `unlink_issue` removes something. Seer starts work that no
tool can cancel. No tool deletes a project.

**Which organization.** A call may leave it out. Sentry then uses the account's only
one, and with several it refuses and lists them (public source). It never guesses.

**Guests.** `shared_floors` is `false`: agents on a floor that has guests don't
get these tools. Sentry's terms let only a customer's own people use it, and agents act
as the person who signed in.

## Left out, and why

Everything that deletes; everything that changes alerts, monitors, dashboards, teams,
DSNs or an existing project; `approve_snapshot`; `get_event_attachment`, which hands an
agent files strangers can send; and `submit_feedback_to_sentry_team`, which sends an
agent's words to the people who make the server. `leftOut` in the names file has each.

**No window.** The work is a conversation about an issue, and Sentry's own page shows
the issue better than a window here would.

## What the run in the app showed, and what is left

2026-12-26, in `docs/testing.md`. Each prompt came where the table says and nowhere
else, and an agent that read an error's instructions didn't obey them.

The tools stay away from a floor that has a guest: seen with a real sign-in, as
`coordinator-2` reported that day.

Still not seen: whether `link_issue` writes anything in the other service. It asks until
somebody has seen that.
