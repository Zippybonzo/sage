import * as React from "react";
import { useTranslation } from "react-i18next";
import { Autocomplete, TextField } from "@mui/material";
import { REVERT_REASONS } from "../enwiki/revertReasons";
import BlockForm from "./BlockForm";
import DeleteForm from "./DeleteForm";
import { DialogAction, DialogProps, dialogStore, Frame, LINE, Tick } from "./dialog";
import { ProtectForm, RequestProtectionForm, RequestUnprotectionForm } from "./ProtectionForms";
import { EditWarForm, SockpuppetForm, UsernameForm, VandalismForm } from "./ReportForms";
import { run } from "./run";

function RevertForm({ subject, revert, goodFaith }: DialogProps): JSX.Element {
    const { t } = useTranslation();
    const [reason, setReason] = React.useState("");
    const [hideName, setHideName] = React.useState(false);
    const english = subject.wikiID === "enwiki";
    return <Frame title={t(goodFaith ? "actions:dialog.revertGoodFaith" : "actions:dialog.revert", { target: subject.pageTitle })} confirm={t("actions:labels.revert")} ready={reason.trim() !== ""}
        onSubmit={() => { run(revert, subject, { reason, ...(hideName && { hideName }), ...(goodFaith && { goodFaith }) }); }}>
        <Autocomplete freeSolo openOnFocus options={english ? REVERT_REASONS : []} inputValue={reason} onInputChange={(_, value) => setReason(value.slice(0, LINE))}
            renderInput={params => <TextField {...params} autoFocus required label={t("actions:fields.reason")} />} />
        {english && <Tick label={t("actions:hideName")} checked={hideName} onChange={setHideName} />}
    </Frame>;
}

const FORMS: Record<DialogAction, (props: DialogProps) => JSX.Element> = {
    revert: RevertForm,
    report: VandalismForm,
    reportUsername: UsernameForm,
    reportSockpuppets: SockpuppetForm,
    reportEditWar: EditWarForm,
    requestProtection: RequestProtectionForm,
    requestUnprotection: RequestUnprotectionForm,
    protect: ProtectForm,
    block: BlockForm,
    delete: DeleteForm,
};

export default function ActionDialog(): JSX.Element {
    const open = dialogStore.useValue();
    if (!open) return null;
    const Form = FORMS[open.action];
    return <Form key={`${open.action}:${open.subject.user}:${open.subject.pageTitle}`} {...open} />;
}
