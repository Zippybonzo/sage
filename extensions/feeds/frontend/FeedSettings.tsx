import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Autocomplete, Box, Button, Card, CardActionArea, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, List, ListItem, ListItemButton, ListItemText, MenuItem, Stack, TextField, Tooltip, Typography } from "@mui/material";
import { Delete } from "@mui/icons-material";
import { contributionsTo, FeedConfig, FeedFilters, LocalisedButtons, SageUI, service } from "@sage/frontend";
import { EVERY_WIKI, feedWikis, isEvery } from "../../../common/src/wiki/scope";
import { cleanFilters, DEFAULT_FILTERS, withoutEditFilters } from "../filters";
import FilterForm from "./FilterForm";
import filterSummary from "./filterSummary";

const PRESETS: { id: string, source: string, filters: Partial<FeedFilters> }[] = [
    { id: "suspicious", source: "recentchanges", filters: { namespaces: [0], minRisk: 70, ignoreTrusted: true, hideHandled: true } },
    { id: "newcomers", source: "recentchanges", filters: { namespaces: [0], users: "registered", maxEditCount: 50 } },
    { id: "unregistered", source: "recentchanges", filters: { namespaces: [0], users: "unregistered" } },
    { id: "newPages", source: "recentchanges", filters: { namespaces: [0], pages: "new", ignoreTrusted: true } },
    { id: "abuseFilter", source: "abusefilter", filters: {} },
    { id: "everything", source: "recentchanges", filters: {} },
];

const isEdits = (source: string) => !contributionsTo("feed.source").find(s => s.id === source)?.notEdits;

const SHOWN = 50;

const newID = () => Math.random().toString(36).substring(2, 10);

function FeedDialog(props: { feed: FeedConfig, wikis: string[], onSave: (feed: FeedConfig) => Promise<boolean>, onClose: () => void }): JSX.Element {
    const { t } = useTranslation();
    const lB = LocalisedButtons();
    const [feed, setFeed] = React.useState(props.feed);
    const set = (changes: Partial<FeedConfig>) => setFeed({ ...feed, ...changes });
    const every = isEvery(feed.wikis);
    const chosen = feedWikis(feed.wikis, props.wikis);
    const label = service("wikis").label;

    return <Dialog open fullWidth maxWidth="sm" onClose={props.onClose}>
        <DialogTitle>{t("feeds:settings.edit")}</DialogTitle>
        <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
                <TextField label={t("feeds:settings.name")} value={feed.title} inputProps={{ maxLength: 50 }} onChange={e => set({ title: e.target.value })} />
                <TextField select label={t("feeds:settings.source")} value={contributionsTo("feed.source").some(s => s.id === feed.source) ? feed.source : ""}
                    onChange={e => set({ source: e.target.value })}>
                    {contributionsTo("feed.source").map(s => <MenuItem key={s.id} value={s.id}>{s.label()}</MenuItem>)}
                </TextField>
                <TextField select label={t("feeds:settings.wikis")} value={every ? "every" : "some"} onChange={e => set({ wikis: e.target.value === "every" ? [EVERY_WIKI] : [] })}>
                    <MenuItem value="every">{t("feeds:settings.everyWiki")}</MenuItem>
                    <MenuItem value="some">{t("feeds:settings.someWikis")}</MenuItem>
                </TextField>
                {!every && <Autocomplete multiple disableCloseOnSelect limitTags={6} options={props.wikis} value={chosen} getOptionLabel={label}
                    filterOptions={(options, { inputValue }) => options.filter(w => `${label(w)} ${w}`.toLowerCase().includes(inputValue.trim().toLowerCase())).slice(0, SHOWN)}
                    onChange={(_, wikis) => set({ wikis })} renderInput={params => <TextField {...params} label={t("feeds:settings.someWikis")} />} />}
                <FilterForm wikis={chosen} edits={isEdits(feed.source)} value={feed.filters} onChange={filters => set({ filters })} />
            </Stack>
        </DialogContent>
        <DialogActions>
            <Button onClick={props.onClose}>{lB.CANCEL}</Button>
            <Button variant="contained" disabled={!feed.title.trim() || chosen.length === 0}
                onClick={async () => { if (await props.onSave({ ...feed, wikis: every ? [EVERY_WIKI] : chosen })) props.onClose(); }}>{lB.SAVE}</Button>
        </DialogActions>
    </Dialog>;
}

export default function FeedSettings(): JSX.Element {
    const { t } = useTranslation();
    const workspace = service("workspaces").current.useValue();
    const feeds = workspace.workspaceConfig.feeds ?? [];
    const wikis = service("wikis").chosen();
    const sources = contributionsTo("feed.source").map(s => s.id);
    const namespaces = service("wikis").useNamespaces(wikis);
    const [editing, setEditing] = React.useState<FeedConfig | null>(null);

    const describe = (feed: FeedConfig) => {
        const clean = cleanFilters(feed.filters);
        return [
            isEvery(feed.wikis) ? t("feeds:settings.everyWiki") : service("wikis").describe(feed.wikis),
            ...filterSummary(isEdits(feed.source) ? clean : withoutEditFilters(clean), id => namespaces[id] ?? String(id)),
        ].join(" · ");
    };

    const save = (next: FeedConfig[]) => service("workspaces").setConfig("feeds", next).then(() => true).catch(e => {
        SageUI.showSnackbar(e.message, { variant: "error" });
        return false;
    });
    const saveFeed = (feed: FeedConfig) =>
        save(feeds.some(f => f.id === feed.id) ? feeds.map(f => f.id === feed.id ? feed : f) : [...feeds, feed]);

    if (sources.length === 0) return <Alert severity="warning">{t("feeds:settings.noSources")}</Alert>;
    if (wikis.length === 0) return <Alert severity="info">{t("feeds:settings.needWiki")}</Alert>;
    return <Stack spacing={2}>
        <Typography color="text.secondary">{t("feeds:settings.help")}</Typography>
        {feeds.length > 0 && <List>
            {feeds.map(feed => <ListItem key={feed.id} disablePadding secondaryAction={<Tooltip title={t("feeds:settings.remove", { feed: feed.title })}>
                <IconButton onClick={() => save(feeds.filter(f => f.id !== feed.id))}><Delete /></IconButton>
            </Tooltip>}>
                <ListItemButton onClick={() => setEditing({ ...feed, filters: cleanFilters(feed.filters) })}>
                    <ListItemText primary={feed.title} secondary={describe(feed)} />
                </ListItemButton>
            </ListItem>)}
        </List>}
        {feeds.length < 10 && <>
            <Typography variant="subtitle1">{t("feeds:settings.add")}</Typography>
            <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: "repeat(auto-fill, minmax(13rem, 1fr))" }}>
                {PRESETS.filter(p => sources.includes(p.source)).map(preset => <Card key={preset.id} variant="outlined">
                    <CardActionArea sx={{ height: "100%" }} onClick={() => setEditing({
                        id: newID(), title: t(`feeds:presets.${preset.id}.title`), source: preset.source, wikis: [EVERY_WIKI], filters: { ...DEFAULT_FILTERS, ...preset.filters },
                    })}>
                        <CardContent>
                            <Typography>{t(`feeds:presets.${preset.id}.title`)}</Typography>
                            <Typography variant="body2" color="text.secondary">{t(`feeds:presets.${preset.id}.description`)}</Typography>
                        </CardContent>
                    </CardActionArea>
                </Card>)}
            </Box>
        </>}
        {editing && <FeedDialog key={editing.id} feed={editing} wikis={wikis} onSave={saveFeed} onClose={() => setEditing(null)} />}
    </Stack>;
}
