import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography } from "@mui/material";
import { currentUser, i18n, LocalisedButtons, Panel, preferences, SageUI, WikiSelector, wikiSupport } from "@sage/frontend";
import { MAX_NOTE, RequestStatus } from "../../../common/src/approval";
import useAdmin, { admin } from "./useAdmin";

interface Mine {
    needed: boolean;
    open: boolean;
    from: string;
    request?: { id: number, wikiID: string, status: RequestStatus, date: string, reviewNote: string | null };
}

const day = (date: string) => new Date(date).toLocaleDateString(i18n.language, { dateStyle: "long" });

export const wikiName = (wikiID: string): string => {
    const wiki = wikiSupport()[wikiID];
    return !wiki ? wikiID : wiki.langName === "Special" ? wiki.name : `${wiki.langName} ${wiki.name}`;
};

function AskDialog({ onAsk, onClose }: { onAsk: (wikiID: string, note: string) => Promise<boolean>, onClose: () => void }): JSX.Element {
    const { t } = useTranslation();
    const [wikiID, setWikiID] = React.useState("");
    const [note, setNote] = React.useState("");
    const [busy, setBusy] = React.useState(false);
    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        if (await onAsk(wikiID, note)) onClose();
        else setBusy(false);
    };

    if (!wikiID) return <Dialog open fullWidth maxWidth="lg" onClose={onClose}>
        <DialogTitle>{t("admin:approval.ask")}</DialogTitle>
        <DialogContent>
            <WikiSelector onSelect={setWikiID} />
        </DialogContent>
        <DialogActions><Button onClick={onClose}>{LocalisedButtons().CANCEL}</Button></DialogActions>
    </Dialog>;
    return <Dialog open fullWidth maxWidth="sm" onClose={onClose}>
        <form onSubmit={submit}>
            <DialogTitle>{t("admin:approval.ask")}</DialogTitle>
            <DialogContent>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                    <Typography variant="h6" component="p" sx={{ flex: 1 }}>{wikiName(wikiID)}</Typography>
                    <Button onClick={() => setWikiID("")}>{t("admin:approval.change")}</Button>
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{t("admin:approval.shared")}</Typography>
                <TextField autoFocus fullWidth multiline minRows={4} label={t("admin:approval.note")} value={note} inputProps={{ maxLength: MAX_NOTE }} onChange={e => setNote(e.target.value)} />
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>{LocalisedButtons().CANCEL}</Button>
                <Button type="submit" variant="contained" disabled={busy}>{t("admin:approval.send")}</Button>
            </DialogActions>
        </form>
    </Dialog>;
}

export default function Approval(): JSX.Element | null {
    const { t } = useTranslation();
    const { data, error, loading, change } = useAdmin<Mine>("approval");
    const [asking, setAsking] = React.useState(false);
    if (error) return <Panel title={t("admin:approval.title")}><Alert severity="error">{error}</Alert></Panel>;
    if (!data?.needed) return null;

    const { request, open, from } = data;
    const pending = request?.status === "pending";
    return <Panel title={t("admin:approval.title")}>
        {pending ? <Alert severity="info">{t("admin:approval.pending", { wiki: wikiName(request.wikiID), date: day(request.date) })}</Alert> : <>
            {request?.status === "declined" && <Alert severity="warning" sx={{ mb: 1.5, overflowWrap: "anywhere" }}>{t("admin:approval.declined", { reason: request.reviewNote })}</Alert>}
            <Typography>{t("admin:approval.description")}</Typography>
            {!open && <Typography color="text.secondary" sx={{ mt: 1 }}>{t("admin:approval.from", { date: day(from) })}</Typography>}
        </>}
        <Box sx={{ mt: 1.5 }}>
            {pending ? <Button disabled={loading} onClick={() => change(admin.delete("approval", {}))}>{t("admin:approval.withdraw")}</Button>
                : <Button variant="contained" disabled={!open} onClick={() => setAsking(true)}>{t("admin:approval.ask")}</Button>}
        </Box>
        {asking && <AskDialog onAsk={(wikiID, note) => change(admin.put("approval", { wikiID, note }))} onClose={() => setAsking(false)} />}
    </Panel>;
}

export function ApprovalNews(): null {
    React.useEffect(() => {
        if (currentUser().isApproved) return;
        admin.get<Mine>("approval").then(({ needed, request }) => {
            if (!needed || request?.status !== "declined" || preferences().getPreference("approval/seen", 0) === request.id) return;
            SageUI.showSnackbar(i18n.t("admin:approval.news"), { variant: "info" });
            preferences().setPreference("approval/seen", request.id);
            preferences().commitPreferences().catch(console.error);
        }, console.error);
    }, []);
    return null;
}
