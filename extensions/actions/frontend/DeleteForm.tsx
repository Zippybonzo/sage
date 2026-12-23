import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Autocomplete, CircularProgress, FormGroup, TextField, ToggleButton, ToggleButtonGroup } from "@mui/material";
import { currentUser, service } from "@sage/frontend";
import { CRITERIA, Criterion, CriterionField, criterionFits, FieldValues, isComplete, PageFacts, ProposalKind, proposalFits } from "../enwiki/deletion";
import { breaksTemplate } from "../shared";
import { Choice, DeletionMethod, DialogProps, Frame, LINE, Tick } from "./dialog";
import { run } from "./run";

interface Facts extends PageFacts { creator: string }

export default function DeleteForm({ subject, methods }: DialogProps): JSX.Element {
    const { t } = useTranslation();
    const { wikiID, pageTitle } = subject;
    const english = wikiID === "enwiki";
    const [method, setMethod] = React.useState<DeletionMethod>(methods[0]);
    const [facts, setFacts] = React.useState<Facts | null>(null);
    const [failed, setFailed] = React.useState(false);
    const [criterion, setCriterion] = React.useState<Criterion | null>(null);
    const [values, setValues] = React.useState<FieldValues>({});
    const [reason, setReason] = React.useState("");
    const [kind, setKind] = React.useState<ProposalKind>("prod");
    const [notify, setNotify] = React.useState(true);
    const [deleteTalk, setDeleteTalk] = React.useState(false);

    React.useEffect(() => {
        service("wikis").query(wikiID, { action: "query", prop: "info|revisions", titles: pageTitle, rvdir: "newer", rvlimit: "1", rvprop: "user" }).then(({ query }) => {
            const page = query.pages[0];
            setFacts({ ns: page.ns, title: page.title, redirect: Boolean(page.redirect), creator: page.revisions?.[0]?.user ?? "" });
        }).catch(() => setFailed(true));
    }, []);

    const isMe = facts?.creator === currentUser().username.replace(/^[^:]+:/, "");
    const canNotify = Boolean(facts?.creator) && !isMe && (method === "prod" || !criterion?.noNotice);
    const name = (c: Criterion) => `${c.code ? `${c.code}: ` : ""}${t(`actions:criteria.${c.id}`)}`;
    const criteria = facts ? CRITERIA.filter(c => criterionFits(c, facts, method === "now") && (method !== "now" || c.code)) : [];
    const chosen = criteria.includes(criterion) ? criterion : null;
    const kinds = facts ? (["prod", "blp"] as const).filter(k => proposalFits(k, facts)) : [];

    const pick = (c: Criterion | null) => {
        setCriterion(c);
        setValues({});
        if (method === "now" && c) setReason(c.reason);
    };
    const badFields = Object.values(values).some(breaksTemplate);
    const badReason = method === "prod" && breaksTemplate(reason);
    const ready = method === "now" ? reason.trim() !== ""
        : method === "speedy" ? chosen !== null && isComplete(chosen, values) && !badFields
            : kinds.includes(kind) && (kind === "blp" || reason.trim() !== "") && !badReason;

    const field = (f: CriterionField) => f.check
        ? <Tick key={f.id} label={t(`actions:criterionFields.${chosen.id}.${f.id}`)} checked={values[f.id] === "yes"} onChange={on => setValues({ ...values, [f.id]: on ? "yes" : "" })} />
        : <TextField key={f.id} required={f.required} label={t([`actions:criterionFields.${chosen.id}.${f.id}`, `actions:criterionFields.${f.id}`])} value={values[f.id] ?? ""}
            error={breaksTemplate(values[f.id] ?? "")} helperText={breaksTemplate(values[f.id] ?? "") && t("actions:badDetails")}
            onChange={e => setValues({ ...values, [f.id]: e.target.value })} inputProps={{ maxLength: 500 }} />;

    const submit = async (): Promise<void> => {
        if (method === "now") {
            run("delete", subject, { reason, deleteTalk });
            return;
        }
        const notified = notify && canNotify;
        const about = method === "speedy" ? { criterion: chosen.id, fields: values } : { kind, reason };
        const done = await run(method === "speedy" ? "tagSpeedy" : "tagProposed", subject, { ...about, notified });
        if (done && notified) run("deletionNotice", { wikiID, pageTitle, user: facts.creator }, about);
    };

    return <Frame title={t("actions:dialog.delete", { target: pageTitle })} confirm={t(`actions:confirm.deletion.${method}`)} danger={method === "now"} ready={ready} onSubmit={submit}>
        {methods.length > 1 && <ToggleButtonGroup exclusive fullWidth size="small" value={method} aria-label={t("actions:deletion.method")} onChange={(_, m) => {
            if (!m) return;
            setMethod(m);
            setCriterion(null);
            setValues({});
            setReason("");
        }}>
            {[...methods].sort().map(m => <ToggleButton key={m} value={m}>{t(`actions:deletion.${m}`)}</ToggleButton>)}
        </ToggleButtonGroup>}
        {failed && <Alert severity="error">{t("actions:deletion.failed")}</Alert>}
        {!facts && !failed && english && <CircularProgress size={24} sx={{ alignSelf: "center" }} />}

        {english && facts && method !== "prod" && <Autocomplete<Criterion, false, false, false> options={criteria} value={chosen} onChange={(_, c) => pick(c)}
            groupBy={c => t(`actions:criterionGroups.${c.group}`)} getOptionLabel={name}
            renderOption={(props, c) => <li {...props} key={c.id}>{name(c)}</li>}
            renderInput={params => <TextField {...params} autoFocus label={t("actions:fields.criterion")} />} />}
        {method === "speedy" && chosen?.id === "attack" && <Alert severity="warning">{t("actions:deletion.blanks")}</Alert>}
        {method === "speedy" && chosen?.fields && <FormGroup sx={{ gap: 2 }}>{chosen.fields.map(field)}</FormGroup>}

        {method === "prod" && facts && kinds.length === 0 && <Alert severity="info">{t("actions:deletion.notProposable")}</Alert>}
        {method === "prod" && kinds.length > 1 && <Choice<ProposalKind> label={t("actions:fields.proposal")} value={kind} options={kinds} name={k => t(`actions:deletion.kinds.${k}`)} onChange={setKind} />}
        {(method === "now" || (method === "prod" && kind === "prod" && kinds.length > 0)) && <TextField required multiline maxRows={6} label={t("actions:fields.reason")} value={reason}
            error={badReason} helperText={badReason && t("actions:badDetails")} onChange={e => setReason(e.target.value)} inputProps={{ maxLength: method === "prod" ? 1000 : LINE }} />}

        {method === "now" && facts && facts.ns % 2 === 0 && <Tick label={t("actions:deletion.talk")} checked={deleteTalk} onChange={setDeleteTalk} />}
        {method !== "now" && canNotify && <Tick label={t("actions:deletion.notify", { user: facts.creator })} checked={notify} onChange={setNotify} />}
    </Frame>;
}
