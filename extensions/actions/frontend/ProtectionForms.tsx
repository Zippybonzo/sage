import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Autocomplete, Stack, TextField } from "@mui/material";
import { service, Subject } from "@sage/frontend";
import { PROTECTION_PRESETS, PROTECTION_REASONS, PROTECTION_REQUESTS, ProtectionGroup, ProtectionPreset } from "../enwiki/protection";
import { EXPIRIES, PROTECTION_LEVELS } from "../shared";
import { Choice, DialogProps, Frame, LINE, Tick } from "./dialog";
import { run, runBoth } from "./run";

interface Facts { exists: boolean, ns: number, wikitext: boolean, edit: string, move: string, create: string, text: string }

function useProtection({ wikiID, pageTitle }: Subject): Facts | null {
    const [facts, setFacts] = React.useState<Facts | null>(null);
    React.useEffect(() => {
        service("wikis").query(wikiID, { action: "query", prop: "info", inprop: "protection", titles: pageTitle }).then(({ query }) => {
            const page = query.pages[0];
            const all: { type: string, level: string, source?: string }[] = (page.protection ?? []).filter((p: any) => !p.source); // Not what a parent page gives it
            const level = (type: string) => all.find(p => p.type === type)?.level ?? "";
            setFacts({
                exists: !page.missing, ns: page.ns, wikitext: page.contentmodel === "wikitext", edit: level("edit"), move: level("move"), create: level("create"),
                text: all.map(p => `${p.type}: ${p.level}`).join(", "),
            });
        }).catch(console.error);
    }, []);
    return facts;
}

function Current({ facts }: { facts: Facts | null }): JSX.Element {
    const { t } = useTranslation();
    return facts && <Alert severity="info">{facts.text ? t("actions:protectedNow", { protection: facts.text }) : t("actions:notProtected")}</Alert>;
}

export function RequestProtectionForm({ subject }: DialogProps): JSX.Element {
    const { t } = useTranslation();
    const facts = useProtection(subject);
    const missing = facts && !facts.exists;
    const groups = (Object.keys(PROTECTION_REQUESTS) as ProtectionGroup[]).filter(g => (g === "create") === Boolean(missing) && (g !== "template" || [10, 828].includes(facts?.ns)));
    const [chosen, setLevel] = React.useState<ProtectionGroup>("semi");
    const level = groups.includes(chosen) ? chosen : groups[0];
    const reasons = Object.keys(PROTECTION_REASONS).filter(r => PROTECTION_REASONS[r].for.includes(level));
    const [chosenWhy, setWhy] = React.useState(reasons[0]);
    const why = reasons.includes(chosenWhy) ? chosenWhy : reasons[0];
    const [length, setLength] = React.useState<"temporary" | "indefinite">("temporary");
    const [details, setDetails] = React.useState("");
    return <Frame title={t("actions:dialog.requestProtection", { target: subject.pageTitle })} confirm={t("actions:confirm.request")} ready
        onSubmit={() => { run("requestProtection", subject, { level, why, indefinite: length === "indefinite", reason: details }); }}>
        <Current facts={facts} />
        <Choice<ProtectionGroup> label={t("actions:fields.requestLevel")} value={level} options={groups} name={o => t(`actions:requestLevels.${o}`)} onChange={setLevel} />
        <Choice<"temporary" | "indefinite"> label={t("actions:fields.expiry")} value={length} options={["temporary", "indefinite"]} name={o => t(`actions:lengths.${o}`)} onChange={setLength} />
        <Choice label={t("actions:fields.reason")} value={why} options={reasons} name={o => t(`actions:protectionReasons.${o}`)} onChange={setWhy} />
        <TextField label={t("actions:fields.details")} value={details} onChange={e => setDetails(e.target.value)} inputProps={{ maxLength: LINE }} />
    </Frame>;
}

export function RequestUnprotectionForm({ subject }: DialogProps): JSX.Element {
    const { t } = useTranslation();
    const [reason, setReason] = React.useState("");
    return <Frame title={t("actions:dialog.requestUnprotection", { target: subject.pageTitle })} confirm={t("actions:confirm.request")} ready={reason.trim() !== ""}
        onSubmit={() => { run("requestUnprotection", subject, { reason }); }}>
        <Current facts={useProtection(subject)} />
        <TextField autoFocus required label={t("actions:fields.reason")} value={reason} onChange={e => setReason(e.target.value)} inputProps={{ maxLength: LINE }} />
    </Frame>;
}

export function ProtectForm({ subject }: DialogProps): JSX.Element {
    const { t } = useTranslation();
    const english = subject.wikiID === "enwiki";
    const facts = useProtection(subject);
    const { rights } = service("wikis").useRights(subject.wikiID);
    const [preset, setPreset] = React.useState<ProtectionPreset | null>(null);
    const [levels, setLevels] = React.useState<{ edit?: string, move?: string, create?: string }>({});
    const [expiry, setExpiry] = React.useState("3 days");
    const [reason, setReason] = React.useState("");
    const [tagging, setTagging] = React.useState(true);

    const missing = facts && !facts.exists;
    const pending = preset?.group === "pending";

    const { edit = facts?.edit ?? "", move = facts?.move ?? "", create = facts?.create ?? "" } = levels;
    const allLevels = PROTECTION_LEVELS.filter(l => english || !["extendedconfirmed", "templateeditor"].includes(l) || [edit, move, create].includes(l));
    const presets = !english ? [] : PROTECTION_PRESETS.filter(p => (p.group === "create") === Boolean(missing)
        && (p.group !== "template" || [10, 828].includes(facts?.ns)) && (p.group !== "pending" || rights?.has("stablesettings")));
    const canTag = english && !missing && facts?.wikitext;

    const pick = (p: ProtectionPreset | null) => {
        setPreset(p);
        if (!p) return;
        setLevels({ edit: p.edit, move: p.move, create: p.create });
        if (p.expiry) setExpiry(p.expiry);
        setReason(p.reason);
    };
    const level = (type: "edit" | "move" | "create", value: string) => <Choice label={t(`actions:fields.${type}Level`)} value={value} options={allLevels}
        name={o => t(`actions:protection.${o || "none"}`)} onChange={v => setLevels({ ...levels, [type]: v })} />;

    return <Frame title={t("actions:dialog.protect", { target: subject.pageTitle })} confirm={t("actions:confirm.protect")} danger ready={facts !== null && reason.trim() !== ""}
        onSubmit={async () => {
            const chosen = Object.values(levels).some(l => l !== undefined) ? levels : missing ? { create } : { edit, move };
            const tag = !edit && !move && !pending ? "" : preset?.tag;
            await runBoth(pending ? ["pendingChanges", subject, { expiry, reason }] : ["protect", subject, { ...chosen, expiry, reason }],
                canTag && tagging && tag !== undefined && ["protectionTag", subject, { tag }]);
        }}>
        <Current facts={facts} />
        {presets.length > 0 && <Autocomplete<ProtectionPreset, false, false, false> options={presets} value={preset} onChange={(_, p) => pick(p)} groupBy={p => t(`actions:requestLevels.${p.group}`)}
            getOptionLabel={p => `${t(`actions:presets.${p.id}`)} (${t(`actions:requestLevels.${p.group}`)})`}
            renderOption={(props, p) => <li {...props} key={p.id}>{t(`actions:presets.${p.id}`)}</li>}
            renderInput={params => <TextField {...params} autoFocus label={t("actions:fields.preset")} />} />}
        {!pending && <Stack direction="row" spacing={2}>
            {missing ? level("create", create) : <>{level("edit", edit)}{level("move", move)}</>}
        </Stack>}
        <Choice label={t("actions:fields.expiry")} value={expiry} options={EXPIRIES} name={o => t(`actions:expiry.${o}`)} onChange={setExpiry} />
        <TextField required label={t("actions:fields.reason")} value={reason} onChange={e => setReason(e.target.value)} inputProps={{ maxLength: LINE }} />
        {canTag && (preset?.tag || (!edit && !move)) && <Tick checked={tagging} onChange={setTagging}
            label={preset?.tag && (edit || move || pending) ? t("actions:addTag", { tag: preset.tag }) : t("actions:removeTag")} />}
    </Frame>;
}
