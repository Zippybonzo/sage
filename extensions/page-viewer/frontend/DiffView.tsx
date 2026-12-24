import * as React from "react";
import { useTranslation } from "react-i18next";
import { alpha } from "@mui/material/styles";
import { Alert, Box, LinearProgress } from "@mui/material";
import { service, track } from "@sage/frontend";
import useLoad from "./useLoad";
import { Revision } from "./wikiData";

const TAGS = ["table", "tbody", "tr", "td", "div", "ins", "del", "span"];

const AROUND = 120;
const LEAD = 80;
const MIN_GAP = 40;

function gap(): Element {
    const span = document.createElement("span");
    span.className = "diff-gap";
    return span;
}

const isChange = (node: Node) => node.nodeName === "INS" || node.nodeName === "DEL";

const unchangedLength = (line: Element) => [...line.childNodes].reduce((sum, child) => sum + (isChange(child) ? 0 : child.textContent!.length), 0);

function cut(line: Element, windows: number[][]) {
    const length = unchangedLength(line);
    let at = 0;
    for (const child of [...line.childNodes]) {
        if (isChange(child)) continue;
        const text = child.textContent!;
        const start = at;
        at += text.length;
        if (child.nodeType !== Node.TEXT_NODE) continue;
        const pieces: (string | Element)[] = [];
        let done = 0;
        let hidden = 0;
        for (const [from, to] of [...windows, [length, length]]) {
            const low = Math.max(from - start, done);
            const high = Math.min(to - start, text.length);
            if (high < low) continue;
            if (low > done) pieces.push(gap());
            pieces.push(text.slice(low, high));
            hidden += low - done;
            done = high;
        }
        if (done < text.length) {
            pieces.push(gap());
            hidden += text.length - done;
        }
        if (hidden) child.replaceWith(...pieces);
    }
}

function shorten(row: Element): Element | null | undefined {
    const short = row.cloneNode(true) as Element;
    const context = [...short.querySelectorAll("td.diff-context")];
    if (context.length) {
        if (context.every(cell => !cell.textContent!.trim())) return null;
        context.forEach(cell => {
            const line = cell.firstElementChild;
            if (line && unchangedLength(line) > LEAD + MIN_GAP) cut(line, [[0, LEAD]]);
        });
    } else {
        const lines = [...short.querySelectorAll("td.diff-deletedline > div, td.diff-addedline > div")];
        const changes: number[] = [];
        for (const line of lines) {
            let at = 0;
            for (const child of line.childNodes) {
                if (isChange(child)) changes.push(at);
                else at += child.textContent!.length;
            }
        }
        if (!changes.length) return undefined;

        const windows: number[][] = [];
        for (const change of changes.sort((a, b) => a - b)) {
            const last = windows[windows.length - 1];
            const from = change - AROUND < MIN_GAP ? 0 : change - AROUND;
            if (last && from - last[1] < MIN_GAP) last[1] = change + AROUND;
            else windows.push([from, change + AROUND]);
        }
        const [from, to] = windows[windows.length - 1];
        for (const line of lines) {
            const length = unchangedLength(line);
            cut(line, length - to < MIN_GAP ? [...windows.slice(0, -1), [from, length]] : windows);
        }
    }
    return short.querySelector(".diff-gap") ? short : undefined;
}

function rebuild(node: Node, key: number, expand: () => void, label: string): React.ReactNode {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent;
    if (!(node instanceof Element)) return null;
    if (node.classList.contains("diff-gap")) return <button key={key} type="button" className="diff-gap" aria-label={label} onClick={expand}>…</button>;
    const children = [...node.childNodes].map((child, index) => rebuild(child, index, expand, label));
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

function Row(props: { row: Element }): JSX.Element | null {
    const { t } = useTranslation();
    const [open, setOpen] = React.useState(false);
    const short = React.useMemo(() => shorten(props.row), [props.row]);
    if (!open && short === null) return null;
    return <>{rebuild(!open && short ? short : props.row, 0, () => setOpen(true), t("page-viewer:diff.expand"))}</>;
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

    const rows = React.useMemo(() => {
        if (!data || isNew) return [];
        return [...new DOMParser().parseFromString(`<table><tbody>${data}</tbody></table>`, "text/html").querySelectorAll("tbody > tr")];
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
        "& .diff-gap": { font: "inherit", color: "text.secondary", bgcolor: "action.hover", border: 0, borderRadius: 0.5, mx: 0.5, px: 0.75, cursor: "pointer" },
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
            <tbody>{rows.map((row, index) => <Row key={`${wikiID}:${revision.revid}:${index}`} row={row} />)}</tbody>
        </table>
    </Box>;
}
