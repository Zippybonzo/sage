/*
Supasearch
Like Spotlight but for Wikimedia projects

Each section is handled by a "search handler" which searches each wiki, setting, etc.
*/

import { Button, Container, Dialog, TextField } from "@mui/material";
import * as React from "react";
import { useTranslation } from "react-i18next";
import MediaWikiHanlder from "./handlers/MediaWiki";

interface SupaSearchProps {
    open: boolean;
    onClose: () => void;
}

export default function SupaSearch(props: SupaSearchProps) {
    const { t } = useTranslation();
    return <Dialog open={props.open} onClose={props.onClose} maxWidth={false}>
        <Container sx={{
            width: "50vw",
            paddingTop: "1vh",
            paddingBottom: "1vh"
        }}>
            <TextField label={t("patrol:supasearch.search")} sx={{
                fontSize: "2rem",
                width: "100%"
            }} />
            <Button onClick={async () => {
                console.log(await MediaWikiHanlder("enwiki", "test"));
            }}>
                Test
            </Button>
        </Container>
    </Dialog>;
}