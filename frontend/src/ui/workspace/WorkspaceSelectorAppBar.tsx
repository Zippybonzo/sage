import * as React from "react";
import Teyora from "../../App";
import { AppBar, Box, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, Stack, Toolbar, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { TYWordmarkPrimaryContrasted } from "../components/TYLogo";
import { AdminPanelSettings, Logout, Settings } from "@mui/icons-material";
import ProfilePicture from "../components/profile/ProfilePicture";
import TeyoraUI from "../TeyoraUI";
import { LocalisedButtons } from "../LocalisedButtons";


export default function WorkspaceSelectorAppBar() {
    const { t } = useTranslation();
    const lB = LocalisedButtons();
    const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  
    const handleMenu = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
    };
  
    const handleClose = () => {
        setAnchorEl(null);
    };
  
    return (
        <Box sx={{ flexGrow: 1 }}>
            <AppBar position="static" enableColorOnDark>
                <Toolbar>
                    {/* Logo // Todo: On click send back to home */}
                    <Box sx={{ flexGrow: 1 }}>
                        <TYWordmarkPrimaryContrasted style={{
                            height: "40px",
                            width: "auto",
                            paddingTop: "6px"
                        }} />
                    </Box>
                    
                    {/* Avatar button and menu */}
                    <Box sx={{ flexGrow: 0 }}>
                        <IconButton
                            size="large"
                            onClick={handleMenu}
                        >
                            <ProfilePicture
                                username={Teyora.TY.CurrentUser.username}
                                size={40}
                                profilePicture={Teyora.TY.CurrentProfile.profile.profilePicture}
                            />
                        </IconButton>
                        <Menu
                            id="menu-appbar"
                            anchorEl={anchorEl}
                            open={Boolean(anchorEl)}
                            onClose={handleClose}
                            anchorOrigin={{
                                vertical: "bottom",
                                horizontal: "left",
                            }}
                            transformOrigin={{
                                vertical: "bottom",
                                horizontal: "left",
                            }}
                        >
                            {/* Profile information - TODO: on click open pref profile section */}
                            <MenuItem onClick={handleClose}>
                                <Stack direction={"row"} spacing={2} >
                                    <ProfilePicture
                                        username={Teyora.TY.CurrentUser.username}
                                        size={40}
                                        profilePicture={Teyora.TY.CurrentProfile.profile.profilePicture}
                                    />
                                    <Stack>
                                        <Typography variant="h6">
                                            {TeyoraUI.getUserRef()}
                                        </Typography>
                                        <Typography variant="body2">
                                            {/* Teyora user since... */}
                                            {t("ui:profile.userSince", {date: new Date(Teyora.TY.CurrentUser.creationDate).toLocaleDateString(undefined, {year: "numeric", month: "long"})})}
                                        </Typography>
                                    </Stack>
                                </Stack>
                            </MenuItem>
                            {/* Administration Link (only shown if CurrentUser is administrator) */}
                            {Teyora.TY.CurrentUser.isAdmin &&
                                <MenuItem onClick={()=>{
                                    Teyora.TY.OpenAdminHome();
                                }}>
                                    <ListItemIcon>
                                        <AdminPanelSettings />
                                    </ListItemIcon>
                                    <ListItemText primary={t("ui:admin.openAdminPanel")} />
                                </MenuItem>
                            }

                            {/* Settings dialog link */}
                            <MenuItem onClick={()=>{
                                // Open settings dialog
                                TeyoraUI.openPreferences();
                                handleClose();
                            }}>
                                <ListItemIcon>
                                    <Settings fontSize="small" />
                                </ListItemIcon>
                                <ListItemText>{t("ui:userMenu.settings")}</ListItemText>
                            </MenuItem>

                            {/* Log out link */}
                            <MenuItem onClick={()=>TeyoraUI.confirmLogout()}>
                                <ListItemIcon>
                                    <Logout fontSize="small" />
                                </ListItemIcon>
                                <ListItemText>{lB.LOGOUT}</ListItemText>
                            </MenuItem>
                        </Menu>
                    </Box>
                    
                </Toolbar>
            </AppBar>
        </Box>
    );
            
}
