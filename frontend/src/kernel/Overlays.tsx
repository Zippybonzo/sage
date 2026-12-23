import * as React from "react";
import { findService, keyedContributionsTo } from "./registry";
import Contained from "./Slot";

export default function Overlays(): JSX.Element {
    findService("workspaces")?.current.useValue();
    return <>{keyedContributionsTo("overlay").map(({ key, value: Overlay }) => <Contained key={key}><Overlay /></Contained>)}</>;
}
