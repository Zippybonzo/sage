// The page that is displayed while the patrol is loading
import { Popover, Button, Container, LinearProgress, Typography, Stack, Box } from "@mui/material";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { LocalisedButtons } from "../../LocalisedButtons";
import Sage from "../../../App";
import { SagePatrol } from "./SagePatrol";

let hasStartedLoading = false;
function startLoading() {
    if (!hasStartedLoading) {
        hasStartedLoading = true;
        Sage.SG.KeepSplashOpen = true;
        Sage.SG.WorkspaceManager.loadWorkspace();
    }
}

export default function PatrolLoading() {
    // This is all overlayed over the loading splash screen
    // Ref for div
    return (
        <LoadingStatusPopover />
    );
}

function LoadingStatusPopover() {

    const { t } = useTranslation();

    const lB = LocalisedButtons();

    // Popover open state
    const [open, setOpen] = React.useState(true);
    const [error, setError] = React.useState<string | undefined>(undefined);

    const [loadingState, setLoadingState] = React.useState<string>(
        t("patrol:loading.status.gettingWorkspace")
    );

    Sage.SG.WorkspaceManager.onLoadStatusChanged = (status: string) => {
        setLoadingState(status);
    };

    Sage.SG.WorkspaceManager.onLoadError = async (error: string) => {
        setError(error);
    };

    Sage.SG.WorkspaceManager.onLoadFinishedHandler = () => {
        setOpen(false);
        setTimeout(() => {
            Sage.SG.KeepSplashOpen = false;
            document.getElementById("loading").classList.remove("active");
            SagePatrol.TP.ready();
        }, 750);
    };


    startLoading();

    
    return (
        <Popover
            open={open}
            anchorOrigin={{
                vertical: "bottom",
                horizontal: "left",
            }}

            // slow it down
            TransitionProps={{
                timeout: {
                    enter: 500,
                    exit: 500,
                },
            }}

            sx={{
                zIndex: 9999999, // Keep above loading splash
                maxWidth: "30rem"
            }}

            anchorReference="anchorPosition"
            anchorPosition={{ top: 0, left: 0 }}
        >
            <Container sx={{
                p: 2,
            }}>
                <Stack spacing={1}>
                    {error ? (
                        <>
                            <Typography variant="h6">
                                {t("patrol:loading.error.title")}
                            </Typography>
                            <Typography variant="body1">
                                {error}
                            </Typography>
                            <Button variant="outlined" onClick={()=>{
                                window.location.reload();
                            }}>
                                {lB.RELOAD}
                            </Button>
                            <Button onClick={()=>{
                                window.location.href = "/";
                            }}>
                                {lB.CANCEL}
                            </Button>
                        </>
                    ): (
                        <>
                            <Box>
                                <Typography variant="h6">{t("patrol:loading.title")}</Typography>
                                <Typography variant="body1" noWrap>
                                    {loadingState}
                                </Typography>
                            </Box>
                        
                            <LinearProgress sx={{
                                width: "25rem"
                            }}/>

                            <Button onClick={()=>{
                                // This takes us back to the workspace selector
                                Sage.SG.LinkHandler.setURL("", []);
                                window.location.reload();
                            }}>
                                {lB.CANCEL}
                            </Button>
                        </>
                    )}
                </Stack>
            </Container>
        </Popover>
    );
}