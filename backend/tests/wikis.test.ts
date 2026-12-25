import { WikiSupport } from "../src/info/wikis/WikiSupport";
import { amountOf, condense, groupWikis, matcher, withoutWikis, withWikis } from "../../extensions/wiki/groups";
import { expand, feedWikis, hasWiki } from "../../common/src/wiki/scope";

const groups = groupWikis(WikiSupport);
const project = (kind: string) => groups.projects.find(p => p.kind === kind).wikis;
const language = (code: string) => groups.languages.find(l => l.code === code).wikis;

describe("choosing wikis", () => {
    it("puts every wiki in one project, and lists each once", () => {
        const all = Object.keys(WikiSupport);
        expect(groups.projects.flatMap(p => p.wikis).sort()).toEqual([...all].sort());
        expect([...groups.wikis].sort()).toEqual([...all].sort());
        expect(project("wikipedia")).toEqual(expect.arrayContaining(["enwiki", "dewiki"]));
        expect(project("wiktionary")).toContain("enwiktionary");
        expect(project("other")).toEqual(expect.arrayContaining(["commonswiki", "wikidatawiki"]));
        expect(language("de")).toEqual(expect.arrayContaining(["dewiki", "dewiktionary", "dewikibooks"]));
    });

    it("adds and removes whole projects and languages without repeating a wiki", () => {
        const chosen = withWikis(withWikis(["dewiki"], project("wikipedia")), language("de"));
        expect(new Set(chosen).size).toBe(chosen.length);
        expect(amountOf(project("wikipedia"), new Set(chosen))).toBe("all");
        expect(amountOf(project("wiktionary"), new Set(chosen))).toBe("some");
        expect(amountOf(project("wiktionary"), new Set(withoutWikis(chosen, language("de"))))).toBe("none");
    });

    it("sums up a long list as projects, languages and single wikis, losing none", () => {
        const chosen = withWikis(withWikis(project("wikibooks"), language("de")), ["frwiki"]);
        const { projects, languages, wikis } = condense(chosen, groups);
        expect(projects.map(p => p.kind)).toEqual(["wikibooks"]);
        expect(languages.map(l => l.code)).toEqual(["de"]);
        expect(wikis).toEqual(["frwiki"]);
        expect(new Set([...projects.flatMap(p => p.wikis), ...languages.flatMap(l => l.wikis), ...wikis])).toEqual(new Set(chosen));
    });

    it("finds a wiki by any of its words", () => {
        expect(matcher("german wikib")(["Deutsch", "German", "Wikibooks"])).toBe(true);
        expect(matcher("german wikib")(["Deutsch", "German", "Wikipedia"])).toBe(false);
        expect(matcher("  ")(["x"])).toBe(true);
    });
});

describe("patrolling every wiki", () => {
    it("covers any wiki, and follows the workspace in feeds", () => {
        expect(hasWiki(["*"], "frwiki")).toBe(true);
        expect(hasWiki(["enwiki"], "frwiki")).toBe(false);
        expect(hasWiki(undefined, "frwiki")).toBe(false);
        expect(expand(["*"], ["a", "b"])).toEqual(["a", "b"]);
        expect(feedWikis(["*"], ["a", "b"])).toEqual(["a", "b"]);
        expect(feedWikis(["b", "gone"], ["a", "b"])).toEqual(["b"]);
    });
});
