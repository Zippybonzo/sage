import * as React from "react";
import { Box, Paper, Typography } from "@mui/material";

export default function Panel(props: { title?: string, action?: React.ReactNode, children: React.ReactNode }): JSX.Element {
    return <Paper component="section" elevation={0} sx={{ borderRadius: "1.5rem", p: 2.5 }}>
        {props.title && <Box sx={{ display: "flex", alignItems: "center", mb: 1.5 }}>
            <Typography variant="h6" component="h2" sx={{ flex: 1 }}>{props.title}</Typography>
            {props.action}
        </Box>}
        {props.children}
    </Paper>;
}
