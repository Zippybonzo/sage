import { Alert } from "@mui/material";
import * as React from "react";
import { ErrorBoundary } from "react-error-boundary";
import i18n from "../i18n";

export default function Contained(props: { children: React.ReactNode }): JSX.Element {
    return <ErrorBoundary FallbackComponent={({ error }) =>
        <Alert severity="error">{i18n.t("ui:extensionCrashed", { error: error.message })}</Alert>
    }>
        {props.children}
    </ErrorBoundary>;
}
