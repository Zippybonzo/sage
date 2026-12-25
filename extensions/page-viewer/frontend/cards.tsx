import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Button, Chip, LinearProgress, Stack, Typography } from "@mui/material";
import { Article, Edit, Person, PersonOutline } from "@mui/icons-material";
import { can, service, Shape, ShapeName, Subject, WarningIcon } from "@sage/frontend";
import { DateTime } from "luxon";
import { isUnregistered } from "../../../common/src/wiki/users";
import useLoad from "./useLoad";
import { getDiff, getPage, getRevision, getUser, getWarnings, peekDiff, peekRevision } from "./wikiData";

function InfoCard(props: { icon: JSX.Element, shape: ShapeName, heading: string, title?: string, loading: boolean, error: string, children: React.ReactNode }): JSX.Element {
    return <Box component="section" sx={{ p: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
            <Shape shape={props.shape} size={28} tone="secondary">{React.cloneElement(props.icon, { sx: { fontSize: "1rem" } })}</Shape>
            <Typography variant="subtitle2" component="h2" noWrap sx={{ fontWeight: 600, minWidth: 0 }}>{props.heading}</Typography>
        </Box>
        {props.title && <Typography variant="subtitle1" component="p" sx={{ lineHeight: 1.2, overflowWrap: "anywhere", mb: 0.5 }}>{props.title}</Typography>}
        {props.error ? <Alert severity="warning">{props.error}</Alert> : props.loading ? <LinearProgress /> : props.children}
    </Box>;
}

const Row = (props: { label: string, children: React.ReactNode }) =>
    <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}>
        <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>{props.label}</Typography>
        <Typography variant="body2" align="right" sx={{ overflowWrap: "anywhere", minWidth: 0 }}>{props.children}</Typography>
    </Box>;

const useAgo = () => {
    const { i18n } = useTranslation();
    return (date: string) => DateTime.fromISO(date).setLocale(i18n.language).toRelative();
};

export function EditCard({ subject }: { subject: Subject }): JSX.Element {
    const { t, i18n } = useTranslation();
    const ago = useAgo();
    const { wikiID, revisionID } = subject;
    const key = `${wikiID}:${revisionID}`;
    const { data, error } = useLoad(key, async () => ({ revision: revisionID ? await getRevision(wikiID, revisionID) : null }), () => {
        const revision = peekRevision(wikiID, revisionID);
        return revision && { revision };
    });
    const { data: diff } = useLoad(key, async () => revisionID ? getDiff(wikiID, revisionID) : null, () => peekDiff(wikiID, revisionID));
    if (!revisionID) return null;
    const revision = data?.revision;
    const change = diff?.change;

    return <InfoCard icon={<Edit />} shape="cookie4" heading={t("page-viewer:cards.edit")} loading={!data} error={error}>
        {data && !revision && <Typography variant="body2">{t("page-viewer:diff.gone")}</Typography>}
        {revision && <Stack spacing={0.5}>
            <Typography variant="body2" sx={{ fontStyle: "italic", overflowWrap: "anywhere" }}>{revision.comment || t("page-viewer:noSummary")}</Typography>
            <Row label={t("page-viewer:cards.when")}>{ago(revision.timestamp)}</Row>
            {change != null && <Row label={t("page-viewer:cards.change")}>
                <Box component="span" sx={{ color: change < 0 ? "error.main" : "success.main" }}>
                    {change > 0 && "+"}{change.toLocaleString(i18n.language)}
                </Box>
            </Row>}
            {subject.revertRisk != null && <Row label={t("page-viewer:cards.risk")}>
                {subject.revertRisk.toLocaleString(i18n.language, { style: "percent", maximumFractionDigits: 0 })}
            </Row>}
            {revision.tags.length > 0 && <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, pt: 0.5 }}>
                {revision.tags.map(tag => <Chip key={tag} size="small" label={tag} />)}
            </Box>}
        </Stack>}
    </InfoCard>;
}

const HIDDEN_GROUPS = ["*", "user", "autoconfirmed", "confirmed"];
const SHOWN_WARNINGS = 4;

export function UserCard({ subject }: { subject: Subject }): JSX.Element {
    const { t, i18n } = useTranslation();
    const ago = useAgo();
    const { wikiID, user } = subject;
    const { data, error } = useLoad(`${wikiID}:${user}`, async () => {
        if (!user) return null;
        const [info, warnings] = await Promise.all([getUser(wikiID, user), getWarnings(wikiID, user)]);
        return { info, warnings };
    });
    if (!user) return null;
    const groups = data?.info.groups.filter(g => !HIDDEN_GROUPS.includes(g)) ?? [];

    return <InfoCard icon={isUnregistered(user) ? <PersonOutline /> : <Person />} shape="cookie9" heading={isUnregistered(user) ? t("page-viewer:cards.unregistered") : t("page-viewer:cards.user")} title={user} loading={!data} error={error}>
        {data && <Stack spacing={0.5}>
            {data.info.blockedby && <Alert severity="error" sx={{ py: 0 }}>
                {t("page-viewer:cards.blocked", { by: data.info.blockedby, reason: data.info.blockreason })}
            </Alert>}
            {data.warnings.length === 0 ? <Box>
                <Chip size="small" color="success" label={t("page-viewer:cards.noWarning")} />
                <Typography variant="caption" component="div" color="text.secondary">{t("page-viewer:cards.warningNote")}</Typography>
            </Box> : <Stack component="ul" aria-label={t("page-viewer:cards.warnings")} spacing={0.5} sx={{ listStyle: "none", m: 0, p: 0 }}>
                {data.warnings.slice(0, SHOWN_WARNINGS).map((w, i) => <Box component="li" key={i} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <WarningIcon level={w.level} fontSize="small" />
                    <Typography variant="body2" sx={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", fontWeight: i === 0 ? 600 : 400 }}>
                        {t("page-viewer:cards.warning", { level: w.level, type: t(`actions:warnings.${w.type}`, { defaultValue: w.type }) })}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">{ago(w.date.toISOString())}</Typography>
                </Box>)}
                {data.warnings.length > SHOWN_WARNINGS && <Typography component="li" variant="caption" color="text.secondary">
                    {t("page-viewer:cards.moreWarnings", { count: data.warnings.length - SHOWN_WARNINGS })}
                </Typography>}
            </Stack>}
            {data.info.editcount != null && <Row label={t("page-viewer:cards.edits")}>{data.info.editcount.toLocaleString(i18n.language)}</Row>}
            {data.info.registration && <Row label={t("page-viewer:cards.registered")}>{ago(data.info.registration)}</Row>}
            {groups.length > 0 && <Row label={t("page-viewer:cards.groups")}>{groups.join(", ")}</Row>}
            {can("pages.view") && <Box sx={{ pt: 0.5 }}>
                <Button size="small" onClick={() => service("pageViewer").openUser(wikiID, user)}>{t("page-viewer:cards.contributions")}</Button>
                <Button size="small" onClick={() => service("pageViewer").open(wikiID, `User talk:${user}`)}>{t("page-viewer:cards.talk")}</Button>
            </Box>}
        </Stack>}
    </InfoCard>;
}

export function PageCard({ subject }: { subject: Subject }): JSX.Element {
    const { t, i18n } = useTranslation();
    const ago = useAgo();
    const { wikiID, pageTitle, revisionID } = subject;
    const { data, error } = useLoad(`${wikiID}:${pageTitle}`, async () => pageTitle ? getPage(wikiID, pageTitle) : null);
    if (!pageTitle) return null;
    const last = data?.revisions?.[0];

    return <InfoCard icon={<Article />} shape="cookie6" heading={service("wikis").label(wikiID)} title={pageTitle} loading={!data} error={error}>
        {data?.missing && <Typography variant="body2">{t("page-viewer:cards.missing")}</Typography>}
        {data && !data.missing && !data.special && <Stack spacing={0.5}>
            {last && <Row label={t("page-viewer:cards.lastEdit")}>{t("page-viewer:cards.lastEditBy", { when: ago(last.timestamp), user: last.user ?? t("page-viewer:hidden") })}</Row>}
            <Row label={t("page-viewer:cards.size")}>{t("page-viewer:cards.bytes", { bytes: data.length.toLocaleString(i18n.language) })}</Row>
            <Row label={t("page-viewer:cards.protection")}>
                {data.protection.length === 0 ? t("page-viewer:cards.unprotected") : data.protection.map(p => `${p.type}: ${p.level}`).join(", ")}
            </Row>
            {data.watchers != null && <Row label={t("page-viewer:cards.watchers")}>{data.watchers.toLocaleString(i18n.language)}</Row>}
            {revisionID && last && last.revid > revisionID && <Alert severity="info" sx={{ py: 0 }} action={can("pages.view") &&
                <Button size="small" color="inherit" onClick={() => service("pageViewer").openRevision({ wikiID, pageTitle, revisionID: last.revid, user: last.user }, { slot: "list" })}>
                    {t("page-viewer:cards.latest")}
                </Button>
            }>{t("page-viewer:cards.newer")}</Alert>}
        </Stack>}
    </InfoCard>;
}
