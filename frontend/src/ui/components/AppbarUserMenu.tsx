// An icon used in appbars that lets users access a menu

import { Settings, Logout } from "@mui/icons-material";
import { IconButton, Menu, MenuItem, Stack, Typography, ListItemIcon, ListItemText } from "@mui/material";
import React from "react";
import { useTranslation } from "react-i18next";
import Sage from "../../App";
import { LocalisedButtons } from "../LocalisedButtons";
import SageUI from "../SageUI";
import { contributionsTo, findService } from "../../kernel/registry";
import { hasPermission } from "../../../../common/src/permissions";
import ProfilePicture from "./profile/ProfilePicture";

export default function AppbarUserMenu(): JSX.Element {
    const { t } = useTranslation();
    const lB = LocalisedButtons();
    Sage.SG.profileChanges.useValue();
    const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  
    const handleMenu = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorEl(event.currentTarget);
    };
  
    const handleClose = () => {
        setAnchorEl(null);
    };

    return (
        <>
            <IconButton
                size="large"
                onClick={handleMenu}
            >
                <ProfilePicture
                    username={Sage.SG.CurrentUser.username}
                    size={40}
                    profilePicture={Sage.SG.CurrentProfile.profile.profilePicture}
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
                {/* Profile information */}
                <MenuItem onClick={() => {
                    handleClose();
                    findService("profiles")?.open(Sage.SG.CurrentUser.userID);
                }}>
                    <Stack direction={"row"} spacing={2} >
                        <ProfilePicture
                            username={Sage.SG.CurrentUser.username}
                            size={40}
                            profilePicture={Sage.SG.CurrentProfile.profile.profilePicture}
                        />
                        <Stack>
                            <Typography variant="h6">
                                {SageUI.getUserRef()}
                            </Typography>
                            <Typography variant="body2">
                                {/* sage user since... */}
                                {t("ui:profile.userSince", {date: new Date(Sage.SG.CurrentUser.creationDate).toLocaleDateString(undefined, {year: "numeric", month: "long"})})}
                            </Typography>
                        </Stack>
                    </Stack>
                </MenuItem>
                {contributionsTo("user.menu")
                    .filter(entry => hasPermission(Sage.SG.CurrentUser.permissions, entry.permission) && (entry.visible?.() ?? true))
                    .map((entry, i) => <MenuItem key={i} onClick={()=>{
                        handleClose();
                        entry.run();
                    }}>
                        <ListItemIcon>{entry.icon}</ListItemIcon>
                        <ListItemText primary={entry.label()} />
                    </MenuItem>)}

                {/* Settings dialog link */}
                <MenuItem onClick={()=>{
                    // Open settings dialog
                    SageUI.openPreferences();
                    handleClose();
                }}>
                    <ListItemIcon>
                        <Settings fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>{t("ui:userMenu.settings")}</ListItemText>
                </MenuItem>

                {/* Log out link */}
                <MenuItem onClick={()=>SageUI.confirmLogout()}>
                    <ListItemIcon>
                        <Logout fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>{lB.LOGOUT}</ListItemText>
                </MenuItem>
            </Menu>
        </>
    );
}