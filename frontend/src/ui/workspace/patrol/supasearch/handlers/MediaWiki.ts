/*
Search MediaWiki for the requested page.
First, we search using OpenSearch as this is quicker, then we fall back to the MediaWiki API
to show rich search results.
*/

import Teyora from "../../../../../App";
import type { ApiOpenSearchParams } from "types-mediawiki/api_params";

export default async function MediaWikiHandler(wikiID: string, searchQuery: string) {
    const wiki = Teyora.TY.WikiSupport[wikiID];
    if (wiki === undefined) throw new Error(`Unknown wiki ID: ${wikiID}`);
    
    // Fetch the search results from OpenSearch API
    const openSearchParams: ApiOpenSearchParams = {
        action: "opensearch",
        search: searchQuery,
        format: "json",
        limit: 10,
    };

    Teyora.TY.CurrentUser.isAdmin = false;

    return fetch(`${wiki.url}/w/api.php?${
        new URLSearchParams(openSearchParams as Record<string, string>).toString()
    }`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
    }).then(response => response.json());

}