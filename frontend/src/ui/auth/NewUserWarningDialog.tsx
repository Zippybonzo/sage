/*
This is an important dialog shown once for a first login on a browser
It contains information about the users responsibilities and agreements
*/

import * as React from "react";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import { useTranslation } from "react-i18next";
import { Alert, AlertTitle, Box } from "@mui/material";
import { LocalisedButtons } from "../LocalisedButtons";
import { PolicyLinks } from "../policy/PolicyPage";

interface NewUserWarningDialogProps {
    open: boolean;
    onClose: () => void;
    onLoginButtonClick: () => void;
}

export default function NewUserWarningDialog(props: NewUserWarningDialogProps): JSX.Element {
    const { t } = useTranslation();
    const { open, onClose } = props;
    const lB = LocalisedButtons();

    return (
        <Dialog
            open={open}
            onClose={onClose}
            scroll="paper"
            aria-labelledby="scroll-dialog-title"
            aria-describedby="scroll-dialog-description"
        >
            <DialogTitle id="scroll-dialog-title">{t("login:newUserWarning.title")}</DialogTitle>
            <DialogContent dividers={true}>
                <DialogContentText
                    tabIndex={-1}
                >
                    {t("login:newUserWarning.text")}
                </DialogContentText>
                <br />
                <Alert
                    severity="info"
                    variant="outlined"
                >
                    {t("login:newUserWarning.disclaimer")}
                    <Box sx={{ mt: 1, display: "flex", flexWrap: "wrap", columnGap: 2, rowGap: 0.5 }}><PolicyLinks /></Box>
                </Alert>
                <br />
                <Alert severity="warning" variant="outlined">
                    <AlertTitle>{t("login:newUserWarning.wmfDisclaimerTitle")}</AlertTitle>
                    {t("login:newUserWarning.wmfDisclaimerContent")}
                </Alert>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>{lB.CANCEL}</Button>
                <Button onClick={props.onLoginButtonClick}>{lB.OK}</Button>
            </DialogActions>
        </Dialog>
    );
}
