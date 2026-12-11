import { spawn } from "node:child_process";
import process from "node:process";

const children = [];
let shuttingDown = false;

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  const timer = setTimeout(() => process.exit(code), 750);
  timer.unref();
}

function start(name, args) {
  const child = spawn(process.execPath, args, {
    stdio: "inherit",
    env: process.env,
  });
  child.on("exit", (code) => {
    if (!shuttingDown) {
      console.log(`[dev:all] ${name} stopped (${code ?? "signal"})`);
      shutdown(code ?? 1);
    }
  });
  children.push(child);
}

start("next", ["node_modules/next/dist/bin/next", "dev"]);
start("ws", ["node_modules/tsx/dist/cli.mjs", "server/ws-server.ts"]);

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));
