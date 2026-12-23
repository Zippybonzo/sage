// Pages of settings with a menu at the side, or along the top if there is little room
import * as React from "react";
import { Box, ListItemButton, ListItemIcon, ListItemText, Typography } from "@mui/material";
import useNarrow from "../useNarrow";
import Shape, { shapeFor, ShapeTone } from "./Shape";

export interface SettingsPage {
    id: string;
    title: string;
    icon: React.ReactNode;
}

const TONES: ShapeTone[] = ["primary", "tertiary", "secondary"];

export default function SettingsLayout(props: {
    label: string;
    heading: React.ReactNode;
    pages: SettingsPage[];
    current: SettingsPage;
    onSelect: (id: string) => void;
    children: React.ReactNode;
}): JSX.Element {
    const { pages, current } = props;
    const narrow = useNarrow();
    const content = React.useRef<HTMLDivElement>(null);
    const menu = React.useRef<HTMLDivElement>(null);
    React.useEffect(() => {
        content.current?.scrollTo(0, 0);

        menu.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest", inline: "center" });
    }, [current.id]);

    return <Box sx={{ display: "flex", flexDirection: narrow ? "column" : "row", height: "100%", minHeight: 0, bgcolor: "background.default", color: "text.primary" }}>
        <Box component="nav" aria-label={props.label} sx={{ flexShrink: 0, p: 2, ...(narrow ? { pb: 0 } : { width: "16rem", overflowY: "auto" }) }}>
            <Box sx={{ px: 1, pb: 2 }}>{props.heading}</Box>
            <Box ref={menu} sx={{ display: "flex", flexDirection: narrow ? "row" : "column", gap: 0.5, overflowX: "auto", scrollbarWidth: narrow ? "none" : undefined }}>
                {pages.map(p => <ListItemButton key={p.id} selected={p === current} aria-current={p === current ? "page" : undefined}
                    onClick={() => props.onSelect(p.id)} sx={{ borderRadius: 99, mx: 0, flex: "none" }}>
                    <ListItemIcon sx={{ minWidth: narrow ? "2rem" : "2.5rem", color: "inherit" }}>{p.icon}</ListItemIcon>
                    <ListItemText primary={p.title} primaryTypographyProps={{ noWrap: narrow }} />
                </ListItemButton>)}
            </Box>
        </Box>
        <Box ref={content} sx={{ flex: 1, minWidth: 0, overflowY: "auto", p: { xs: 2, md: 3 } }}>
            <Box sx={{ maxWidth: "46rem", mx: "auto" }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 3, pr: { xs: 0, md: 6 } }}>
                    <Shape shape={shapeFor(current.id)} hover="cookie12" size={narrow ? 48 : 64} tone={TONES[pages.indexOf(current) % TONES.length]}>{current.icon}</Shape>
                    <Typography variant={narrow ? "h5" : "h4"} component="h1">{current.title}</Typography>
                </Box>
                {props.children}
            </Box>
        </Box>
    </Box>;
}
