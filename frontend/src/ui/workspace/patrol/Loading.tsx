// The page that is displayed while the patrol is loading
import { Popover, Button, Container } from "@mui/material";
import * as React from "react";
import FullPageImage from "../../components/FullPageImage";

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

    return (
        <div ref={divRef}>
            <FullPageImage image={`/images/backdrops/${backdrop}.jpg`} />
            <Popover
                anchorEl={divRef.current}
                open={open}
            >
                <Container>
                    <h1>Loading...</h1>
                </Container>
            </Popover>
        </div>
    );
}