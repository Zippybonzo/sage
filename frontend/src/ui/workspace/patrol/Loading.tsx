// The page that is displayed while the patrol is loading
import { Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Button } from "@mui/material";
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

    return (
        <div>
            <FullPageImage image={`/images/backdrops/${backdrop}.jpg`} />
            <Dialog open={true}>
                <DialogTitle>Loading workspace here</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                            localise this
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={()=>window.location.reload()}>Cancel</Button>
                </DialogActions>
            </Dialog>
        </div>
    );
}