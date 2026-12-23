import * as React from "react";

export default function useLoad<T>(key: string, load: () => Promise<T>): { data: T | null, error: string } {
    const [state, setState] = React.useState<{ key: string, data: T | null, error: string }>({ key, data: null, error: "" });
    React.useEffect(() => {
        let stale = false;
        load()
            .then(data => { if (!stale) setState({ key, data, error: "" }); })
            .catch(e => { if (!stale) setState({ key, data: null, error: e.message }); });
        return () => { stale = true; };
    }, [key]);
    return state.key === key ? state : { data: null, error: "" };
}
