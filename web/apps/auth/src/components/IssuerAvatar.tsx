import { issuerIconURL, resolveIssuerIcon } from "@/services/issuer-icons";
import { Box, getLuminance } from "@mui/material";
import type { IssuerIcon } from "ente-auth-wasm";
import log from "ente-base/log";
import React, { useEffect, useState } from "react";

const avatarColors = [
    "#f0364c",
    "#6aa82b",
    "#d94fb6",
    "#5048d8",
    "#8b3ff2",
    "#2f7ff2",
    "#16b0c4",
    "#2ea053",
    "#f07a2a",
    "#d9a21b",
];

export const IssuerAvatar: React.FC<{ issuer: string; provider: string }> = ({
    issuer,
    provider,
}) => {
    const [icon, setIcon] = useState<IssuerIcon>();
    const [loaded, setLoaded] = useState(false);
    useEffect(() => {
        if (!provider) return;
        let active = true;
        void resolveIssuerIcon(provider)
            .then((icon) => {
                if (active) setIcon(icon);
            })
            .catch((error: unknown) => {
                log.error("Could not resolve bundled issuer icon", error);
            });
        return () => {
            active = false;
        };
    }, [provider]);

    const title = issuer.trim() || provider;
    if (!title) return null;

    return (
        <Box
            aria-hidden
            sx={{
                position: "relative",
                flexShrink: 0,
                width: 28,
                height: 28,
                borderRadius: "50%",
                overflow: "hidden",
            }}
        >
            {!loaded && <Initials title={title} />}
            {icon && (
                <BundledIssuerIcon
                    icon={icon}
                    loaded={loaded}
                    onLoad={() => setLoaded(true)}
                    onError={() => {
                        setLoaded(false);
                        setIcon(undefined);
                    }}
                />
            )}
        </Box>
    );
};

const BundledIssuerIcon: React.FC<{
    icon: IssuerIcon;
    loaded: boolean;
    onLoad: () => void;
    onError: () => void;
}> = ({ icon, loaded, onLoad, onError }) => {
    const color =
        icon.rgb === undefined
            ? "#ffffff"
            : `#${icon.rgb.toString(16).padStart(6, "0")}`;
    const luminance = getLuminance(color);
    const size = icon.fill ? "100%" : "62%";

    return (
        <Box
            sx={(theme) => ({
                position: "absolute",
                inset: 0,
                visibility: loaded ? "visible" : "hidden",
                display: "grid",
                placeItems: "center",
                backgroundColor: icon.fill ? "#fff" : color,
                borderRadius: "50%",
                ...(luminance < 0.04 &&
                    theme.applyStyles("dark", {
                        "&::after": {
                            content: '""',
                            position: "absolute",
                            inset: 0,
                            borderRadius: "50%",
                            border: "1px solid #ffffff40",
                        },
                    })),
                "& img": { width: size, height: size, objectFit: "contain" },
            })}
        >
            <Box
                component="img"
                src={issuerIconURL(icon.source, icon.stem)}
                alt=""
                draggable={false}
                onLoad={onLoad}
                onError={onError}
                sx={{
                    filter:
                        icon.fill || icon.rgb === undefined
                            ? undefined
                            : luminance > 0.3
                              ? "brightness(0)"
                              : "brightness(0) invert(1)",
                }}
            />
        </Box>
    );
};

const Initials: React.FC<{ title: string }> = ({ title }) => {
    let hash = 0;
    for (let i = 0; i < title.length; i++)
        hash = (hash * 31 + title.charCodeAt(i)) | 0;
    const color = avatarColors[Math.abs(hash) % avatarColors.length];

    return (
        <Box
            aria-hidden
            sx={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: color,
                color: "#fff",
                fontSize: 14,
                fontWeight: 600,
                lineHeight: 1,
                textBox: "trim-both cap alphabetic",
            }}
        >
            {title.charAt(0).toUpperCase()}
        </Box>
    );
};
