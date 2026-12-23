import { databaseSettings } from "../src/settings";

describe("database settings", () => {
    const toolforge = { TOOL_TOOLSDB_USER: "s12345", TOOL_TOOLSDB_PASSWORD: "p@ss:/word" };

    it("uses the tool's own database on Toolforge", () => {
        expect(databaseSettings(toolforge)).toEqual({ host: "tools.db.svc.wikimedia.cloud", user: "s12345", password: "p@ss:/word", database: "s12345__sage" });
    });

    it("puts an address given by hand first", () => {
        expect(databaseSettings({ ...toolforge, SAGE_DATABASE_URL: "mysql://a:b@c/d" })).toEqual({ uri: "mysql://a:b@c/d" });
    });
});
