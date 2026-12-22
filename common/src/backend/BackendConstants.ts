import path from "path";
import fs from "fs";
import { SAGE_BACKEND_VERSION, SAGE_DEBUG } from "../Constants";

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

// The current domain, used for security and other things
export const SAGE_CURRENT_DOMAIN = SAGE_DEBUG ? `localhost:${process.env.PORT ?? 45990}` : "teyora.wmcloud.org";

// The current domain security policy (should ALWAYS be HTTPS for production)
export const SAGE_CURRENT_DOMAIN_POLICY = SAGE_DEBUG ? "http" : "https";

// Base URL, a combination of the current domain and the current domain policy
export const SAGE_CURRENT_BASE_URL = `${SAGE_CURRENT_DOMAIN_POLICY}://${SAGE_CURRENT_DOMAIN}`;

// User agent is required under new WMF UA policy or requests will be blocked
export const SAGE_BACKEND_USER_AGENT = `sage/${SAGE_BACKEND_VERSION} (https://github.com/zippybonzo/sage)`;

// Sentry DSN - PLEASE change this to your own DSN rather than the one in the repo
export const SAGE_BACKEND_SENTRY_DSN = "";