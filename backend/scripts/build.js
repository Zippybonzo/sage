"use strict";

/* eslint-disable @typescript-eslint/no-var-requires */
const { exec } = require("child_process");
const path = require("path");
const fs = require("fs");

module.exports = (async () => {
    const begin = Date.now();

    const rootDir = (() => {
        const root = path.resolve("/");
        let currentPath = path.resolve(__dirname);

        while (!fs.existsSync(path.join(currentPath, ".sage-anchor"))) {
            if (currentPath === root)
                return null;
            else
                currentPath = path.resolve(currentPath, "..");
        }

        return currentPath;
    })();
    const srcDir = path.resolve(rootDir, "backend");
    const commonsDir = path.resolve(rootDir, "common");

    const runProcess = async (command, options, runOptions = {
        silent: false
    }) => {
        if (!runOptions.silent) console.log("-".repeat(60));
        const proc = exec(command, {
            cwd: srcDir,
            windowsHide: true,
            ...options
        });

        let stdout = Buffer.alloc(0);
        let stderr = Buffer.alloc(0);

        // noinspection JSUnresolvedFunction
        proc.stdout.on("data", function (d) {
            const data = typeof d === "string" ? Buffer.from(d) : d;

            if (!runOptions.silent)
                // noinspection JSUnresolvedFunction
                process.stdout.write(d);

            stdout = Buffer.concat([stdout, data]);
        });

        // noinspection JSUnresolvedFunction
        proc.stderr.on("data", function (d) {
            const data = typeof d === "string" ? Buffer.from(d) : d;

            if (!runOptions.silent)
                // noinspection JSUnresolvedFunction
                process.stderr.write(d);

            stderr = Buffer.concat([stderr, data]);
        });

        const code = await new Promise((res, rej) => {
            proc.on("exit", function (code) {
                if (code === 0) res(code);
                else rej(code);
            });
        }).catch(r => r);

        if (!runOptions.silent) console.log("-".repeat(60));
        return {
            code: code,
            stdout: stdout,
            stderr: stderr
        };
    };

    // Introduction

    if (require.main === module) {
        console.log();
        console.log(" ---- Sage Build Script ---- ");
        console.log("          (for backend)         ");
        console.log(" ------------------------------ ");
        console.log();
    }

    // Determine sage version
    const rwVersion = (/SAGE_BACKEND_VERSION\s?=\s?"(.*)";/g
        .exec(fs.readFileSync(path.resolve(commonsDir, "src", "Constants.ts")).toString("utf-8")))[1];

    // Determine git commit
    const gitHash = (await runProcess("git rev-parse HEAD", {}, {
        silent: true
    })).stdout.toString("utf-8").trim() || "unknown";

    const rwIdentifier = `${rwVersion}${
        process.env.NODE_ENV === "production" ? "p" : "d"
    }-${gitHash.substr(0, 6)}`;

    console.log(`Building for commit: ${gitHash.trim()}...`);
    console.log(`Sage (Backend) v${rwIdentifier}`);
    console.log();

    if (require.main === module) {
        console.log("Updating constants...");
        console.log();

        fs.writeFileSync(
            path.resolve(commonsDir, "src", "DynamicConstants.ts"),
            `export const SAGE_GIT_HASH = "${gitHash}";`
        );
    }

    const secretsDir = path.resolve(commonsDir, "src", "backend");
    if (!fs.existsSync(path.join(secretsDir, "BackendSecretConstants.ts")))
        fs.copyFileSync(path.join(secretsDir, "DEMOBackendSecretConstants.ts"), path.join(secretsDir, "BackendSecretConstants.ts"));

    // Change package.json version
    const packageJsonPath = path.resolve(srcDir, "package.json");
    fs.writeFileSync(packageJsonPath,
        fs.readFileSync(packageJsonPath)
            .toString("utf-8")
            .replace(/("version":\s?").+?(")/, `$1${rwVersion}$2`)
    );

    // npm dependency check
    console.log("Checking dependencies...");

    const npmDepCheck = (await runProcess("npm i --no-progress")).code;

    if (npmDepCheck !== 0) {
        console.error(`npm finished with code: \`${npmDepCheck}\`.`);
        console.error("Something bad must have happened. Please fix the issue before rebuilding.");

        process.exit(1);
    } else {
        console.log("Dependencies all OK.");
    }

    console.log("Compiling with tsc...");

    const tsc = (await runProcess("npx tsc", {
        cwd: srcDir
    })).code;

    if (tsc !== 0) {
        console.error(`tsc finished with code: \`${tsc}\`.`);
        console.error("Something bad must have happened. Please fix the issue before rebuilding.");

        process.exit(1);
    } else {
        console.log("TypeScript compiled.");
    }

    if (require.main === module) {
        console.log();
        console.log("Artifacts created. Ready to restart server.");
        console.log();

        for (let i = 0; i < 10; i++) console.log();

        console.log(`Build successfully completed after ${(Date.now() - begin) / 1000}s.`);
        console.log("Happy patrolling! ~~~~");
    }
})();