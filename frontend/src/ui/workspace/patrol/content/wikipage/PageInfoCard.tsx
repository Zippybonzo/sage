/*
Small card for rendering page info either in the sidebar or page history view

Contains the following info:
Page name and wiki
Latest revision user and timestamp
Page size
Page views

If this is a diff page it'll show that this isn't the latest revision too.
*/

import * as React from "react";
import { Box } from "@mui/material";
import { useTranslation } from "react-i18next";

export interface PageInfoCardProps {
    isLoading: boolean;
    pageTitle?: string;
    wikiID?: string;
    lastEditorName?: string;
    lastEditTimestamp?: string;
    lastEditORES? : {
        goodfaith: number;
        damaging: number;
    }
    revisionID?: string;
    isDiff?: boolean;
    diffOldRevID?: string;
}

export default function PageInfoCard(props: PageInfoCardProps) {
    // No state here as we are re-rendering the entire card when the page changes
    const { t } = useTranslation();
    const { isLoading, pageTitle, wikiID, lastEditorName, lastEditTimestamp, lastEditORES, revisionID, isDiff, diffOldRevID } = props;
    

    return <Box>
        Test
    </Box>;
}