import * as React from "react";
import { useTranslation } from "react-i18next";
import { alpha } from "@mui/material/styles";
import { Alert, Box, LinearProgress } from "@mui/material";
import { service, track } from "@sage/frontend";
import useLoad from "./useLoad";
import { Revision } from "./wikiData";

const TAGS = ["table", "tbody", "tr", "td", "div", "ins", "del", "span"];

function rebuild(node: Node, key: number): React.ReactNode {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent;
    if (!(node instanceof Element)) return null;
    const children = [...node.childNodes].map(rebuild);
    const tag = node.tagName.toLowerCase();
    if (!TAGS.includes(tag)) return <React.Fragment key={key}>{children}</React.Fragment>;
    const content = ["table", "tbody", "tr"].includes(tag) ? children.filter(c => typeof c !== "string") : children;
    return React.createElement(tag, {
        key,
        className: node.getAttribute("class") ?? undefined,
        colSpan: Number(node.getAttribute("colspan")) || undefined,
        "data-marker": node.getAttribute("data-marker") ?? undefined,
    }, ...content);
}

export default function DiffView(props: { wikiID: string, revision: Revision }): JSX.Element {
    const { t } = useTranslation();
    const { wikiID, revision } = props;
    const isNew = revision.parentid === 0;

    const { data, error } = useLoad(`${wikiID}:${revision.revid}`, async () => {
        const query = (id: string, params: Record<string, string>) => track(t("page-viewer:jobs.diff", { of: revision.revid }), () => service("wikis").query(id, params));
        if (isNew) {
            const found = await query(wikiID, { action: "query", prop: "revisions", rvprop: "content", rvslots: "main", revids: String(revision.revid) });
            return found.query.pages[0].revisions[0].slots.main.content as string ?? "";
        }
        const found = await query(wikiID, { action: "compare", fromrev: String(revision.revid), torelative: "prev", prop: "diff" });
        return found.compare.body as string;
    });

    const table = React.useMemo(() => {
        if (!data || isNew) return null;
        return rebuild(new DOMParser().parseFromString(`<table><tbody>${data}</tbody></table>`, "text/html").querySelector("tbody"), 0);
    }, [data]);

    if (error) return <Alert severity="error">{t("page-viewer:diff.error", { error })}</Alert>;
    if (data === null) return <LinearProgress />;
    if (isNew) {
        return <Box>
            <Alert severity="info">{t("page-viewer:diff.newPage")}</Alert>
            <Box component="pre" sx={{ m: 0, p: 2, whiteSpace: "pre-wrap", overflowWrap: "anywhere", bgcolor: theme => alpha(theme.palette.success.main, 0.12) }}>{data}</Box>
        </Box>;
    }
    if (!data) return <Alert severity="info">{t("page-viewer:diff.same")}</Alert>;

    return <Box sx={{
        p: 1,
        "& table": { width: "100%", tableLayout: "fixed", borderCollapse: "separate", borderSpacing: "0 2px", fontFamily: "monospace", fontSize: "0.85rem" },
        "& td": { verticalAlign: "top", px: 0.75, py: 0.25, whiteSpace: "pre-wrap", overflowWrap: "anywhere" },
        "& .diff-marker": { px: 0, textAlign: "right", fontWeight: "bold", "&::after": { content: "attr(data-marker)" } },
        "& .diff-lineno": { fontWeight: "bold", pt: 1.5, fontFamily: "body1.fontFamily" },
        "& .diff-context": { color: "text.secondary" },
        "& .diff-deletedline": { bgcolor: theme => alpha(theme.palette.error.main, 0.12), borderLeft: 3, borderColor: "error.main" },
        "& .diff-addedline": { bgcolor: theme => alpha(theme.palette.success.main, 0.12), borderLeft: 3, borderColor: "success.main" },
        "& ins, & del": { textDecoration: "none", fontWeight: "bold", borderRadius: 0.5 },
        "& del": { bgcolor: theme => alpha(theme.palette.error.main, 0.35) },
        "& ins": { bgcolor: theme => alpha(theme.palette.success.main, 0.35) },
        // One column on phones: what was removed, then what was added. Unchanged lines are shown once.
        "@media (max-width: 600px)": {
            "& table, & tbody": { display: "block" },
            "& colgroup": { display: "none" },
            "& tr": { display: "grid", gridTemplateColumns: "1rem 1fr", mb: "2px" },
            "& td": { minWidth: 0 },
            "& td[colspan]": { gridColumn: "2" },
            "& td.diff-empty, & .diff-lineno ~ .diff-lineno, & .diff-context ~ .diff-marker, & .diff-context ~ .diff-context": { display: "none" },
        },
    }}>
        <table>
            <colgroup><col style={{ width: "1.25rem" }} /><col /><col style={{ width: "1.25rem" }} /><col /></colgroup>
            {table}
        </table>
    </Box>;
}
