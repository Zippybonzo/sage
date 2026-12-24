import { service } from "@sage/frontend";
import { isIPAddress } from "../../../common/src/wiki/users";
import { blockLength, BOARDS, findReport, isProtection, News, SKEW, Watch } from "../watch";

interface Block { user: string, timestamp: string, expiry: string, by?: string }

async function blocks(wikiID: string, watches: Watch[]): Promise<News[]> {
    const wanted = watches.filter(w => w.waiting.includes("blocked"));
    const accounts = wanted.filter(w => !isIPAddress(w.name));
    const groups = wanted.filter(w => isIPAddress(w.name)).map(w => [w]);
    for (let i = 0; i < accounts.length; i += 50) groups.push(accounts.slice(i, i + 50));

    const found = await Promise.all(groups.map(async group => {
        const ip = isIPAddress(group[0].name);
        const { query } = await service("wikis").query(wikiID, {
            action: "query", list: "blocks", bkprop: "user|timestamp|by|expiry", bklimit: "max",
            ...(ip ? { bkip: group[0].name } : { bkusers: group.map(w => w.name).join("|") }),
        });
        return group.flatMap((w): News[] => {
            const block = (query.blocks as Block[]).find(b => (ip || b.user === w.name) && new Date(b.timestamp).getTime() >= w.since - SKEW);
            return block ? [{ kind: w.kind, wikiID, name: w.name, event: "blocked", by: block.by, duration: blockLength(block.expiry, new Date(block.timestamp).getTime()) }] : [];
        });
    }));
    return found.flat();
}

async function reports(wikiID: string, watches: Watch[]): Promise<News[]> {
    const wanted = watches.filter(w => w.waiting.includes("reported"));
    if (wanted.length === 0) return [];
    const { query } = await service("wikis").query(wikiID, { action: "query", prop: "revisions", rvprop: "content", rvslots: "main", titles: BOARDS.join("|") });
    const boards: { title: string, text: string }[] = query.pages.map((p: any) => ({ title: p.title, text: p.revisions?.[0]?.slots?.main?.content ?? "" }));
    return wanted.flatMap(w => {
        for (const board of boards) {
            const report = findReport(board.text, w.name);
            if (report) return [{ kind: w.kind, wikiID, name: w.name, event: "reported" as const, board: board.title, by: report.by }];
        }
        return [];
    });
}

async function protections(wikiID: string, watches: Watch[]): Promise<News[]> {
    const found = await Promise.all(watches.filter(w => w.waiting.includes("protected")).map(async w => {
        const { query } = await service("wikis").query(wikiID, { action: "query", list: "logevents", letitle: w.name, leprop: "type|timestamp|user", lelimit: "10" });
        const entry = query.logevents.find((e: any) => isProtection(e, w.since));
        return entry ? [{ kind: w.kind, wikiID, name: w.name, event: "protected" as const, by: entry.user }] : [];
    }));
    return found.flat();
}

export async function check(watches: Watch[]): Promise<News[]> {
    const wikis = [...new Set(watches.filter(w => w.waiting.length > 0).map(w => w.wikiID))];
    const found = await Promise.all(wikis.flatMap(wikiID => {
        const here = watches.filter(w => w.wikiID === wikiID);
        return [blocks, reports, protections].map(look => look(wikiID, here).catch((e: Error): News[] => {
            console.warn("Could not check for follow-ups", e);
            return [];
        }));
    }));
    return found.flat().sort((a, b) => Number(a.event === "reported") - Number(b.event === "reported"));
}
