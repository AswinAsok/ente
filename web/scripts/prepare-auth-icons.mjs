import fs from "node:fs/promises";
import path from "node:path";

const assets = path.join(import.meta.dirname, "../../mobile/apps/auth/assets");
const output = path.join(
    import.meta.dirname,
    "../apps/auth/public/issuer-icons",
);
const catalogs = [
    {
        source: "simple",
        directory: "simple-icons",
        metadata: "simple-icons.json",
    },
    {
        source: "custom",
        directory: "custom-icons",
        metadata: "custom-icons.json",
    },
];

for (const { directory, metadata } of catalogs) {
    const catalog = path.join(assets, directory, "_data", metadata);
    try {
        await fs.access(catalog);
    } catch {
        throw new Error(
            `Missing Auth icon catalog at ${catalog}. From the repository root, run: git submodule update --init mobile/apps/auth/assets/simple-icons`,
        );
    }
}

await fs.rm(output, { recursive: true, force: true });
for (const { source, directory, metadata } of catalogs) {
    const input = path.join(assets, directory);
    const target = path.join(output, source);
    await fs.cp(path.join(input, "icons"), target, { recursive: true });
    await fs.copyFile(
        path.join(input, "_data", metadata),
        path.join(target, "catalog.json"),
    );
}
await fs.copyFile(
    path.join(assets, "simple-icons", "LICENSE.md"),
    path.join(output, "simple", "LICENSE.md"),
);
