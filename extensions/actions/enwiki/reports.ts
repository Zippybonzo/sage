// English Wikipedia specifics for noticeboard reports

export const VANDALISM_REASONS = {
    final: "vandalism after final warning",
    postblock: "vandalism after recent release of block",
    vandalonly: "actions evidently indicate a vandalism-only account",
    promoonly: "account is being used only for promotional purposes",
    spambot: "account is evidently a spambot or a compromised account",
};

export const USERNAME_PROBLEMS = {
    misleading: "misleading",
    promotional: "promotional",
    offensive: "offensive",
    disruptive: "disruptive",
};

const endSentence = (text: string) => text && !/[.?!;]$/.test(text) ? `${text}.` : text;
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export interface VandalismReport { user: string, kind: keyof typeof VANDALISM_REASONS | null, page?: string, revisionID?: number, comment: string }

export function vandalismReport({ user, kind, page, revisionID, comment }: VandalismReport): string {
    const where = page ? `On {{No redirect|1=${page}}}${revisionID ? ` ({{diff|1=${page}|2=prev|3=${revisionID}|4=diff}})` : ""}: ` : "";
    const why = kind ? VANDALISM_REASONS[kind] : "";
    const said = [endSentence(where ? why : capital(why)), endSentence(comment)].filter(Boolean).join(" ");
    return `*{{vandal|1=${user}}} &ndash; ${where}${said} ~~~~`;
}

export function usernameReport(user: string, kind: keyof typeof USERNAME_PROBLEMS, comment: string): string {
    const problem = USERNAME_PROBLEMS[kind];
    const violation = `Violation of the username policy as ${/^[aeiou]/.test(problem) ? "an" : "a"} ${problem} username.`;
    return `*{{user-uaa|1=${user}}} &ndash; ${[violation, endSentence(capital(comment))].filter(Boolean).join(" ")} ~~~~`;
}

export const sockpuppetReport = (puppets: string[], evidence: string, checkuser = false): string =>
    `{{subst:SPI report|${puppets.map((name, i) => `${i + 1}=${name}`).join("|")}${checkuser ? "\n|checkuser=yes" : ""}\n|evidence=${endSentence(evidence)}\n}}`; // The template signs it

export interface ReportedEdit { revid: number, parentid: number, timestamp: string, comment?: string }

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const two = (n: number) => String(n).padStart(2, "0");

function stamp(timestamp: string): string {
    const d = new Date(timestamp);
    return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()} (UTC)`;
}

const byTime = (a: ReportedEdit, b: ReportedEdit) => a.timestamp.localeCompare(b.timestamp);
const quoted = (comment = "") => comment ? ` "<nowiki>${comment.replace(/</g, "&lt;")}</nowiki>"` : "";
const line = (edit: ReportedEdit, depth = "#") => `${depth} {{diff2|${edit.revid}|${stamp(edit.timestamp)}}}${quoted(edit.comment)}`;

function groupConsecutive(edits: ReportedEdit[]): ReportedEdit[][] {
    const groups: ReportedEdit[][] = [];
    for (const edit of [...edits].sort(byTime)) {
        const last = groups[groups.length - 1];
        if (last && last[last.length - 1].revid === edit.parentid) last.push(edit);
        else groups.push([edit]);
    }
    return groups;
}

export interface EditWarReport { user: string, page: string, reverts: ReportedEdit[], warnings: ReportedEdit[], attempts: ReportedEdit[], comment: string }

export function editWarReport({ user, page, reverts, warnings, attempts, comment }: EditWarReport): string {
    const groups = groupConsecutive(reverts);
    const diffs = groups.map(group => {
        if (group.length === 1) return line(group[0]);
        const [first, last] = [group[0], group[group.length - 1]];
        const label = `Consecutive edits made from ${stamp(first.timestamp)} to ${stamp(last.timestamp)}`;
        return [`# {{diff|oldid=${first.parentid}|diff=${last.revid}|label=${label}}}`, ...group.map(e => line(e, "##"))].join("\n");
    }).join("\n");
    const list = (edits: ReportedEdit[]) => [...edits].sort(byTime).map(e => line(e)).join("\n");
    const original = groups[0]?.[0]?.parentid;
    return `{{subst:AN3 report|diffs=${diffs}|warnings=${list(warnings)}|resolves=${list(attempts)}|pagename=${page}`
        + `|orig=${original ? `{{diff2|${original}|Revision before the first revert}}` : ""}|comment=${comment ? `${endSentence(comment)} ~~~~` : ""}|uid=${user}}}`;
}
