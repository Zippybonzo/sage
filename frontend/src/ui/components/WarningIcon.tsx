import * as React from "react";
import { SvgIconProps } from "@mui/material";
import { Announcement, Info, NewReleases, Report, SvgIconComponent, Warning } from "@mui/icons-material";

const ICONS: Record<string, SvgIconComponent> = { 1: Info, 2: Announcement, 3: Warning, 4: Report, "4im": NewReleases };
const COLOURS: Record<string, SvgIconProps["color"]> = { 1: "info", 2: "info", 3: "warning", 4: "error", "4im": "error" };

export default function WarningIcon({ level, ...props }: { level: number | string } & SvgIconProps): JSX.Element {
    const Icon = ICONS[level] ?? Info;
    return <Icon color={COLOURS[level]} {...props} />;
}
