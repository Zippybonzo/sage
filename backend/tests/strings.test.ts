import * as fs from "fs";
import * as path from "path";
import * as ts from "typescript";
import { WARNINGS } from "../../extensions/actions/enwiki/warnings";
import { BLOCK_REASONS } from "../../extensions/actions/enwiki/blocks";
import { CRITERIA } from "../../extensions/actions/enwiki/deletion";
import { PROTECTION_PRESETS, PROTECTION_REASONS, PROTECTION_REQUESTS } from "../../extensions/actions/enwiki/protection";
import { USERNAME_PROBLEMS, VANDALISM_REASONS } from "../../extensions/actions/enwiki/reports";
import { ACTIONS, EXPIRIES } from "../../extensions/actions/shared";
import { FEED_SORTS } from "../../extensions/feeds/sort";

const root = path.join(__dirname, "../../extensions");
const strings = (id: string) => JSON.parse(fs.readFileSync(path.join(root, id, "lang/en-GB.json"), "utf8"));
const at = (id: string, key: string): unknown => key.split(".").reduce((o, k) => o?.[k], strings(id));
const exists = (id: string, key: string) => [key, `${key}_one`, `${key}_other`].some(k => typeof at(id, k) === "string");

const files = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap(f =>
    f.isDirectory() ? files(path.join(dir, f.name)) : /\.tsx?$/.test(f.name) ? [path.join(dir, f.name)] : []);

describe("text in extensions", () => {
    it("names every extension and permission", () => {
        const manifests = fs.readdirSync(root).filter(id => fs.existsSync(path.join(root, id, "extension.json")))
            .map(id => JSON.parse(fs.readFileSync(path.join(root, id, "extension.json"), "utf8")));
        const keys = manifests.flatMap(m => ["name", "description", ...(m.permissions ?? []).map((p: { id: string }) => `permissions.${p.id}`)].map(k => [m.id, `extension.${k}`]));
        expect(keys.filter(([id, key]) => !exists(id, key))).toEqual([]);
    });

    const ids = fs.readdirSync(root).filter(id => fs.existsSync(path.join(root, id, "lang/en-GB.json")));

    it("exists for every fixed key", () => {
        const missing = files(root).flatMap(file => [...fs.readFileSync(file, "utf8").matchAll(/["`]([a-z-]+):([A-Za-z0-9_.]+)["`]/g)]
            .filter(([, id, key]) => ids.includes(id) && !key.endsWith(".") && !exists(id, key)).map(([, id, key]) => `${id}:${key}`));
        expect([...new Set(missing)]).toEqual([]);
    });

    it("exists for every English Wikipedia option", () => {
        const keys = [
            ...WARNINGS.map(w => `warnings.${w.id}`), ...BLOCK_REASONS.map(b => `blockReasons.${b.id}`), ...CRITERIA.map(c => `criteria.${c.id}`),
            ...PROTECTION_PRESETS.map(p => `presets.${p.id}`), ...Object.keys(PROTECTION_REQUESTS).map(k => `requestLevels.${k}`),
            ...Object.keys(PROTECTION_REASONS).map(k => `protectionReasons.${k}`), ...[...Object.keys(VANDALISM_REASONS), "other"].map(k => `vandalismReasons.${k}`),
            ...Object.keys(USERNAME_PROBLEMS).map(k => `problems.${k}`), ...Object.keys(ACTIONS).map(k => `jobs.${k}`),
            ...EXPIRIES.map(e => `expiry.${e}`), ...[...new Set(WARNINGS.map(w => w.group))].map(g => `picker.groups.${g}`),
            ...[...new Set(BLOCK_REASONS.map(b => b.group))].map(g => `blockGroups.${g}`), ...[...new Set(CRITERIA.map(c => c.group))].map(g => `criterionGroups.${g}`),
        ];
        expect(keys.filter(k => !exists("actions", k))).toEqual([]);
        const fields = CRITERIA.flatMap(c => (c.fields ?? []).map(f => [`criterionFields.${c.id}.${f.id}`, `criterionFields.${f.id}`]));
        expect(fields.filter(either => !either.some(k => exists("actions", k)))).toEqual([]);
        expect(FEED_SORTS.filter(s => !exists("feeds", `sort.${s}`))).toEqual([]);
    });
});

describe("text everywhere", () => {
    const repo = path.join(root, "..");
    const core = (ns: string) => JSON.parse(fs.readFileSync(path.join(repo, "static/lang/en-GB", `${ns}.json`), "utf8"));
    const source = [...files(root), ...files(path.join(repo, "frontend/src")), ...files(path.join(repo, "backend/src"))];

    it("exists for every fixed core key", () => {
        const missing = source.flatMap(file => [...fs.readFileSync(file, "utf8").matchAll(/["`](ui|errors|login|policy):([A-Za-z0-9_.]+)["`]/g)]
            .filter(([, ns, key]) => !key.endsWith(".") && ![key, `${key}_other`].some(k => k.split(".").reduce((o, part) => o?.[part], core(ns)) !== undefined))
            .map(([, ns, key]) => `${ns}:${key}`));
        expect([...new Set(missing)]).toEqual([]);
    });

    it("comes from a language file", () => {
        const shown = /^(label|title|placeholder|alt|helperText|aria-label|primary|secondary)$/;
        const found = source.flatMap(file => {
            const tree = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
            const texts: string[] = [];
            const visit = (n: ts.Node) => {
                const literal = ts.isStringLiteralLike(n) && n.text;
                if (ts.isJsxText(n) && /[A-Za-z]{2,}/.test(n.text)) texts.push(n.text.trim());
                else if (literal && ts.isJsxAttribute(n.parent) && shown.test(n.parent.name.getText()) && /[A-Za-z]{2,}/.test(literal)) texts.push(literal);
                else if (literal && ts.isNewExpression(n.parent) && n.parent.expression.getText() === "HttpError" && !/^[a-z-]+:[A-Za-z0-9.]+$/.test(literal)) texts.push(literal);
                ts.forEachChild(n, visit);
            };
            visit(tree);
            return texts.map(text => `${path.relative(repo, file)}: ${text}`);
        });
        expect(found.filter(f => !/: (UTC|sage)$/.test(f))).toEqual([]);
    });
});
