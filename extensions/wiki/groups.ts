import type { WikiSupportInfo } from "../../common/src/objects/WikiSupportMap";

export const PROJECT_KINDS = ["wikipedia", "wiktionary", "wikiquote", "wikibooks", "wikisource", "wikinews", "wikivoyage", "wikiversity", "other"] as const;
export type ProjectKind = typeof PROJECT_KINDS[number];

export interface ProjectGroup { kind: ProjectKind, wikis: string[] }
export interface LanguageGroup { code: string, name: string, nameEN: string, wikis: string[] }
export interface WikiGroups { projects: ProjectGroup[], languages: LanguageGroup[], wikis: string[] }

export function projectOf(id: string, wiki: WikiSupportInfo): ProjectKind {
    const site = new URL(wiki.url).hostname.split(".").slice(-2)[0];
    if (id.startsWith("test")) return "other";
    return PROJECT_KINDS.find(kind => kind === site) ?? "other";
}

export function groupWikis(support: Record<string, WikiSupportInfo>): WikiGroups {
    const projects = new Map<ProjectKind, string[]>(PROJECT_KINDS.map((kind): [ProjectKind, string[]] => [kind, []]));
    const languages = new Map<string, LanguageGroup>();
    const kinds = new Map<string, number>();
    for (const [id, wiki] of Object.entries(support)) {
        const kind = projectOf(id, wiki);
        kinds.set(id, PROJECT_KINDS.indexOf(kind));
        projects.get(kind).push(id);
        if (!wiki.langCode) continue;
        if (!languages.has(wiki.langCode)) languages.set(wiki.langCode, { code: wiki.langCode, name: wiki.langName, nameEN: wiki.langNameEN ?? wiki.langName, wikis: [] });
        languages.get(wiki.langCode).wikis.push(id);
    }
    const byKind = (a: string, b: string) => kinds.get(a) - kinds.get(b);
    const sorted = [...languages.values()].sort((a, b) => b.wikis.length - a.wikis.length || a.nameEN.localeCompare(b.nameEN));
    sorted.forEach(language => language.wikis.sort(byKind));
    const inLanguage = sorted.flatMap(language => language.wikis);
    const known = new Set(inLanguage);
    return {
        projects: [...projects].map(([kind, wikis]) => ({ kind, wikis })).filter(group => group.wikis.length > 0),
        languages: sorted,
        wikis: [...inLanguage, ...Object.keys(support).filter(id => !known.has(id))],
    };
}

export type Amount = "none" | "some" | "all";

export function amountOf(wikis: string[], chosen: ReadonlySet<string>): Amount {
    const count = wikis.filter(id => chosen.has(id)).length;
    return count === 0 ? "none" : count === wikis.length ? "all" : "some";
}

export const withWikis = (chosen: string[], wikis: string[]): string[] => [...new Set([...chosen, ...wikis])];

export function withoutWikis(chosen: string[], wikis: string[]): string[] {
    const gone = new Set(wikis);
    return chosen.filter(id => !gone.has(id));
}

export function condense(chosen: string[], groups: WikiGroups): WikiGroups {
    const here = new Set(chosen);
    const left = new Set(chosen);
    const take = (wikis: string[]) => wikis.forEach(id => left.delete(id));
    const projects = groups.projects.filter(group => group.wikis.length > 1 && amountOf(group.wikis, here) === "all");
    projects.forEach(group => take(group.wikis));
    const languages = groups.languages
        .filter(group => group.wikis.length > 1 && amountOf(group.wikis, here) === "all")
        .map(group => ({ ...group, wikis: group.wikis.filter(id => left.has(id)) }))
        .filter(group => group.wikis.length > 0);
    languages.forEach(group => take(group.wikis));
    return { projects, languages, wikis: chosen.filter(id => left.has(id)) };
}

export function matcher(typed: string): (texts: (string | undefined)[]) => boolean {
    const words = typed.toLocaleLowerCase().split(/\s+/).filter(Boolean);
    return texts => {
        const text = texts.filter(Boolean).join("\n").toLocaleLowerCase();
        return words.every(word => text.includes(word));
    };
}
