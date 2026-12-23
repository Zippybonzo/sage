import * as React from "react";
import { api, ExtensionContext, i18n, navigate, SageUI } from "@sage/frontend";
import { Brush, MergeType, School } from "@mui/icons-material";

export function activate(ctx: ExtensionContext): void {
    const add = (id: string, icon: React.ReactNode, settings: string[][], order: number, run?: () => Promise<void> | void) => ctx.contribute("guide", {
        id, icon,
        title: () => i18n.t(`guides:${id}.title`),
        description: () => i18n.t(`guides:${id}.description`),
        steps: () => settings.map((shown, i) => ({
            title: i18n.t(`guides:${id}.steps.${i + 1}.title`), text: i18n.t(`guides:${id}.steps.${i + 1}.text`), settings: shown,
        })),
        action: run && { label: () => i18n.t(`guides:${id}.action`), run },
    }, order);

    add("customise", <Brush />, [["appearance/theme", "appearance/themeVariant"], ["profile/profile"], ["patrol/tabLayout", "patrol/hotkeys"]], 10, () => SageUI.openPreferences("appearance"));
    add("learn", <School />, [["performance/feedThrottlingDelayMin", "performance/feedThrottlingDelayMax"], [], ["patrol/hotkeys"], []], 20, async () => {
        const { id } = await api("workspaces").put<{ id: string }>("practice", {});
        navigate("workspace", id);
    });
    add("migrate", <MergeType />, [["patrol/hotkeys"], [], []], 30);
}
