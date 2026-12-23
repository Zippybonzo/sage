import { service } from "@sage/frontend";

export interface Found {
    pages: { title: string, snippet: string }[];
    user: { name: string, edits: number } | null;
}

export async function find(wikiID: string, text: string): Promise<Found> {
    const name = text.replace(/^user:/i, "").trim();
    const { query } = await service("wikis").query(wikiID, {
        action: "query",
        list: ["prefixsearch", "search", !/[#<>[\]|{}/@:]/.test(name) && "users"].filter(Boolean).join("|"),
        pssearch: text, pslimit: "5",
        srsearch: text, srlimit: "8", srnamespace: "*", srprop: "snippet",
        ususers: name, usprop: "editcount",
    });

    const pages = new Map<string, string>();
    for (const p of query.prefixsearch ?? []) pages.set(p.title, "");
    for (const p of query.search ?? []) pages.set(p.title, p.snippet);
    const user = query.users?.[0];
    return {
        pages: [...pages].map(([title, snippet]) => ({ title, snippet })).slice(0, 10),
        user: user?.userid ? { name: user.name, edits: user.editcount ?? 0 } : null,
    };
}

export function pieces(snippet: string): { text: string, match: boolean }[] {
    const body = new DOMParser().parseFromString(snippet, "text/html").body;
    return [...body.childNodes].map(n => ({ text: n.textContent ?? "", match: n instanceof Element && n.classList.contains("searchmatch") }));
}
