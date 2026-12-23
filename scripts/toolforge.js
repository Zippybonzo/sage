"use strict";

// Ran by the Toolforge build service for production

/* eslint-disable @typescript-eslint/no-var-requires */
const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
// "production" would leave out TypeScript, which the build needs
const run = (command, folder = ".") => execSync(command, { cwd: path.join(root, folder), stdio: "inherit", env: { ...process.env, NODE_ENV: "development" } });

run("npm ci --no-audit --no-fund", "frontend");
run("npm ci --no-audit --no-fund", "backend");
run("node scripts/build.js");

// Only the server's own packages are needed from here on
run("npm prune --omit=dev --no-audit --no-fund", "backend");
fs.rmSync(path.join(root, "frontend", "node_modules"), { recursive: true, force: true });
