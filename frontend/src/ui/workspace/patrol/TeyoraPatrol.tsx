// This is Teyora's main screen/UI - it needs a workspace to work with
// which it will load its configuration from.

import { Box, Container, CssBaseline, Drawer, SwipeableDrawer, Toolbar, Typography } from "@mui/material";
import * as React from "react";
import FeedDrawerContent from "./feeddrawer/DrawerContent";
import FeedEdit from "./feeddrawer/FeedEdit";
import JobsDrawerContent from "./jobsdrawer/DrawerContent";
import PatrolLoading from "./Loading";
import PatrolAppBar from "./PatrolAppBar";

export interface TeyoraPatrolProps { // Only do specific stuff, the rest is handled by the WorkspaceManager
    beforeLoad?: () => void; // Not used yet
}

export interface ContentTab {
    title: string;
    subtitle: string;
    content: React.ReactNode;
}

interface TeyoraPatrolState {
    // Again, only specifics, leave complex things to workspace manager, or *importantly* individual
    // components.
    isReady: boolean;
    feedDrawerOpen: boolean; // Left
    actionDrawerOpen: boolean; // Right
    jobsDrawerOpen: boolean; // Bottom
    jobsDrawerFooterMode: boolean; // Bottom drawer, whether it's a footer or a drawer
    currentTabs: ContentTab[];
    currentTabIndex: number;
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
            jobsDrawerFooterMode: true,
            currentTabs: [],
            currentTabIndex: 0,
        };

        TeyoraPatrol.TP = this; // For use in other components
    }

    public toggleFeedDrawer() {
        this.setState({
            feedDrawerOpen: !this.state.feedDrawerOpen,
        });
    }

    public toggleActionDrawer() {
        this.setState({
            actionDrawerOpen: !this.state.actionDrawerOpen,
        });
    }

    public toggleJobsDrawer() {
        this.setState({
            jobsDrawerOpen: !this.state.jobsDrawerOpen,
        });
    }

    public ready() {
        this.setState({
            isReady: true,
        });
    }

    public toggleJobsDrawerFooterMode() {
        this.setState({
            jobsDrawerFooterMode: !this.state.jobsDrawerFooterMode,
        });
    }

    render() {
        if (!this.state.isReady) return ( <PatrolLoading /> );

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
                    width: "22rem",
                    flexShrink: 0,
                    "& .MuiDrawer-paper": {
                        width: "22rem",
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
                    height: this.state.jobsDrawerFooterMode ? "2rem" : "30vh",
                    width: "100vw",
                    flexShrink: 0,
                    "& .MuiDrawer-paper": {
                        height: this.state.jobsDrawerFooterMode ? "2rem" : "30vh",
                        width: "100vw",
                        boxSizing: "border-box",
                    },
                }}
                anchor="bottom"
                variant="persistent"
                open={this.state.jobsDrawerOpen}
            >
                <JobsDrawerContent isInFooterMode={this.state.jobsDrawerFooterMode} />
            </Drawer>

            {/* Main content */}
            <Box sx={{
                // Shrink for feed drawer on the left
                paddingLeft: this.state.feedDrawerOpen ? "22rem" : 0,
                // Shrink for action drawer on the right
                paddingRight: this.state.actionDrawerOpen ? "26vw" : 0,
                // Shrink for jobs drawer on the bottom
                paddingBottom: this.state.jobsDrawerOpen ? "30vh" : 0,

                overflow: "auto",
            }}>
                <Toolbar />
                <Typography variant="h6">
                    Content will go here
                </Typography>
            </Box>

        </Box>;
    }
}