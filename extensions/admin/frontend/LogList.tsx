import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, Typography } from "@mui/material";
import { Add, AdminPanelSettings, Extension, Groups, Person, Shield, Workspaces } from "@mui/icons-material";
import { Shape, ShapeName } from "@sage/frontend";
import { dateTime, plainName } from "./parts";

export interface LogEntry {
    id: string;
    by: string;
    action: string;
    target: string;
    date: string;
    permission?: string;
    details: { flags?: Record<string, boolean>, groups?: string[], reason?: string } | null;
}

const LOOKS: [RegExp, ShapeName, JSX.Element][] = [
    [/Workspace/, "clover", <Workspaces key="w" />],
    [/Extension/, "cookie4", <Extension key="e" />],
    [/Permission/, "cookie6", <Shield key="p" />],
    [/Group/, "flower", <Groups key="g" />],
    [/CreateUser/, "sunny", <Add key="a" />],
    [/User|Profile|Approval/, "cookie9", <Person key="u" />],
];

export default function LogList({ entries }: { entries: LogEntry[] }): JSX.Element {
    const { t } = useTranslation();
    const describe = (e: LogEntry) => [
        ...Object.entries(e.details?.flags ?? {}).map(([flag, on]) => t(`admin:changed.${flag}.${on ? "on" : "off"}`, { defaultValue: flag })),
        ...(e.permission ? [e.permission] : []),
        ...(e.details?.groups ? [e.details.groups.length > 0 ? t("admin:changed.groups", { groups: e.details.groups.join(", ") }) : t("admin:changed.noGroups")] : []),
    ].join(", ");

    return <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
        {entries.map(e => {
            const [, shape, icon] = LOOKS.find(([pattern]) => pattern.test(e.action)) ?? [null, "circle" as const, <AdminPanelSettings key="x" />];
            const changes = describe(e);
            return <Box component="li" key={e.id} sx={{ display: "flex", gap: 2, py: 1.25, alignItems: "flex-start" }}>
                <Shape shape={shape} size={40} tone="secondary">{icon}</Shape>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
                        {t(`admin:did.${e.action}`, { by: plainName(e.by), target: plainName(e.target), defaultValue: `${plainName(e.by)}: ${e.action} ${plainName(e.target)}` })}
                        {changes && <>: {changes}</>}
                    </Typography>
                    {e.details?.reason && <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>{t("admin:because", { reason: e.details.reason })}</Typography>}
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0, pt: 0.25 }}>{dateTime(e.date)}</Typography>
            </Box>;
        })}
    </Box>;
}
