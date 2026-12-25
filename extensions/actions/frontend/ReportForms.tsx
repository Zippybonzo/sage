import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Autocomplete, Box, CircularProgress, FormGroup, Link, TextField, Typography } from "@mui/material";
import { DateTime } from "luxon";
import { currentUser, service } from "@sage/frontend";
import { USERNAME_PROBLEMS, VANDALISM_REASONS } from "../enwiki/reports";
import { breaksEvidence, breaksTemplate } from "../shared";
import { DialogProps, Frame, LINE, PickOne, Tick, toggle, useLastWarning } from "./dialog";
import { run, runBoth } from "./run";
import UserHeader from "./UserHeader";

const keysOf = <T extends object>(list: T) => Object.keys(list) as (keyof T & string)[];

export function VandalismForm({ subject }: DialogProps): JSX.Element {
    const { t } = useTranslation();
    const warning = useLastWarning(subject);
    const [kind, setKind] = React.useState<keyof typeof VANDALISM_REASONS | "other" | "">("");
    const [comment, setComment] = React.useState("");
    const [linked, setLinked] = React.useState(Boolean(subject.pageTitle));

    React.useEffect(() => { if (warning?.level >= 4) setKind(now => now || "final"); }, [warning]);

    return <Frame title={t("actions:dialog.report", { target: subject.user })} confirm={t("actions:confirm.report")} ready={(kind !== "" && kind !== "other") || comment.trim() !== ""}
        onSubmit={() => {
            const { pageTitle, revisionID, ...user } = subject;
            run("report", linked ? { ...user, pageTitle, revisionID } : user, { kind: kind === "other" || !kind ? undefined : kind, reason: comment });
        }}>
        <UserHeader subject={subject} warning={warning} />
        <PickOne<keyof typeof VANDALISM_REASONS | "other"> label={t("actions:fields.reason")} options={[...keysOf(VANDALISM_REASONS), "other"]} value={kind} name={r => t(`actions:vandalismReasons.${r}`)} onChange={setKind} />
        <TextField multiline maxRows={5} required={kind === "other"} label={t("actions:fields.comment")} value={comment} onChange={e => setComment(e.target.value)} inputProps={{ maxLength: LINE }} />
        {subject.pageTitle && <Tick label={t("actions:linkEdit", { page: subject.pageTitle })} checked={linked} onChange={setLinked} />}
    </Frame>;
}

export function UsernameForm({ subject }: DialogProps): JSX.Element {
    const { t } = useTranslation();
    const warning = useLastWarning(subject);
    const [kind, setKind] = React.useState<keyof typeof USERNAME_PROBLEMS | "">("");
    const [comment, setComment] = React.useState("");
    return <Frame title={t("actions:dialog.reportUsername", { target: subject.user })} confirm={t("actions:confirm.report")} ready={kind !== ""}
        onSubmit={() => { run("reportUsername", subject, { kind, reason: comment }); }}>
        <UserHeader subject={subject} warning={warning} />
        <PickOne<keyof typeof USERNAME_PROBLEMS> label={t("actions:fields.reason")} options={keysOf(USERNAME_PROBLEMS)} value={kind} name={p => t(`actions:problems.${p}`)} onChange={setKind} />
        <TextField multiline maxRows={5} label={t("actions:fields.comment")} value={comment} onChange={e => setComment(e.target.value)} inputProps={{ maxLength: LINE }} />
    </Frame>;
}

export function SockpuppetForm({ subject }: DialogProps): JSX.Element {
    const { t } = useTranslation();
    const warning = useLastWarning(subject);
    const [master, setMaster] = React.useState("");
    const [accounts, setAccounts] = React.useState<string[]>([]);
    const [typing, setTyping] = React.useState("");
    const [evidence, setEvidence] = React.useState("");
    const [checkuser, setCheckuser] = React.useState(false);
    const all = [...accounts, typing.trim()].filter(Boolean); // Whatever was typed last counts without pressing Enter
    const bad = breaksEvidence(evidence);
    return <Frame title={t("actions:dialog.reportSockpuppets", { target: subject.user })} confirm={t("actions:confirm.report")}
        ready={(master.trim() !== "" || all.length > 0) && evidence.trim() !== "" && !bad}
        onSubmit={() => { run("reportSockpuppets", subject, { master: master.trim() || undefined, accounts: all, reason: evidence, checkuser }); }}>
        <UserHeader subject={subject} warning={warning} />
        <TextField label={t("actions:fields.master")} helperText={t("actions:masterHelp", { user: subject.user })} value={master}
            onChange={e => setMaster(e.target.value.replace(/^User:/i, ""))} inputProps={{ maxLength: 85 }} />
        <Autocomplete multiple freeSolo options={[]} value={accounts} inputValue={typing} onInputChange={(_, value) => setTyping(value.replace(/^User:/i, ""))}
            onChange={(_, value) => setAccounts(value as string[])}
            renderInput={params => <TextField {...params} label={t("actions:fields.accounts")} />} />
        <TextField multiline minRows={4} required label={t("actions:fields.evidence")} value={evidence} onChange={e => setEvidence(e.target.value)} inputProps={{ maxLength: 3000 }}
            error={bad} helperText={bad && t("actions:errors.badEvidence")} />
        <Tick label={t("actions:requestCheckUser")} checked={checkuser} onChange={setCheckuser} />
    </Frame>;
}

interface Edit { revid: number, timestamp: string, comment?: string, user?: string, tags?: string[] }

function EditList(props: { title: string, empty: string, wikiID: string, edits: Edit[], chosen: number[], onChange: (chosen: number[]) => void }): JSX.Element {
    const { t, i18n } = useTranslation();
    const { title, empty, wikiID, edits, chosen, onChange } = props;
    return <Box>
        <Typography variant="subtitle2" component="h3">{title}</Typography>
        {edits.length === 0 && <Typography variant="body2" color="text.secondary">{empty}</Typography>}
        <FormGroup sx={{ maxHeight: 200, overflowY: "auto", flexWrap: "nowrap" }}>
            {edits.map(e => <Tick key={e.revid} checked={chosen.includes(e.revid)} onChange={on => onChange(toggle(chosen, e.revid, on))}
                label={<Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
                    {DateTime.fromISO(e.timestamp).setLocale(i18n.language).toLocaleString(DateTime.DATETIME_MED)}{" "}
                    <Link target="_blank" rel="noreferrer" href={service("wikis").url(wikiID, "", { diff: "prev", oldid: String(e.revid) })}>{t("actions:diff")}</Link>
                    {" "}{e.comment || t("actions:noSummary")}
                </Typography>} />)}
        </FormGroup>
    </Box>;
}

export function EditWarForm({ subject }: DialogProps): JSX.Element {
    const { t } = useTranslation();
    const { wikiID, pageTitle, user } = subject;
    const warning = useLastWarning(subject);
    const [found, setFound] = React.useState<{ reverts: Edit[], warnings: Edit[], attempts: Edit[] } | null>(null);
    const [failed, setFailed] = React.useState(false);
    const [reverts, setReverts] = React.useState<number[]>([]);
    const [warnings, setWarnings] = React.useState<number[]>([]);
    const [attempts, setAttempts] = React.useState<number[]>([]);
    const [comment, setComment] = React.useState("");
    const [notify, setNotify] = React.useState(true);

    React.useEffect(() => {
        const wikis = service("wikis");
        const me = currentUser().username.replace(/^[^:]+:/, "");
        const recent = async (titles: string, only: Record<string, string>): Promise<Edit[]> => {
            const { query } = await wikis.query(wikiID, {
                action: "query", prop: "revisions", titles, rvprop: "ids|timestamp|comment|user|tags", rvlimit: "50",
                rvend: DateTime.utc().minus({ hours: 48 }).startOf("second").toISO({ suppressMilliseconds: true }), ...only,
            });
            return query.pages[0].revisions ?? [];
        };
        (async () => {
            const { query } = await wikis.query(wikiID, { action: "query", prop: "info", inprop: "associatedpage", titles: pageTitle });
            const [edits, talk, discussion] = await Promise.all([
                recent(pageTitle, { rvuser: user }), recent(`User talk:${user}`, { rvexcludeuser: user }), recent(query.pages[0].associatedpage, { rvuser: me }),
            ]);
            setFound({ reverts: edits, warnings: talk, attempts: discussion });
            setReverts(edits.filter(e => e.tags?.some(tag => ["mw-undo", "mw-rollback", "mw-manual-revert"].includes(tag))).map(e => e.revid));
            setWarnings(talk.filter(e => /3rr|edit.?war|uw-ew/i.test(e.comment ?? "")).map(e => e.revid));
        })().catch(e => { console.error(e); setFailed(true); });
    }, []);

    const bad = breaksTemplate(comment.replace(/\n/g, " "));
    const list = { wikiID, empty: t("actions:editWar.none") };
    return <Frame title={t("actions:dialog.reportEditWar", { target: user })} confirm={t("actions:confirm.report")} ready={reverts.length > 0 && !bad}
        onSubmit={async () => {
            await runBoth(["reportEditWar", subject, { reverts, warnings, attempts, reason: comment }], notify && ["editWarNotice", subject]);
        }}>
        <UserHeader subject={subject} warning={warning} />
        <Typography variant="body2">{t("actions:editWar.about", { page: pageTitle })}</Typography>
        {failed && <Alert severity="error">{t("actions:editWar.failed")}</Alert>}
        {!found && !failed && <CircularProgress size={24} sx={{ alignSelf: "center" }} />}
        {found && <>
            <EditList {...list} title={t("actions:editWar.reverts")} edits={found.reverts} chosen={reverts} onChange={setReverts} />
            {reverts.length < 3 && <Alert severity="info">{t("actions:editWar.few")}</Alert>}
            <EditList {...list} title={t("actions:editWar.warnings")} edits={found.warnings} chosen={warnings} onChange={setWarnings} />
            <EditList {...list} title={t("actions:editWar.attempts")} edits={found.attempts} chosen={attempts} onChange={setAttempts} />
        </>}
        <TextField multiline maxRows={6} label={t("actions:fields.comment")} value={comment} onChange={e => setComment(e.target.value)} inputProps={{ maxLength: 1000 }}
            error={bad} helperText={bad && t("actions:badDetails")} />
        <Tick label={t("actions:editWar.notify", { user })} checked={notify} onChange={setNotify} />
    </Frame>;
}
