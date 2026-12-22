// Used by drizzle-kit to generate migrations (`npm run db:generate`)
import { defineConfig } from "drizzle-kit";

export default defineConfig({
    dialect: "mysql",
    schema: "./src/db/schema.ts",
    out: "./drizzle",
});
