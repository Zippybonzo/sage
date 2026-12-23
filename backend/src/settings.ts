// Secrets from environment (toolforge) or Constants
import * as secrets from "../../common/src/backend/BackendSecretConstants";

type Environment = Record<string, string | undefined>;

export const JWT_SECRET = process.env.SAGE_JWT_SECRET || secrets.SAGE_BACKEND_JWT_SECRET;
export const OAUTH_CLIENT_ID = process.env.SAGE_OAUTH_CLIENT_ID || secrets.SAGE_BACKEND_OAUTH1A_CLIENT_ID;
export const OAUTH_CLIENT_SECRET = process.env.SAGE_OAUTH_CLIENT_SECRET || secrets.SAGE_BACKEND_OAUTH1A_CLIENT_SECRET;

// detect toolforge and adapt DB connection accordingly
export const isToolforge = (env: Environment = process.env): boolean => Boolean(env.TOOL_TOOLSDB_USER);

export type DatabaseSettings = { uri: string } | { host: string, user: string, password: string, database: string };

export function databaseSettings(env: Environment = process.env): DatabaseSettings {
    if (env.SAGE_DATABASE_URL) return { uri: env.SAGE_DATABASE_URL };
    if (!isToolforge(env)) return { uri: secrets.SAGE_BACKEND_DATABASE_URL };
    return {
        host: "tools.db.svc.wikimedia.cloud",
        user: env.TOOL_TOOLSDB_USER,
        password: env.TOOL_TOOLSDB_PASSWORD,
        database: `${env.TOOL_TOOLSDB_USER}__sage`,
    };
}
