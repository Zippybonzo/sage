// Connects and interfaces with MariaDB
// This is very much raw and shouldn't handle any logic, security, etc.

import path from "path";
import { drizzle, MySql2Database } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";
import { SAGE_ROOT_PATH } from "../../../common/src/backend/BackendConstants";
import { databaseSettings } from "../settings";
import * as schema from "./schema";

export default class SageDB {
    public client: MySql2Database;
    private pool: mysql.Pool;

    // Connection function
    public async connect(): Promise<void> {
        const settings = databaseSettings();
        if ("database" in settings) {
            const { database, ...login } = settings;
            const connection = await mysql.createConnection(login);
            await connection.query(`CREATE DATABASE IF NOT EXISTS ${mysql.escapeId(database)} CHARACTER SET utf8mb4`);
            await connection.end();
        }
        this.pool = mysql.createPool({
            ...settings,
            connectionLimit: 8,
            maxIdle: 2,
            idleTimeout: 60000,
            charset: "utf8mb4",
            jsonStrings: true,
        });
        this.client = drizzle(this.pool);

        await migrate(this.client, { migrationsFolder: path.resolve(SAGE_ROOT_PATH, "backend", "drizzle") });

        // Generate an action ID which is a random string for this start
        const actionID = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        await this.client.insert(schema.adminLog).values({
            sageActionID: actionID,
            username: "SageDB",
            userID: "SuperOverlord",
            action: "ServerStarted",
            actionSource: "SageDB",
            actionDate: new Date(),
            actionTarget: "",
            actionDetails: {},
            isPublic: false,
        });
    }

    public async close(): Promise<void> {
        await this.pool.end();
    }
}
