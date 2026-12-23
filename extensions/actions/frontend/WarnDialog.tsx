import * as React from "react";
import { useTranslation } from "react-i18next";
import {
    Alert, Autocomplete, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton,
    Radio, RadioGroup, Stack, TextField, Tooltip, Typography,
} from "@mui/material";
import { Search } from "@mui/icons-material";
import { createStore, LocalisedButtons, service, Subject, WarningIcon } from "@sage/frontend";
import { nextLevel, UserWarning } from "../../../common/src/wiki/warnings";
import { closestLevel, WarningInfo, WarningLevel, WARNINGS, warningWikitext } from "../enwiki/warnings";
import { breaksTemplate } from "../shared";
import Preview from "./Preview";
import { lastWarning, revertAndWarn, RevertKind } from "./run";
import UserHeader from "./UserHeader";
import WarningPicker from "./WarningPicker";

export const warnStore = createStore<{ subject: Subject, revert: RevertKind } | null>(null);

function Form(props: { subject: Subject, revert: RevertKind }): JSX.Element {
    const { t } = useTranslation();
    const lB = LocalisedButtons();
    const { subject } = props;
    const practice = service("workspaces").current.useValue().workspaceConfig.practice;
    const [last, setLast] = React.useState<UserWarning | null | undefined>(undefined);
    const [warning, setWarning] = React.useState<WarningInfo>(WARNINGS[0]);
    const [chosen, setChosen] = React.useState<WarningLevel | null>(null);
    const [page, setPage] = React.useState(subject.pageTitle ?? "");
    const [about, setAbout] = React.useState("");
    const [details, setDetails] = React.useState("");
    const [reverting, setReverting] = React.useState(props.revert !== null);
    const [picking, setPicking] = React.useState(false);

    const [unchecked, setUnchecked] = React.useState(false);
    React.useEffect(() => {
        lastWarning(subject.wikiID, subject.user).then(setLast).catch(() => setUnchecked(true));
    }, []);

    const level = warning.levels.includes(chosen) ? chosen : closestLevel(warning, nextLevel(last ?? null));
    const badDetails = breaksTemplate(details);
    const badPage = !warning.about && /[[\]{}|<>#]/.test(page);
    const badAbout = Boolean(warning.about) && breaksTemplate(about);
    const subjectOf = (warning.about ? about : page).trim();

    const ready = !badDetails && !badPage && !badAbout && (!warning.aboutRequired || about.trim() !== "") && (last !== undefined || chosen !== null || !warning.levels.includes("1"));
    const close = () => warnStore.set(null);

    return <Dialog open fullWidth maxWidth="sm" onClose={close}>
        <Box component="form" sx={{ display: "flex", flexDirection: "column", minHeight: 0 }} onSubmit={e => {
            e.preventDefault();
            if (!ready) return;
            revertAndWarn(reverting ? props.revert : null, subject, { type: warning.id, level, details: warning.noDetails ? "" : details.trim(), page: page.trim(), about: about.trim() });
            close();
        }}>
            <DialogTitle>{t("actions:dialog.warn")}</DialogTitle>
            <DialogContent dividers>
                <Stack spacing={2}>
                    {practice && <Alert severity="info">{t("actions:practiceNote")}</Alert>}
                    <UserHeader subject={subject} warning={last} />
                    {unchecked && <Alert severity="warning">{t("actions:warningUnchecked")}</Alert>}
                    <Stack direction="row" spacing={1} alignItems="center">
                        <Autocomplete<WarningInfo, false, true, false> fullWidth disableClearable options={WARNINGS} value={warning} onChange={(_, value) => setWarning(value)}
                            groupBy={w => t(`actions:picker.groups.${w.group}`)} getOptionLabel={w => t(`actions:warnings.${w.id}`)}
                            renderInput={params => <TextField {...params} label={t("actions:fields.warning")} />} />
                        <Tooltip title={t("actions:picker.open")}>
                            <IconButton aria-label={t("actions:picker.open")} onClick={() => setPicking(true)}><Search /></IconButton>
                        </Tooltip>
                    </Stack>
                    {warning.levels[0] !== "" && <Box>
                        <Typography variant="body2" color="text.secondary" id="warning-level">{t("actions:fields.level")}</Typography>
                        <RadioGroup row aria-labelledby="warning-level" value={level} onChange={(_, value) => setChosen(value as WarningLevel)}>
                            {warning.levels.map(l => <React.Fragment key={l}>
                                {l === "4im" && <Box sx={{ flexBasis: "100%" }} />}
                                <Tooltip title={t(`actions:levels.${l}`)}><FormControlLabel value={l} sx={{ mr: { xs: 1, sm: 2 } }} label={<Box component="span" sx={{ display: "flex", alignItems: "center", gap: 0.5 }}><WarningIcon level={l} />{l === "4im" ? t("actions:onlyWarning") : l}</Box>}
                                    control={<Radio inputProps={{ "aria-label": t(`actions:levels.${l}`) }} />} /></Tooltip>
                            </React.Fragment>)}
                        </RadioGroup>
                    </Box>}
                    {!warning.about && <TextField label={t("actions:fields.page")} value={page} onChange={e => setPage(e.target.value)} error={badPage} inputProps={{ maxLength: 255 }} />}
                    {(warning.about === "user" || warning.about === "problem") && <TextField label={t(`actions:warningAbout.${warning.about}`)} value={about} error={badAbout}
                        required={warning.aboutRequired} onChange={e => setAbout(e.target.value)} inputProps={{ maxLength: 255 }} />}
                    {!warning.noDetails && <TextField label={t("actions:fields.additional")} value={details} onChange={e => setDetails(e.target.value)} inputProps={{ maxLength: 400 }}
                        error={badDetails} helperText={badDetails && t("actions:badDetails")} />}
                    <Box>
                        <Typography variant="body2" color="text.secondary" gutterBottom>{t("actions:fields.preview")}</Typography>
                        {!badDetails && !badPage && !badAbout && <Preview wikiID={subject.wikiID} user={subject.user} wikitext={warningWikitext(warning, level, subjectOf, details.trim())} />}
                    </Box>
                </Stack>
            </DialogContent>
            <DialogActions sx={{ flexWrap: "wrap" }}>
                {props.revert && <FormControlLabel sx={{ flex: { xs: "1 0 100%", sm: 1 }, pl: 1 }} label={t("actions:revertFirst")}
                    control={<Checkbox checked={reverting} onChange={(_, checked) => setReverting(checked)} />} />}
                <Button onClick={close}>{lB.CANCEL}</Button>
                <Button type="submit" variant="contained" disabled={!ready}>{t(reverting ? "actions:confirm.revertWarn" : "actions:confirm.warn")}</Button>
            </DialogActions>
        </Box>
        {picking && <WarningPicker selected={warning} onClose={() => setPicking(false)} onSelect={choice => {
            setWarning(choice);
            setPicking(false);
        }} />}
    </Dialog>;
}

export default function WarnDialog(): JSX.Element {
    const open = warnStore.useValue();
    return open && <Form {...open} />;
}
