import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Radio, RadioGroup, Stack, TextField } from "@mui/material";
import { createStore, LocalisedButtons, service, Subject } from "@sage/frontend";
import { UserWarning } from "../../../common/src/wiki/warnings";
import { ActionID } from "../shared";
import { lastWarning, RevertKind } from "./run";

export type DeletionMethod = "now" | "speedy" | "prod";

export type DialogAction = "revert" | Extract<ActionID, "report" | "reportUsername" | "reportSockpuppets" | "reportEditWar" | "requestProtection" | "requestUnprotection" | "protect" | "block" | "delete">;

export interface DialogProps {
    action: DialogAction;
    subject: Subject;
    revert?: RevertKind;
    goodFaith?: boolean;
    methods?: DeletionMethod[];
}

export const dialogStore = createStore<DialogProps | null>(null);
export const closeDialog = () => dialogStore.set(null);

export const LINE = 400;

interface FrameProps {
    title: string;
    confirm: string;
    danger?: boolean;
    ready: boolean;
    onSubmit: () => void;
    children: React.ReactNode;
}

export function Frame({ title, confirm, danger, ready, onSubmit, children }: FrameProps): JSX.Element {
    const { t } = useTranslation();
    const lB = LocalisedButtons();
    const practice = service("workspaces").current.useValue().workspaceConfig.practice;
    return <Dialog open fullWidth maxWidth="sm" onClose={closeDialog}>
        <form style={{ display: "flex", flexDirection: "column", minHeight: 0 }} onSubmit={e => {
            e.preventDefault();
            if (!ready) return;
            onSubmit();
            closeDialog();
        }}>
            <DialogTitle sx={{ overflowWrap: "anywhere" }}>{title}</DialogTitle>
            <DialogContent dividers>
                <Stack spacing={2}>
                    {practice && <Alert severity="info">{t("actions:practiceNote")}</Alert>}
                    {children}
                </Stack>
            </DialogContent>
            <DialogActions>
                <Button onClick={closeDialog}>{lB.CANCEL}</Button>
                <Button type="submit" variant="contained" color={danger ? "error" : "primary"} disabled={!ready}>{confirm}</Button>
            </DialogActions>
        </form>
    </Dialog>;
}

export function Choice<T extends string>(props: { label: string, value: T, options: readonly T[], name: (option: T) => string, onChange: (value: T) => void }): JSX.Element {
    const { label, value, options, name, onChange } = props;
    return <TextField select fullWidth label={label} value={value} onChange={e => onChange(e.target.value as T)}>
        {options.map(o => <MenuItem key={o} value={o}>{name(o)}</MenuItem>)}
    </TextField>;
}

export function Tick(props: { label: React.ReactNode, checked: boolean, disabled?: boolean, onChange: (checked: boolean) => void }): JSX.Element {
    return <FormControlLabel sx={{ "&&": { ml: "-11px" } }} label={props.label} disabled={props.disabled}
        control={<Checkbox checked={props.checked} onChange={(_, checked) => props.onChange(checked)} />} />;
}

export function PickOne<T extends string>(props: { label: string, value: T | "", options: readonly T[], name: (option: T) => string, onChange: (value: T) => void }): JSX.Element {
    return <RadioGroup aria-label={props.label} value={props.value} onChange={(_, value) => props.onChange(value as T)}>
        {props.options.map(o => <FormControlLabel key={o} sx={{ "&&": { ml: "-11px" } }} value={o} label={props.name(o)} control={<Radio />} />)}
    </RadioGroup>;
}

export const toggle = <T,>(list: T[], item: T, on: boolean): T[] => on ? [...list, item] : list.filter(i => i !== item);

export function useLastWarning(subject: Subject): UserWarning | null | undefined {
    const [warning, setWarning] = React.useState<UserWarning | null | undefined>(undefined);
    React.useEffect(() => { lastWarning(subject.wikiID, subject.user).then(setWarning).catch(console.error); }, []);
    return warning;
}
