// English Wikipedia specifics for warnings

// empty = notice w/out levels (e.g. COI notice)
export type WarningLevel = "" | "1" | "2" | "3" | "4" | "4im";

export type WarningGroup = "common" | "content" | "promotion" | "conduct" | "process" | "other" | "singles" | "notices";

export interface WarningInfo {
    id: string;
    group: WarningGroup;
    levels: WarningLevel[];
    genericFinal?: boolean;
    about?: "user" | "problem" | "nothing";
    aboutRequired?: boolean;
    noDetails?: boolean;
    heading?: string;
}

const series = (group: WarningGroup, ids: string[], last: "4" | "4im" | "generic"): WarningInfo[] => ids.map(id => ({
    id, group, levels: last === "4im" ? ["1", "2", "3", "4", "4im"] : ["1", "2", "3", "4"], genericFinal: last === "generic",
}));

const single = (group: WarningGroup, ids: string[], special: Record<string, Partial<WarningInfo>> = {}): WarningInfo[] =>
    ids.map(id => ({ id, group, levels: [""], ...special[id] }));

export const WARNINGS: WarningInfo[] = [
    ...series("common", ["vandalism"], "4im"),
    ...series("common", ["disruptive", "test"], "generic"),
    ...series("common", ["delete"], "4im"),
    ...series("common", ["unsourced"], "4"),
    ...series("common", ["spam"], "4im"),
    ...series("content", ["biog", "defamatory", "image", "joke"], "4im"),
    ...series("content", ["ai", "error", "genre", "nor", "subtle", "tdel"], "4"),
    ...series("content", ["fringe", "notcensored", "pronouns", "talkinarticle"], "generic"),
    ...series("promotion", ["advert"], "4im"),
    ...series("promotion", ["npov", "paid"], "4"),
    ...series("conduct", ["npa", "harass", "own", "tpv"], "4im"),
    ...series("conduct", ["aitalk", "chat"], "4"),
    ...series("conduct", ["agf", "mislead"], "generic"),
    { id: "tempabuse", group: "conduct", levels: ["1", "2"] },
    ...series("process", ["speedy", "afd", "blpprod", "tfd", "rfd", "idt"], "4"),
    ...series("other", ["attempt", "create", "move", "redirect", "upload"], "4im"),
    ...series("other", ["mos"], "4"),
    { id: "fv", group: "other", levels: ["1"] },
    ...single("singles", ["3rr", "ew", "ewsoft", "affiliate", "attack", "botun", "canvass", "copyright", "copyright-link", "copyright-new", "copyright-remove",
        "derogatory", "efsummary", "hijacking", "hoax", "legal", "login", "multipleTAs", "paraphrase", "pinfo", "socksuspect", "upv", "username", "coi-username", "userpage"], {
        "copyright-new": { heading: "Wikipedia and copyright" },
        "coi-username": { heading: "Your username" },
        username: { about: "problem", aboutRequired: true },
        socksuspect: { about: "user" },
    }),
    ...single("notices", ["addalink", "agf-sock", "aiv", "articletodraft", "autobiography", "badcat", "badlistentry", "bareurl", "bite", "blar", "circular", "coi", "copying",
        "crystal", "c&pmove", "dab", "date", "deadlink", "displaytitle", "draftfirst", "editsummary", "editsummary2", "elinbody", "english", "hasty", "islamhon", "italicize",
        "lang", "linking", "longsd", "minor", "mostm", "multiple-accts", "notenglish", "notenglishedit", "notvote", "orphantalk", "plagiarism", "preview", "redlink", "refspam",
        "selfrevert", "socialnetwork", "sofixit", "spoiler", "tilde", "toppost", "translation", "unattribcc", "usertalk", "vgscope", "warn", "wrongsummary"], {
        "agf-sock": { about: "user" },
        aiv: { about: "user" },
        bite: { about: "user" },
        articletodraft: { noDetails: true },
        blar: { noDetails: true },
        coi: { heading: "Managing a conflict of interest" },
        editsummary2: { about: "nothing", noDetails: true },
        lang: { heading: "National varieties of English" },
        refspam: { about: "nothing", noDetails: true },
        usertalk: { about: "nothing" },
    }),
];

export const warningTemplate = (warning: WarningInfo, level: WarningLevel): string =>
    warning.genericFinal && level === "4" ? "uw-generic4" : `uw-${warning.id}${level}`;

export function warningWikitext(warning: WarningInfo, level: WarningLevel, page: string, details: string): string {
    const first = warning.about === "nothing" ? "" : page;
    const extra = warning.noDetails ? "" : details;
    const subject = warning.id === "c&pmove" ? "to" : "1";
    const text = warning.id === "userpage" ? "3" : "2";
    return `{{subst:${warningTemplate(warning, level)}${first || extra ? `|${subject}=${first}` : ""}${extra ? `|${text}=${extra}` : ""}}}`;
}

export const closestLevel = (warning: WarningInfo, suggested: number): WarningLevel =>
    [...warning.levels].reverse().find(l => l !== "4im" && Number(l) <= suggested) ?? warning.levels[0];
