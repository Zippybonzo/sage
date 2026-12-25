// Action operation definitions
import { HttpError } from "@sage/backend";
import { ActionID, breaksEvidence, breaksTemplate, EXPIRIES, PROTECTION_LEVELS } from "../shared";
import { isUnregistered } from "../../../common/src/wiki/users";
import { BLOCK_REASONS, BlockNotice, blockNotice, NAMESPACES, userKind } from "../enwiki/blocks";
import { CRITERIA, criterionFits, FieldValues, isComplete, PageFacts, proposalFits, proposalNotice, proposalTag, speedyNotice, speedyTag } from "../enwiki/deletion";
import { PROTECTION_REASONS, PROTECTION_REQUESTS, PROTECTION_TAGS, ProtectionGroup } from "../enwiki/protection";
import { editWarReport, ReportedEdit, sockpuppetReport, USERNAME_PROBLEMS, usernameReport, VANDALISM_REASONS, vandalismReport } from "../enwiki/reports";
import { WARNINGS, warningWikitext } from "../enwiki/warnings";

export interface WikiAPI {
    get(params: Record<string, string>): Promise<any>;
    post(params: Record<string, string>, token?: "csrf" | "rollback" | "patrol"): Promise<any>;
}

export interface ActionInput {
    wikiID?: string;
    pageTitle?: string;
    revisionID?: number;
    user?: string;
    options: Record<string, any>;
    practice?: boolean;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const SIGNATURE = "([[toolforge:sage|Sage]])"; // This link works from every wiki
const MAX_SUMMARY = 499; // The wiki cuts off anything longer

const textOf = (value: unknown, max = 400) => String(value ?? "").replace(/[\r\n]+/g, " ").trim().slice(0, max);

function reasonOf(input: ActionInput, required = false): string {
    const reason = textOf(input.options.reason);
    if (required && !reason) throw new HttpError(400, "actions:errors.giveReason");
    return reason;
}

function expiryOf(input: ActionInput): string {
    const { expiry } = input.options;
    if (!EXPIRIES.includes(expiry) && !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(expiry)) throw new HttpError(400, "actions:errors.chooseHowLongShould");
    return expiry;
}

function requirePlain(text: string): string {
    if (/[[\]{}|<>#\r\n]/.test(text)) throw new HttpError(400, "actions:errors.nameCannotUsedHere");
    return text;
}

function templateText(value: unknown, max = 400): string {
    const text = textOf(value, max);
    if (breaksTemplate(text)) throw new HttpError(400, "actions:errors.additionalTextCannotContain");
    return text;
}

function evidenceText(value: unknown, max = 3000): string {
    const text = String(value ?? "").replace(/\r\n?/g, "\n").replace(/\s*~{3,5}\s*$/, "").trim().slice(0, max);
    if (breaksEvidence(text)) throw new HttpError(400, "actions:errors.badEvidence");
    return text;
}

function names(value: unknown, max: number): string[] {
    if (value === undefined) return [];
    if (!Array.isArray(value) || value.length > max || !value.every(v => typeof v === "string" && v.trim() && v.length <= 255)) throw new HttpError(400, "actions:errors.listCannotUsedHere");
    return value.map(v => requirePlain(v.trim()));
}

function summary(text: string, input: ActionInput): string {
    const room = MAX_SUMMARY - text.length - SIGNATURE.length - 3;
    const reason = reasonOf(input).slice(0, Math.max(room, 0));
    return `${text}${reason ? `: ${reason}` : ""} ${SIGNATURE}`;
}

const has = (list: object, key: unknown): key is string => typeof key === "string" && Object.prototype.hasOwnProperty.call(list, key);

function choice<T>(list: Record<string, T>, key: unknown): T {
    if (!has(list, key)) throw new HttpError(400, "actions:errors.chooseOneOptions");
    return list[key];
}

function key<T extends string>(list: Record<T, unknown>, chosen: unknown): T {
    if (!has(list, chosen)) throw new HttpError(400, "actions:errors.chooseFromOptions");
    return chosen as T;
}

function choices<T extends string>(list: Record<T, unknown>, keys: unknown): T[] {
    if (!Array.isArray(keys) || !keys.every(k => has(list, k))) throw new HttpError(400, "actions:errors.chooseFromOptions");
    return [...new Set(keys as T[])];
}

const contribs = (user: string) => `[[Special:Contributions/${user}|${user}]]`;
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const watching = ({ options }: ActionInput): Record<string, string> =>
    options.watchlist === "watch" || options.watchlist === "nochange" ? { watchlist: options.watchlist } : {};

const isEnglish = (i: ActionInput) => i.wikiID === "enwiki";

function isGoodFaith(i: ActionInput): boolean {
    if (i.options.goodFaith !== true) return false;
    if (!isEnglish(i)) throw new HttpError(400, "actions:errors.chooseFromOptions");
    return true;
}

const GOOD_FAITH = "[[WP:AGF|good faith]]";

async function caseTitle(api: WikiAPI, title: string): Promise<string> {
    const { query } = await api.get({ action: "query", prop: "info", titles: title, redirects: "1" });
    if (!query?.redirects?.length) return title;
    const target: string = query.pages?.[0]?.title ?? "";
    if (!target.startsWith("Wikipedia:Sockpuppet investigations/")) throw new HttpError(409, "actions:errors.caseRedirects");
    return target;
}

// Other wikis have their own wording, in their own language. Empty if it cannot be read, which leaves the wiki to write it.
async function localSummary(api: WikiAPI, message: "revertpage" | "undo-summary", args: string[], i: ActionInput): Promise<string> {
    const { query } = await api.get({ action: "query", meta: "siteinfo", siprop: "general" });
    if (!query?.general?.lang) return "";
    const data = await api.get({ action: "query", meta: "allmessages", ammessages: message, amlang: query.general.lang, amenableparser: "1", amargs: args.join("|") });
    const text: string = data.query?.allmessages?.[0]?.content ?? "";
    return text && summary(text.trim().replace(/[;:,.]$/, ""), i);
}

interface NoticeboardEntry {
    board: string;
    alsoCheck?: string[];
    templates: string;
    name: string;
    text: string;
    about: string;
}

async function addToNoticeboard(api: WikiAPI, { board, alsoCheck = [], templates, name, text, about }: NoticeboardEntry) {
    const data = await api.get({ action: "query", prop: "revisions", rvprop: "content", rvslots: "main", titles: [board, ...alsoCheck].join("|") });
    const listed = new RegExp(`\\{\\{\\s*(?:${templates})\\s*\\|\\s*(?:1\\s*=\\s*)?${escapeRegExp(name).replace(/[ _]/g, "[ _]")}\\s*[|}]`, "i");
    const found = (data.query?.pages ?? []).find((p: any) => listed.test(p.revisions?.[0]?.slots?.main?.content ?? ""));
    if (found) throw new HttpError(409, "actions:errors.alreadyListed", { name, page: found.title });
    return api.post({ action: "edit", title: board, nocreate: "1", appendtext: text, summary: `${about} ${SIGNATURE}` });
}

async function addOnce(api: WikiAPI, title: string, name: string, about: string, params: Record<string, string>) {
    const comment = `${about} ${SIGNATURE}`;
    const data = await api.get({ action: "query", prop: "revisions", rvprop: "comment", rvlimit: "50", rvend: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), titles: title });
    if ((data.query?.pages?.[0]?.revisions ?? []).some((r: any) => r.comment === comment)) throw new HttpError(409, "actions:errors.alreadyListed", { name, page: title });
    return api.post({ action: "edit", title, ...params, summary: comment });
}

const asName = (name: string) => { const clean = name.replace(/[_ ]+/g, " ").trim(); return clean.charAt(0).toUpperCase() + clean.slice(1); };

async function leaveMessage(api: WikiAPI, user: string, text: string, about: string, heading?: string | null, extra: Record<string, string> = {}) {
    let talk = `User talk:${requirePlain(user)}`;
    const { query } = await api.get({ action: "query", prop: "info", titles: talk, redirects: "1" });
    if (query?.redirects?.length) {
        const [target] = query.pages ?? [];
        if (target?.ns !== 3) throw new HttpError(409, "actions:errors.talkRedirects");
        talk = target.title;
    }
    const now = new Date();
    const month = `${MONTHS[now.getUTCMonth()]} ${now.getUTCFullYear()}`;
    let place: Record<string, string> = { appendtext: heading === null ? `\n\n${text}` : `\n\n== ${heading ?? month} ==\n\n${text}` };
    if (heading === undefined) {
        const data = await api.get({ action: "parse", page: talk, prop: "sections" });
        const section = (data.parse?.sections ?? []).filter((s: any) => s.line === month && String(s.level) === "2" && /^\d+$/.test(s.index)).pop();
        if (section) place = { section: section.index, appendtext: `\n\n${text}` };
    }
    return api.post({ action: "edit", title: talk, ...place, ...extra, summary: `${about} ${SIGNATURE}` });
}

interface Page extends PageFacts { content: string, model: string, revid: number, timestamp: string }

async function readPage(api: WikiAPI, title: string): Promise<Page> {
    const data = await api.get({ action: "query", prop: "info|revisions", rvprop: "ids|timestamp|content", rvslots: "main", titles: title });
    const page = data.query?.pages?.[0];
    if (page?.missing) throw new HttpError(404, "actions:errors.pageDoesNotExist");
    const revision = page?.revisions?.[0];
    if (data.query && typeof revision?.slots?.main?.content !== "string") throw new HttpError(502, "actions:errors.pageNotRead");
    return {
        title, ns: page?.ns ?? 0, redirect: Boolean(page?.redirect), content: revision?.slots?.main?.content ?? "", model: page?.contentmodel ?? "wikitext",
        revid: revision?.revid ?? 0, timestamp: revision?.timestamp ?? "",
    };
}

const savePage = (api: WikiAPI, page: Page, text: string, about: string) =>
    api.post({ action: "edit", title: page.title, text, nocreate: "1", baserevid: String(page.revid), summary: `${about} ${SIGNATURE}` });

const FIRST_TEMPLATES = /^(?:\s*\{\{\s*(?:short description|displaytitle|lowercase title|italic title|hatnote|about|about-distinguish|for|for multi|further|redirect|redirect-distinguish|distinguish|other uses|other people|other places|use \w+ (?:dates|english)|good article|featured article|featured list)\s*(?:\|[^{}]*)?\}\}[ \t]*\n?)+/i;

function insertNotice(content: string, notice: string): string {
    if (notice.startsWith("<noinclude>")) return notice + content;
    const before = FIRST_TEMPLATES.exec(content)?.[0] ?? "";
    return `${before}${before && !before.endsWith("\n") ? "\n" : ""}${notice}\n${content.slice(before.length)}`;
}

const SPEEDY_TAG = /\{\{\s*(?:(?:db|delete)\s*|db-[^|{}]*|speedy deletion[^|{}]*)(?:\||\}\})/i;
const DISCUSSION_TAG = /\{\{\s*(article for deletion\/dated|proposed deletion\/dated(?: files)?|prod blp\/dated|template for discussion\/dated|[cfm]fd)\s*(?:\||\}\})|#invoke:RfD/i;
const PP = "\\{\\{\\s*pp(-[^{}|]*|\\s*)(?:\\|[^{}]*)?\\}\\}";
const PROTECTION_TAG = new RegExp(`(?:<noinclude>\\s*${PP}\\s*</noinclude>|${PP})([ \\t]*\\n)?`, "gi");

const tagKind = (name: string) => /^(?:pp)?-pc/i.test(name) ? "pending" : /^(?:pp)?-move/i.test(name) ? "move" : "edit";

function removeProtectionTags(content: string, kinds: string[]): string {
    return content.replace(PROTECTION_TAG, (all, wrapped, plain, end = "", at) => {
        if (!kinds.includes(tagKind((wrapped ?? plain).trim()))) return all;
        return at === 0 || content[at - 1] === "\n" ? "" : end;
    });
}

const asCode = (text: string) => {
    let equals = "";
    while (text.includes(`]${equals}]`)) equals += "=";
    return `require('Module:Module wikitext')._addText([${equals}[${text}]${equals}]);`;
};

function fieldValues(value: unknown, ids: string[]): FieldValues {
    const given = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
    return Object.fromEntries(ids.filter(id => has(given, id)).map(id => [id, templateText(given[id], 500)]));
}

async function nobodyElseSince(api: WikiAPI, i: ActionInput): Promise<void> {
    const { query } = await api.get({ action: "query", prop: "revisions", rvprop: "ids|user", rvlimit: "50", rvendid: String(i.revisionID), titles: i.pageTitle });
    const since: { user?: string }[] = query?.pages?.[0]?.revisions ?? [];
    if (since.some(r => r.user !== i.user)) throw new HttpError(409, "actions:errors.editedSince");
}

interface PastEdit { revid: number, user?: string, timestamp?: string }

const FIRST_LOOK = 50;

async function newestRevisions(api: WikiAPI, i: ActionInput): Promise<PastEdit[]> {
    const read = async (rvlimit: string): Promise<PastEdit[]> => {
        const { query } = await api.get({ action: "query", prop: "revisions", rvprop: "ids|user|timestamp", rvlimit, titles: i.pageTitle });
        return query?.pages?.[0]?.revisions ?? [];
    };
    const newest = await read(String(FIRST_LOOK));
    return newest.length < FIRST_LOOK || newest.some(r => r.user !== i.user) ? newest : read("max");
}

type Operation = (api: WikiAPI, input: ActionInput) => Promise<unknown>;

export const OPERATIONS: Record<ActionID, Operation> = {
    async rollback(api, i) {
        const about = async () => {
            const faith = isGoodFaith(i) ? `${GOOD_FAITH} ` : "";
            if (isEnglish(i)) return summary(`Reverted ${faith}edits by ${i.options.hideName === true ? "(username removed)" : contribs(i.user)}`, i);
            const { query } = await api.get({ action: "query", prop: "revisions", rvprop: "ids|user|timestamp", rvlimit: "1", rvexcludeuser: i.user, titles: i.pageTitle });
            const kept = query?.pages?.[0]?.revisions?.[0];
            return kept?.user ? localSummary(api, "revertpage", [kept.user, i.user, String(kept.revid), kept.timestamp, "", "", "1"], i) : "";
        };
        const [text] = await Promise.all([about(), i.revisionID && nobodyElseSince(api, i)]);
        return api.post({ action: "rollback", title: i.pageTitle, user: i.user, ...watching(i), ...(text && { summary: text }) }, "rollback");
    },

    async undo(api, i) {
        const revisions = await newestRevisions(api, i);
        const before = revisions.findIndex(r => r.user !== i.user); // The last edit to keep
        const several = before > 1 && revisions.slice(0, before).some(r => r.revid === i.revisionID);
        const kept = revisions[before];
        const who = i.options.hideName === true ? "(username removed)" : contribs(i.user);
        const english = isGoodFaith(i) ? `Reverted ${GOOD_FAITH} ${several ? `${before} edits` : "edit"} by ${who}`
            : several ? `Undid ${before} edits by ${who}` : `Undid revision ${i.revisionID} by ${who}`;
        const about = isEnglish(i) ? summary(english, i)
            : several && kept.user ? await localSummary(api, "revertpage", [kept.user, i.user, String(kept.revid), kept.timestamp ?? "", "", "", String(before)], i)
                : await localSummary(api, "undo-summary", [String(i.revisionID), i.user], i);
        return api.post({
            action: "edit", title: i.pageTitle, nocreate: "1", ...watching(i), ...(about && { summary: about }),
            ...(several ? { undo: String(revisions[0].revid), undoafter: String(revisions[before].revid) } : { undo: String(i.revisionID) }),
        });
    },

    async warn(api, i) {
        const warning = WARNINGS.find(w => w.id === i.options.type);
        const level = warning?.levels.find(l => l === String(i.options.level));
        if (level === undefined) throw new HttpError(400, "actions:errors.chooseWarning");
        const details = templateText(i.options.details);
        const subject = warning.about ? templateText(i.options.about) : i.pageTitle ? requirePlain(i.pageTitle) : "";
        if (warning.aboutRequired && !subject) throw new HttpError(400, "actions:errors.sayWhatProblem");

        const kind = level === "" ? "Notice" : level === "4im" ? "Only warning" : `Level ${level} warning`;
        return leaveMessage(api, i.user, `${warningWikitext(warning, level, subject, details)} ~~~~`,
            `${kind}${!warning.about && subject ? ` about [[:${subject}]]` : ""}`, warning.heading, watching(i));
    },

    async report(api, i) {
        const user = requirePlain(i.user);
        const kind = i.options.kind === undefined ? null : key(VANDALISM_REASONS, i.options.kind);
        const comment = reasonOf(i);
        if (!kind && !comment) throw new HttpError(400, "actions:errors.giveReason");
        const board = "Wikipedia:Administrator intervention against vandalism";
        return addToNoticeboard(api, {
            board, alsoCheck: [`${board}/TB2`], templates: "(?:ip)?vandal|userlinks", name: user, about: `Reporting ${contribs(user)}`,
            text: `\n${vandalismReport({ user, kind, comment, page: i.pageTitle && requirePlain(i.pageTitle), revisionID: i.revisionID })}`,
        });
    },

    async reportUsername(api, i) {
        const user = requirePlain(i.user);
        if (isUnregistered(user)) throw new HttpError(400, "actions:errors.onlyRegisteredAccountsUsername");
        if (!i.options.kind) throw new HttpError(400, "actions:errors.sayWhatWrongUsername");
        const kind = key(USERNAME_PROBLEMS, i.options.kind);
        const board = "Wikipedia:Usernames for administrator attention";
        return addToNoticeboard(api, {
            board, alsoCheck: [`${board}/Bot`], templates: "user-uaa", name: user, text: `\n${usernameReport(user, kind, reasonOf(i))}`,
            about: kind === "offensive" ? "Reporting an offensive username" : `Reporting ${contribs(user)}`,
        });
    },

    async reportSockpuppets(api, i) {
        const user = requirePlain(i.user);
        const others = names(i.options.accounts, 20).map(asName);
        const master = i.options.master ? asName(names([i.options.master], 1)[0]) : "";
        if (!master && !others.length) throw new HttpError(400, "actions:errors.nameOtherAccounts");
        const evidence = evidenceText(i.options.reason);
        if (!evidence) throw new HttpError(400, "actions:errors.giveSomeEvidence");

        const puppets = [...new Set(master ? [user, ...others] : others)].filter(name => name !== (master || user));
        const main = master || user;
        return addOnce(api, await caseTitle(api, `Wikipedia:Sockpuppet investigations/${main}`), main, `Adding new report for ${contribs(main)}`,
            { appendtext: `\n${sockpuppetReport(puppets, evidence, i.options.checkuser === true)}` });
    },

    async reportEditWar(api, i) {
        const user = requirePlain(i.user);
        const page = requirePlain(i.pageTitle);
        const ids = (value: unknown): number[] => {
            if (!Array.isArray(value) || value.length > 25 || !value.every(v => Number.isSafeInteger(v) && v > 0)) throw new HttpError(400, "actions:errors.chooseEditsReport");
            return value;
        };
        const lists = { reverts: ids(i.options.reverts), warnings: ids(i.options.warnings), attempts: ids(i.options.attempts) };
        if (!lists.reverts.length) throw new HttpError(400, "actions:errors.chooseRevertsReport");

        const all = [...new Set([...lists.reverts, ...lists.warnings, ...lists.attempts])];
        const found = new Map<number, ReportedEdit & { user: string, title: string }>();
        for (let n = 0; n < all.length; n += 50) {
            const data = await api.get({ action: "query", prop: "revisions", rvprop: "ids|timestamp|user|comment", revids: all.slice(n, n + 50).join("|") });
            for (const p of data.query?.pages ?? []) for (const r of p.revisions ?? []) found.set(r.revid, { ...r, title: p.title });
        }
        const pick = (list: number[]) => list.map(id => found.get(id)).filter(Boolean);
        if (pick(lists.reverts).some(r => r.user !== user || r.title !== page.replace(/_/g, " "))) throw new HttpError(400, "actions:errors.thoseEditsNotAll");

        return addOnce(api, "Wikipedia:Administrators' noticeboard/Edit warring", user, `Adding new report for ${contribs(user)}`, {
            nocreate: "1",
            appendtext: `\n\n${editWarReport({
                user, page, reverts: pick(lists.reverts), warnings: pick(lists.warnings), attempts: pick(lists.attempts), comment: templateText(i.options.reason, 1000),
            })}`,
        });
    },

    editWarNotice: (api, i) => leaveMessage(api, i.user, `{{subst:an3-notice|1=${requirePlain(i.user)}|auto=1}} ~~~~`, "Notice of a report about edit warring", null),

    async requestProtection(api, i) {
        const page = requirePlain(i.pageTitle);
        const group = i.options.level as ProtectionGroup;
        const level = choice(PROTECTION_REQUESTS, group);
        const why = choice(PROTECTION_REASONS, i.options.why);
        if (!why.for.includes(group)) throw new HttpError(400, "actions:errors.reasonDoesNotFit");
        const length = i.options.indefinite === true ? "Indefinite" : "Temporary";
        const reason = reasonOf(i).replace(/\.$/, "");
        const boards = "Wikipedia:Requests for page protection";
        return addToNoticeboard(api, {
            board: `${boards}/Increase`, alsoCheck: [`${boards}/Decrease`], templates: "pagelinks", name: page,
            text: `\n\n=== [[:${page}]] ===\n* {{pagelinks|1=${page}}}\n\n'''${length} ${level}:''' ${why.text}${reason && ` – ${reason}`}. ~~~~`,
            about: `Requesting ${level} ${group === "pending" ? "on" : "of"} [[:${page}]]`,
        });
    },

    async requestUnprotection(api, i) {
        const page = requirePlain(i.pageTitle);
        const boards = "Wikipedia:Requests for page protection";
        return addToNoticeboard(api, {
            board: `${boards}/Decrease`, alsoCheck: [`${boards}/Increase`], templates: "pagelinks", name: page,
            text: `\n\n=== [[:${page}]] ===\n* {{pagelinks|1=${page}}}\n\n'''Reason:''' ${reasonOf(i, true)} ~~~~`,
            about: `Requesting lower protection of [[:${page}]]`,
        });
    },

    thank: (api, i) => api.post({ action: "thank", rev: String(i.revisionID), source: "sage" }),

    patrol: (api, i) => api.post({ action: "patrol", revid: String(i.revisionID) }, "patrol"),

    async protect(api, i) {
        const { edit, move, create } = i.options;
        const wanted = Object.entries({ edit, move, create }).filter(([, level]) => level !== undefined);
        if (!wanted.length || !wanted.every(([, level]) => PROTECTION_LEVELS.includes(level))) throw new HttpError(400, "actions:errors.chooseProtectionLevel");
        const expiry = expiryOf(i);

        const { query } = await api.get({ action: "query", prop: "info", inprop: "protection", titles: i.pageTitle });
        const now: { type: string, level: string, expiry: string, source?: string, cascade?: boolean }[] = (query?.pages?.[0]?.protection ?? []).filter((p: any) => !p.source);
        const all = [
            ...wanted.map(([type, level]) => ({ type, level: level || "all", expiry: level ? expiry : "infinite" })),
            ...now.filter(p => !wanted.some(([type]) => type === p.type)),
        ];
        return api.post({
            action: "protect", title: i.pageTitle, reason: reasonOf(i, true),
            protections: all.map(p => `${p.type}=${p.level}`).join("|"), expiry: all.map(p => p.expiry).join("|"),
            ...(now.some(p => p.cascade) && { cascade: "1" }), // The wiki ignores this if the new level does not allow it
        });
    },

    pendingChanges: async (api, i) => api.post({
        action: "stabilize", title: i.pageTitle, protectlevel: i.options.on === false ? "none" : "autoconfirmed", expiry: expiryOf(i), reason: reasonOf(i, true),
    }),

    async protectionTag(api, i) {
        const { tag } = i.options;
        if (tag !== "" && !PROTECTION_TAGS.includes(tag)) throw new HttpError(400, "actions:errors.chooseOneOptions");
        const page = await readPage(api, i.pageTitle);
        if (page.model !== "wikitext") throw new HttpError(400, "actions:errors.kindPageCannotShow");
        const text = removeProtectionTags(page.content, tag ? [tagKind(tag)] : ["edit", "move"]);
        if (!tag) return savePage(api, page, text, "Removing protection template");
        const code = page.ns === 10 ? `<noinclude>{{${tag}|small=yes}}</noinclude>` : `{{${tag}|small=yes}}`;
        return savePage(api, page, page.redirect ? `${text.trimEnd()}\n\n{{${tag}}}` : insertNotice(text, code), `Adding {{${tag}}}`);
    },

    async block(api, i) {
        const kind = userKind(i.user);
        if (isEnglish(i) && kind === "ip" && i.options.expiry === "infinite") throw new HttpError(400, "actions:errors.addressIndefinite");
        const { nocreate, autoblock, noemail, disabletalk, hardblock, reblock, partial } = i.options;
        const flags: Record<string, unknown> = {
            nocreate, noemail, reblock,
            ...(kind === "ip" ? { anononly: !hardblock } : { autoblock }),
        };
        const restrictions: Record<string, string> = {};
        let spaces: string[] = [];
        if (partial === true) {
            const pages = names(i.options.pages, 10);
            spaces = choices(NAMESPACES, i.options.namespaces ?? []);
            if (!pages.length && !spaces.length && !nocreate && !noemail) throw new HttpError(400, "actions:errors.chooseWhatBlock");
            restrictions.partial = "1";
            if (pages.length) restrictions.pagerestrictions = pages.join("|");
            if (spaces.length) restrictions.namespacerestrictions = spaces.join("|");
        }
        flags.allowusertalk = disabletalk !== true || (partial === true && !spaces.includes("3"));
        return api.post({
            action: "block", user: i.user, expiry: expiryOf(i), reason: reasonOf(i, true), ...restrictions,
            ...Object.fromEntries(Object.entries(flags).filter(([, on]) => on === true).map(([flag]) => [flag, "1"])),
        });
    },

    async blockNotice(api, i) {
        const reason = BLOCK_REASONS.find(r => r.id === i.options.type);
        if (!reason) throw new HttpError(400, "actions:errors.chooseBlockReason");
        const flag = (name: string) => i.options[name] === true;
        const notice: BlockNotice = {
            kind: userKind(i.user), expiry: expiryOf(i), page: i.pageTitle && requirePlain(i.pageTitle), details: templateText(i.options.details),
            disabletalk: flag("disabletalk"), hardblock: flag("hardblock"), noemail: flag("noemail"), nocreate: flag("nocreate"),
            pages: names(i.options.pages, 10), namespaces: choices(NAMESPACES, i.options.namespaces ?? []).map(id => NAMESPACES[id]),
        };
        const text = blockNotice(reason, notice);
        if (!text) throw new HttpError(400, "actions:errors.reasonNoNotice");
        return leaveMessage(api, i.user, text, "Block notice");
    },

    async tagSpeedy(api, i) {
        const criterion = CRITERIA.find(c => c.id === i.options.criterion);
        if (!criterion) throw new HttpError(400, "actions:errors.chooseReasonDeletion");
        const values = fieldValues(i.options.fields, (criterion.fields ?? []).map(f => f.id));
        if (!isComplete(criterion, values)) throw new HttpError(400, "actions:errors.fillDetailsReasonNeeds");
        const page = await readPage(api, i.pageTitle);
        if (!i.practice && !criterionFits(criterion, page, false)) throw new HttpError(400, "actions:errors.reasonDoesNotFit2");
        // One already proposed or being discussed can still qualify, and keeps that tag in case this is declined
        if (SPEEDY_TAG.test(page.content)) throw new HttpError(409, "actions:errors.pageAlreadyTaggedBeing");

        const tag = speedyTag(criterion, values, i.options.notified === true, page.timestamp);
        const code = page.model === "Scribunto" ? asCode(tag) : page.model !== "wikitext" ? `/* ${tag} */` : page.ns === 10 ? `<noinclude>${tag}</noinclude>` : tag;
        const text = criterion.id === "attack" ? code : `${code}${code.startsWith("<noinclude>") ? "" : "\n"}${page.content}`;
        return savePage(api, page, text, criterion.code
            ? `Requesting speedy deletion ([[WP:CSD#${criterion.code}|CSD ${criterion.code}]])`
            : `Requesting [[WP:CSD|speedy deletion]]: ${values["1"]}`);
    },

    async tagProposed(api, i) {
        const kind = i.options.kind === "blp" ? "blp" : "prod";
        const reason = templateText(i.options.reason, 1000);
        if (kind === "prod" && !reason) throw new HttpError(400, "actions:errors.giveReason");
        const page = await readPage(api, i.pageTitle);
        if (!i.practice && !proposalFits(kind, page)) throw new HttpError(400, "actions:errors.onlyArticlesAndFiles");
        if (SPEEDY_TAG.test(page.content) || DISCUSSION_TAG.test(page.content)) throw new HttpError(409, "actions:errors.pageAlreadyTaggedBeing");

        let note: string | undefined;
        const talk = `${page.ns === 6 ? "File talk" : "Talk"}:${page.title.replace(/^File:/i, "")}`;
        if (kind === "prod") {
            const data = await api.get({ action: "query", prop: "revisions", rvprop: "content", rvslots: "main", titles: talk });
            const said: string = data.query?.pages?.[0]?.revisions?.[0]?.slots?.main?.content ?? "";
            if (/\{\{\s*(?:old prod|oldprod|old afd|oldafd|old xfd|afd-merged|article history[^{}]*afd)/i.test(said))
                throw new HttpError(409, "actions:errors.pageWasProposedDiscussed");
            // The talk page does not always say so
            const past = await api.get({
                action: "query", titles: `Wikipedia:${page.ns === 6 ? "Files" : "Articles"} for deletion/${page.title}`,
                list: "logevents", leaction: "delete/restore", letitle: page.title, lelimit: "1", leprop: "ids",
            });
            if (past.query?.logevents?.length || (past.query?.pages ?? []).some((p: any) => !p.missing)) throw new HttpError(409, "actions:errors.pageWasProposedDiscussed");
        }
        await savePage(api, page, insertNotice(page.content, proposalTag(kind, reason, i.options.notified === true)),
            kind === "blp" ? "Proposing article for deletion per [[WP:BLPPROD]]" : "Proposing deletion per [[WP:PROD]]");
        if (kind === "blp") return;

        await api.post({ action: "edit", title: talk, prependtext: "{{Old prod|nom={{subst:REVISIONUSER}}|nomdate={{subst:#time: Y-m-d}}}}\n", summary: `Adding {{Old prod}} ${SIGNATURE}` })
            .catch((e: Error) => { note = "actions:notes.talkNotUpdated"; console.error(e); });
        return { note };
    },

    async deletionNotice(api, i) {
        const page = requirePlain(i.pageTitle);
        if (i.options.kind) {
            return leaveMessage(api, i.user, proposalNotice(i.options.kind === "blp" ? "blp" : "prod", page, templateText(i.options.reason, 1000)),
                `Proposed deletion of [[:${page}]]`, null);
        }
        const criterion = CRITERIA.find(c => c.id === i.options.criterion);
        if (!criterion || criterion.noNotice) throw new HttpError(400, "actions:errors.reasonNoNotice");
        const values = fieldValues(i.options.fields, (criterion.fields ?? []).map(f => f.id));
        if (!isComplete(criterion, values)) throw new HttpError(400, "actions:errors.fillDetailsReasonNeeds");
        return leaveMessage(api, i.user, speedyNotice(criterion, page, values),
            criterion.code === "G10" ? "Speedy deletion nomination of an attack page" : `Speedy deletion nomination of [[:${page}]]`, null);
    },

    delete: async (api, i) => api.post({
        action: "delete", title: i.pageTitle, reason: reasonOf(i, true), ...(i.options.deleteTalk === true && { deletetalk: "1" }),
    }),
};
