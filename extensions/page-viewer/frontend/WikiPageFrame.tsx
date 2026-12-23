import * as React from "react";
import { useTranslation } from "react-i18next";
import { SageUI, UserTheme, usePreferences } from "@sage/frontend";

export default function WikiPageFrame(props: {
    pageHTML: string,
}) {
    const { t } = useTranslation();
    const preferences = usePreferences();
    const darkModePref = preferences.getPreference("appearance/useDarkCSSForPages", "respectTheme");

    const pageHTML = `
           <!DOCTYPE html>
           <html lang="en">
           <head>
               <meta charset="UTF-8">
               <meta http-equiv="Content-Security-Policy" content="script-src ${window.location.origin}/pageviewerframe/">
               <meta name="viewport" content="width=device-width, initial-scale=1.0">
               <base href="${window.location.origin}" target="_blank" /> 
               <title>SG Page Viewer frame</title>
               <script defer type="module" src="/pageviewerframe/script.mjs"></script>
               <link rel="stylesheet" href="/pageviewerframe/style.css" />

               <style>

               ${(
                (darkModePref === "respectTheme" && UserTheme().palette?.mode === "dark") ||
                darkModePref === "alwaysDark") ? `@import "https://en.wikipedia.org/w/index.php?title=MediaWiki:Gadget-dark-mode.css&action=raw&ctype=text/css";` : ""}

               body {
                   padding: ${preferences.getPreference("appearance/wikiPagePadding", "1rem")}; 
               }
                </style>
           </head>
           <body>
           
               ${props.pageHTML}
           </body>
           </html>
               `;

    const blobURL = React.useMemo(() => URL.createObjectURL(new Blob([pageHTML], { type: "text/html" })), [pageHTML]);
    React.useEffect(() => () => URL.revokeObjectURL(blobURL), [blobURL]);

    return <div className="responive-frame-container" style={{
        height: "100%",
        width: "100%",
        display: "flex",
        alignItems: "stretch",
    }}>
        <iframe src={blobURL} sandbox="allow-same-origin allow-scripts allow-popups allow-popups-to-escape-sandbox" style={{
            width: "100%",
            height: "100%",
            border: "none",
            background: "black",
        }} onLoad={(e) => {
            let url = "";
            try {
                url = (e.target as HTMLIFrameElement).contentWindow.location.href;
            } catch (error) {
                console.warn(error);
            }

            if (url !== blobURL) {
                (e.target as HTMLIFrameElement).src = blobURL;

                SageUI.showSnackbar(t("page-viewer:wikiPage.cantLoadPage"), {
                    variant: "info",
                });
            }
        }}> </iframe>
    </div>;
}