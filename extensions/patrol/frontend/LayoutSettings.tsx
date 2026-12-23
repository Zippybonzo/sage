import * as React from "react";
import { useTranslation } from "react-i18next";
import { FormControl, FormControlLabel, FormLabel, Radio, RadioGroup, Stack } from "@mui/material";
import { SageUI, service } from "@sage/frontend";
import { useUsualLayout } from "./preferences";

export default function LayoutSettings(): JSX.Element {
    const { t } = useTranslation();
    const { current, canManage, setConfig, setUserSetting } = service("workspaces");
    const workspace = current.useValue();
    const usual = useUsualLayout();
    const attempt = (request: Promise<void>) => request.catch(e => SageUI.showSnackbar(e.message, { variant: "error" }));
    const everyone = (workspace.workspaceConfig.tabLayout as string) ?? "horizontal";

    const option = (value: string, label: string) => <FormControlLabel key={value} value={value} control={<Radio />} label={label} />;
    const layouts = ["horizontal", "vertical"].map(value => option(value, t(`patrol:layout.${value}`)));

    return <Stack spacing={3}>
        {canManage() && <FormControl>
            <FormLabel>{t("patrol:layout.everyone")}</FormLabel>
            <RadioGroup value={everyone} onChange={e => attempt(setConfig("tabLayout", e.target.value))}>{layouts}</RadioGroup>
        </FormControl>}
        <FormControl>
            <FormLabel>{t("patrol:layout.mine")}</FormLabel>
            <RadioGroup value={(workspace.userSettings?.tabLayout as string) ?? "workspace"}
                onChange={e => attempt(setUserSetting("tabLayout", e.target.value === "workspace" ? null : e.target.value))}>
                {option("workspace", t(usual ? "patrol:layout.usual" : "patrol:layout.follow", { layout: t(`patrol:layout.${usual ?? everyone}`) }))}
                {layouts}
            </RadioGroup>
        </FormControl>
    </Stack>;
}
