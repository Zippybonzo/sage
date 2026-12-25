import * as React from "react";

interface Loaded<T> { data: T | null, error: string }

export default function useLoad<T>(key: string, load: () => Promise<T>, peek?: () => T | undefined): Loaded<T> {
    const now = (): Loaded<T> => ({ data: peek?.() ?? null, error: "" });
    const [state, setState] = React.useState<Loaded<T> & { key: string }>(() => ({ key, ...now() }));
    React.useEffect(() => {
        let stale = false;
        load()
            .then(data => { if (!stale) setState({ key, data, error: "" }); })
            .catch(e => { if (!stale) setState({ key, data: null, error: e.message }); });
        return () => { stale = true; };
    }, [key]);
    return state.key === key ? state : now();
}
