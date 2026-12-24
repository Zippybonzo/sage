import * as React from "react";
import { useTranslation } from "react-i18next";
import {
    Alert, Badge, Box, Button, ButtonBase, Chip, CircularProgress, Divider, IconButton, ListItemIcon, ListItemText, Menu, MenuItem,
    Stack, Tooltip, Typography,
} from "@mui/material";
import { alpha, Theme } from "@mui/material/styles";
import { ArrowDropDown, Check, DensityMedium, DensitySmall, FilterAlt, Flag, Pause, PlayArrow, Settings, Sort, Tune } from "@mui/icons-material";
import { DateTime } from "luxon";
import { contributionsTo, FeedConfig, FeedEdit, FeedFilters, findService, i18n, SageUI, service } from "@sage/frontend";
import { cleanFilters, withoutEditFilters } from "../filters";
import { EDIT_SORTS, FEED_SORTS, FeedSort, keepOrder, sortEdits } from "../sort";
import { remember, switchFeed, upcoming } from "./active";
import FilterDialog from "./FilterDialog";
import filterSummary from "./filterSummary";
import { editKey, handledStore, markSeen, openStore, seenStore } from "./handled";
import useFeed from "./useFeed";

export function openEdit(edit: FeedEdit, newTab = false): void {
    remember(edit);
    showEdit(edit, newTab);
}

export function showEdit(edit: FeedEdit, newTab = false): void {
    markSeen(edit.id);
    openStore.set(edit.id);
    const options = newTab ? {} : { slot: "feed" };
    if (edit.open) return service("patrol").openTab(edit.open(), options);
    findService("pageViewer")?.openRevision({
        wikiID: edit.wikiId, pageTitle: edit.pageTitle, revisionID: edit.revisionID, user: edit.user, revertRisk: edit.revertRisk ?? undefined,
    }, options);
}

interface FeedEntryProps {
    edit: FeedEdit;
    risk?: number | null;
    when: string;
    wiki: string;
    handledBy?: string;
    seen: boolean;
    open: boolean;
}

const FeedEntry = React.memo(function FeedEntry({ edit, risk, when, wiki, handledBy, seen, open }: FeedEntryProps) {
    const t = (key: string, values?: Record<string, unknown>) => i18n.t(`feeds:${key}`, values) as string;
    const tone = risk == null ? "" : risk > 0.85 ? "high" : risk > 0.6 ? "medium" : "";
    const about = [wiki, handledBy && t("feeddrawer.handledBy", { user: handledBy })].filter(Boolean).join(" · ");
    const summary = edit.note ?? edit.summary;

    return <div className={["entry", seen && "seen", handledBy && "handled", open && "open"].filter(Boolean).join(" ")}
        role="button" tabIndex={0} aria-current={open || undefined}
        onClick={e => openEdit(edit, e.ctrlKey || e.metaKey)}
        // eslint-disable-next-line react/no-unknown-property
        onAuxClick={e => { if (e.button === 1) openEdit(edit, true); }}
        onKeyDown={e => { if (e.key === "Enter") openEdit(edit, e.ctrlKey || e.metaKey); }}>
        <div className={`mark ${tone}`} title={edit.note ?? t(risk == null ? "feeddrawer.noScore" : "feeddrawer.revertRiskTooltip")}>
            {edit.note ? <Flag fontSize="inherit" /> : risk == null ? "–" : Math.round(risk * 100)}
        </div>
        <div className="body">
            <div className="line"><span className="title">{edit.pageTitle}</span></div>
            <div className="line more">
                <span className="user">{edit.user}</span>
                {!edit.note && <span className={edit.diff > 0 ? "added" : edit.diff < 0 ? "removed" : ""}>
                    {edit.diff > 0 && "+"}{edit.diff.toLocaleString(i18n.language)}
                </span>}
                {edit.isNewPage && <b className="added" title={t("feeddrawer.edit.newPageTooltip")}>{t("feeddrawer.edit.newPage")}</b>}
                {edit.minor && <b title={t("minorEdit.shortHelper")}>{t("minorEdit.short")}</b>}
                {edit.bot && <b title={t("botEdit.shortHelper")}>{t("botEdit.short")}</b>}
                <span className="when">{when}</span>
            </div>
            {summary && <div className="line more"><span className="faint">{summary}</span></div>}
            {about && <div className="line more"><span className="faint">{about}</span></div>}
        </div>
    </div>;
});

const LIST_STYLE = (theme: Theme) => ({
    "@keyframes arrive": { from: { opacity: 0, transform: "translateY(-0.5rem)" } },
    "& .entry": {
        ...theme.typography.caption, display: "flex", gap: "0.75rem", mx: 0.75, px: 1, py: 1, borderRadius: "0.75rem", cursor: "pointer",
        animation: "arrive 200ms ease-out", "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        "&:hover": { bgcolor: "action.hover" },
        "&:focus-visible": { outline: 2, outlineColor: "primary.main", outlineOffset: -2 },
        "&.open": { bgcolor: "action.selected" },
    },
    "& .mark": {
        width: "2.25rem", height: "2.25rem", flexShrink: 0, borderRadius: "0.625rem", display: "grid", placeItems: "center",
        fontSize: "0.875rem", fontWeight: "bold", fontVariantNumeric: "tabular-nums", color: "text.secondary", bgcolor: "action.hover",
        "&.high": { color: "error.main", bgcolor: alpha(theme.palette.error.main, 0.18) },
        "&.medium": { color: "warning.main", bgcolor: alpha(theme.palette.warning.main, 0.18) },
    },
    "& .body": { flex: 1, minWidth: 0 },
    "& .line": { display: "flex", gap: "0.5rem", alignItems: "baseline", whiteSpace: "nowrap", "& > *": { flexShrink: 0 } },
    "& .line > .title, & .line > .user, & .line > .faint": { flexShrink: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" },
    "& .title": { ...theme.typography.body2, fontWeight: 600, flexGrow: 1 },
    "& .when, & .faint, & b": { color: "text.secondary" },
    "& .when": { ml: "auto" },
    "& .added": { color: "success.main" },
    "& .removed": { color: "error.main" },
    "& .seen .title": { fontWeight: 400 },
    "& .seen:not(.open) .body": { opacity: 0.65 },
    "& .handled .body": { opacity: 0.45 },
    "&.compact .more": { display: "none" },
    "&.compact .entry": { py: 0.375, alignItems: "center" },
    "&.compact .mark": { height: "1.25rem", fontSize: "0.75rem" },
});

function FeedSwitcher({ feed }: { feed: FeedConfig }) {
    const { t } = useTranslation();
    const { current, canManage } = service("workspaces");
    const feeds = current.useValue().workspaceConfig.feeds ?? [];
    const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
    const close = () => setAnchor(null);
    return <>
        <ButtonBase aria-haspopup="menu" aria-label={t("feeds:feeddrawer.switch", { feed: feed.title })} onClick={e => setAnchor(e.currentTarget)}
            sx={{ minWidth: 0, borderRadius: "0.5rem", pl: 1, py: 0.5, "&:hover, &.Mui-focusVisible": { bgcolor: "action.hover" } }}>
            <Typography variant="subtitle1" component="h2" noWrap sx={{ fontWeight: 600 }}>{feed.title}</Typography>
            <ArrowDropDown />
        </ButtonBase>
        <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={close} PaperProps={{ sx: { minWidth: "17rem" } }}>
            {feeds.map(f => <MenuItem key={f.id} selected={f.id === feed.id} onClick={() => { close(); switchFeed(f.id); }}>
                <ListItemText primary={f.title} secondary={contributionsTo("feed.source").find(s => s.id === f.source)?.label()} />
                {f.id === feed.id && <Check fontSize="small" sx={{ ml: 2 }} />}
            </MenuItem>)}
            {canManage() && <Divider />}
            {canManage() && <MenuItem onClick={() => { close(); service("patrol").openSettings("feeds"); }}>
                <ListItemIcon><Settings fontSize="small" /></ListItemIcon>
                <ListItemText>{t("feeds:feeddrawer.manage")}</ListItemText>
            </MenuItem>}
        </Menu>
    </>;
}

function SortButton({ sort, options }: { sort: FeedSort, options: FeedSort[] }) {
    const { t } = useTranslation();
    const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
    const label = t("feeds:sort.current", { sort: t(`feeds:sort.${sort}`) });
    return <>
        <Tooltip title={label}>
            <IconButton size="small" aria-label={label} aria-haspopup="menu" color={sort === "newest" ? "default" : "primary"} onClick={e => setAnchor(e.currentTarget)}>
                <Sort fontSize="small" />
            </IconButton>
        </Tooltip>
        <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
            {options.map(option => <MenuItem key={option} selected={option === sort} onClick={() => {
                setAnchor(null);
                service("workspaces").setUserSetting("feedSort", option).catch(e => { SageUI.showSnackbar(e.message, { variant: "error" }); });
            }}>{t(`feeds:sort.${option}`)}</MenuItem>)}
        </Menu>
    </>;
}

export default function Feed({ config }: { config: FeedConfig }) {
    const { t } = useTranslation();
    const [isPaused, setPaused] = React.useState(false);
    const [hovering, setHovering] = React.useState(false);
    const [filtering, setFiltering] = React.useState(false);
    const list = React.useRef<HTMLDivElement>(null);
    const handled = handledStore.useValue();
    const seen = seenStore.useValue();
    const open = openStore.useValue();
    const namespaces = service("wikis").useNamespaces();

    const { useSetting, setUserSetting } = service("workspaces");
    const compact = useSetting("compactFeed", false);
    const fail = (e: Error) => { SageUI.showSnackbar(e.message, { variant: "error" }); };

    const mine = useSetting<Record<string, FeedFilters>>("feedFilters", {});
    const own = mine[config.id];
    const notEdits = contributionsTo("feed.source").find(s => s.id === config.source)?.notEdits;
    const key = JSON.stringify(own ?? config.filters);
    const filters = React.useMemo(() => {
        const clean = cleanFilters(own ?? config.filters);
        return notEdits ? withoutEditFilters(clean) : clean;
    }, [key, notEdits]);

    const { edits, waiting, checked, unscored, error, release } = useFeed(config, filters, isPaused || hovering);

    const [, refresh] = React.useReducer((n: number) => n + 1, 0);
    React.useEffect(() => {
        const interval = setInterval(refresh, 5000);
        return () => clearInterval(interval);
    }, []);

    const handledBy = (e: FeedEdit) => e.revisionID ? handled[editKey(e.wikiId, e.revisionID)] : undefined;
    const sorts = FEED_SORTS.filter(o => !notEdits || !EDIT_SORTS.includes(o));
    const saved = useSetting<FeedSort>("feedSort", "newest");
    const sort = sorts.includes(saved) ? saved : "newest";
    const order = React.useRef<{ sort: FeedSort, ids: string[] }>({ sort, ids: [] });
    const sorted = React.useMemo(() => {
        const still = (isPaused || hovering) && order.current.sort === sort;
        const result = still ? keepOrder(edits, order.current.ids) : sortEdits(edits, sort);
        order.current = { sort, ids: result.map(e => e.id) };
        return result;
    }, [edits, sort, isPaused, hovering]);
    const shown = sorted.filter(e => !(filters.hideHandled && handledBy(e)) && !(filters.hideViewed && seen.has(e.id)));
    React.useEffect(() => { upcoming.set(shown.filter(e => !handledBy(e))); }, [sorted, handled, seen, filters]);
    React.useEffect(() => () => upcoming.set([]), []);

    const saveFilters = async (next: FeedFilters | null) => {
        const { [config.id]: _, ...others } = mine;
        try {
            await setUserSetting("feedFilters", next ? { ...others, [config.id]: next } : others);
            setFiltering(false);
        } catch (e) {
            fail(e);
        }
    };

    const summary = filterSummary(filters, id => namespaces[config.wikis[0]]?.[id]?.title ?? String(id));
    const wikis = config.wikis.map(w => service("wikis").label(w)).join(", ");

    return <Box component="section" aria-label={config.title} sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <Box sx={{ px: 1, pt: 1, pb: 0.75, borderBottom: 1, borderColor: "divider" }}>
            <Stack direction="row" alignItems="center">
                <FeedSwitcher feed={config} />
                <Box sx={{ flex: 1 }} />
                <SortButton sort={sort} options={sorts} />
                <Tooltip title={compact ? t("feeds:feeddrawer.tooltip.expand") : t("feeds:feeddrawer.tooltip.compact")}>
                    <IconButton size="small" onClick={() => { setUserSetting("compactFeed", !compact).catch(fail); }}>
                        {compact ? <DensityMedium fontSize="small" /> : <DensitySmall fontSize="small" />}
                    </IconButton>
                </Tooltip>
                <Tooltip title={own ? t("feeds:filters.usingOwn") : t("feeds:filters.open")}>
                    <IconButton size="small" aria-label={t("feeds:filters.open")} onClick={() => setFiltering(true)}>
                        <Badge variant="dot" color="primary" invisible={!own}><Tune fontSize="small" /></Badge>
                    </IconButton>
                </Tooltip>
                <Tooltip title={isPaused ? t("feeds:feeddrawer.tooltip.play") : t("feeds:feeddrawer.tooltip.pause")}>
                    <IconButton size="small" color={isPaused ? "primary" : "default"} aria-pressed={isPaused} onClick={() => setPaused(!isPaused)}>
                        {isPaused ? <PlayArrow fontSize="small" /> : <Pause fontSize="small" />}
                    </IconButton>
                </Tooltip>
            </Stack>
            {summary.length > 0 && <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.5, px: 1, pt: 0.5 }}>
                {summary.map(text => <Chip key={text} size="small" label={text} onClick={() => setFiltering(true)} />)}
            </Stack>}
        </Box>

        {error && <Alert severity="warning" sx={{ m: 1 }}>{t("feeds:feeddrawer.feed.error", { error })}</Alert>}
        <Box sx={{ flex: 1, minHeight: 0, position: "relative" }}
            onPointerEnter={e => { if (e.pointerType === "mouse") setHovering(true); }} onPointerLeave={() => setHovering(false)}>
            {(isPaused || hovering) && waiting > 0 && <Button size="small" variant="contained"
                onClick={() => { release(); list.current?.scrollTo({ top: 0 }); }}
                sx={{ position: "absolute", top: 8, left: "50%", transform: "translateX(-50%)", zIndex: 1, whiteSpace: "nowrap" }}>
                {t("feeds:feeddrawer.waiting", { count: waiting })}
            </Button>}
            <Box ref={list} className={compact ? "compact" : ""} sx={[{ height: "100%", overflowY: "auto", py: 0.75 }, LIST_STYLE]}>
                {shown.map(edit => <FeedEntry key={edit.id} edit={edit} risk={edit.revertRisk} handledBy={handledBy(edit)} seen={seen.has(edit.id)} open={open === edit.id}
                    wiki={config.wikis.length > 1 ? service("wikis").label(edit.wikiId) : ""}
                    when={DateTime.fromJSDate(edit.timestamp).setLocale(i18n.language).toRelative({ style: "narrow" })} />)}
                {shown.length === 0 && !error && <Stack spacing={1.5} alignItems="center" sx={{ textAlign: "center", px: 3, pt: 6 }}>
                    {isPaused ? <Pause color="disabled" /> : <CircularProgress size={24} />}
                    <Typography variant="body2">{t(isPaused ? "feeds:feeddrawer.paused" : "feeds:feeddrawer.watching", { wikis })}</Typography>
                    {checked > 0 && <Typography variant="body2" color="text.secondary">{t("feeds:feeddrawer.noMatches", { count: checked })}</Typography>}
                    {checked > 0 && <Button size="small" startIcon={<FilterAlt />} onClick={() => setFiltering(true)}>{t("feeds:feeddrawer.changeFilters")}</Button>}
                </Stack>}
            </Box>
        </Box>
        {unscored > 0 && <Tooltip title={t("feeds:feeddrawer.unscoredHelp")}>
            <Typography variant="caption" color="text.secondary" sx={{ px: 2, py: 0.75, borderTop: 1, borderColor: "divider" }}>
                {t("feeds:feeddrawer.unscored", { count: unscored })}
            </Typography>
        </Tooltip>}
        {filtering && <FilterDialog title={t("feeds:filters.mine", { feed: config.title })} wikis={config.wikis} edits={!notEdits} value={filters} isOwn={Boolean(own)}
            onSave={saveFilters} onClose={() => setFiltering(false)} />}
    </Box>;
}
