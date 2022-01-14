import * as React from "react";
import Teyora from "../../App";
import { AppBar, Box, FormControlLabel, FormGroup, Grid, IconButton, Menu, MenuItem, Switch, Toolbar, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { TYWordmarkAuto, TYWordmarkPrimaryContrasted } from "../components/TYLogo";
import { AccountCircle } from "@mui/icons-material";
import ProfilePicture from "../components/profile/ProfilePicture";


export default function WorkspaceSelectorAppBar() {
    const { t } = useTranslation();
    const [auth, setAuth] = React.useState(true);
    const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  
    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        setAuth(event.target.checked);
    };
  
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
                    {/* Todo: On click send back to home */}
                    <TYWordmarkPrimaryContrasted style={{
                        height: "40px",
                        width: "auto",
                        paddingTop: "6px"
                    }} />
                    {auth && (
                        <div>
                            <IconButton
                                size="large"
                                aria-label="account of current user"
                                aria-controls="menu-appbar"
                                aria-haspopup="true"
                                onClick={handleMenu}
                                color="inherit"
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
                                anchorOrigin={{
                                    vertical: "top",
                                    horizontal: "right",
                                }}
                                keepMounted
                                transformOrigin={{
                                    vertical: "top",
                                    horizontal: "right",
                                }}
                                open={Boolean(anchorEl)}
                                onClose={handleClose}
                            >
                                <MenuItem onClick={handleClose}>Profile</MenuItem>
                                <MenuItem onClick={handleClose}>My account</MenuItem>
                            </Menu>
                        </div>
                    )}
                </Toolbar>
            </AppBar>
        </Box>
    );
            
}
