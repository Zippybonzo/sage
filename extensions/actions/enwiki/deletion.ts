// English Wikipedia specifics for deletion and CSD/PROD

export type CriterionField = {
    id: string;
    required?: boolean;
    check?: boolean;
};

export interface Criterion {
    id: string;
    code: string;
    group: "general" | "article" | "file" | "category" | "template" | "user" | "redirect";
    namespaces?: number[];
    notIn?: number[];
    subpages?: boolean;
    adminOnly?: boolean;
    fields?: CriterionField[];
    needsOne?: boolean;
    noNotice?: boolean;
    reason: string;
}

const FILE = [6], ARTICLE = [0], USER = [2, 3];
const because: CriterionField[] = [{ id: "rationale" }];
const csd = (code: string, text: string) => `[[WP:CSD#${code}|${code}]]: ${text}`;
const notable = "No credible indication of importance (individuals, animals, organizations, web content, events)";
const promotion = csd("G11", "Unambiguous [[WP:NOTADVERTISING|advertising]] or promotion");
const attack = csd("G10", "[[WP:ATP|Attack page]] or negative unsourced [[WP:BLP|BLP]]");
const dependent = csd("G8", "Page dependent on a deleted or nonexistent page");
const housekeeping = csd("G6", "Technical deletion (uncontroversial maintenance)");
const moving = csd("G6", "Deletion to make way for a page move");

export const CRITERIA: Criterion[] = [
    { id: "vandalism", code: "G3", group: "general", reason: csd("G3", "[[WP:Vandalism|Vandalism]]") },
    { id: "hoax", code: "G3", group: "general", reason: csd("G3", "Blatant [[WP:Do not create hoaxes|hoax]]") },
    { id: "attack", code: "G10", group: "general", reason: attack },
    { id: "negublp", code: "G10", group: "general", reason: attack },
    { id: "spam", code: "G11", group: "general", reason: promotion },
    { id: "copyvio", code: "G12", group: "general", fields: [{ id: "url" }, { id: "url2" }, { id: "url3" }], reason: csd("G12", "Unambiguous [[WP:CV|copyright infringement]]") },
    { id: "nonsense", code: "G1", group: "general", notIn: [2], reason: csd("G1", "[[WP:PN|Patent nonsense]], meaningless, or incomprehensible") },
    { id: "test", code: "G2", group: "general", notIn: [2], reason: csd("G2", "Test page") },
    { id: "llm", code: "G15", group: "general", needsOne: true, fields: [{ id: "communication", check: true }, { id: "references", check: true }, { id: "reason" }], reason: csd("G15", "Unambiguously LLM-generated page") },
    { id: "repost", code: "G4", group: "general", fields: [{ id: "xfd" }], reason: csd("G4", "Recreation of a page that was deleted per a [[WP:XFD|deletion discussion]]") },
    { id: "banned", code: "G5", group: "general", noNotice: true, fields: [{ id: "user" }], reason: csd("G5", "Creation by a [[WP:BAN|banned]] or [[WP:BLOCK|blocked]] user in violation of ban or block") },
    { id: "gs", code: "G5", group: "general", fields: [{ id: "code", required: true }], reason: csd("G5", "Enforcement of [[WP:GS|general sanctions]]") },
    { id: "author", code: "G7", group: "general", noNotice: true, fields: because, reason: csd("G7", "One author who has requested deletion or blanked the page") },
    { id: "error", code: "G6", group: "general", noNotice: true, reason: csd("G6", "Unambiguously created in error or in the incorrect namespace") },
    { id: "move", code: "G6", group: "general", noNotice: true, fields: [{ id: "page", required: true }, { id: "reason", required: true }], reason: moving },
    { id: "afc-move", code: "G6", group: "general", noNotice: true, fields: [{ id: "page", required: true }], reason: moving },
    { id: "copypaste", code: "G6", group: "general", fields: [{ id: "sourcepage", required: true }], reason: moving },
    { id: "xfd", code: "G6", group: "general", noNotice: true, fields: [{ id: "fullvotepage" }], reason: housekeeping },
    { id: "g6", code: "G6", group: "general", noNotice: true, fields: because, reason: housekeeping },
    { id: "g8", code: "G8", group: "general", noNotice: true, fields: because, reason: dependent },
    { id: "subpage", code: "G8", group: "general", noNotice: true, notIn: [0, 6, 8], subpages: true, reason: dependent },
    { id: "talk", code: "G8", group: "general", noNotice: true, namespaces: [1, 5, 7, 9, 11, 13, 15, 101, 119, 829], reason: csd("G8", "Talk page of a nonexistent or deleted page") },
    { id: "afc", code: "G13", group: "general", namespaces: [2, 118], reason: csd("G13", "Abandoned draft or [[WP:AFC|Articles for Creation]] submission – to retrieve it, see [[WP:REFUND/G13]]") },
    { id: "disambig", code: "G14", group: "general", reason: csd("G14", "Unnecessary disambiguation page") },
    { id: "reason", code: "", group: "general", fields: [{ id: "1", required: true }], reason: "" },
    { id: "person", code: "A7", group: "article", namespaces: ARTICLE, reason: csd("A7", notable) },
    { id: "band", code: "A7", group: "article", namespaces: ARTICLE, reason: csd("A7", notable) },
    { id: "club", code: "A7", group: "article", namespaces: ARTICLE, reason: csd("A7", notable) },
    { id: "corp", code: "A7", group: "article", namespaces: ARTICLE, reason: csd("A7", notable) },
    { id: "web", code: "A7", group: "article", namespaces: ARTICLE, reason: csd("A7", notable) },
    { id: "animal", code: "A7", group: "article", namespaces: ARTICLE, reason: csd("A7", notable) },
    { id: "event", code: "A7", group: "article", namespaces: ARTICLE, reason: csd("A7", notable) },
    { id: "nocontext", code: "A1", group: "article", namespaces: ARTICLE, reason: csd("A1", "Short article without enough context to identify the subject") },
    { id: "foreign", code: "A2", group: "article", namespaces: ARTICLE, fields: [{ id: "source", required: true }], reason: csd("A2", "Article in a foreign language that exists on another project") },
    { id: "nocontent", code: "A3", group: "article", namespaces: ARTICLE, reason: csd("A3", "Article that has no meaningful, substantive content") },
    { id: "a9", code: "A9", group: "article", namespaces: ARTICLE, reason: csd("A9", "Music recording by redlinked artist and no indication of importance or significance") },
    { id: "a10", code: "A10", group: "article", namespaces: ARTICLE, fields: [{ id: "article", required: true }], reason: csd("A10", "Recently created article that duplicates an existing topic") },
    { id: "madeup", code: "A11", group: "article", namespaces: ARTICLE, reason: csd("A11", "[[Wikipedia:Wikipedia is not for things made up one day|Made up]] by article creator or an associate, and no indication of importance/significance") },
    { id: "redundantimage", code: "F1", group: "file", namespaces: FILE, fields: [{ id: "filename", required: true }], reason: csd("F1", "Redundant to another file") },
    { id: "noimage", code: "F2", group: "file", namespaces: FILE, reason: csd("F2", "Corrupt or empty file") },
    { id: "fpcfail", code: "F2", group: "file", namespaces: FILE, reason: csd("F2", "Unneeded file description page for a file on Commons") },
    { id: "noncom", code: "F3", group: "file", namespaces: FILE, reason: csd("F3", "File with an improper license") },
    { id: "unksource", code: "F4", group: "file", namespaces: FILE, adminOnly: true, reason: csd("F4", "Lack of licensing information") },
    { id: "f5", code: "F5", group: "file", namespaces: FILE, adminOnly: true, reason: csd("F5", "Unused non-free file") },
    { id: "norat", code: "F6", group: "file", namespaces: FILE, adminOnly: true, reason: csd("F6", "Non-free file with no non-free use rationale") },
    { id: "badfairuse", code: "F7", group: "file", namespaces: FILE, fields: because, reason: csd("F7", "Invalid fair-use claim") },
    { id: "commons", code: "F8", group: "file", noNotice: true, namespaces: FILE, fields: [{ id: "filename" }], reason: csd("F8", "File available on Wikimedia Commons") },
    { id: "imgcopyvio", code: "F9", group: "file", namespaces: FILE, needsOne: true, fields: [{ id: "url" }, { id: "rationale" }], reason: csd("F9", "Unambiguous [[WP:CV|copyright infringement]]") },
    { id: "nopermission", code: "F11", group: "file", namespaces: FILE, adminOnly: true, reason: csd("F11", "No evidence of permission") },
    { id: "imagepage", code: "G8", group: "file", noNotice: true, namespaces: FILE, reason: csd("G8", "File description page with no corresponding file") },
    { id: "catempty", code: "C1", group: "category", namespaces: [14], reason: csd("C1", "Empty category") },
    { id: "c4", code: "C4", group: "category", noNotice: true, namespaces: [14], fields: because, reason: csd("C4", "Unused maintenance category") },
    { id: "t5", code: "T5", group: "template", namespaces: [10, 828], subpages: true, reason: csd("T5", "Unused template subpage") },
    { id: "userreq", code: "U1", group: "user", noNotice: true, namespaces: USER, fields: because, reason: csd("U1", "User request to delete page in own userspace") },
    { id: "nouser", code: "U2", group: "user", noNotice: true, namespaces: USER, reason: csd("U2", "User page, user subpage, or user talk page of a nonexistent user") },
    { id: "u6", code: "U6", group: "user", namespaces: [2], subpages: true, reason: csd("U6", "Abandoned user subpage of non-contributor – to retrieve it, see [[WP:REFUND/U6]]") },
    { id: "u7", code: "U7", group: "user", namespaces: [2], subpages: true, reason: csd("U7", "Excessively unrelated non-draft subpage by non-contributor"), fields: ["creative", "professional", "personal", "links"].map(id => ({ id, check: true })) },
    { id: "spamuser", code: "G11", group: "user", namespaces: USER, reason: promotion },
    { id: "rediruser", code: "R2", group: "redirect", namespaces: ARTICLE, reason: csd("R2", "[[WP:XNR|Cross-namespace redirect]] from mainspace") },
    { id: "redirtypo", code: "R3", group: "redirect", reason: csd("R3", "Recently created, implausible [[WP:R|redirect]]") },
    { id: "redircom", code: "R4", group: "redirect", namespaces: FILE, reason: csd("R4", "[[WP:R|Redirect]] in the \"File:\" namespace with the same name as a file or redirect at [[Wikipedia:Wikimedia Commons|Wikimedia Commons]]") },
    { id: "movedab", code: "G6", group: "redirect", noNotice: true, reason: housekeeping },
    { id: "redirnone", code: "G8", group: "redirect", noNotice: true, reason: csd("G8", "Redirect to a deleted or nonexistent page") },
];

export interface PageFacts { ns: number, title: string, redirect: boolean }

export function criterionFits(c: Criterion, page: PageFacts, admin: boolean): boolean {
    if (c.adminOnly && !admin) return false;
    if (c.namespaces ? !c.namespaces.includes(page.ns) : c.notIn?.includes(page.ns)) return false;
    if (c.subpages && !page.title.includes("/")) return false;
    if (c.group === "redirect") return page.redirect;
    return !page.redirect || c.group === "general";
}

export type FieldValues = Record<string, string>;

export const isComplete = (c: Criterion, values: FieldValues): boolean =>
    (c.fields ?? []).every(f => !f.required || values[f.id]?.trim())
    && (!c.needsOne || c.fields.some(f => (f.check || c.id === "imgcopyvio") && values[f.id]?.trim()));

const filled = (c: Criterion, values: FieldValues): [string, string][] =>
    (c.fields ?? []).map((f): [string, string] => [f.id, (values[f.id] ?? "").trim()]).filter(([, value]) => value);

export function speedyTag(c: Criterion, values: FieldValues, notified: boolean, lastEdited = ""): string {
    const given = filled(c, values).map(([id, value]) => `|${id}=${value}`).join("");
    const extra = c.id === "attack" ? "|blanked=yes" : c.id === "afc" && lastEdited ? `|ts=${lastEdited}` : "";
    return `{{db-${c.id}${given}${extra}${notified ? "|help=off" : ""}}}`;
}

const IN_NOTICE: Record<string, string[]> = { repost: ["xfd"], gs: ["code"], foreign: ["source"], a10: ["article"], imgcopyvio: ["url"], copyvio: ["url", "url2", "url3"] };

export function speedyNotice(c: Criterion, page: string, values: FieldValues): string {
    if (c.id === "reason") return `{{subst:db-reason-notice|1=${page}|2=${values["1"].trim()}|nowelcome=yes}} ~~~~`;
    const about = c.id === "copypaste" ? values.sourcepage.trim() : page;
    const pairs = c.id === "copypaste" ? [["to", page]] : filled(c, values).filter(([id]) => IN_NOTICE[c.id]?.includes(id));
    return `{{subst:db-csd-notice-custom|1=${about}|2=${c.id}${pairs.map(([k, v], i) => `|key${i + 1}=${k}|value${i + 1}=${v}`).join("")}|nowelcome=yes}} ~~~~`;
}

export type ProposalKind = "prod" | "blp";

export const proposalFits = (kind: ProposalKind, page: PageFacts): boolean => !page.redirect && (page.ns === 0 || (kind === "prod" && page.ns === 6));

export const proposalTag = (kind: ProposalKind, reason: string, notified: boolean): string =>
    kind === "blp" ? `{{subst:prod blp${notified ? "|help=off" : ""}}}` : `{{subst:prod|1=${reason}${notified ? "|help=off" : ""}}}`;

export const proposalNotice = (kind: ProposalKind, page: string, reason: string): string =>
    kind === "blp" ? `{{subst:prodwarningBLP|1=${page}}} ~~~~` : `{{subst:proposed deletion notify|1=${page}|concern=${reason}}} ~~~~`;
