import {
    copyFileSync,
    mkdirSync,
    readFileSync,
    readdirSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const appDir = path.join(webDir, "apps/auth");
const repoDir = path.resolve(webDir, "..");
const customDir = path.join(repoDir, "mobile/apps/auth/assets/custom-icons");
const simpleDir = path.dirname(
    createRequire(import.meta.url).resolve("simple-icons"),
);
const outDir = path.join(appDir, "public/images/icons");

const charMap = {
    á: "a",
    à: "a",
    â: "a",
    ä: "a",
    ã: "a",
    é: "e",
    è: "e",
    ê: "e",
    ë: "e",
    í: "i",
    ì: "i",
    î: "i",
    ï: "i",
    ó: "o",
    ò: "o",
    ô: "o",
    ö: "o",
    ú: "u",
    ù: "u",
    û: "u",
    ü: "u",
    ç: "c",
    ñ: "n",
    ř: "r",
    š: "s",
    ż: "z",
    ".": "dot",
    "-": "",
    "&": "and",
    "+": "plus",
    ":": "",
    "'": "",
    "/": "",
    "!": "",
    _: "",
    "°": "",
};

const titleKey = (title) => title.replaceAll(" ", "").toLowerCase();

const normalizeSimpleIconName = (name) =>
    Array.from(name)
        .map((c) => charMap[c] ?? c)
        .join("")
        .trim();

const copyIcons = (fromDir, kind) => {
    const to = path.join(outDir, kind);
    mkdirSync(to, { recursive: true });
    const names = new Set();
    for (const file of readdirSync(fromDir)) {
        if (!file.endsWith(".svg")) continue;
        copyFileSync(path.join(fromDir, file), path.join(to, file));
        names.add(file.slice(0, -4));
    }
    return names;
};

rmSync(outDir, { recursive: true, force: true });

const simpleNames = copyIcons(path.join(simpleDir, "icons"), "simple");
const customNames = copyIcons(path.join(customDir, "icons"), "custom");

const index = {};

const simpleIcons = JSON.parse(
    readFileSync(path.join(simpleDir, "_data/simple-icons.json"), "utf8"),
);
for (const icon of simpleIcons) {
    const key = titleKey(icon.title);
    const name = icon.slug ?? normalizeSimpleIconName(key);
    if (simpleNames.has(name))
        index[key] = { path: `simple/${name}`, hex: icon.hex };
}

const customIcons = JSON.parse(
    readFileSync(path.join(customDir, "_data/custom-icons.json"), "utf8"),
).icons;
const customIndex = {};
for (const icon of customIcons) {
    const key = titleKey(icon.title);
    const name = icon.slug ?? key;
    const entry = customNames.has(name)
        ? { path: `custom/${name}`, hex: icon.hex }
        : undefined;
    if (entry) customIndex[key] = entry;
    for (const altName of icon.altNames ?? []) {
        if (entry) customIndex[titleKey(altName)] = entry;
    }
}
Object.assign(index, customIndex);

writeFileSync(path.join(outDir, "index.json"), JSON.stringify(index));

console.log(
    `Copied ${customNames.size} custom and ${simpleNames.size} simple icons`,
);
