import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, Button, Divider, Stack, Typography } from "@mui/material";
import Sage from "../../../App";
import { contributionsTo } from "../../../kernel/registry";
import Panel from "../../components/Panel";
import { Preference, PreferenceGroup, RenderPreference } from "./Preference";

export function preferenceGroups(): PreferenceGroup[] {
    const groups = new Map<string, PreferenceGroup>();
    for (const build of contributionsTo("preferences")) {
        const group = build();
        if (!group) continue;
        const existing = groups.get(group.groupId);
        if (existing) existing.preferences.push(...group.preferences);
        else groups.set(group.groupId, { ...group, preferences: [...group.preferences] });
    }
    return [...groups.values()];
}

export function SaveStatus(): JSX.Element {
    const { t } = useTranslation();
    const manager = Sage.SG.PreferencesManager;
    const status = manager.status.useValue();
    return <Box role="status" sx={{ minHeight: "1.5rem" }}>
        {status === "failed" ? <Typography variant="body2" color="error">{t("preferences:status.failed")}
            <Button size="small" onClick={() => manager.saveSoon()}>{t("preferences:status.retry")}</Button></Typography>
            : <Typography variant="body2" color="text.secondary">{t(`preferences:status.${status}`)}</Typography>}
    </Box>;
}

export default function PreferenceList(props: { groups: PreferenceGroup[], only?: string[] }): JSX.Element {
    const blocks: { key: string, groupId: string, pref: Preference }[][] = [];
    for (const { groupId, preferences } of props.groups) for (const pref of preferences) {
        const key = `${groupId}/${pref.id}`;
        if (props.only && !props.only.includes(key)) continue;
        const last = blocks[blocks.length - 1];
        if (pref.bare || !last || last[0].pref.bare) blocks.push([{ key, groupId, pref }]);
        else last.push({ key, groupId, pref });
    }
    return <Stack spacing={2}>
        {blocks.map(block => {
            const rows = block.map(({ key, groupId, pref }) => <RenderPreference key={key} pref={pref} prefGroupId={groupId} />);
            return block[0].pref.bare ? rows : <Panel key={block[0].key}><Stack divider={<Divider />}>{rows}</Stack></Panel>;
        })}
    </Stack>;
}
