import { CheckCircle, GppGood, Pending, Remove, RemoveCircleOutline } from "@mui/icons-material";
import { TableContainer, Paper, Table, TableHead, TableRow, TableCell, TableBody, Tooltip, TableFooter, TablePagination } from "@mui/material";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { defaultWikiSupportMap, WikiSupportInfo } from "../../../../common/src/objects/WikiSupportMap";
import Teyora from "../../App";

/* 
    Called during launch, this function sends a request to the server to get the support info for
    Wikis on this Teyora instance.
*/
export function getWikiSupportInfo(): Promise<Record<string, WikiSupportInfo>> {
    return new Promise((resolve, reject) => {
        // Send a request to the server to get the supported Wikis
        fetch("/api/wikisupport").then(response => { 
            // If the response is not ok, reject the promise with empty data, else resolve it.
            if (response.status !== 200) resolve({}); else response.json().then(data => {
                console.log(data);
                resolve(data);
            });
        }).catch(err => {
            // Request error that should be handled
            console.error(err);
            reject(err);
        });
    });
}

interface SupportIconProps {
    supportLevel: number;
}

function SupportIcon(props: SupportIconProps): JSX.Element {
    const { t } = useTranslation();

    return (
        <Tooltip title={
            [
                t("ui:WikiSelector.supportLevel.0"),
                t("ui:WikiSelector.supportLevel.1"),
                t("ui:WikiSelector.supportLevel.2"),
                t("ui:WikiSelector.supportLevel.3"),
                t("ui:WikiSelector.supportLevel.4")
            ][props.supportLevel]
        }>
            {
                ([
                    // eslint-disable-next-line react/jsx-key
                    <Remove htmlColor="gray" />, // No support
                    // eslint-disable-next-line react/jsx-key
                    <RemoveCircleOutline htmlColor="gray"/>, // Partial support
                    // eslint-disable-next-line react/jsx-key
                    <Pending htmlColor="blue" />, // Incomplete/in progress
                    // eslint-disable-next-line react/jsx-key
                    <CheckCircle htmlColor="green"/>,
                    // eslint-disable-next-line react/jsx-key
                    <GppGood htmlColor="green"/>
                ])[props.supportLevel]
            }
        </Tooltip>
    );
}

export default function WikiSelector(): JSX.Element {
    const { t } = useTranslation();
    const [rowOffset, setRowOffset] = React.useState(0);
    const [rowsPerPage, setRowsPerPage] = React.useState(15);

    // eslint-disable-next-line prefer-const
    let rows:JSX.Element[] = [];

    const wikiKeys = Object.keys(Teyora.TY.WikiSupport); // Filter this in a new var

    for(let i = rowOffset; (rows.length <= rowsPerPage) && (i < wikiKeys.length); i++) {
        const wikiKey = wikiKeys[i];
        const wiki = Teyora.TY.WikiSupport[wikiKey];
        if (!wiki.supportMap) wiki.supportMap = defaultWikiSupportMap;
        rows.push(
            <TableRow
                key={wikiKey}
                sx={{ "&:last-child td, &:last-child th": { border: 0 } }}
            >
                <TableCell component="th" scope="row">
                    {(wiki.langName !== "Special") && wiki.langName} {wiki.name}
                    <br />
                    <a href={wiki.url} target="_blank" rel="noopener noreferrer">{wiki.url}</a>
                </TableCell>
                <TableCell align="right"><SupportIcon supportLevel={wiki.supportMap.supportsORES} /></TableCell>
                <TableCell align="right"><SupportIcon supportLevel={wiki.supportMap.supportsWarning} /></TableCell>
                <TableCell align="right"><SupportIcon supportLevel={wiki.supportMap.supportsReporting} /></TableCell>
                <TableCell align="right"><SupportIcon supportLevel={wiki.supportMap.supportsBlocking} /></TableCell>
                <TableCell align="right"><SupportIcon supportLevel={wiki.supportMap.supportsRevert} /></TableCell>
                <TableCell align="right"><SupportIcon supportLevel={wiki.supportMap.supportsDiscussions} /></TableCell>
            </TableRow>
        );
    }

    return (
        <TableContainer component={Paper} sx={{ maxHeight: "50vh" }}>
            <Table stickyHeader>
                <TableHead>
                    <TableRow>
                        <TableCell>{t("ui:WikiSelector.WikiNameRow")}</TableCell>
                        <TableCell align="right">{t("ui:WikiSelector.supportsORES")}</TableCell>
                        <TableCell align="right">{t("ui:WikiSelector.supportsWarning")}</TableCell>
                        <TableCell align="right">{t("ui:WikiSelector.supportsReporting")}</TableCell>
                        <TableCell align="right">{t("ui:WikiSelector.supportsBlocking")}</TableCell>
                        <TableCell align="right">{t("ui:WikiSelector.supportsRevert")}</TableCell>
                        <TableCell align="right">{t("ui:WikiSelector.supportsDiscussions")}</TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {rows}
                </TableBody>
                <TableFooter>
                    <TableRow>
                        <TablePagination
                            rowsPerPageOptions={[15, 30, 50]}
                            colSpan={7}
                            count={wikiKeys.length}
                            rowsPerPage={rowsPerPage}
                            page={Math.round(rowOffset / rowsPerPage)}
                            labelRowsPerPage={t("ui:WikiSelector.wikisPerPage")}
                            labelDisplayedRows={(trans) => t("ui:WikiSelector.wikiListInfo", trans)}
                            
                            onPageChange={(event, page) => {
                                if ((page * rowsPerPage) > rowOffset) {
                                    // Increase
                                    if (rowOffset + rowsPerPage > wikiKeys.length) {
                                        setRowOffset(wikiKeys.length - rowsPerPage);
                                    } else {
                                        setRowOffset(rowOffset + rowsPerPage);
                                    }
                                } else {
                                    // Decrease
                                    if (rowOffset - rowsPerPage < 0) setRowOffset(0);
                                    setRowOffset(rowOffset - rowsPerPage);
                                }
                            }}

                            onRowsPerPageChange={event => {
                                setRowOffset(0);
                                setRowsPerPage(+event.target.value);
                            }}
                        />
                    </TableRow>
                </TableFooter>
            </Table>
        </TableContainer>
  
    );
}