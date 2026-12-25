import * as React from "react";

const PAUSE = 500;

export default function useDraft<T>(saved: T, save: (value: T) => Promise<unknown>): [T, (next: T) => void] {
    const [draft, setDraft] = React.useState<{ value: T } | null>(null);
    const wanted = React.useRef<{ value: T } | null>(null);
    const saving = React.useRef(false);
    const mounted = React.useRef(true);
    const timer = React.useRef<ReturnType<typeof setTimeout>>();

    const flush = async (): Promise<void> => {
        clearTimeout(timer.current);
        if (saving.current) return;
        saving.current = true;
        while (wanted.current) {
            const next = wanted.current;
            await save(next.value);
            if (wanted.current === next) wanted.current = null;
        }
        saving.current = false;
        if (mounted.current) setDraft(null);
    };
    const last = React.useRef(flush);
    last.current = flush;

    React.useEffect(() => () => {
        mounted.current = false;
        last.current();
    }, []);

    return [draft ? draft.value : saved, value => {
        wanted.current = { value };
        setDraft({ value });
        clearTimeout(timer.current);
        timer.current = setTimeout(() => last.current(), PAUSE);
    }];
}
