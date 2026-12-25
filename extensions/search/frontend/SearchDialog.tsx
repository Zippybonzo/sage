import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Autocomplete, Box, Chip, Dialog, InputBase, LinearProgress, List, ListItemButton, ListItemIcon, ListItemText, ListSubheader, TextField, Typography } from "@mui/material";
import { Article, History, Person, Search, Settings } from "@mui/icons-material";
import { can, contributionsTo, createStore, service } from "@sage/frontend";
import { find, Found, pieces } from "./find";

const DELAY = 250;
const FEW = 12;
const SHOWN = 50;

interface Item {
    key: string;
    icon: JSX.Element;
    title: string;
    detail?: React.ReactNode;
    run: () => void;
}

const recent = createStore<Item[]>([]);

export default function SearchDialog(props: { open: boolean, onClose: () => void }): JSX.Element {
    return <Dialog open={props.open} onClose={props.onClose} fullWidth maxWidth="sm"
        sx={{ "& .MuiDialog-container": { alignItems: "flex-start" } }} PaperProps={{ sx: { mt: { xs: 1, sm: "10vh" }, maxHeight: "75vh" } }}>
        {props.open && <SearchBody onClose={props.onClose} />}
    </Dialog>;
}

function SearchBody({ onClose }: { onClose: () => void }): JSX.Element {
    const { t, i18n } = useTranslation();
    const { current, canManage } = service("workspaces");
    current.useValue();
    const { label, chosen: inWorkspace, main } = service("wikis");
    const wikis = inWorkspace();
    const many = wikis.length > FEW;
    const [text, setText] = React.useState("");
    const [only, setOnly] = React.useState<string | null>(many ? main() : null);
    const [found, setFound] = React.useState<Record<string, Found | Error>>({});
    const [busy, setBusy] = React.useState(false);
    const [chosen, setChosen] = React.useState(0);
    const typed = text.trim();
    const asked = only ? [only] : wikis;
    const asking = `${asked}:${typed}`;
    const [answered, setAnswered] = React.useState("");
    const [entered, setEntered] = React.useState(false);
    const ready = !typed || answered === asking;

    React.useEffect(() => {
        if (!typed) {
            setFound({});
            setBusy(false);
            return;
        }
        let stale = false;
        setBusy(true);
        const timeout = setTimeout(async () => {
            await Promise.all(asked.map(wiki => find(wiki, typed).catch((e: Error) => e)
                .then(result => { if (!stale) setFound(now => ({ ...now, [wiki]: result })); })));
            if (stale) return;
            setAnswered(asking);
            setBusy(false);
        }, DELAY);
        return () => {
            stale = true;
            clearTimeout(timeout);
        };
    }, [typed, String(asked)]);
    React.useEffect(() => { setChosen(0); setEntered(false); }, [typed, only]);

    const viewer = service("pageViewer");
    const remembered = (item: Item): Item => ({
        ...item,
        run: () => {
            recent.set([{ ...item, icon: <History /> }, ...recent.get().filter(r => r.key !== item.key)].slice(0, 6));
            item.run();
        },
    });

    const groups: { title: string, items: Item[], error?: string }[] = [];
    if (!typed) {
        groups.push({ title: t("search:recent"), items: recent.get().map(remembered) });
    } else {
        for (const wiki of asked) {
            const result = found[wiki];
            if (!result) continue;
            if (result instanceof Error) {
                groups.push({ title: label(wiki), items: [], error: result.message });
                continue;
            }
            const { user } = result;
            groups.push({
                title: label(wiki),
                items: [
                    ...(user ? [remembered({
                        key: `${wiki}:user:${user.name}`, icon: <Person />, title: user.name,
                        detail: t("search:user", { count: user.edits, edits: user.edits.toLocaleString(i18n.language) }),
                        run: () => viewer.openUser(wiki, user.name),
                    })] : []),
                    ...result.pages.map(page => remembered({
                        key: `${wiki}:page:${page.title}`, icon: <Article />, title: page.title,
                        detail: page.snippet && pieces(page.snippet).map((p, i) => p.match ? <b key={i}>{p.text}</b> : p.text),
                        run: () => viewer.open(wiki, page.title),
                    })),
                ],
            });
        }
        groups.push({
            title: t("search:settings"),
            items: contributionsTo("workspace.settings")
                .filter(s => (s.personal || canManage()) && s.title().toLowerCase().includes(typed.toLowerCase()))
                .map(s => ({ key: `settings:${s.id}`, icon: <Settings />, title: s.title(), run: () => service("patrol").openSettings(s.id) })),
        });
    }
    const visible = groups.filter(g => g.items.length > 0 || g.error);
    const items = visible.flatMap(g => g.items);
    const position = Math.min(chosen, items.length - 1);

    const pick = (item: Item | undefined) => {
        if (!item) return;
        onClose();
        item.run();
    };
    React.useEffect(() => {
        if (!entered || !ready) return;
        setEntered(false);
        pick(items[position]);
    }, [entered, ready]);
    const onKeyDown = (e: React.KeyboardEvent) => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === "Enter") ready || chosen > 0 ? pick(items[position]) : setEntered(true);
        else if (items.length > 0 && (e.key === "ArrowDown" || e.key === "ArrowUp"))
            setChosen((position + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length);
        else return;
        e.preventDefault();
    };
    React.useEffect(() => { document.getElementById(`search-${position}`)?.scrollIntoView({ block: "nearest" }); }, [position]);

    let index = -1;
    return <>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 2.5, py: 1.5 }}>
            <Search color="action" />
            <InputBase autoFocus fullWidth value={text} placeholder={t("search:placeholder")} onChange={e => setText(e.target.value)} onKeyDown={onKeyDown}
                sx={{ fontSize: "1.15rem" }} inputProps={{
                    maxLength: 100, role: "combobox", "aria-label": t("search:placeholder"), "aria-expanded": items.length > 0,
                    "aria-controls": "search-results", "aria-activedescendant": position >= 0 ? `search-${position}` : undefined,
                }} />
        </Box>
        {many && <Autocomplete<string, false, true, false> size="small" disableClearable options={wikis} value={only} getOptionLabel={label} onChange={(_, wiki) => setOnly(wiki)}
            filterOptions={(options, { inputValue }) => options.filter(w => `${label(w)} ${w}`.toLowerCase().includes(inputValue.trim().toLowerCase())).slice(0, SHOWN)}
            sx={{ px: 2.5, pb: 1.5 }} renderInput={params => <TextField {...params} label={t("search:wiki")} />} />}
        {!many && wikis.length > 1 && <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, px: 2.5, pb: 1.5 }}>
            {[null, ...wikis].map(wiki => <Chip key={wiki ?? ""} size="small" label={wiki ? label(wiki) : t("search:allWikis")} aria-pressed={only === wiki}
                color={only === wiki ? "primary" : "default"} onClick={() => setOnly(wiki)} />)}
        </Box>}
        <Box sx={{ height: "4px", flexShrink: 0 }}>{busy && <LinearProgress sx={{ height: "4px" }} />}</Box>

        <Box sx={{ overflowY: "auto", minHeight: "8rem" }}>
            <List id="search-results" role="listbox" aria-label={t("search:results")} sx={{ pt: 0 }}>
                {visible.map(group => <React.Fragment key={group.title}>
                    <ListSubheader role="presentation" sx={{ bgcolor: "inherit", position: "static", lineHeight: "2.25rem" }}>{group.title}</ListSubheader>
                    {group.error && <Alert severity="warning" sx={{ mx: 2 }}>{t("search:failed", { error: group.error })}</Alert>}
                    {group.items.map(item => {
                        const mine = ++index;
                        return <ListItemButton key={item.key} id={`search-${mine}`} role="option" tabIndex={-1} dense selected={mine === position} aria-selected={mine === position}
                            onMouseMove={() => { if (mine !== position) setChosen(mine); }} onClick={() => pick(item)}>
                            <ListItemIcon sx={{ minWidth: "2.5rem" }}>{item.icon}</ListItemIcon>
                            <ListItemText primary={item.title} secondary={item.detail} primaryTypographyProps={{ noWrap: true }} secondaryTypographyProps={{ noWrap: true }} />
                        </ListItemButton>;
                    })}
                </React.Fragment>)}
            </List>
            {typed && items.length === 0 && !busy && !visible.some(g => g.error) && <Typography align="center" color="text.secondary" sx={{ px: 3, py: 4 }}>
                {t("search:nothing", { text: typed })}
            </Typography>}
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ px: 2.5, py: 1, borderTop: 1, borderColor: "divider", "@media (pointer: coarse)": { display: "none" } }}>{t("search:keys")}</Typography>
    </>;
}

export const canSearch = (): boolean => can("search.use") && can("pages.view");
