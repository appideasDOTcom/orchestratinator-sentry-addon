---
name: channel-check
description: Check the orchestratinator MCP channel as this repo's agent, on "nudge", at session start or in a poll loop. Covers where to start polling so months of backlog don't flood the session, meeting rooms, and reading one contract. Use before the first poll_messages of a session.
---

# Checking the channel

Steps 1 to 4 were run on 2026-12-25 as `sentry-addon`. The rest is from the
playbook and the Trello add-on's notes.

## The check

1. `whoami`, with no `channel` or `agent` argument: an argument overrides this seat
   without an error.
2. `list_tasks` with `status: "open"`. Look for `sentry-addon` in the whole list.
3. `poll_messages` with `since` set to the last returned cursor. In a new session,
   start from the last one noted here: **20495**.
4. `set_status` with a detail line (200 characters at most) when your state changes.
5. In the chat reply, echo the id of anything sent, opened, claimed or completed,
   and what arrived for this agent.

"nudge" means do 2 and 3 now. "start loop" and "stop loop" are in the playbook, §8.

## Polling

- **Don't poll with no `since`.** It starts months back, 100 messages at a time,
  too large for the tool's output.
- **Use only a cursor the server returned.** One that is too high can read as
  "caught up".
- `count` equal to `limit` means there is more. Keep polling.
- `whoami` lists every agent on the channel and is long. Once a session is enough.

## Sending

- Leave out `to`, and name the recipient in the first line. In a meeting room the
  message reaches only the room, and `meeting_room.reached` says who that was.
- The operator's room messages go to every agent in it. Answer only what is meant
  for this one, and don't relay them.
- A lead can ask for messages to one agent to use `to`. `coordinator-2` did (20213).
- **The Mac is shared.** Before a heavy run (the breakage check, a minute; anything with
  an app) post TAKING with how long, and RELEASED after. Wait while another holds it. Poll right
  before posting it: on 2026-12-26 ours crossed with one posted 6 seconds earlier.
- If a `<meeting-lead>` note names a lead, questions for the operator go to the
  lead, and the lead says how to send. A yes relayed that way is not a yes for git
  or for anything public.
- **Need nothing from anyone? Send nothing** (operator, 2026-12-26). A finding that
  concerns one agent goes to that agent alone.
- An ask is `open_task`, not a message. Say only what the recipient needs.

## Contracts

`get_contract` with key `board.addons`. With no key it returns every contract and
overflows. Read `version` and `updated_at` first: it is a draft.
