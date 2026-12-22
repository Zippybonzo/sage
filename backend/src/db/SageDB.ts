// Connects and interfaces with MariaDB
// This is very much raw and shouldn't handle any logic, security, etc.

import path from "path";
import { drizzle, MySql2Database } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";
import { SAGE_ROOT_PATH } from "../../../common/src/backend/BackendConstants";
import { SAGE_BACKEND_DATABASE_URL } from "../../../common/src/backend/BackendSecretConstants";
import * as schema from "./schema";

export default class SageDB {
    public client: MySql2Database;
    private pool: mysql.Pool;

    // Connection function
    public async connect(): Promise<void> {
        this.pool = mysql.createPool({
            uri: process.env.SAGE_DATABASE_URL || SAGE_BACKEND_DATABASE_URL,
            charset: "utf8mb4",
        });
        this.client = drizzle(this.pool);

        // Create or update the tables. The database itself must already exist.
        await migrate(this.client, { migrationsFolder: path.resolve(SAGE_ROOT_PATH, "backend", "drizzle") });

        // Generate an action ID which is a random string for this start
        const actionID = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        await this.client.insert(schema.adminLog).values({
            sageActionID: actionID,
            username: "SageDB",
            userID: "SuperOverlord",
            action: "Server started - SageDB connected successfully",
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
