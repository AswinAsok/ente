import type { Code } from "@/services/code";
import { Box } from "@mui/material";
import log from "ente-base/log";
import React, { useEffect, useState } from "react";
import { z } from "zod";

const IconIndex = z.record(
    z.string(),
    z.object({ path: z.string(), hex: z.string().optional() }),
);

type IconIndex = z.infer<typeof IconIndex>;

let iconIndexPromise: Promise<IconIndex> | undefined;

const loadIconIndex = () =>
    (iconIndexPromise ??= fetch("/images/icons/index.json")
        .then((res) => res.json())
        .then((json) => IconIndex.parse(json))
        .catch((e: unknown) => {
            log.warn("Failed to load icon index", e);
            return {};
        }));

const titleKey = (title: string) => title.replaceAll(" ", "").toLowerCase();

const findIcon = (index: IconIndex, name: string) => {
    const title = titleKey(name);
    const candidates = [
        title,
        ...["(", "."]
            .filter((c) => title.includes(c))
            .map((c) => title.split(c)[0]!),
    ];
    for (const candidate of candidates) {
        const icon = index[candidate];
        if (icon) return icon;
    }
    return undefined;
};

const iconName = (code: Code) => {
    const name = code.codeDisplay?.iconID
        ? code.codeDisplay.iconID
        : code.issuer;
    try {
        return decodeURIComponent(name).trim();
    } catch {
        return name.trim();
    }
};

const channelLuminance = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
};

const adaptiveColors = (hex: string, fallback: string) => {
    const [r, g, b] = [0, 2, 4].map((i) =>
        parseInt(hex.slice(i, i + 2), 16),
    ) as [number, number, number];
    const color = `#${hex}`;
    const isNeutralGrey =
        Math.abs(r - g) <= 3 && Math.abs(g - b) <= 3 && Math.abs(b - r) <= 3;
    if (!isNeutralGrey) return { light: color, dark: color };
    const luminance =
        0.2126 * channelLuminance(r) +
        0.7152 * channelLuminance(g) +
        0.0722 * channelLuminance(b);
    return {
        light: luminance > 0.7 ? fallback : color,
        dark: luminance < 0.05 ? fallback : color,
    };
};

interface IssuerIconProps {
    code: Code;
    size?: number;
}

export const IssuerIcon: React.FC<IssuerIconProps> = ({ code, size = 24 }) => {
    const [index, setIndex] = useState<IconIndex | undefined>();
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let cancelled = false;
        void loadIconIndex().then((index) => {
            if (!cancelled) setIndex(index);
        });
        return () => {
            cancelled = true;
        };
    }, []);

    const icon = index ? findIcon(index, iconName(code)) : undefined;
    if (!icon || failed) return null;

    const src = `/images/icons/${icon.path}.svg`;

    if (!icon.hex) {
        return (
            <Box
                component="img"
                src={src}
                alt=""
                onError={() => setFailed(true)}
                sx={{ width: size, height: size, objectFit: "contain" }}
            />
        );
    }

    const hex = icon.hex;

    return (
        <Box
            aria-hidden
            sx={(theme) => {
                const colors = adaptiveColors(
                    hex,
                    theme.vars.palette.text.base,
                );
                return {
                    width: size,
                    height: size,
                    flexShrink: 0,
                    mask: `url("${src}") center / contain no-repeat`,
                    backgroundColor: colors.light,
                    ...theme.applyStyles("dark", {
                        backgroundColor: colors.dark,
                    }),
                };
            }}
        />
    );
};
