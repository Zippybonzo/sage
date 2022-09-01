/*
Loads and renders a wiki page for reading.
*/
import * as React from "react";
import { useTranslation } from "react-i18next";
import { createState, useHookstate, useState } from "@hookstate/core"; // Persist state across tabs
import { Box, CircularProgress, Stack } from "@mui/material";
import Teyora from "../../../../App";
import WikiAPI from "../utils/WikiAPI";
import TeyoraUI from "../../../TeyoraUI";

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
    const { t } = useTranslation();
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
                try {
                    // Load the page
                    const pageHTML = await WikiAPI.getPageHTML(props.wikiID, props.pageTitle);
                    // Set the page HTML
                    pageHTMLState.set(pageHTML.text);
                    // Set the loading state to false
                    loadingState.set(false);
                } catch (error) {
                    // Get the error message
                    const errorMsg = t("patrol:MWPageLoadError", { "error": error.message });
                    // Set the page HTML to the error message
                    pageHTMLState.set(`<span style="color:red">${errorMsg}</span>`);
                    // Set the loading state to false
                    loadingState.set(false);
                    console.error(error);
                    // Send a toast
                    TeyoraUI.showSnackbar(errorMsg, {
                        variant: "error",
                    });
                }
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

    // Get preference for rendering in dark mode
    const darkModePref = Teyora.TY.PreferencesManager.getPreference("appearance/useDarkCSSForPages", "respectTheme");
    // Build the page HTML
    const pageHTML = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <base href="${window.location.origin}" /> <!-- This is needed for relative links to work -->
    <title>${props.pageTitle}</title>
    <!-- Add CSS and JS patches -->
    <script defer type="module" src="/pageviewerframe/script.mjs"></script>
    <link rel="stylesheet" href="/pageviewerframe/style.css" />

    ${
    // Dark mode ONLY styling. Respect preferences
    (
        (darkModePref === "respectTheme" &&
        Teyora.TY.state.theme.palette?.mode === "dark") ||
        darkModePref === "alwaysDark"
    ) ? `
        <style>
            @import "https://en.wikipedia.org/w/index.php?title=MediaWiki:Gadget-dark-mode.css&action=raw&ctype=text/css";
        </style>
        ` : "" /* If you want lightmode CSS, add it here */}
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
        display: "flex",
        alignItems: "stretch",
    }}>
        <iframe src={blobURL} style={{
            width: "100%",
            height: "100%",
            border: "none",
            background: "white",
        }} onLoad={(e) => {
            // Get the URL of the page
            let url = ""; // We set this empty first
            try {
                // We try this as if the fram is inaccesible it will throw an error
                // (probably because the page is blocked by security policies)
                url = (e.target as HTMLIFrameElement).contentWindow.location.href;
            } catch (error) {
                console.warn(error);
            }
            // If the URL is not the same as the page we are loading, return to our blob URL
            if (url !== blobURL) {
                (e.target as HTMLIFrameElement).src = blobURL;
                // Show a toast message
                TeyoraUI.showSnackbar(t("patrol:wikiPage.cantLoadPage"), {
                    variant: "info",
                });
            }
        }}> </iframe>
    </div>;
}