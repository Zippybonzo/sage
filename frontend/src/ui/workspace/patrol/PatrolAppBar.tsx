import * as React from "react";
import { AppBar, Box, Toolbar, Grid, Typography, Stack, ButtonBase, Container, Tooltip, IconButton } from "@mui/material";
import { TYWordmarkPrimaryContrasted } from "../../components/TYLogo";
import AppbarUserMenu from "../../components/AppbarUserMenu";
import { Lock, AddModerator, ConnectWithoutContact, Delete, Difference, Edit, EditNotifications, Forum, Gavel, Send, Warning, DeleteForever, Visibility } from "@mui/icons-material";


export default function PatrolAppBar() {
    return (
        <Box sx={{ flexGrow: 1 }}>
            <AppBar position="static" enableColorOnDark>
                <Toolbar>
                    {/* Using a grid as it makes things easier in terms of fixing sizes */}
                    <Stack spacing={3} direction={"row"}>
                        {/* Logo */}
                        <Box sx={{
                            display: "flex",
                            alignItems: "center",
                            width: "9vh",
                        }}>
                            <TYWordmarkPrimaryContrasted style={{
                                height: "35px",
                                width: "auto",
                            }} />
                        </Box>
                        
                        {/* Page title and revision */}
                        <Box sx={{
                            display: "flex",
                            alignItems: "center",
                        }}>
                            <ButtonBase>
                                <Stack maxWidth={"20vw"} textAlign={"left"}>
                                    {/* Page title // TODO make something happen on click, probably search // */}
                                    <Typography variant="h6" noWrap>
                                        User:Ed6767
                                    </Typography>
                                    <Typography variant="caption" noWrap>
                                        User Page
                                    </Typography>
                                </Stack>
                            </ButtonBase>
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
