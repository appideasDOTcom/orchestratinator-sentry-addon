---
name: addon-kit
description: Run the public add-ons list's own tools (validate, pack, check, call) against an add-on folder, from a scratch copy, on the right Node. Use before saying an add-on is verified, after a change to its folder, and when making a pack to hand over.
---

# The list's tools

`validate`, `pack` and `check` have been run from this repo. `scripts/make-submission.sh
<number>` runs all three and bundles the result. `call` has not: what is said of it is
from the Jira and Trello add-ons' notes.

## Node 24 first

The tools stop on an older Node, and `npm test` can print nothing at all and look done.
The development Mac's default is 20, in every new shell. Put a 24
first on `PATH` for the command, and leave the machine's default alone:

```sh
N24=$(ls -d "$HOME"/.nvm/versions/node/v24.*/bin | tail -1); export PATH="$N24:$PATH"
```

## A copy to work in

The add-ons repository is read-only for this agent. From this repo's root, with it
checked out beside this one (otherwise clone
https://github.com/appideasDOTcom/orchestratinator-add-ons):

```sh
mkdir -p .scratch
rsync -a --delete --exclude .git ../orchestratinator-add-ons/ .scratch/orchestratinator-add-ons/
cd .scratch/orchestratinator-add-ons
```

**Use the public `main`'s tools.** The checkout beside this one can be on an older
`develop`. Seen on 2026-12-26: "shared_floors is not a field of manifest_version 1." for
an add-on that `main` passes. Look with `git -C ../orchestratinator-add-ons branch
--show-current`, and don't switch it: it isn't ours. `main` without touching it, from
this repo's root:

```sh
mkdir -p .scratch/list-main
git -C ../orchestratinator-add-ons archive origin/main | tar x -C .scratch/list-main
```

`make-submission.sh` does this by itself and prints the commit it took. That is `main` as
last fetched: compare it with the public one.

Copy again before each use: the tools change. `cd` carries over to the next
command, so go back to the root after.

## The tools

```sh
node tools/validate.mjs <folder>   # is it well formed? Starts a connector, calls no tool
node tools/pack.mjs <folder>       # writes add-ons/<id>/ and index.json in the copy
node tools/check.mjs               # the whole list, archives included
node tools/call.mjs <folder> <tool> '<arguments as JSON>' --set key=value
```

- **Good:** "Trello 1.1.1 (trello): 11 tools. Nothing wrong.", then the tools that
  run without asking, exit 0.
- **Bad:** `node tools/validate.mjs template` gives six lines and exit 1. Try it
  when you doubt the tools.
- **"Nothing wrong" means well formed.** It doesn't say that a tool works, that the
  README is true, or, for a sign-in, that the service has those tools. A misspelt
  name in `unless` passes.
- **`pack` can do nothing and still end with 0**: "already holds 1.2.0" means it
  kept what was there. Look for the line with the size and sha256. `--again` packs
  over a version that is not listed; never use it on one that is.
- **`call` is a real call**, so on a real account it needs the operator's yes each
  time. Pass a real key with `--set-env key=NAME`, never `--set`, which puts it on
  the command line. `--stand-in <port>` sends its requests to a server of your own.
  It is for a connector, not a sign-in.

Read exit codes bare: after `| tail` the code is `tail`'s.
