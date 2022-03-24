// The page that is displayed while the patrol is loading
import { Popover, Button, Container, LinearProgress, Typography, Stack, Box } from "@mui/material";
import * as React from "react";
import { useTranslation } from "react-i18next";
import FullPageImage from "../../components/FullPageImage";
import { LocalisedButtons } from "../../LocalisedButtons";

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

    // Popover open state
    const [open, setOpen] = React.useState(true);

    const { t } = useTranslation();

    const lB = LocalisedButtons();

    return (
        <div ref={divRef}>
            <FullPageImage image={`/images/backdrops/${backdrop}.jpg`} />
            <Popover
                anchorEl={divRef.current}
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
                                Downloading extension &quot;Teyora Feeds&quot;...
                            </Typography>
                        </Box>
                        
                        <LinearProgress sx={{
                            width: "30rem"
                        }}/>

                        <Button>
                            {lB.CANCEL}
                        </Button>
                    </Stack>
                </Container>
            </Popover>
        </div>
    );
}