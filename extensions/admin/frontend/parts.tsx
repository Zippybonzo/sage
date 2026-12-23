import * as React from "react";
import { useTranslation } from "react-i18next";
import {
    Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, InputAdornment, TablePagination, TextField, Typography,
} from "@mui/material";
import { Search } from "@mui/icons-material";
import { i18n, LocalisedButtons, ShapeLoader } from "@sage/frontend";

export { Panel } from "@sage/frontend";

export interface Page<T> { rows: T[], total: number, pageSize: number }

export const plainName = (username: string): string => username.replace(/^[^:]+:/, "");
export const dateTime = (date: string): string => new Date(date).toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" });

export function Loaded<T>(props: { data: T | null, error: string, children: (data: T) => React.ReactNode }): JSX.Element {
    const { t } = useTranslation();
    if (props.error) return <Alert severity="error">{props.error}</Alert>;
    if (!props.data) return <Box sx={{ py: 6 }}><ShapeLoader label={t("admin:loading")} /></Box>;
    return <>{props.children(props.data)}</>;
}

export function SearchBar(props: { label: string, value: string, onChange: (value: string) => void }): JSX.Element {
    return <TextField fullWidth size="small" placeholder={props.label} value={props.value} onChange={e => props.onChange(e.target.value)}
        inputProps={{ "aria-label": props.label, maxLength: 100 }}
        InputProps={{ startAdornment: <InputAdornment position="start"><Search /></InputAdornment>, sx: { borderRadius: 99, bgcolor: "background.paper" } }} />;
}

export function Filters(props: { options: { id: string, label: string }[], value: string, onChange: (value: string) => void }): JSX.Element {
    return <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {props.options.map(o => <Chip key={o.id} label={o.label} aria-pressed={props.value === o.id} color={props.value === o.id ? "primary" : "default"}
            onClick={() => props.onChange(o.id)} />)}
    </Box>;
}

export function Pages(props: { page: number, data: Page<unknown>, onChange: (page: number) => void }): JSX.Element | null {
    if (props.data.total <= props.data.pageSize) return null;
    return <TablePagination component="div" count={props.data.total} page={props.page} rowsPerPage={props.data.pageSize} rowsPerPageOptions={[]}
        onPageChange={(_, page) => props.onChange(page)} />;
}

export function Empty({ text }: { text: string }): JSX.Element {
    return <Typography align="center" color="text.secondary" sx={{ py: 4 }}>{text}</Typography>;
}

export function ReasonDialog(props: { title: string, text: string, help?: string, confirm: string, onConfirm: (reason: string) => Promise<boolean>, onClose: () => void }): JSX.Element {
    const { t } = useTranslation();
    const [reason, setReason] = React.useState("");
    const [busy, setBusy] = React.useState(false);
    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        if (await props.onConfirm(reason.trim())) props.onClose();
        else setBusy(false);
    };
    return <Dialog open fullWidth maxWidth="xs" onClose={props.onClose}>
        <form onSubmit={submit}>
            <DialogTitle>{props.title}</DialogTitle>
            <DialogContent>
                <Typography sx={{ mb: 2 }}>{props.text}</Typography>
                <TextField autoFocus fullWidth required label={t("admin:reason")} helperText={props.help ?? t("admin:reasonHelp")} value={reason} inputProps={{ maxLength: 300 }} onChange={e => setReason(e.target.value)} />
            </DialogContent>
            <DialogActions>
                <Button onClick={props.onClose}>{LocalisedButtons().CANCEL}</Button>
                <Button type="submit" variant="contained" color="error" disabled={busy || !reason.trim()}>{props.confirm}</Button>
            </DialogActions>
        </form>
    </Dialog>;
}
