import * as React from "react";
import { useTranslation } from "react-i18next";
import { Alert } from "@mui/material";
import { currentUser, service } from "@sage/frontend";

export default function Preview(props: { wikiID: string, user: string, wikitext: string }): JSX.Element {
    const { t } = useTranslation();
    const { wikiID, user, wikitext } = props;
    const [html, setHTML] = React.useState<string | null>(null);
    const [failed, setFailed] = React.useState(false);
    React.useEffect(() => {
        let stale = false;
        const timer = setTimeout(() => {
            service("wikis").query(wikiID, {
                action: "parse", text: wikitext, title: `User talk:${user}`, contentmodel: "wikitext", pst: "1",
                prop: "text", disablelimitreport: "1", disableeditsection: "1",
            }).then(({ parse }) => {
                if (stale) return;
                const me = currentUser().username.replace(/^[^:]+:/, "").replace(/&/g, "&amp;").replace(/</g, "&lt;");
                setHTML(parse.text.replace(/~\d{4}-\*/g, () => me));
                setFailed(false);
            }).catch(() => { if (!stale) setFailed(true); });
        }, 400);
        return () => { stale = true; clearTimeout(timer); };
    }, [wikiID, user, wikitext]);

    if (failed) return <Alert severity="warning">{t("actions:previewFailed")}</Alert>;
    return <iframe title={t("actions:fields.preview")} sandbox="allow-popups" style={{ border: 0, width: "100%", height: 130, background: "white", borderRadius: 8 }}
        srcDoc={html === null ? "" : `<base href="${new URL(service("wikis").url(wikiID, "Main Page")).origin}" target="_blank">
            <style>body { font: 14px sans-serif; margin: 12px; } img { vertical-align: middle; } p { margin: 0; }</style>${html}`} />;
}
