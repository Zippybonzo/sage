// The page that is displayed while the patrol is loading
import { Popover, Button, Container, LinearProgress, Typography, Stack, Box } from "@mui/material";
import * as React from "react";
import { useTranslation } from "react-i18next";
import FullPageImage from "../../components/FullPageImage";
import { LocalisedButtons } from "../../LocalisedButtons";
import Teyora from "../../../App";
import TeyoraUI from "../../TeyoraUI";
import { TeyoraPatrol } from "./TeyoraPatrol";

let hasStartedLoading = false;
function startLoading() {
    if (!hasStartedLoading) {
        hasStartedLoading = true;
        Teyora.TY.WorkspaceManager.loadWorkspace();
    }
}

export default function PatrolLoading() {
    // Pick a random backdrop
    const backdrops = [
        "BigOldDam",
        "RedTunnel",
        "Friends",
        "Hilkeston",
        "Training",
        "BTECGherkin",
        "Hell",
        "Hell2",
        "Hell3",
        "PhillyOverTheHill",
        "Chaos",
        "GenericAmerica",
        "Fart",
        "FallingApart",
    ];

    // Select a random backdrop
    const backdrop = backdrops[Math.floor(Math.random() * backdrops.length)];

    // Ref for div
    const divRef = React.useRef<HTMLDivElement>(null);

    return (
        <div ref={divRef}>
            <FullPageImage image={`/images/backdrops/${backdrop}.jpg`} />
            <LoadingStatusPopover divRef={divRef} />
        </div>
    );
}

function LoadingStatusPopover(props: { divRef: React.RefObject<HTMLDivElement> }) {

    const { t } = useTranslation();

    const lB = LocalisedButtons();

    // Popover open state
    const [open, setOpen] = React.useState(true);

    const [loadingState, setLoadingState] = React.useState<string>(
        t("patrol:loading.status.gettingWorkspace")
    );

    Teyora.TY.WorkspaceManager.onLoadStatusChanged = (status: string) => {
        setLoadingState(status);
    };

    Teyora.TY.WorkspaceManager.onLoadError = async (error: string) => {
        setOpen(false);
        const msgBoxResult = await TeyoraUI.showAlertBox(error, t("patrol:loading.error.title"), [
            lB.CANCEL,
            lB.RELOAD
        ]);

        if (msgBoxResult == lB.CANCEL) Teyora.TY.LinkHandler.setURL("", []);
        
        window.location.reload();
    };

    Teyora.TY.WorkspaceManager.onLoadFinishedHandler = () => {
        setOpen(false);
        setTimeout(() => {
            TeyoraPatrol.TP.ready();
        }, 750);
    };


    startLoading();

    
    return (
        <Popover
            anchorEl={props.divRef.current}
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
        >
            <Container sx={{
                p: 2,
            }}>
                <Stack spacing={1}>
                    <Box>
                        <Typography variant="h6">{t("patrol:loading.title")}</Typography>
                        <Typography variant="body1" noWrap>
                            {loadingState}
                        </Typography>
                    </Box>
                        
                    <LinearProgress sx={{
                        width: "30rem"
                    }}/>

                    <Button onClick={()=>{
                        // This takes us back to the workspace selector
                        Teyora.TY.LinkHandler.setURL("", []);
                        window.location.reload();
                    }}>
                        {lB.CANCEL}
                    </Button>
                </Stack>
            </Container>
        </Popover>
    );
}