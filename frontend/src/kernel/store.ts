import * as React from "react";
import { Store } from "./types";

export function createStore<T>(initial: T): Store<T> {
    let value = initial;
    const listeners = new Set<() => void>();
    return {
        get: () => value,
        set(next: T) {
            value = next;
            listeners.forEach(listener => listener());
        },
        useValue() {
            const [, rerender] = React.useReducer((n: number) => n + 1, 0);
            const seen = value;
            React.useEffect(() => {
                listeners.add(rerender);
                if (value !== seen) rerender();
                return () => { listeners.delete(rerender); };
            }, []);
            return value;
        },
    };
}
