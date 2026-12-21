import type { Code } from "@/services/code";
import { loadIssuerIconResolver } from "ente-auth-wasm";
import log from "ente-base/log";

const iconRoot = "/issuer-icons";

const fetchCatalog = async (source: "simple" | "custom") => {
    const response = await fetch(`${iconRoot}/${source}/catalog.json`);
    if (!response.ok) throw new Error(`Could not load ${source} issuer icons`);
    return new Uint8Array(await response.arrayBuffer());
};

const loadResolver = async () => {
    const [simple, custom] = await Promise.all([
        fetchCatalog("simple"),
        fetchCatalog("custom"),
    ]);
    return loadIssuerIconResolver(simple, custom);
};

let resolver:
    Promise<Awaited<ReturnType<typeof loadResolver>> | undefined> | undefined;

export const resolveIssuerIcon = async (provider: string) => {
    resolver ??= loadResolver().catch((error: unknown) => {
        log.error("Could not load bundled issuer icons", error);
        return undefined;
    });
    return (await resolver)?.(provider);
};

export const issuerIconURL = (source: string, stem: string) =>
    `${iconRoot}/${source}/${encodeURIComponent(stem)}.svg`;

export const issuerIconProvider = ({ codeDisplay, issuer }: Code) => {
    const { iconID, iconSrc } = codeDisplay ?? {};
    if (!iconID || !iconSrc || iconSrc === "website") return issuer.trim();
    try {
        return decodeURIComponent(iconID).trim();
    } catch {
        return iconID.trim();
    }
};
