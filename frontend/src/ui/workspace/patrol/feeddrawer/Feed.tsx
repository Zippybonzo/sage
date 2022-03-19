import { FormatListBulleted, Pause, PlayArrow, Settings, ViewList } from "@mui/icons-material";
import { Paper, Typography, Stack, Box, IconButton, Tooltip } from "@mui/material";
import * as React from "react";
import { useTranslation } from "react-i18next";
import FeedEdit from "./FeedEdit";

interface FeedEntryProps {
    condensed: boolean;
    edit: FeedEdit;
}

export function FeedEntry(props: FeedEntryProps) {
    const { t } = useTranslation();
    return props.condensed ? (
        <h6>Condensed</h6>
    ) : (
        <h1>Not condensed</h1>
    );
}

export default function Feed() {
    const [isPaused, setPaused] = React.useState(false); 
    const [compactMode, setCompactMode] = React.useState(false);

    const [currentFeed, setCurrentFeed] = React.useState([{
        id: "1",
        wikiId : "enwiki",
        pageTitle: "Wikipedia",
        user: "Ed6767",
        timestamp: new Date(),
        diff: 200,
        oresGoodFaith: 0,
        oresDamaging: 0,
    }] as FeedEdit[]);

    const { t } = useTranslation();
    return <Paper variant="outlined">
        <Stack spacing={1} direction={"row"}>
            <Box sx={{
                flexGrow: 1,
                display: "flex",
                alignItems: "center",
            }}
            >
                
                <Typography variant="body2" sx={{
                    paddingLeft: "1rem",
                    fontVariantCaps: "all-small-caps",
                    letterSpacing: "0.1em",
                    fontSize: "1rem",
                }} noWrap>
                    Feed Name
                    {isPaused && t("patrol:feeddrawer.feed.titlePaused")}
                </Typography>
                
            </Box>
            <Box sx={{
                flexGrow: 0,
                display: "flex",
                justifyContent: "flex-end",
                alignItems: "center",
            }}
            >
                <Stack spacing={1} direction={"row"}>
                    {/* Live updates play/pause */}
                    <Tooltip title={ isPaused? t("patrol:feeddrawer.tooltip.play") : t("patrol:feeddrawer.tooltip.pause") }>
                        <IconButton size={"small"} onClick={()=>setPaused(!isPaused)}>
                            {isPaused ? <PlayArrow /> : <Pause />}
                        </IconButton>
                    </Tooltip>

                    {/* Compact mode */}
                    <Tooltip title={ compactMode? t("patrol:feeddrawer.tooltip.expand") : t("patrol:feeddrawer.tooltip.compact") }>
                        <IconButton size={"small"} onClick={()=>setCompactMode(!compactMode)}>
                            {compactMode ? <ViewList fontSize={"small"} /> : <FormatListBulleted fontSize={"small"} />}
                        </IconButton>
                    </Tooltip>

                    {/* Settings */}
                    <Tooltip title={ t("patrol:feeddrawer.tooltip.settings") }>
                        <IconButton size={"small"}>
                            <Settings fontSize={"small"} />
                        </IconButton>
                    </Tooltip>
                </Stack>
            </Box>
        </Stack>
        <Stack spacing={1} direction={"column"}>
            {currentFeed.map((entry, i) => (
                <FeedEntry condensed={compactMode} edit={entry} key={i} />
            ))}
        </Stack>
    </Paper>;
}