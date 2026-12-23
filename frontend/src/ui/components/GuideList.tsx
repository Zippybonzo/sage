// Guides from extensions, each opening as a short walkthrough
import * as React from "react";
import { useTranslation } from "react-i18next";
import {
    Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, List, ListItemButton,
    ListItemText, MobileStepper, Typography,
} from "@mui/material";
import { contributionsTo } from "../../kernel/registry";
import type { Guide } from "../../kernel/types";
import { LocalisedButtons } from "../LocalisedButtons";
import SageUI from "../SageUI";
import PreferenceList, { preferenceGroups, SaveStatus } from "../dialogs/preferences/PreferenceList";
import Shape, { shapeFor } from "./Shape";

const STEP_SHAPES = ["cookie9", "sunny", "clover", "cookie4", "flower", "diamond"] as const;

function GuideDialog(props: { guide: Guide, onClose: () => void }): JSX.Element {
    const { guide, onClose } = props;
    const lB = LocalisedButtons();
    const [step, setStep] = React.useState(0);
    const [busy, setBusy] = React.useState(false);
    const steps = guide.steps();
    const { title, text, settings } = steps[step];
    const groups = settings ? preferenceGroups() : [];
    const hasSettings = groups.some(g => g.preferences.some(p => settings.includes(`${g.groupId}/${p.id}`)));
    const isLast = step === steps.length - 1;

    const run = async () => {
        setBusy(true);
        try {
            await guide.action.run();
            onClose();
        } catch (e) {
            SageUI.showSnackbar(e.message, { variant: "error" });
        }
        setBusy(false);
    };

    return <Dialog open fullWidth maxWidth="sm" onClose={onClose}>
        <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Shape shape={STEP_SHAPES[step % STEP_SHAPES.length]} size={56} tone="tertiary">{guide.icon}</Shape>{guide.title()}
        </DialogTitle>
        <DialogContent key={step} sx={{ minHeight: "11rem" }}>
            <Typography variant="h6" gutterBottom>{title}</Typography>
            <Typography sx={{ whiteSpace: "pre-line" }}>{text}</Typography>
            {hasSettings && <Box sx={{ mt: 2 }}>
                <PreferenceList groups={groups} only={settings} />
                <Box sx={{ mt: 1 }}><SaveStatus /></Box>
            </Box>}
        </DialogContent>
        <MobileStepper variant="dots" position="static" steps={steps.length} activeStep={step} sx={{ bgcolor: "transparent" }}
            backButton={<Button disabled={step === 0} onClick={() => setStep(step - 1)}>{lB.BACK}</Button>}
            nextButton={<Button disabled={isLast} onClick={() => setStep(step + 1)}>{lB.NEXT}</Button>} />
        <DialogActions>
            <Button onClick={onClose}>{lB.CLOSE}</Button>
            {guide.action && <Button variant={isLast ? "contained" : "text"} disabled={busy} onClick={run}>{guide.action.label()}</Button>}
        </DialogActions>
    </Dialog>;
}

export default function GuideList(): JSX.Element {
    useTranslation();
    const [open, setOpen] = React.useState<Guide | null>(null);

    return <>
        <List>
            {contributionsTo("guide").map(guide => <ListItemButton key={guide.id} className="shape-hover" sx={{ gap: 2 }} onClick={() => setOpen(guide)}>
                <Shape shape={shapeFor(guide.id)} hover="circle" size={48} tone="tertiary">{guide.icon}</Shape>
                <ListItemText primary={guide.title()} secondary={guide.description()} />
            </ListItemButton>)}
        </List>
        {open && <GuideDialog guide={open} onClose={() => setOpen(null)} />}
    </>;
}
