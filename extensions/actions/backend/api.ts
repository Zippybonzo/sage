import type { AxiosInstance } from "axios";
import { HttpError } from "@sage/backend";
import type { TokenCache, TokenType } from "../../wiki/backend/tokens";
import type { WikiAPI } from "./operations";

export type Step = "checking" | "saving";

interface Access {
    client: Pick<AxiosInstance, "get" | "post">;
    url: string;
    userID: string;
    wikiID: string;
    tokens: TokenCache;
    onStep?: (step: Step) => void;
}

const DAY = 24 * 60 * 60 * 1000;
const general = new Map<string, { time: number, answer: Promise<any> }>();

function remembered(key: string, load: () => Promise<any>): Promise<any> {
    const found = general.get(key);
    if (found && Date.now() - found.time < DAY) return found.answer;
    const answer = load();
    general.set(key, { time: Date.now(), answer });
    answer.catch(() => general.delete(key));
    return answer;
}

export function wikiAPI({ client, url, userID, wikiID, tokens, onStep }: Access): WikiAPI & { warm(type: TokenType): void } {
    const request = async (params: Record<string, string>, method: "get" | "post") => {
        const body = new URLSearchParams({ ...params, format: "json", formatversion: "2" }).toString();
        const { data } = method === "get"
            ? await client.get(`${url}/w/api.php?${body}`)
            : await client.post(`${url}/w/api.php`, body, { headers: { "content-type": "application/x-www-form-urlencoded" } }).catch(e => {
                if (e.response) throw e;
                throw new HttpError(504, "actions:errors.mayBeSaved");
            });
        return data;
    };
    const failIfError = (data: any) => {
        if (data.error) throw new HttpError(502, "actions:errors.refused", { reason: data.error.info ?? data.error.code });
        return data;
    };
    const tokenOf = (type: TokenType, fresh = false) => tokens.get(userID, wikiID, type, async () => {
        const data = failIfError(await request({ action: "query", meta: "tokens", type, assert: "user" }, "get"));
        return data.query.tokens[`${type}token`];
    }, fresh);

    return {
        warm: type => { tokenOf(type).catch((): void => undefined); },
        get: async params => {
            onStep?.("checking");
            if (params.meta === "siteinfo") return remembered(`${wikiID}:${params.siprop}`, async () => failIfError(await request(params, "get")));
            const data = await request(params, "get");
            return data.error?.code === "missingtitle" ? data : failIfError(data);
        },
        post: async (params, type = "csrf") => {
            const send = async (fresh: boolean) => {
                const token = await tokenOf(type, fresh);
                onStep?.("saving");
                return request({ ...params, assert: "user", token }, "post");
            };
            let data = await send(false);
            if (data.error?.code === "badtoken") data = await send(true);
            failIfError(data);
            if (data.edit && data.edit.result !== "Success")
                throw new HttpError(502, "actions:errors.notSaved", { reason: data.edit.info ?? data.edit.code ?? data.edit.result });
            if (data.edit?.nochange !== undefined && data.edit.nochange !== false)
                throw new HttpError(409, "actions:errors.nothingChangedSomeoneMay");
            return data;
        },
    };
}
