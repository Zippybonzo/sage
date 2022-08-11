/*
Supasearch
Like Spotlight but for Wikimedia projects

Each section is handled by a "search handler" which searches each wiki, setting, etc.
*/

import { ExpandMore } from "@mui/icons-material";
import { Accordion, AccordionDetails, AccordionSummary, Button, CircularProgress, Container, Dialog, Stack, TextField, Typography } from "@mui/material";
import { Box } from "@mui/system";
import * as React from "react";
import { useTranslation, withTranslation } from "react-i18next";
import Teyora, { ITYWindowProps } from "../../../../App";
import i18n from "../../../../i18n";
import TeyoraUI from "../../../TeyoraUI";
import MediaWikiHanlder, { MediawikiSearchResult, MediawikiSearchResults } from "./handlers/MediaWiki";

interface SupaSearchProps extends ITYWindowProps {
    open: boolean;
    onClose: () => void;
}

interface SupaSearchState {
    searchQuery: string;
    currentMWSearchResults: MediawikiSearchResults;
    mwSearchInProgress: boolean;
}

function MWResultComponent(props: { wikiID: string, results: Record<string, MediawikiSearchResult[]> }) {
    // Set up the relevant information for the result
    const { t } = useTranslation();
    const { wikiID, results } = props;
    const wikiSupport = Teyora.TY.WikiSupport[wikiID];
    const wikiNSInfo = Teyora.TY.WorkspaceManager.namespaceInfo[wikiID];

    const resultsOrder = Object.keys(results).sort((a, b) => {
        // Sort by key with highest number of results
        const aCount = results[a].length;
        const bCount = results[b].length;
        if (aCount > bCount) {
            return -1;
        } else if (aCount < bCount) {
            return 1;
        } else {
            return 0;
        }
    });

    return (
        <Box>
            <Typography variant="h6">{(wikiSupport.langName !== "Special") && wikiSupport.langName} {wikiSupport.name}</Typography>
            {/* Map the resultsorder to an accordian */}
            {resultsOrder.length > 0 ? resultsOrder.map((ns, i) => {
                const nsResults = results[ns.toString()];
                const nsInfo = wikiNSInfo[ns.toString()];
                return (
                    <Box key={ns}>
                        {/* <Typography variant="body2" sx={{
                            fontSize: "1.5rem",
                        }}>{nsInfo.title}</Typography>
                        {nsResults.map((result) => {
                            return (
                                <Box key={result.pID}>
                                    <Typography variant="body1">{result.page}</Typography>
                                    <Typography variant="body2">{result.snippet}</Typography>
                                </Box>
                            );
                        })} */}
                        {/* The first item is always expanded */}
                        <Accordion
                            TransitionProps={{ unmountOnExit: true }} // Stop performance from going to hell
                        >
                            <AccordionSummary expandIcon={<ExpandMore />}
                                id={`${wikiID}-${ns}-more`}>
                                <Typography variant="body2">{nsInfo.title}</Typography>
                            </AccordionSummary>
                            <AccordionDetails>
                                <Typography variant="body1">{nsInfo.title}</Typography>
                            </AccordionDetails>
                        </Accordion>
                    </Box>
                );
            }) :
            // No results
                <Typography variant="body1" sx={{
                    color: "text.secondary",
                    fontStyle: "italic",
                    textAlign: "center",
                }}>{t("patrol:supasearch.noresultsmw")}</Typography>}
        </Box>
    );
}

class SupaSearch extends React.Component<SupaSearchProps, SupaSearchState> {
    constructor(props: SupaSearchProps) {
        super(props);
        this.state = {
            searchQuery: "",
            currentMWSearchResults: {},
            mwSearchInProgress: false,
        };
    }

    private makeMediaWikiSearch = async (searchQuery: string) => {
        const { t } = i18n;
        try {
            this.setState({ mwSearchInProgress: true });
            const results = await MediaWikiHanlder(searchQuery);
            // TODO: Add result sorting here based on active wiki + number of search results
            this.setState({ currentMWSearchResults: results, mwSearchInProgress: false });
        } catch (error) {
            console.error(error);
            this.setState({ mwSearchInProgress: false });

            // Send a toast
            TeyoraUI.showSnackbar(t("patrol:supasearch.MWSearchError"), {
                variant: "error",
            });
        }
    };

    render() {
        const { props, state } = this;
        const { t } = props; // Don't import from i18n here! Use the one passed into our props

        return <Dialog open={props.open} onClose={props.onClose} maxWidth={false}>
            <Container sx={{
                width: "50vw",
                paddingTop: "1vh",
                paddingBottom: "1vh"
            }}>
                <TextField label={t("patrol:supasearch.search")} sx={{
                    fontSize: "2rem",
                    width: "100%"
                }}
                value={state.searchQuery} onChange={(e) => this.setState({
                    searchQuery: e.target.value,
                })} />

                <Button onClick={async () => {
                    await this.makeMediaWikiSearch(state.searchQuery);
                }}>
                    Test
                </Button>

                {/* MW Search progress indicatior */}
                {state.mwSearchInProgress && <Stack direction={"row"} spacing={"2rem"}>
                    <CircularProgress />
                    <Typography variant="body1">
                        {t("patrol:supasearch.searchingMW")}
                    </Typography>
                </Stack>}

                {/* MW Search results */}
                {Object.keys(state.currentMWSearchResults).length > 0 && <Stack spacing={"2rem"}>
                    {Object.keys(state.currentMWSearchResults).map((wiki) => {
                        return <MWResultComponent wikiID={wiki} results={state.currentMWSearchResults[wiki]} key={wiki} />;
                    })}
                </Stack>}

            </Container>
        </Dialog>;
    }
}

export default withTranslation()(SupaSearch);