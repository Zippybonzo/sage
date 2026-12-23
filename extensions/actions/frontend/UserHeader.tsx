import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, Divider, IconButton, Paper, Tooltip, Typography } from "@mui/material";
import { AssignmentInd, CheckCircle, Error as ErrorIcon, HourglassEmpty, Warning } from "@mui/icons-material";
import { DateTime } from "luxon";
import { service, Subject } from "@sage/frontend";
import { isIPAddress } from "../../../common/src/wiki/users";
import { UserWarning } from "../../../common/src/wiki/warnings";

const HIDDEN_GROUPS = ["*", "user", "autoconfirmed", "temp", "named"];

export default function UserHeader(props: { subject: Subject, warning: UserWarning | null | undefined }): JSX.Element {
    const { t, i18n } = useTranslation();
    const { subject: { wikiID, user }, warning } = props;
    const wikis = service("wikis");
    const [info, setInfo] = React.useState<{ editcount?: number, registration?: string, groups?: string[], lastEdit?: string | null, blocked?: boolean }>({});
    React.useEffect(() => {
        wikis.query(wikiID, { action: "query", list: "users", ususers: user, usprop: "editcount|registration|groups" })
            .then(({ query }) => setInfo(now => ({ ...now, ...query.users[0] }))).catch(console.error);
        wikis.query(wikiID, { action: "query", list: "usercontribs|blocks", ucuser: user, uclimit: "1", ucprop: "timestamp", bkprop: "user", ...(isIPAddress(user) ? { bkip: user } : { bkusers: user }) })
            .then(({ query }) => setInfo(now => ({ ...now, lastEdit: query.usercontribs[0]?.timestamp ?? null, blocked: query.blocks.length > 0 }))).catch(console.error);
    }, [wikiID, user]);

    const groups = (info.groups ?? []).filter(g => !HIDDEN_GROUPS.includes(g));
    const facts = [
        info.editcount != null && t("actions:user.edits", { edits: info.editcount.toLocaleString(i18n.language) }),
        info.registration && t("actions:user.joined", { when: DateTime.fromISO(info.registration).setLocale(i18n.language).toRelative() }),
        info.lastEdit !== undefined && (info.lastEdit ? t("actions:user.lastEdit", { when: DateTime.fromISO(info.lastEdit).setLocale(i18n.language).toRelative() }) : t("actions:user.noEdits")),
    ].filter(Boolean).join(" · ");
    const status = warning === undefined ? t("actions:checkingWarnings")
        : warning ? t("actions:lastWarning", { level: warning.only ? "4im" : warning.level, type: warning.type, date: warning.date.toLocaleString(i18n.language) })
            : t("actions:noWarning");

    return <Paper variant="outlined" sx={{ display: "flex" }}>
        <Box sx={{ flex: 1, minWidth: 0, px: 2, py: 1.5 }}>
            <Typography variant="h5" component="p" sx={{ overflowWrap: "anywhere" }}>{user}</Typography>
            <Typography variant="body2" color="text.secondary">{facts || "\u00a0"}</Typography>
            {groups.length > 0 && <Typography variant="body2" color="text.secondary">{t("actions:user.groups", { groups: groups.join(", ") })}</Typography>}
            <Typography variant="body2">{status}</Typography>
            {info.blocked && <Typography variant="body2" color="error">{t("actions:user.blocked")}</Typography>}
        </Box>
        <Divider orientation="vertical" flexItem />
        <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-evenly", px: 0.5 }}>
            <Tooltip title={status}>
                {warning === undefined ? <HourglassEmpty color="disabled" />
                    : !warning ? <CheckCircle color="success" /> : warning.level >= 4 ? <ErrorIcon color="error" /> : <Warning color="warning" />}
            </Tooltip>
            <Tooltip title={t("actions:user.talk")}>
                <IconButton aria-label={t("actions:user.talk")} target="_blank" rel="noreferrer" href={wikis.url(wikiID, `User talk:${user}`)}>
                    <AssignmentInd />
                </IconButton>
            </Tooltip>
        </Box>
    </Paper>;
}
