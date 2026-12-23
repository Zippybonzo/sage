import * as React from "react";
import { api, SageUI } from "@sage/frontend";

export const admin = api("admin");

export default function useAdmin<T>(path: string, query?: Record<string, string>) {
    const [data, setData] = React.useState<T | null>(null);
    const [error, setError] = React.useState("");
    const [loading, setLoading] = React.useState(true);
    const key = JSON.stringify(query ?? {});
    const latest = React.useRef(0);

    const load = React.useCallback(async () => {
        const mine = ++latest.current;
        setLoading(true);
        const result = await admin.get<T>(path, JSON.parse(key)).then(found => ({ found, error: "" }), (e: Error) => ({ found: null as T | null, error: e.message }));
        if (mine !== latest.current) return;
        if (!result.error) setData(result.found);
        setError(result.error);
        setLoading(false);
    }, [path, key]);

    React.useEffect(() => {
        const timeout = setTimeout(load, data ? 200 : 0);
        return () => clearTimeout(timeout);
    }, [load]);
    React.useEffect(() => () => { latest.current = -1; }, []);

    const change = async (request: Promise<unknown>): Promise<boolean> => {
        setLoading(true); // Until the reload shows the result
        const worked = await request.then(() => true, (e: Error) => {
            SageUI.showSnackbar(e.message, { variant: "error" });
            return false;
        });
        await load();
        return worked;
    };

    return { data, error, loading, change };
}
