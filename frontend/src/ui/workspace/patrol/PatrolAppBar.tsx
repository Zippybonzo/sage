import * as React from "react";
import { AppBar, Box, Toolbar, Typography, Stack, ButtonBase, Tooltip, IconButton, Menu, ListItemIcon, ListItemText, MenuItem, Badge } from "@mui/material";
import { TYWordmarkPrimaryContrasted } from "../../components/TYLogo";
import { Lock, AddModerator, ConnectWithoutContact, Delete, Difference, Edit, EditNotifications, Forum, Gavel, Send, Warning, DeleteForever, Visibility, ContentPaste, DynamicFeed } from "@mui/icons-material";
import { ContentTab, TeyoraPatrol } from "./TeyoraPatrol";
import { useTranslation } from "react-i18next";
import Teyora from "../../../App";


export default function PatrolAppBar(props: {
    currentTabs: ContentTab[],
    currentTabIndex: number,
}) {
    const { t } = useTranslation();

    const [isPatrolTabSwitcherOpen, setPatrolTabSwitcherOpen] = React.useState(false);

    // Anchor for tab switcher menu
    const [getAnchorEl, setAnchorElState] = React.useState<null | HTMLElement>(null);

    // Set up animation
    TeyoraPatrol.TP.newTabOpenerAnimation = ()=>{
        setPatrolTabSwitcherOpen(true);
    };

    let currentTabTitle = t("patrol:header.noTabTitle");
    let currentTabSubtitle = t("patrol:header.noTabSubtitle");
    if (props.currentTabIndex >= 0 && props.currentTabIndex < props.currentTabs.length) {
        currentTabTitle = props.currentTabs[props.currentTabIndex].title;
        currentTabSubtitle = props.currentTabs[props.currentTabIndex].subtitle;
    }

    return (
        <Box sx={{ flexGrow: 1 }}>
            <AppBar
                position="fixed"
                enableColorOnDark
                sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }} // Make sure the appbar is on top of the drawer
            >
                <Toolbar>
                    {/* This needs to be restructured, maybe with a flexbox */}
                    <Stack spacing={3} direction={"row"}>
                        {/* Logo (click toggles Feed drawer) */}
                        <Tooltip title={t("patrol:feeddrawer.toggleButton")}>
                            <ButtonBase sx={{
                                display: "flex",
                                alignItems: "center",
                                width: "auto",
                            }}
                            onClick={()=>{
                                TeyoraPatrol.TP.toggleFeedDrawer();
                            }}
                            >
                                <TYWordmarkPrimaryContrasted style={{
                                    height: "35px",
                                    width: "auto",
                                }} />
                            </ButtonBase>
                        </Tooltip>
                        
                        {/* Tab switcher */}
                        <Box sx={{
                            display: "flex",
                            alignItems: "center",
                        }}>
                            
                            <Tooltip title={t("patrol:header.openTabSwitcher")}>
                                <ButtonBase onClick={(event)=>{
                                    setAnchorElState(event.currentTarget);
                                    setPatrolTabSwitcherOpen(!isPatrolTabSwitcherOpen); // Toggle menu
                                }}
                                >
                                    <Badge badgeContent={props.currentTabs.length} color={
                                        props.currentTabs.length > 50 ? "error" : "secondary"
                                    } anchorOrigin={{
                                        vertical: "bottom",
                                        horizontal: "right",
                                    }}>
                                        <DynamicFeed /> 
                                    </Badge>
                                    <Stack maxWidth={"20vw"} textAlign={"left"} sx={{
                                        paddingLeft: "1.5rem",
                                    }}>
                                        <Typography variant="h6" noWrap>
                                            {currentTabTitle}
                                        </Typography>
                                        <Typography variant="caption" noWrap>
                                            {currentTabSubtitle}
                                        </Typography>
                                    </Stack>
                                </ButtonBase>
                            </Tooltip>
                            <Menu anchorEl={getAnchorEl} open={isPatrolTabSwitcherOpen} onClose={()=>{
                                setPatrolTabSwitcherOpen(false);
                            }}
                            >
                                {props.currentTabs.map((tab, index)=>{
                                    // Skip current tab
                                    if (index === props.currentTabIndex) {
                                        return null;
                                    }
                                    return (
                                        <MenuItem key={index} onClick={()=>{
                                            setPatrolTabSwitcherOpen(false);
                                            TeyoraPatrol.TP.setTabIndex(index);
                                        }}>
                                            <Stack maxWidth={"20vw"} textAlign={"left"}>
                                                <Typography variant="h6" noWrap>
                                                    {tab.title}
                                                </Typography>
                                                <Typography variant="caption" noWrap>
                                                    {tab.subtitle}
                                                </Typography>
                                            </Stack>
                                        </MenuItem>
                                    );
                                })}
                            </Menu>

                        </Box>

                        {/* Action icons */}
                        <Box sx={{
                            display: "flex",
                            alignItems: "center",
                            color: "primary.contrastText",
                        }}>
                            
                            <Stack spacing={1} direction={"row"}>
                                {/* Temporary for design look, these buttons shouldn't be fixed and also can be
                                        pressed by using keyboard keys, all // TODO // */}
                                {
                                    ([ // keys are random

                                        // Page basic options
                                        <Edit key={482734927} />, // Edit page
                                        <Forum key={1429498} />, // Talk page
                                        <Difference key={2342} />, // Go to diff view/latest edit, this changes to read in diff mode
                                        <EditNotifications key={23423} />, // Alert on edit
                                        

                                        // Spacer - user options
                                        <></>,
                                        
                                        <Send key={3423423432} />, // New talk page message/email
                                        <ConnectWithoutContact key={4243} />, // Welcome editor
                                        <AddModerator key={3423423432} />, // Change a users rights (admin only)
                                        <Visibility key={3423423432} />, // Watch a user (restricted)
                                        <Warning key={533534} />, // Warn user
                                        <Gavel key={35346} />, // Ban/report user
                                        

                                        // Spacer - main page options
                                        <></>,
                                        <Lock key={3423423432} />, // Manage page protection
                                        <Delete key={4243} />, // Start deletion discussion
                                        <DeleteForever key={533534} />, // Delete without discussion (admin only)




                                    ]).map((icon, index) => (
                                        <Tooltip title={[
                                            "Edit page",
                                            "Talk page",
                                            "History",
                                            "Alert on change",
                                            "",
                                            "Send Message",
                                            "Welcome Editor",
                                            "Modify Rights",
                                            "Watch Editor",
                                            "Warn User",
                                            "Block User",
                                            "",
                                            "Manage page protection",
                                            "Start deletion discussion",
                                            "Delete",
                                        ][index]} key={index}>
                                            <IconButton sx={{
                                                color: "primary.contrastText",
                                            }}>
                                                {icon}
                                            </IconButton>
                                        </Tooltip>
                                    ))
                                }
                            </Stack>

                        </Box>

                        {/* Lastly...
                        <Box sx={{
                            float: "right",
                        }}>
                            <AppbarUserMenu />
                        </Box> */}
                    </Stack>
                </Toolbar>
            </AppBar>
        </Box>
    );
            
}
