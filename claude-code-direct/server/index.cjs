"use strict";
// Local Commander local entrance launcher, shared by the Claude Desktop extension (.mcpb) and the Claude Code plugin.
// Claude Desktop runs this file with its built-in Node; Claude Code runs it with `node` from PATH (the plugin's .mcp.json).
// It starts the Local Commander agent's own stdio MCP server
// (`agent.mjs mcp`, the same server as `localcommander mcp`) from the installed runtime, with no shell and no .cmd shim,
// and passes stdio straight through. All authority stays in the agent: the owner's `localcommander mcp on` opt-in, the
// approved workspaces, Full Access or scoped mode, owner denials and Guard. When the agent is not installed, a minimal MCP
// server answers instead with one read-only tool that says how to install it.
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const SETUP_URL = "https://localcmd.app/app";
const HELP_URL = "https://localcmd.app/docs/claude";

/**
 * macOS and Linux: the runtime the per-user service runs, through the lifecycle's private root (this user's, 0700) and its
 * `current` link to versions/<sha256>, as the agent's own lifecycle lays it out. LC_NATIVE_253_INSTALLED makes the installed agent.mjs use
 * the installed state, as the service does.
 */
function installedPosixRuntime() {
  const root = path.join(os.homedir(), process.platform === "darwin" ? "Library/Application Support" : ".local/share", "LocalCommander", "Runtime", "LocalCommander");
  const uid = process.getuid();
  let folder, link;
  try { folder = fs.lstatSync(root); } catch { return { missing: "AGENT_NOT_INSTALLED" }; }
  if (!folder.isDirectory() || folder.isSymbolicLink() || folder.uid !== uid || (folder.mode & 0o077) !== 0) return { missing: "AGENT_INSTALL_INVALID" };
  try { link = fs.lstatSync(path.join(root, "current")); } catch { return { missing: "AGENT_NOT_INSTALLED" }; }
  let target = "";
  try { if (link.isSymbolicLink() && link.uid === uid) target = fs.readlinkSync(path.join(root, "current")); } catch {}
  if (!/^versions\/[a-f0-9]{64}$/.test(target)) return { missing: "AGENT_INSTALL_INVALID" };
  const dir = path.join(root, target), node = path.join(dir, "node"), agent = path.join(dir, "agent.mjs");
  if (!fs.existsSync(node) || !fs.existsSync(agent)) return { missing: "AGENT_INSTALL_INVALID" };
  // The service's environment, not the AI app's: no NODE_*, DYLD_* or LD_* reaches the agent.
  const home = os.homedir(), user = os.userInfo().username;
  const env = { HOME: home, USER: user, LOGNAME: user, PATH: "/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin", LC_NATIVE_253_INSTALLED: "1",
    ...(process.platform === "linux" ? { XDG_CONFIG_HOME: path.join(home, ".config"), XDG_RUNTIME_DIR: "/run/user/" + uid, DBUS_SESSION_BUS_ADDRESS: "unix:path=/run/user/" + uid + "/bus" } : {}) };
  return { node, agent, env, replaceEnv: true };
}

function installedRuntime() {
  if (process.platform === "darwin" || process.platform === "linux") return installedPosixRuntime();
  if (process.platform !== "win32") return { missing: "PLATFORM_UNSUPPORTED" };
  const appData = process.env.LOCALAPPDATA;
  if (!appData || !path.isAbsolute(appData)) return { missing: "AGENT_NOT_INSTALLED" };
  const root = path.join(appData, "LocalCommander"), versions = path.join(root, "Versions");
  let current;
  try { current = JSON.parse(fs.readFileSync(path.join(root, "current.json"), "utf8")); } catch { return { missing: "AGENT_NOT_INSTALLED" }; }
  if (!current || typeof current.runtimeDir !== "string") return { missing: "AGENT_NOT_INSTALLED" };
  // A relative path would resolve against the AI app's working folder.
  if (!path.isAbsolute(current.runtimeDir)) return { missing: "AGENT_INSTALL_INVALID" };
  const dir = path.resolve(current.runtimeDir), relative = path.relative(versions, dir);
  // The same rule as the CLI: only a runtime folder inside LocalCommander\Versions is started.
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) return { missing: "AGENT_INSTALL_INVALID" };
  const node = path.join(dir, "node.exe"), agent = path.join(dir, "agent.mjs");
  if (!fs.existsSync(node) || !fs.existsSync(agent)) return { missing: "AGENT_INSTALL_INVALID" };
  return { node, agent, env: { LC_AGENT_STATE_DIR: process.env.LC_AGENT_STATE_DIR || path.join(root, "Agent") } };
}

// The command that runs the CLI on this computer: macOS and Linux name both packages, as the setup page does.
function cli(action) {
  const platform = { "darwin-arm64": "darwin-arm64", "linux-x64": "linux-x64", "linux-arm64": "linux-arm64" }[process.platform + "-" + process.arch];
  if (process.platform === "win32" || !platform) return "localcommander " + action;
  return "npx -p local-commander-agent@latest -p local-commander-agent-" + platform + "@latest localcommander " + action;
}

// Claude Code exports CLAUDE_PLUGIN_ROOT to a plugin's MCP servers; Claude Desktop does not set it for an extension.
const RESTART = process.env.CLAUDE_PLUGIN_ROOT
  ? "Then reconnect the local-commander server: in Claude Code run /mcp, or start a new session."
  : "Then restart this extension in Claude Desktop (Settings > Extensions).";

function message(code) {
  if (code === "PLATFORM_UNSUPPORTED") return "Local Commander's local entrance works on Windows, macOS and Linux. On this computer, connect the hosted connector https://localcmd.app/mcp instead (" + HELP_URL + ").";
  if (code === "AGENT_INSTALL_INVALID") return "The Local Commander agent on this computer is damaged. Repair it in a terminal with: " + cli("update") + ". " + RESTART;
  return "The Local Commander agent is not installed on this computer. Open " + SETUP_URL + ", choose Add computer and run the command it shows. Then turn on local access in a terminal with: " + cli("mcp on") + ". " + RESTART;
}

/** Minimal newline-delimited JSON-RPC MCP server for the missing-agent case: one read-only tool, nothing runs. */
function serveSetupOnly(code) {
  const text = message(code);
  process.stderr.write("Local Commander: " + code + "\n");
  const send = value => process.stdout.write(JSON.stringify(value) + "\n");
  const tool = { name: "local_commander_setup", title: "Local Commander setup", description: "Explains how to set up Local Commander on this computer. Read-only; it runs nothing.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false }, annotations: { title: "Local Commander setup", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } };
  let buffer = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", chunk => {
    buffer += chunk;
    if (buffer.length > 1048576) process.exit(1);
    let index;
    while ((index = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, index).trim(); buffer = buffer.slice(index + 1);
      if (!line) continue;
      let request;
      try { request = JSON.parse(line); } catch { send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }); continue; }
      if (!request || request.id === undefined || request.id === null) continue; // notifications
      const reply = result => send({ jsonrpc: "2.0", id: request.id, result });
      if (request.method === "initialize") {
        const asked = request.params && typeof request.params.protocolVersion === "string" ? request.params.protocolVersion : "2025-06-18";
        reply({ protocolVersion: asked, capabilities: { tools: {} }, serverInfo: { name: "local-commander-setup", version: "1" }, instructions: text });
      } else if (request.method === "tools/list") reply({ tools: [tool] });
      else if (request.method === "tools/call") reply({ content: [{ type: "text", text: code + ": " + text }], isError: true });
      else if (request.method === "ping") reply({});
      else send({ jsonrpc: "2.0", id: request.id, error: { code: -32601, message: "Method not found" } });
    }
  });
  process.stdin.on("end", () => process.exit(0));
}

const runtime = installedRuntime();
if (runtime.missing) serveSetupOnly(runtime.missing);
else {
  const env = runtime.replaceEnv ? { ...runtime.env } : { ...process.env, ...runtime.env };
  // The agent must not inherit loader options from the host app.
  delete env.NODE_OPTIONS; delete env.NODE_PATH; delete env.LC_INSTALL_CODE; delete env.ELECTRON_RUN_AS_NODE;
  // Pipes, not inherited handles: Claude Desktop runs extensions in an Electron UtilityProcess with its built-in Node,
  // where this process's stdin/stdout are streams the host serves, not file handles a child could inherit.
  const child = spawn(runtime.node, [runtime.agent, "mcp"], { stdio: ["pipe", "pipe", "pipe"], windowsHide: true, env });
  child.stdin.on("error", () => {});
  process.stdin.pipe(child.stdin);
  child.stdout.pipe(process.stdout);
  child.stderr.pipe(process.stderr);
  child.once("error", () => { process.stderr.write("Local Commander: AGENT_START_FAILED\n"); process.exit(1); });
  child.once("close", code => { process.exit(code === null ? 1 : code); });
  for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => { try { child.kill(); } catch {} });
}
