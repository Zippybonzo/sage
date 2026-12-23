import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Autocomplete, Box, FormGroup, TextField, Typography } from "@mui/material";
import { DateTime } from "luxon";
import { service } from "@sage/frontend";
import { BLOCK_REASONS, BlockReason, blockNotice, NAMESPACES, userKind } from "../enwiki/blocks";
import { breaksTemplate, EXPIRIES } from "../shared";
import { Choice, DialogProps, Frame, LINE, Tick, useLastWarning } from "./dialog";
import Preview from "./Preview";
import { run } from "./run";
import UserHeader from "./UserHeader";

type Flag = "nocreate" | "autoblock" | "hardblock" | "noemail" | "disabletalk";

interface CurrentBlock { expiry: string, by: string, reason: string, partial: boolean, nocreate: boolean, autoblock: boolean, anononly: boolean, noemail: boolean, allowusertalk: boolean, user: string }

export default function BlockForm({ subject }: DialogProps): JSX.Element {
    const { t, i18n } = useTranslation();
    const { wikiID, user, pageTitle } = subject;
    const english = wikiID === "enwiki";
    const kind = userKind(user);
    const warning = useLastWarning(subject);
    const { rights } = service("wikis").useRights(wikiID);
    const [current, setCurrent] = React.useState<CurrentBlock | null | undefined>(undefined);
    const [unchecked, setUnchecked] = React.useState(false);

    const [preset, setPreset] = React.useState<BlockReason | null>(null);
    const [expiry, setExpiry] = React.useState("31 hours");
    const [reason, setReason] = React.useState("");
    const [details, setDetails] = React.useState("");
    const [flags, setFlags] = React.useState<Partial<Record<Flag, boolean>>>({ nocreate: true, autoblock: kind !== "ip" });
    const [page, setPage] = React.useState(pageTitle ?? "");
    const [pages, setPages] = React.useState<string[]>([]);
    const [namespaces, setNamespaces] = React.useState<string[]>([]);
    const [notify, setNotify] = React.useState(true);

    React.useEffect(() => {
        service("wikis").query(wikiID, { action: "query", list: "blocks", ...(kind === "ip" ? { bkip: user } : { bkusers: user }), bkprop: "user|by|expiry|reason|flags" })
            .then(({ query }) => setCurrent(query.blocks.find((b: CurrentBlock) => b.user === user) ?? query.blocks[0] ?? null)).catch(() => setUnchecked(true));
        if (english) pick(BLOCK_REASONS.find(r => r.id === "uw-vblock"));
    }, []);

    const own = current?.user === user;
    const presets = BLOCK_REASONS.filter(r => (!r.only || r.only.includes(kind)) && (!r.right || rights?.has(r.right)) && (!r.whileBlocked || own && !current.partial));
    const pick = (r: BlockReason) => {
        setPreset(r);
        setReason(r.reason);
        if (r.whileBlocked && current) {
            setExpiry(["infinity", "infinite"].includes(current.expiry) ? "infinite" : current.expiry);
            setFlags({ nocreate: current.nocreate, autoblock: current.autoblock, hardblock: !current.anononly, noemail: current.noemail, disabletalk: true });
            return;
        }
        setExpiry(r.expiry && !(kind === "ip" && r.expiry === "infinite") ? r.expiry : "31 hours"); // Addresses change hands
        setFlags(Object.fromEntries((r.set ?? []).map(f => [f, true])));
        if (r.group === "partial" && pages.length === 0 && pageTitle && !r.set?.some(f => ["nocreate", "noemail"].includes(f))) setPages([pageTitle]);
    };
    const partial = preset?.group === "partial";

    const cleanDetails = details.trim();
    const said = cleanDetails || (preset && !preset.reason && !breaksTemplate(reason) ? reason.trim() : "");
    const badDetails = breaksTemplate(details);
    const badPage = /[[\]{}|<>#]/.test(page);
    const on = (f: Flag) => flags[f] === true;
    const canDisableTalk = !partial || namespaces.includes("3");
    const options = {
        expiry, nocreate: on("nocreate"), autoblock: on("autoblock"), hardblock: on("hardblock"), noemail: on("noemail"), disabletalk: on("disabletalk") && canDisableTalk,
        ...(partial && { partial: true, pages, namespaces }),
    };
    const notice = preset && blockNotice(preset, {
        ...options, kind, page: page.trim(), details: said, pages: partial ? pages : [], namespaces: partial ? namespaces.map(id => NAMESPACES[id]) : [],
    });
    const covers = !partial || pages.length > 0 || namespaces.length > 0 || on("nocreate") || on("noemail");
    const ready = reason.trim() !== "" && covers && !badDetails && !badPage && (current !== undefined || unchecked);
    const tick = (flag: Flag) => <Tick label={t(`actions:blockFlags.${flag}`)} checked={on(flag)} onChange={value => setFlags({ ...flags, [flag]: value })} />;
    const offered = english && kind === "ip" ? EXPIRIES.filter(e => e !== "infinite") : EXPIRIES;
    const expiries = offered.includes(expiry) ? offered : [expiry, ...offered];
    const when = (value: string) => ["infinity", "infinite"].includes(value) ? t("actions:expiry.infinite")
        : DateTime.fromISO(value).setLocale(i18n.language).toLocaleString(DateTime.DATETIME_MED);

    return <Frame title={t("actions:dialog.block", { target: user })} confirm={t(own ? "actions:confirm.reblock" : "actions:confirm.block")} danger ready={ready}
        onSubmit={async () => {
            const done = await run("block", { ...subject, pageTitle: undefined }, { ...options, reason, reblock: own });
            if (done && english && notify && notice) run("blockNotice", { ...subject, pageTitle: page.trim() || undefined }, { ...options, type: preset.id, details: said });
        }}>
        <UserHeader subject={subject} warning={warning} />
        {current && <Alert severity="warning">{t("actions:blockedNow", { by: current.by, expiry: when(current.expiry), reason: current.reason })}</Alert>}
        {unchecked && <Alert severity="warning">{t("actions:blockUnchecked")}</Alert>}
        {english && <Autocomplete<BlockReason, false, true, false> disableClearable options={presets} value={preset ?? presets[0]} onChange={(_, r) => pick(r)}
            groupBy={r => t(`actions:blockGroups.${r.group}`)} getOptionLabel={r => t(`actions:blockReasons.${r.id}`)}
            renderOption={(props, r) => <li {...props} key={r.id}>{t(`actions:blockReasons.${r.id}`)}</li>}
            renderInput={params => <TextField {...params} autoFocus label={t("actions:fields.blockType")} />} />}
        {partial && <>
            <Autocomplete multiple freeSolo options={[]} value={pages} onChange={(_, value) => setPages((value as string[]).slice(0, 10))}
                renderInput={params => <TextField {...params} label={t("actions:fields.blockPages")} helperText={t("actions:pressEnter")} />} />
            <Autocomplete multiple options={Object.keys(NAMESPACES)} value={namespaces} onChange={(_, value) => setNamespaces(value)} getOptionLabel={id => NAMESPACES[id]}
                renderInput={params => <TextField {...params} label={t("actions:fields.blockNamespaces")} />} />
        </>}
        <Choice label={t("actions:fields.expiry")} value={expiry} options={expiries} name={o => EXPIRIES.includes(o) ? t(`actions:expiry.${o}`) : when(o)} onChange={setExpiry} />
        <TextField required label={t("actions:fields.logReason")} value={reason} onChange={e => setReason(e.target.value)} inputProps={{ maxLength: LINE }} />
        <FormGroup>
            {tick("nocreate")}
            {tick(kind === "ip" ? "hardblock" : "autoblock")}
            {kind === "account" && tick("noemail")}
            {canDisableTalk && tick("disabletalk")}
        </FormGroup>
        {english && notice && <>
            <Tick label={t("actions:leaveNotice")} checked={notify} onChange={setNotify} />
            {notify && <>
                {preset.takes?.includes("page") && <TextField label={t("actions:fields.page")} value={page} error={badPage} onChange={e => setPage(e.target.value)} inputProps={{ maxLength: 255 }} />}
                {preset.takes?.includes("reason") && <TextField label={t("actions:fields.noticeReason")} value={details} onChange={e => setDetails(e.target.value)} error={badDetails}
                    helperText={badDetails ? t("actions:badDetails") : !cleanDetails && said ? t("actions:noticeReasonHelp") : undefined} inputProps={{ maxLength: LINE }} />}
                {!badDetails && !badPage && <Box>
                    <Typography variant="body2" color="text.secondary" gutterBottom>{t("actions:fields.preview")}</Typography>
                    <Preview wikiID={wikiID} user={user} wikitext={notice} />
                </Box>}
            </>}
        </>}
    </Frame>;
}
