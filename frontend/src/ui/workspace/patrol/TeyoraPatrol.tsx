// This is Teyora's main screen/UI - it needs a workspace to work with
// which it will load its configuration from.

import { Box, Container, CssBaseline, Drawer, Toolbar, Typography } from "@mui/material";
import * as React from "react";
import FeedDrawerContent from "./feeddrawer/DrawerContent";
import PatrolAppBar from "./PatrolAppBar";

export interface TeyoraPatrolProps { // Only do specific stuff, the rest is handled by the WorkspaceManager
    beforeLoad?: () => void; // Not used yet
}

interface TeyoraPatrolState {
    // Again, only specifics, leave complex things to workspace manager, or *importantly* individual
    // components.
    isReady: boolean;
    feedDrawerOpen: boolean; // Left
    actionDrawerOpen: boolean; // Right
    jobsDrawerOpen: boolean; // Bottom
}

export class TeyoraPatrol extends React.Component<TeyoraPatrolProps, TeyoraPatrolState> {
    static TP: TeyoraPatrol;

    constructor(props: TeyoraPatrolProps) {
        super(props);
        this.state = {
            isReady: false,
            feedDrawerOpen: true,
            actionDrawerOpen: true,
            jobsDrawerOpen: true,
        };

        TeyoraPatrol.TP = this; // For use in other components
    }

    public toggleFeedDrawer() {
        this.setState({
            feedDrawerOpen: !this.state.feedDrawerOpen,
        });
    }

    render() {
        return <Box
            sx={{
                margin: 0,
                padding: 0,
                bgcolor: "background.default",
                color: "text.primary",
            }}
        >


            {/* Top app bar */}
            <PatrolAppBar />

            {/* Left feed drawer */}
            <Drawer
                sx={{
                    width: "25vw",
                    flexShrink: 0,
                    "& .MuiDrawer-paper": {
                        width: "25vw",
                        boxSizing: "border-box",
                    },
                }}
                variant="persistent"
                anchor="left"
                open={this.state.feedDrawerOpen}
            >
                <Toolbar />
                <FeedDrawerContent />
            </Drawer>

            {/* Right action drawer */}
            <Drawer
                sx={{
                    width: "25vw",
                    flexShrink: 0,
                    "& .MuiDrawer-paper": {
                        width: "25vw",
                        boxSizing: "border-box",
                    },
                }}
                variant="persistent"
                anchor="right"
                open={this.state.actionDrawerOpen}
            >
                <Toolbar />
                <Typography variant="h6">
                    Actions todo
                </Typography>
            </Drawer>

            {/* Bottom jobs drawer */}
            <Drawer
                sx={{
                    height: "10vh",
                    width: "100vw",
                    flexShrink: 0,
                    "& .MuiDrawer-paper": {
                        height: "10vh",
                        width: "100vw",
                        boxSizing: "border-box",
                    },
                }}
                variant="persistent"
                anchor="bottom"
                open={this.state.jobsDrawerOpen}
            >
                <Toolbar />
                <Typography variant="h6">
                    jobs todo
                </Typography>
            </Drawer>

            {/* Main content */}
            <Box sx={{
                // Shrink for feed drawer on the left
                paddingLeft: this.state.feedDrawerOpen ? "26vw" : 0,
                paddingRight: this.state.actionDrawerOpen ? "26vw" : 0,
            }}>
                <Toolbar />
                <Typography variant="h6">
                    Teyora FTW!
                </Typography>
            </Box>

        </Box>;
    }
}