# Sentry

Lets your agents work with the errors in your Sentry projects: find what is failing, read what happened, fix it in your code, and keep the issue up to date as they go.

The tools are Sentry's own, from the server Sentry runs for AI agents. This add-on signs you in to it and gives your agents some of its tools. The add-on itself is not made or endorsed by Sentry. Sentry is a trademark of Functional Software, Inc.

## What it does

You can ask an agent to:

- **Find errors.** "What broke in the shop since yesterday?" "Which unresolved errors hit the most people?"
- **Read an issue and fix it.** Its stack trace, what the app's user did just before, the releases, browsers and environments it happens in, its comments, and related issues.
- **See what surrounds it.** Logs, traces and session replays, and which release brought it in.
- **Resolve, archive or reopen an issue**, now or in a release or commit. Set its priority, or assign it to a person or a team.
- **Comment** on an issue, and **link** it to a ticket or a pull request that already exists, where your organization has connected that service to Sentry.
- **Ask Seer**, Sentry's own AI, for the cause of an issue.
- **Set Sentry up in an app.** Find a project's DSN, the address your app sends errors to, or create a project, and read Sentry's documentation.

The add-on can't delete an issue, a comment or a project. It doesn't change alerts, monitors, dashboards, teams or a project that is already there.

## What agents do without asking

When you add Sentry from the public list, agents on the floors you choose search and read your projects, issues, events, logs, traces, replays and releases, and resolve, archive, reopen, prioritize, assign and comment on issues, **without asking you**. They **still ask** before they set when an archived issue comes back, before they link an issue to a ticket or remove a link, before they start Seer, and before they create a project.

Without asking, an agent can also:

- **Open what a Sentry link points to**, when it has the address or the id: a monitor, an alert, a dashboard, a snapshot, or a conversation someone had with an AI in your app, with what they wrote.
- **Archive an issue.** It leaves the list of unresolved issues and its alerts pause until it gets worse. You or an agent can reopen it.
- **Set an issue's priority.** Sentry then stops changing it by itself, and the activity an agent can read doesn't say what it was before.
- **Notify people.** Sentry can tell the people who follow an issue when it is resolved, assigned or commented on.
- **Change a ticket in another service.** If your organization has Sentry keep its issues in step with Jira or another tracker, resolving or assigning an issue can change the ticket there too.
- **Comment as you.** A reason an agent gives for a change is posted as a comment too. An agent can't change or delete a comment once it is there.
- **See people.** Your name and email address, the names and email addresses of a project's members, and what your apps send to Sentry about the people who use them, such as an IP address and a city.

Each change is in the issue's activity in Sentry under your name, marked "via MCP".

If you add Sentry from a zip or a folder, none of this applies: your agents ask as they do for any other tool.

**Text strangers write reaches your agents.** Almost everything in Sentry comes from your apps, and anyone who can cause an error in one can put words in it: an error message, a web address, a form field, a user's feedback. Those words can be meant to steer an agent, which can change issues as you and work in your code. Tick only the floors that need Sentry.

**It stays off floors that have guests.** Agents there don't get these tools, because they act as you, and Sentry's terms let only people who work for your organization use it. What agents already wrote on a floor stays there, and a guest you invite later can read it.

## Set it up

Press **Add and sign in**. Your browser opens Sentry's page. Choose what to allow there, and sign in. There is nothing to type here, and nothing to fill in under Settings.

What you don't allow on Sentry's page, your agents have no tool for. The sign-in also asks for access to change alerts, dashboards and teams. This add-on gives your agents no tool that changes those.

If its card later shows **Sign in**, you are no longer signed in. Press it to do the same again.

The agents act as you, and can see and change what you can in Sentry, as far as you allowed it.

**It works with Sentry's own cloud, sentry.io.** It can't reach a Sentry you host yourself.

## What it connects to

- **`sentry.dev`**: `mcp.sentry.dev`, Sentry's server for AI agents. It receives whatever the agent asked for: a search, the text of a comment, a project's name. When a search fails or finds nothing, that server can use an AI model to suggest a better one.
- **`sentry.io`**: where you sign in, in your browser.

This add-on holds no program of its own. Sentry can change what its tools do without a new version of this add-on.

## License

MIT
