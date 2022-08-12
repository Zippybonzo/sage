/*
Loads and renders a wiki page for reading.
*/
import * as React from "react";
import { useTranslation } from "react-i18next";
import { createState, useHookstate, useState } from "@hookstate/core"; // Persist state across tabs
import { Box, CircularProgress, Stack } from "@mui/material";
import Teyora from "../../../../App";
import WikiAPI from "../utils/WikiAPI";

interface RenderWikiPageProps {
    pageTitle: string;
    wikiID: string;
}


/*
Set up our states:
isLoading: true if the page is loading
pageHTML: the page content
*/

export default function RenderWikiPage(props: RenderWikiPageProps) {
    // We can use local state here as when the user switches
    // back he might as well refresh anyway
    const loadingState = useHookstate(true);
    const pageHTMLState = useHookstate("");
    const requestPromiseState = useHookstate<Promise<void> | null>(null);

    // Load the page if we haven't already
    (async () => {
        if (await requestPromiseState.get() === null) {
            requestPromiseState.set(async () => {
                // Set the loading state to true
                loadingState.set(true);
                // Load the page
                const pageHTML = await WikiAPI.getPageHTML(props.wikiID, props.pageTitle);
                // Set the page HTML
                pageHTMLState.set(pageHTML.text);
                // Set the loading state to false
                loadingState.set(false);
            });
        }
    })();

    // If loading, show a loading indicator
    if (loadingState.value) return <Box sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100%",
    }}>
        <Stack spacing={1} sx={{
            alignItems: "center",
        }}>
            <CircularProgress />
        </Stack>
    </Box>;

    // Build the page HTML
    const pageHTML = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${props.pageTitle}</title>
    <!-- Add CSS and JS patches -->
    <script defer type="module" src="${window.location.origin}/pageviewerframe/script.mjs"></script>
    <link rel="stylesheet" href="${window.location.origin}/pageviewerframe/style.css" />
</head>
<body>
    ${pageHTMLState.value}
</body>
</html>
    `;

    // Generate a blob URL from the page HTML
    const blobURL = URL.createObjectURL(new Blob([pageHTML], { type: "text/html" }));

    // Render the page through an iframe
    return <div className="responive-frame-container" style={{
        height: "100%",
        width: "100%",
    }}>
        <iframe src={blobURL} style={{
            width: "100%",
            height: "100%",
            border: "none",
            background: "white",
        }}> </iframe>
    </div>;
}