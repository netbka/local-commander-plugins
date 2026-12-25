# Local Commander Direct

Let Claude work on the computer it runs on, through the Local Commander agent installed there. Claude Code talks to the agent directly over a local connection, with no round trip through localcmd.app for each call. It works only on this computer, in Claude Code (terminal, IDE extensions and the desktop app's Code tab); Cowork sessions that run on your computer can load local servers too, but this plugin has not been tried there yet. To reach your other computers, or to use Claude on the web and on your phone, use the hosted connector `https://localcmd.app/mcp` instead.

## What Claude can do with it

Inside the workspaces you approved, with your own user account's rights:

- read, search, write and move files, and move files to the trash (never deleted for good);
- run commands (builds, tests, package managers, PowerShell, shells, scripts), owner-registered project tasks and `package.json` scripts, with no command allowlist;
- type into interactive programs (a REPL, `ssh`, an installer prompt), follow long-running programs and stop them;
- use Git: status, diff, log, commit, push, fast-forward pull, switch branches, stash;
- read and write Excel, Word and PDF files;
- check services on this computer's localhost and read web pages.

These are the same file, Git, command and Office tools as the hosted connector, run on this computer.

## Limits that still apply

- **Your access choice.** Full Access works with your user account's rights; folders-only access keeps Claude inside the folders you chose. The restrictions and denials you set on this computer apply to every call.
- **Your opt-in.** Nothing listens until you run `localcommander mcp on` once on this computer, and the agent checks that switch again on every call. `localcommander mcp off` turns it off.
- **Guard.** While a Guard policy is set, local calls are refused.
- **Same user only.** The agent accepts only a process that proves a key from this user's protected agent state; other users of the computer cannot connect.

## What it cannot do

- It cannot reach other computers, and it does not work in claude.ai chat on the web or on your phone.
- It cannot give itself more access, change your restrictions or turn local access on for you.
- It does not click or type into windows; it works through commands, files and scripts.
- It is not a sandbox: a command runs with your user account's rights, like a program you start yourself.
- On macOS, interactive input to a running command is not supported yet.

## Before you start

1. Install the Local Commander agent: open https://localcmd.app/app, choose **Add computer**, run the command it shows and approve the pairing.
2. Turn on local access once, in a terminal on this computer:
   - Windows: `localcommander mcp on`
   - macOS and Linux: the two-package command from the setup page with `mcp on` at the end, for example `npx -p local-commander-agent@latest -p local-commander-agent-darwin-arm64@latest localcommander mcp on`
3. Node.js 20 or later must be on your PATH (the agent's installer needs it too).

Supported: Windows 11 x64 with agent 0.3.96 or later; macOS on Apple Silicon and Linux (x64, arm64) with agent 0.3.97 or later.

## Install

In Claude Code:

```
/plugin install local-commander-direct --marketplace netbka/local-commander-plugins
```

Then ask, for example: "Run the tests in this project and show me the failures."

## What this plugin runs

The plugin adds one local MCP server, `local-commander`. Claude Code starts `node ${CLAUDE_PLUGIN_ROOT}/server/index.cjs`, a short readable launcher in this folder. The launcher starts the agent already installed on this computer (`agent.mjs mcp` with that installation's own Node runtime, started directly rather than through a shell) and passes the conversation's tool calls to it. It downloads and installs nothing:

- Windows: the runtime named in `%LOCALAPPDATA%\LocalCommander\current.json`, only from `LocalCommander\Versions`.
- macOS and Linux: the runtime behind the `current` link of the agent's private per-user folder.

When the agent is not installed, the launcher starts a minimal server with one read-only tool, `local_commander_setup`, which explains how to install it and runs nothing. When local access is off, each call returns `LOCAL_ACCESS_DISABLED` with the command that turns it on.

## Privacy

The launcher sends nothing anywhere. The agent reports each local call to your localcmd.app account after it ends, for Activity (Direct calls) and statistics: a random ID for the call, the tool name, the internal ID of the access it used (Full Access or an approved folder; not a folder name or path), the name the AI app gives for itself, the start time, the duration, the result code and the exit code. File contents, paths, commands, arguments and output are not reported, reports are kept for 90 days, and reporting never delays or blocks a call. Commands you ask Claude to run, and tools such as `url_read`, `git_push` and `git_pull`, use this computer's network like any program you run.

Full policy: https://localcmd.app/privacy

## Links

- Setup guide: https://localcmd.app/docs/claude
- Help: https://localcmd.app/help
- Security: https://localcmd.app/security
- Support: https://localcmd.app/support
