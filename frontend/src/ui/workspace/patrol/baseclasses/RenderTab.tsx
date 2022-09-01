/*
Component that renders a tab with the required props and also provides
validation for erros and other issues
*/

import * as React from "react";
import { ContentTab, TeyoraPatrol } from "../TeyoraPatrol";
import { TPTab } from "./Tab";

interface RenderTabProps {
    tab: ContentTab,
}

export default function RenderTab(props: RenderTabProps) {
    const { tab } = props;
    // Create the tab
    const tabContent = tab.content({
        tabID: tab.id,
        setTPTab: (cTab) => {
            TeyoraPatrol.TP.__tabPStateDisposals[tab.id] = cTab.__disposePState;
        }
    });

    // Render the tab
    return <>
        {tabContent}
    </>;
}

// Function that creates a tabID (random 6 character string)
export function createTabID() {
    return Math.random().toString(36).substring(2, 8);
}