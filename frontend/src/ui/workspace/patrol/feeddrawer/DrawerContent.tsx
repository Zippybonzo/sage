import { DynamicFeed } from "@mui/icons-material";
import { Box, Button, Container, Paper, Stack, Typography } from "@mui/material";
import * as React from "react";
import { useTranslation } from "react-i18next";
import Feed from "./Feed";

export default function FeedDrawerContent() {
    const { t } = useTranslation();

    const feeds = ["blah"]; // todo

    return <Box sx={{
        overflow: "auto",
    }}>
        
        {/* Feeds */}
        {feeds.length < 1 ? (
            // Workspace contains no feeds
            <Container sx={{
                textAlign: "center",
                alignItems: "center",
                paddingTop: "2rem",
            }}>
                <Stack alignContent={"center"} spacing={1}>
                    <Typography variant="h6">
                        {t("patrol:feeddrawer.empty.title")}
                    </Typography>
                    <Typography variant="body1">
                        {t("patrol:feeddrawer.empty.description")}
                    </Typography>
                    <Button variant="outlined" color="primary">
                        {t("patrol:feeddrawer.empty.openFeedPreferences")}
                    </Button>
                </Stack>
            </Container>
        ) :
        
            (
                <Stack spacing={1}>
                    <Feed />
                </Stack>
            )
        }
    </Box>;
}
