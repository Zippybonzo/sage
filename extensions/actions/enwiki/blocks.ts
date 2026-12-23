// English Wikipedia specifics for blocking

import { isUnregistered } from "../../../common/src/wiki/users";

export type UserKind = "account" | "temp" | "ip";
export const userKind = (user: string): UserKind => user.startsWith("~") ? "temp" : isUnregistered(user) ? "ip" : "account";

export type BlockGroup = "common" | "extended" | "username" | "templated" | "partial";

export interface BlockReason {
    id: string;
    group: BlockGroup;
    template?: string | null;
    only?: UserKind[];
    expiry?: string;
    set?: ("nocreate" | "autoblock" | "noemail" | "disabletalk" | "hardblock")[];
    takes?: ("page" | "reason")[];
    plain?: boolean;
    signature?: boolean;
    unsigned?: boolean;
    right?: string;
    whileBlocked?: boolean;
    reason: string;
}

export const BLOCK_REASONS: BlockReason[] = [
    { id: "anonblock", group: "common", only: ["ip"], expiry: "31 hours", set: ["nocreate"], plain: true, signature: true, reason: "{{anonblock}}" },
    { id: "anonblock - school", group: "common", template: "anonblock", only: ["ip"], expiry: "36 hours", set: ["nocreate"], plain: true, signature: true, reason: "{{anonblock}} <!-- Likely a school based on behavioral evidence -->" },
    { id: "school block", group: "common", only: ["ip"], set: ["nocreate"], plain: true, signature: true, reason: "{{school block}}" },
    { id: "uw-block", group: "common", only: ["account", "temp"], expiry: "24 hours", set: ["nocreate", "autoblock"], takes: ["page", "reason"], reason: "" },
    { id: "uw-ablock", group: "common", only: ["ip"], expiry: "31 hours", set: ["nocreate", "autoblock"], takes: ["page", "reason"], reason: "" },
    { id: "uw-blockindef", group: "common", only: ["account", "temp"], expiry: "infinite", set: ["nocreate", "autoblock"], takes: ["page", "reason"], reason: "" },
    { id: "uw-disruptblock", group: "common", set: ["nocreate", "autoblock"], reason: "[[WP:Disruptive editing|Disruptive editing]]" },
    { id: "uw-talkrevoked", group: "common", set: ["disabletalk"], whileBlocked: true, reason: "Revoking talk page access: inappropriate use of user talk page while blocked" },
    { id: "lta", group: "common", template: null, expiry: "infinite", set: ["nocreate", "autoblock", "noemail", "disabletalk", "hardblock"], reason: "Long-term abuse" },
    { id: "uw-nothereblock", group: "common", only: ["account", "temp"], expiry: "infinite", set: ["nocreate", "autoblock"], reason: "Clearly [[WP:NOTHERE|not here to build an encyclopedia]]" },
    { id: "uw-ucblock", group: "common", expiry: "31 hours", set: ["nocreate", "autoblock"], takes: ["page"], reason: "Persistent addition of [[WP:INTREF|unsourced content]]" },
    { id: "uw-vblock", group: "common", expiry: "31 hours", set: ["nocreate", "autoblock"], takes: ["page"], reason: "[[WP:Vandalism|Vandalism]]" },
    { id: "uw-voablock", group: "common", only: ["account", "temp"], expiry: "infinite", set: ["nocreate", "autoblock"], takes: ["page"], reason: "[[WP:DISRUPTONLY|Vandalism-only account]]" },
    { id: "uw-adblock", group: "extended", set: ["nocreate", "autoblock"], takes: ["page"], reason: "Using Wikipedia for [[WP:Spam|spam]] or [[WP:NOTADVERTISING|advertising]] purposes" },
    { id: "uw-aeblock", group: "extended", set: ["nocreate", "autoblock"], takes: ["page", "reason"], reason: "[[WP:Arbitration enforcement|Arbitration enforcement]]" },
    { id: "uw-ipevadeblock", group: "extended", only: ["ip"], expiry: "1 week", set: ["nocreate"], reason: "[[WP:Blocking policy#Evasion of blocks|Block evasion]]" },
    { id: "uw-tempevadeblock", group: "extended", only: ["temp"], expiry: "infinite", set: ["nocreate", "autoblock"], reason: "[[WP:Blocking policy#Evasion of blocks|Block evasion]]" },
    { id: "uw-bioblock", group: "extended", set: ["nocreate", "autoblock"], takes: ["page"], reason: "Violations of the [[WP:Biographies of living persons|biographies of living persons]] policy" },
    { id: "uw-copyrightblock", group: "extended", expiry: "infinite", set: ["nocreate", "autoblock"], takes: ["page"], reason: "[[WP:Copyright violations|Copyright violations]]" },
    { id: "uw-npblock", group: "extended", set: ["nocreate", "autoblock"], takes: ["page"], reason: "Creating [[WP:Patent nonsense|patent nonsense]] or other inappropriate pages" },
    { id: "uw-tablock", group: "extended", only: ["temp"], expiry: "infinite", takes: ["page"], reason: "Disruptive editing using multiple temporary accounts" },
    { id: "uw-efblock", group: "extended", set: ["nocreate", "autoblock"], reason: "Repeatedly triggering the [[WP:Edit filter|Edit filter]]" },
    { id: "uw-ewblock", group: "extended", expiry: "24 hours", set: ["nocreate", "autoblock"], takes: ["page"], reason: "[[WP:Edit warring|Edit warring]]" },
    { id: "uw-blocknotalk", group: "extended", set: ["nocreate", "autoblock", "disabletalk"], takes: ["page", "reason"], reason: "" },
    { id: "uw-hblock", group: "extended", set: ["nocreate", "autoblock"], takes: ["page"], reason: "[[WP:No personal attacks|Personal attacks]] or [[WP:Harassment|harassment]]" },
    { id: "uw-lblock", group: "extended", expiry: "infinite", set: ["nocreate", "autoblock"], reason: "Making [[WP:No legal threats|legal threats]]" },
    { id: "uw-llmblock", group: "extended", expiry: "infinite", set: ["nocreate", "autoblock"], takes: ["page"], reason: "Repeatedly misusing a [[WP:Disruptive editing#Persistent LLM use|large language model]]" },
    { id: "uw-pablock", group: "extended", expiry: "31 hours", set: ["nocreate", "autoblock"], reason: "[[WP:No personal attacks|Personal attacks]] or [[WP:Harassment|harassment]]" },
    { id: "uw-compblock", group: "extended", only: ["account", "temp"], expiry: "infinite", set: ["nocreate", "autoblock"], reason: "Compromised account" },
    { id: "uw-dblock", group: "extended", set: ["nocreate", "autoblock"], takes: ["page"], reason: "Persistent removal of content" },
    { id: "uw-sockblock", group: "extended", only: ["account", "temp"], set: ["nocreate", "autoblock"], reason: "Abusing [[WP:Sock puppetry|multiple accounts]]" },
    { id: "uw-spoablock", group: "extended", only: ["account", "temp"], expiry: "infinite", set: ["nocreate", "autoblock"], reason: "[[WP:SOCK|Sock puppetry]]" },
    { id: "uw-socialmediablock", group: "extended", set: ["nocreate", "autoblock"], takes: ["page"], reason: "Using Wikipedia as a [[WP:NOTMYSPACE|blog, web host, social networking site or forum]]" },
    { id: "uw-sblock", group: "extended", set: ["nocreate", "autoblock"], reason: "Using Wikipedia for [[WP:SPAM|spam]] purposes" },
    { id: "uw-soablock", group: "extended", only: ["account", "temp"], expiry: "infinite", set: ["nocreate", "autoblock"], takes: ["page"], reason: "[[WP:Spam|Spam]] / [[WP:NOTADVERTISING|advertising]]-only account" },
    { id: "uw-botblock", group: "extended", only: ["account", "temp"], takes: ["page"], reason: "Running a [[WP:BOT|bot script]] without [[WP:BRFA|approval]]" },
    { id: "uw-upeblock", group: "extended", only: ["account", "temp"], expiry: "infinite", set: ["nocreate", "autoblock"], takes: ["page"], reason: "[[WP:PAID|Undisclosed paid editing]] in violation of the WMF [[WP:TOU|Terms of Use]]" },
    { id: "uw-3block", group: "extended", expiry: "24 hours", set: ["nocreate", "autoblock"], takes: ["page"], reason: "Violation of the [[WP:Three-revert rule|three-revert rule]]" },
    { id: "uw-botublock", group: "username", only: ["account"], expiry: "infinite", reason: "{{uw-botublock}} <!-- Username implies a bot, soft block -->" },
    { id: "uw-botuhblock", group: "username", only: ["account"], expiry: "infinite", set: ["nocreate", "autoblock"], reason: "{{uw-botuhblock}} <!-- Username implies a bot, hard block -->" },
    { id: "uw-spamublock", group: "username", only: ["account"], expiry: "infinite", set: ["nocreate", "autoblock"], reason: "{{uw-spamublock}} <!-- Promotional username, promotional edits -->" },
    { id: "uw-softerblock", group: "username", only: ["account"], expiry: "infinite", reason: "{{uw-softerblock}} <!-- Promotional username, soft block -->" },
    { id: "uw-ublock-double", group: "username", only: ["account"], expiry: "infinite", reason: "{{uw-ublock-double}} <!-- Username closely resembles another user, soft block -->" },
    { id: "uw-ublock", group: "username", only: ["account"], expiry: "infinite", takes: ["reason"], reason: "{{uw-ublock}} <!-- Username violation, soft block -->" },
    { id: "uw-uhblock", group: "username", only: ["account"], expiry: "infinite", set: ["nocreate", "autoblock"], takes: ["reason"], reason: "{{uw-uhblock}} <!-- Username violation, hard block -->" },
    { id: "uw-uhblock-double", group: "username", only: ["account"], expiry: "infinite", set: ["nocreate", "autoblock"], reason: "{{uw-uhblock-double}} <!-- Attempted impersonation of another user, hard block -->" },
    { id: "uw-ublock-wellknown", group: "username", only: ["account"], expiry: "infinite", reason: "{{uw-ublock-wellknown}} <!-- Username represents a well-known person, soft block -->" },
    { id: "uw-causeblock", group: "username", only: ["account"], expiry: "infinite", reason: "{{uw-causeblock}} <!-- Username represents a non-profit, soft block -->" },
    { id: "uw-vaublock", group: "username", only: ["account"], expiry: "infinite", set: ["nocreate", "autoblock"], takes: ["page"], reason: "{{uw-vaublock}} <!-- Username violation, vandalism-only account -->" },
    { id: "blocked proxy", group: "templated", only: ["ip"], expiry: "1 year", set: ["nocreate", "hardblock"], plain: true, unsigned: true, reason: "{{blocked proxy}}" },
    { id: "CheckUser block", group: "templated", only: ["ip"], expiry: "1 week", set: ["nocreate"], plain: true, signature: true, right: "checkuser", reason: "{{CheckUser block}}" },
    { id: "checkuserblock-account", group: "templated", only: ["account", "temp"], expiry: "infinite", set: ["nocreate", "autoblock"], plain: true, signature: true, right: "checkuser", reason: "{{checkuserblock-account}}" },
    { id: "checkuserblock-wide", group: "templated", only: ["ip"], set: ["nocreate"], plain: true, signature: true, right: "checkuser", reason: "{{checkuserblock-wide}}" },
    { id: "colocationwebhost", group: "templated", only: ["ip"], expiry: "1 year", plain: true, unsigned: true, reason: "{{colocationwebhost}}" },
    { id: "oversightblock", group: "templated", expiry: "infinite", set: ["nocreate", "autoblock"], plain: true, signature: true, right: "suppressrevision", reason: "{{OversightBlock}}" },
    { id: "rangeblock", group: "templated", only: ["ip"], set: ["nocreate"], plain: true, signature: true, reason: "{{rangeblock}}" },
    { id: "spamblacklistblock", group: "templated", only: ["ip"], expiry: "1 month", set: ["nocreate", "disabletalk"], reason: "{{spamblacklistblock}} <!-- editor only attempts to add blacklisted links, see [[Special:Log/spamblacklist]] -->" },
    { id: "tor", group: "templated", only: ["ip"], expiry: "1 year", plain: true, unsigned: true, reason: "{{Tor}}" },
    { id: "webhostblock", group: "templated", only: ["ip"], expiry: "1 year", plain: true, unsigned: true, reason: "{{webhostblock}}" },
    { id: "zombie proxy", group: "templated", only: ["ip"], expiry: "1 month", set: ["nocreate"], plain: true, unsigned: true, reason: "{{zombie proxy}}" },
    { id: "uw-pblock", group: "partial", expiry: "24 hours", set: ["autoblock"], takes: ["reason"], reason: "" },
    { id: "uw-pblockindef", group: "partial", only: ["account", "temp"], expiry: "infinite", set: ["autoblock"], takes: ["reason"], reason: "" },
    { id: "uw-ewpblock", group: "partial", expiry: "24 hours", set: ["autoblock"], takes: ["reason"], reason: "[[WP:Edit warring|Edit warring]]" },
    { id: "uw-aepblock", group: "partial", set: ["autoblock"], takes: ["reason"], reason: "[[WP:Arbitration enforcement|Arbitration enforcement]]" },
    { id: "uw-epblock", group: "partial", only: ["account", "temp"], expiry: "infinite", set: ["autoblock", "noemail"], takes: ["reason"], reason: "Email [[WP:Harassment|harassment]]" },
    { id: "uw-llmpblock", group: "partial", expiry: "infinite", set: ["nocreate", "autoblock"], takes: ["page", "reason"], reason: "Repeatedly misusing a [[WP:Disruptive editing#Persistent LLM use|large language model]]" },
    { id: "uw-acpblock", group: "partial", expiry: "48 hours", set: ["nocreate", "autoblock"], takes: ["reason"], reason: "Misusing [[WP:Sock puppetry|multiple accounts]]" },
    { id: "uw-acpblockindef", group: "partial", only: ["account", "temp"], expiry: "infinite", set: ["nocreate", "autoblock"], takes: ["reason"], reason: "Misusing [[WP:Sock puppetry|multiple accounts]]" },
];

export interface BlockNotice {
    kind: UserKind;
    expiry: string;
    page?: string;
    details?: string;
    disabletalk?: boolean;
    hardblock?: boolean;
    noemail?: boolean;
    nocreate?: boolean;
    pages?: string[];
    namespaces?: string[];
}

const sentence = (items: string[]) => items.length < 3 ? items.join(" and ") : `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;

export function blockNotice(reason: BlockReason, notice: BlockNotice): string | null {
    const template = reason.template === undefined ? reason.id : reason.template;
    if (template === null) return null;
    if (reason.plain) return `{{${template}${reason.signature ? "|sig=~~~~" : ""}}}`;

    const { kind, expiry, page, details, pages = [], namespaces = [] } = notice;
    const indefinite = expiry === "infinite";
    let text = `{{subst:${template}`;
    if (page && reason.takes?.includes("page")) text += `|page=${page}`;
    text += indefinite ? "|indef=yes" : /^\d+ /.test(expiry) ? `|time=${expiry}` : "";
    if (kind === "ip" && !notice.hardblock) text += "|anon=yes";
    if (details && reason.takes?.includes("reason")) text += `|reason=${details}`;
    if (notice.disabletalk) text += "|notalk=yes";
    if (reason.group === "partial") {
        if (pages.length || namespaces.length) {
            text += `|area=${indefinite ? "certain " : "from certain "}`;
            if (pages.length) text += `pages (${sentence(pages.map(p => `[[:${p}]]`))})${namespaces.length ? " and certain " : ""}`;
            if (namespaces.length) text += `[[Wikipedia:Namespace|namespaces]] (${sentence(namespaces)})`;
        } else {
            if (notice.noemail) text += "|email=yes";
            if (notice.nocreate) text += "|accountcreate=yes";
        }
    }
    return `${text}|sig=yes}}`;
}

export const NAMESPACES: Record<string, string> = {
    0: "Article", 1: "Talk", 2: "User", 3: "User talk", 4: "Wikipedia", 5: "Wikipedia talk", 6: "File", 7: "File talk", 8: "MediaWiki", 9: "MediaWiki talk",
    10: "Template", 11: "Template talk", 12: "Help", 13: "Help talk", 14: "Category", 15: "Category talk", 100: "Portal", 101: "Portal talk",
    118: "Draft", 119: "Draft talk", 828: "Module", 829: "Module talk",
};
