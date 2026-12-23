import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert, Box, Button, Chip, Link, Stack, Typography } from "@mui/material";
import { can, ProfilePicture, wikiSupport } from "@sage/frontend";
import { earnedGroups, RequestStatus, REVIEW_FILTERS, WikiStanding } from "../../../common/src/approval";
import { wikiName } from "./Approval";
import { dateTime, Empty, Filters, Loaded, Page, Pages, Panel, plainName, ReasonDialog } from "./parts";
import useAdmin, { admin } from "./useAdmin";
import UserPage from "./UserPage";
import { AdminUser, StatusChips } from "./Users";

interface Request {
    requestID: number;
    wikiID: string;
    wikiInfo: WikiStanding;
    note: string;
    status: RequestStatus;
    requestDate: string;
    reviewedBy: string | null;
    reviewDate: string | null;
    reviewNote: string | null;
    user: AdminUser;
    editable: boolean;
}

function RequestCard(props: { request: Request, busy: boolean, onApprove: () => void, onDecline: () => void, onOpen: () => void }): JSX.Element {
    const { t, i18n } = useTranslation();
    const { request, busy } = props;
    const { user, wikiInfo } = request;
    const groups = earnedGroups(wikiInfo.groups);
    const url = wikiSupport()[request.wikiID]?.url;
    const page = (title: string) => `${url}/wiki/${encodeURIComponent(title)}`;
    const links = [["contributions", `Special:Contributions/${wikiInfo.username}`], ["talk", `User talk:${wikiInfo.username}`], ["global", `Special:CentralAuth/${wikiInfo.username}`]];

    return <Panel>
        <Stack direction="row" spacing={2} alignItems="center">
            <ProfilePicture username={plainName(user.username)} size={56} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="h6" component="h2" sx={{ overflowWrap: "anywhere" }}>{plainName(user.username)}</Typography>
                <Typography variant="body2" color="text.secondary">{t("admin:requests.dates", { asked: dateTime(request.requestDate), joined: dateTime(user.creationDate) })}</Typography>
            </Box>
            {can("users.view") && <Button onClick={props.onOpen}>{t("admin:requests.open")}</Button>}
        </Stack>
        <Box sx={{ mt: 1 }}><StatusChips user={user} /></Box>

        <Typography variant="subtitle1" component="h3" sx={{ mt: 2, fontWeight: 600 }}>{wikiName(request.wikiID)}</Typography>
        {wikiInfo.block && <Alert severity="warning" sx={{ my: 1 }}>{t(`admin:requests.block.${wikiInfo.block}`)}</Alert>}
        <Typography variant="body2">
            {t("admin:requests.edits", { count: wikiInfo.editCount, edits: wikiInfo.editCount.toLocaleString(i18n.language) })}
            {wikiInfo.registered && <> · {t("admin:requests.registered", { date: new Date(wikiInfo.registered).toLocaleDateString(i18n.language, { dateStyle: "medium" }) })}</>}
        </Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, my: 1 }}>
            {groups.length === 0 ? <Typography variant="body2" color="text.secondary">{t("admin:requests.noGroups")}</Typography>
                : groups.map(g => <Chip key={g} size="small" variant="outlined" label={g} />)}
        </Box>
        {url && <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
            {links.map(([id, title]) => <Link key={id} variant="body2" href={page(title)} target="_blank" rel="noopener noreferrer">{t(`admin:requests.links.${id}`)}</Link>)}
        </Box>}

        <Typography variant="subtitle1" component="h3" sx={{ mt: 2, fontWeight: 600 }}>{t("admin:requests.note")}</Typography>
        <Typography color={request.note ? undefined : "text.secondary"} sx={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{request.note || t("admin:requests.noNote")}</Typography>

        {request.status !== "pending" && <Typography variant="body2" color="text.secondary" sx={{ mt: 2, overflowWrap: "anywhere" }}>
            {t(`admin:requests.decided.${request.status}`, { by: plainName(request.reviewedBy ?? ""), date: request.reviewDate ? dateTime(request.reviewDate) : "" })}
            {request.reviewNote && <> {t("admin:because", { reason: request.reviewNote })}</>}
        </Typography>}
        {request.status === "pending" && request.editable && <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
            <Button variant="contained" disabled={busy} onClick={props.onApprove}>{t("admin:requests.approve")}</Button>
            <Button color="error" disabled={busy} onClick={props.onDecline}>{t("admin:requests.decline")}</Button>
        </Stack>}
    </Panel>;
}

export default function Requests(): JSX.Element {
    const { t } = useTranslation();
    const [filter, setFilter] = React.useState<string>("pending");
    const [page, setPage] = React.useState(0);
    const [declining, setDeclining] = React.useState<Request | null>(null);
    const [open, setOpen] = React.useState<string | null>(null);
    const { data, error, loading, change } = useAdmin<Page<Request>>("requests", { filter, page: String(page) });
    const decide = (request: Request, approve: boolean, reason?: string) => change(admin.put("request", { requestID: request.requestID, approve, reason }));

    React.useEffect(() => { if (data && data.rows.length === 0 && page > 0) setPage(page - 1); }, [data]);

    if (open) return <UserPage userID={open} onBack={() => setOpen(null)} />;
    return <Stack spacing={2}>
        <Filters options={REVIEW_FILTERS.map(id => ({ id, label: t(`admin:requests.filter.${id}`) }))} value={filter} onChange={v => { setFilter(v); setPage(0); }} />
        <Loaded data={data} error={error}>{found => <>
            {found.rows.length === 0 && <Panel><Empty text={t(filter === "pending" ? "admin:requests.none" : "admin:nothing")} /></Panel>}
            {found.rows.map(request => <RequestCard key={request.requestID} request={request} busy={loading}
                onApprove={() => decide(request, true)} onDecline={() => setDeclining(request)} onOpen={() => setOpen(request.user.userID)} />)}
            <Pages page={page} data={found} onChange={setPage} />
        </>}</Loaded>
        {declining && <ReasonDialog title={t("admin:requests.declineTitle", { user: plainName(declining.user.username) })} text={t("admin:requests.declineText")} help={t("admin:requests.declineHelp")}
            confirm={t("admin:requests.decline")} onConfirm={reason => decide(declining, false, reason)} onClose={() => setDeclining(null)} />}
    </Stack>;
}
