import * as React from "react";
import { useTranslation } from "react-i18next";
import { Box, Container, Link, Typography } from "@mui/material";
import { SageWordmarkAuto } from "../components/SageLogo";

export type Policy = "privacy" | "terms";
export const isPolicy = (page: string): page is Policy => page === "privacy" || page === "terms";

const ISSUES = "https://github.com/zippybonzo/sage/issues";
const WIKITECH = "https://wikitech.wikimedia.org/wiki/Wikitech:Cloud_Services_End_User_Terms_of_use";
const LINKS: Record<string, string> = {
    grants: "https://meta.wikimedia.org/wiki/Special:OAuthManageMyGrants",
    cloudTerms: WIKITECH,
    wikimediaPrivacy: "https://foundation.wikimedia.org/wiki/Policy:Privacy_policy",
    wikimediaTerms: "https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use",
    source: "https://github.com/zippybonzo/sage",
    issues: ISSUES,
};

interface Section { title: string, text: string[], links?: string[] }

export function PolicyLinks(): JSX.Element {
    const { t } = useTranslation();
    return <>
        <Link variant="body2" href="/#/privacy" target="_blank">{t("policy:privacy.title")}</Link>
        <Link variant="body2" href="/#/terms" target="_blank">{t("policy:terms.title")}</Link>
        <Link variant="body2" href={WIKITECH} target="_blank" rel="noopener noreferrer">{t("policy:links.cloudTerms")}</Link>
    </>;
}

export default function PolicyPage({ page }: { page: Policy }): JSX.Element {
    const { t } = useTranslation();
    const sections = Object.entries(t(`policy:${page}.sections`, { returnObjects: true }) as unknown as Record<string, Section>);
    const other = page === "privacy" ? "terms" : "privacy";

    return <Box sx={{ minHeight: "100vh", bgcolor: "background.default", color: "text.primary" }}>
        <Container maxWidth="md" component="main" sx={{ py: { xs: 3, md: 6 } }}>
            <Box component="a" href="/" aria-label={t("policy:back")} sx={{ display: "inline-block", mb: 3, "& svg": { height: 48, width: "auto" } }}><SageWordmarkAuto /></Box>
            <Typography variant="h3" component="h1" sx={{ fontSize: { xs: "2rem", md: "3rem" } }}>{t(`policy:${page}.title`)}</Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>{t("policy:updated")}</Typography>
            <Typography>{t(`policy:${page}.intro`)}</Typography>
            {sections.map(([id, section]) => <Box component="section" key={id} sx={{ mt: 4 }}>
                <Typography variant="h5" component="h2" gutterBottom>{section.title}</Typography>
                <Box component="ul" sx={{ pl: 2.5, m: 0, "& li": { mb: 1 } }}>
                    {section.text.map(text => <Typography component="li" key={text}>{text}</Typography>)}
                    {section.links?.map(link => <Typography component="li" key={link}>
                        <Link href={LINKS[link]} target="_blank" rel="noopener noreferrer">{t(`policy:links.${link}`)}</Link>
                    </Typography>)}
                </Box>
            </Box>)}
            <Box component="footer" sx={{ mt: 6, display: "flex", gap: 3 }}>
                <Link href="/">{t("policy:back")}</Link>
                <Link href={`/#/${other}`} target="_blank">{t(`policy:${other}.title`)}</Link>
            </Box>
        </Container>
    </Box>;
}
