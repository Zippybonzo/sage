import * as React from "react";
import { AppBar, Box, Toolbar } from "@mui/material";
import { SageWordmarkPrimaryContrasted } from "./SageLogo";
import { contributionsTo } from "../../kernel/registry";
import AppbarUserMenu from "./AppbarUserMenu";


export default function AppHeader() {
    return (
        <Box sx={{ flexGrow: 1 }}>
            <AppBar position="static" enableColorOnDark>
                <Toolbar>
                    {/* Logo // Todo: On click send back to home */}
                    <Box sx={{ flexGrow: 1 }}>
                        <SageWordmarkPrimaryContrasted style={{
                            height: "40px",
                            width: "auto",
                        }} />
                    </Box>
                    
                    {/* Avatar button and menu */}
                    <Box sx={{ flexGrow: 0, display: "flex", alignItems: "center", gap: 1 }}>
                        {contributionsTo("header").map((Button, i) => <Button key={i} />)}
                        <AppbarUserMenu />
                    </Box>
                    
                </Toolbar>
            </AppBar>
        </Box>
    );
            
}
