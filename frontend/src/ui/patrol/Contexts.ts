import * as React from "react";
import UIPatrolWindow from "./UIPatrolWindow";

/**
 * Teyora Patrol Window Context interface.
 */
export interface TeyoraPatrolContext {

    patrolWindow : UIPatrolWindow;
}

/**
 * Teyora Patrol Window Context.
 */
export const UIPatrolContext = React.createContext(({
    patrolWindow: null,
} as TeyoraPatrolContext));