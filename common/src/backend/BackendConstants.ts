import path from "path";
import fs from "fs";
import { SAGE_BACKEND_VERSION } from "../Constants";

/*
 * These constants are kept separate from Constants.ts, since
 * they have server-side imports that webpack might bundle,
 * something that we don't want to happen.
 */

export const SAGE_ROOT_PATH = (() => {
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

// User agent is required under new WMF UA policy or requests will be blocked
export const SAGE_BACKEND_USER_AGENT = `sage/${SAGE_BACKEND_VERSION} (https://github.com/zippybonzo/sage)`;
