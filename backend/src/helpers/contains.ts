import { AnyColumn, SQL, sql } from "drizzle-orm";

export default function contains(column: AnyColumn, text: unknown): SQL {
    const escaped = String(text ?? "").slice(0, 100).toLowerCase().replace(/[%_\\]/g, "\\$&");
    return sql`lower(${column}) like ${`%${escaped}%`}`;
}
