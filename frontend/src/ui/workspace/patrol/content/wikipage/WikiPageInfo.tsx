/*
The actions sidebar content for any Wiki page.

NOTE: This is a tab element, *DO NOT* use React's state as it will be temporary and disposed when the user exits the tab
*/

import * as React from "react";
import { withTranslation } from "react-i18next";
import { RequiredTabProps, TPTab } from "../../baseclasses/Tab";

interface WikiPageInfoSidebarProps extends RequiredTabProps {
    pageTitle: string;
    wikiID: string;
    revisionID?: string;
}

interface WikiPageInfoSidebarPState {
    isLoading: boolean;
}

class WikiPageInfoSidebar extends TPTab<WikiPageInfoSidebarPState, WikiPageInfoSidebarProps, unknown> {
    constructor(props: WikiPageInfoSidebarProps) {
        super(props, {
            isLoading: true,
        });
    }

    render() {
        return <h1>Loading!</h1>;
    }
}

export default withTranslation()(WikiPageInfoSidebar);