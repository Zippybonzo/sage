import * as React from "react";
import { useTranslation } from "react-i18next";
import { MenuItem, Stack, TextField } from "@mui/material";
import LogList, { LogEntry } from "./LogList";
import { Empty, Loaded, Page, Pages, Panel, SearchBar } from "./parts";
import useAdmin from "./useAdmin";

export default function Log(): JSX.Element {
    const { t } = useTranslation();
    const [search, setSearch] = React.useState("");
    const [action, setAction] = React.useState("");
    const [page, setPage] = React.useState(0);
    const { data, error } = useAdmin<Page<LogEntry> & { actions: string[] }>("log", { search, action, page: String(page) });

    return <Stack spacing={2}>
        <Stack direction="row" spacing={1.5}>
            <SearchBar label={t("admin:log.search")} value={search} onChange={v => { setSearch(v); setPage(0); }} />
            <TextField select size="small" value={action} sx={{ minWidth: "13rem" }} SelectProps={{ displayEmpty: true }} inputProps={{ "aria-label": t("admin:log.action") }}
                onChange={e => { setAction(e.target.value); setPage(0); }}>
                <MenuItem value="">{t("admin:log.everything")}</MenuItem>
                {data?.actions.map(a => <MenuItem key={a} value={a}>{t(`admin:actions.${a}`, { defaultValue: a })}</MenuItem>)}
            </TextField>
        </Stack>
        <Panel><Loaded data={data} error={error}>{found => <>
            {found.rows.length === 0 ? <Empty text={t("admin:nothing")} /> : <LogList entries={found.rows} />}
            <Pages page={page} data={found} onChange={setPage} />
        </>}</Loaded></Panel>
    </Stack>;
}
