import axios from "axios";
import * as http from "http";
import { AddressInfo } from "net";
import * as util from "util";
import jwt from "jsonwebtoken";
import WMFOAuthDriver from "../src/api/WMFOAuthDriver";
import { UserEntry } from "../src/db/schema";
import JWTVerify, { openToken, sealToken } from "../src/helpers/JWTVerify";

const token = { token: "wikimedia-token", secret: "wikimedia-secret" };

describe("the Wikimedia token", () => {
    it("cannot be read from the login cookie", async () => {
        const cookie = await JWTVerify.newJWT({ userID: "abc", username: "WMF:Someone" } as UserEntry, token);
        const inside = jwt.decode(cookie) as { WMFOAuthToken: string };
        const readable = JSON.stringify(inside) + Buffer.from(inside.WMFOAuthToken, "base64url").toString("latin1");
        expect(readable).not.toContain(token.token);
        expect(readable).not.toContain(token.secret);
        expect(openToken(inside.WMFOAuthToken, "abc")).toEqual(token);
    });

    it("is refused when changed, moved to someone else, or not encrypted", () => {
        const sealed = sealToken(token, "abc");
        const changed = Buffer.from(sealed, "base64url");
        changed[changed.length - 1] ^= 1;
        expect(() => openToken(changed.toString("base64url"), "abc")).toThrow();
        expect(() => openToken(sealed, "def")).toThrow();
        expect(() => openToken(token, "abc")).toThrow();
        expect(sealToken(token, "abc")).not.toBe(sealed);
    });

    it("is not in errors, which end up in the log", async () => {
        let sent = "";
        const server = http.createServer((req, res) => { sent = req.headers.authorization; res.statusCode = 429; res.end("{}"); }).listen(0, "127.0.0.1");
        await new Promise(resolve => server.once("listening", resolve));
        try {
            const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
            const error = await new WMFOAuthDriver().getAuthedAxios(token).get(url).catch(e => e);
            expect(sent).toContain(token.token); // So the check below means something
            expect(error.response.status).toBe(429);
            const logged = util.inspect(error, { depth: 10, showHidden: true });
            expect(logged).not.toContain(token.token);
            expect(logged).not.toContain("oauth_signature");
            expect(axios.isAxiosError(error)).toBe(false);
        } finally {
            server.close();
        }
    });
});
