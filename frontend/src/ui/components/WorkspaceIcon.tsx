// A workspace's icon: a Wikimedia project logo, or a symbol on a colour
import * as React from "react";
import { Avatar } from "@mui/material";
import {
    Bolt, Brush, BugReport, Flag, Forest, Gavel, Group, LocalFireDepartment, Pets, Public, RocketLaunch,
    School, Science, Shield, Star, SvgIconComponent, Visibility, Workspaces,
} from "@mui/icons-material";
import Shape, { shapeFor } from "./Shape";
import i18n from "../../i18n";
import type { WorkspaceIconSpec } from "../../kernel/types";

export const PROJECTS: Record<string, string> = {
    wikipedia: "Wikipedia-logo-v2.svg",
    commons: "Commons-logo.svg",
    wikidata: "Wikidata-logo.svg",
    wiktionary: "Wiktionary-logo.svg",
    wikibooks: "Wikibooks-logo.svg",
    wikinews: "Wikinews-logo.svg",
    wikiquote: "Wikiquote-logo.svg",
    wikisource: "Wikisource-logo.svg",
    wikiversity: "Wikiversity_logo_2017.svg",
    wikivoyage: "Wikivoyage-Logo-v3-icon.svg",
    wikispecies: "Wikispecies-logo.svg",
    mediawiki: "MediaWiki-2020-icon.svg",
    meta: "Wikimedia_Community_Logo.svg",
    incubator: "Incubator-logo.svg",
};

export const SYMBOLS: Record<string, SvgIconComponent> = {
    Shield, Bolt, Flag, Star, Visibility, Gavel, Group, Public, LocalFireDepartment, BugReport, RocketLaunch,
    Science, School, Brush, Forest, Pets,
};

export default function WorkspaceIcon(props: { icon?: WorkspaceIconSpec, size?: number }): JSX.Element {
    const { icon, size = 48 } = props;
    const project = icon?.type === "project" && PROJECTS[icon.name];
    if (project) {
        return <Avatar
            variant="rounded"
            alt={i18n.t(`ui:projects.${icon.name}`)}
            src={`https://commons.wikimedia.org/wiki/Special:FilePath/${project}?width=120`}
            sx={{ width: size, height: size, bgcolor: "#fff", p: `${size / 12}px` }}
            imgProps={{ style: { objectFit: "contain" } }}
        />;
    }
    const Symbol = (icon?.type === "symbol" && SYMBOLS[icon.name]) || Workspaces;
    if (size >= 40) {
        return <Shape shape={shapeFor(icon?.name ?? "Workspaces")} hover="cookie12" size={size} tone="primary"
            sx={icon?.colour ? { bgcolor: icon.colour, color: "#fff" } : { bgcolor: "primary.main", color: "primary.contrastText" }}>
            <Symbol sx={{ fontSize: size * 0.5 }} />
        </Shape>;
    }
    return <Avatar variant="rounded" sx={{ width: size, height: size, bgcolor: icon?.colour ?? "primary.main", color: icon?.colour ? "#fff" : "primary.contrastText" }}>
        <Symbol sx={{ fontSize: size * 0.6 }} />
    </Avatar>;
}
