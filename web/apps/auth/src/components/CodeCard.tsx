import { generateOTPs, type Code } from "@/services/code";
import { issuerIconProvider } from "@/services/issuer-icons";
import { prettyFormatCode } from "@/utils/format";
import { AlertCircleIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
    Box,
    ButtonBase,
    Snackbar,
    Stack,
    Typography,
    type SxProps,
    type Theme,
} from "@mui/material";
import { FocusVisibleButton } from "ente-base/components/mui/FocusVisibleButton";
import log from "ente-base/log";
import { t } from "i18next";
import React, { useCallback, useEffect, useState } from "react";
import {
    islandControlDark,
    islandControlLight,
    islandSurfaceLight,
} from "./AuthLayout";
import { IssuerAvatar } from "./IssuerAvatar";

const pinnedCardShadow =
    "0 7px 2px #00000008, 0 4px 2px #00000017, 0 1px 1px #00000029, 0 0 1px #0000002e";
const progressColor = "#722ed1";
const progressWarningColor = "#ffa500";

interface CodeCardProps {
    code: Code;
    timeOffset: number;
}

export const CodeCard: React.FC<CodeCardProps> = ({ code, timeOffset }) => {
    const [otp, setOTP] = useState("");
    const [nextOTP, setNextOTP] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [copyStatus, setCopyStatus] = useState<"copied" | "failed">();

    const regen = useCallback(() => {
        try {
            const [m, n] = generateOTPs(code, timeOffset);
            setOTP(m);
            setNextOTP(n);
        } catch (e) {
            setErrorMessage(e instanceof Error ? e.message : String(e));
        }
    }, [code, timeOffset]);

    useEffect(() => {
        regen();

        const periodMs = code.period * 1000;
        const timeToNextCode =
            periodMs - ((Date.now() + timeOffset) % periodMs);

        let interval: ReturnType<typeof setInterval> | undefined;
        const timeout = setTimeout(() => {
            regen();
            interval = setInterval(regen, periodMs);
        }, timeToNextCode);

        return () => {
            clearTimeout(timeout);
            if (interval) clearInterval(interval);
        };
    }, [code, timeOffset, regen]);

    useEffect(() => {
        if (!copyStatus) return;
        const timeout = setTimeout(
            () => setCopyStatus(undefined),
            copyStatus === "failed" ? 3000 : 1500,
        );
        return () => clearTimeout(timeout);
    }, [copyStatus]);

    const copyCode = async () => {
        try {
            await navigator.clipboard.writeText(otp);
            setCopyStatus("copied");
        } catch (e) {
            log.error("Failed to copy code", e);
            setCopyStatus("failed");
        }
    };

    if (errorMessage) {
        return <UnparseableCodeCard {...{ code, errorMessage }} />;
    }

    const isPinned = !!code.codeDisplay?.pinned;
    const provider = issuerIconProvider(code);

    return (
        <ButtonBase
            onClick={() => void copyCode()}
            sx={cardSurfaceSx(isPinned, true)}
            aria-label={[code.issuer, code.account, prettyFormatCode(otp)]
                .filter((s) => !!s)
                .join(", ")}
        >
            {isPinned && <PinnedBadge />}
            <Box
                sx={{
                    position: "relative",
                    zIndex: 1,
                    height: "3px",
                    width: "100%",
                }}
            >
                <CodeValidityBar {...{ code, timeOffset }} />
            </Box>
            <Stack sx={{ width: "100%", pt: 2.25, pb: 2.25, px: 2.5 }}>
                <Stack direction="row" sx={{ gap: 1.5, alignItems: "center" }}>
                    <Stack sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                            noWrap
                            sx={{
                                fontSize: 16,
                                fontWeight: 600,
                                lineHeight: "22px",
                                letterSpacing: "-0.011em",
                            }}
                        >
                            {code.issuer.trim()}
                        </Typography>
                        <Typography
                            noWrap
                            sx={{
                                fontSize: 13,
                                fontWeight: 500,
                                lineHeight: "18px",
                                color: "text.muted",
                                minHeight: "18px",
                            }}
                        >
                            {code.account?.trim() ?? ""}
                        </Typography>
                    </Stack>
                    <IssuerAvatar
                        key={provider}
                        issuer={code.issuer}
                        provider={provider}
                    />
                </Stack>
                <Stack
                    direction="row"
                    sx={{
                        mt: 2,
                        gap: 1,
                        flexWrap: "wrap",
                        alignItems: "flex-end",
                        justifyContent: "space-between",
                    }}
                >
                    <Typography
                        sx={{
                            whiteSpace: "nowrap",
                            fontFamily: '"Outfit Variable", Outfit, sans-serif',
                            fontSize: 32,
                            fontWeight: 700,
                            lineHeight: "38px",
                            fontVariantNumeric: "tabular-nums",
                            letterSpacing: "0.02em",
                        }}
                    >
                        {prettyFormatCode(otp)}
                    </Typography>
                    {copyStatus ? (
                        <Stack
                            role="status"
                            direction="row"
                            sx={{
                                gap: 0.5,
                                alignItems: "center",
                                color:
                                    copyStatus === "failed"
                                        ? "critical.main"
                                        : progressColor,
                                fontSize: 14,
                                fontWeight: 600,
                                pb: "4px",
                            }}
                        >
                            <HugeiconsIcon
                                icon={
                                    copyStatus === "failed"
                                        ? AlertCircleIcon
                                        : Tick02Icon
                                }
                                size={18}
                                strokeWidth={2.5}
                            />
                            {copyStatus === "failed"
                                ? t("auth_copy_code_failed")
                                : t("copied")}
                        </Stack>
                    ) : (
                        <Stack sx={{ ml: "auto", alignItems: "flex-end" }}>
                            <Typography
                                sx={{
                                    fontSize: 12,
                                    fontWeight: 500,
                                    lineHeight: "16px",
                                    color: "text.faint",
                                }}
                            >
                                {t("auth_next")}
                            </Typography>
                            <Typography
                                noWrap
                                sx={{
                                    fontSize: 14,
                                    fontWeight: 500,
                                    color: "text.faint",
                                    lineHeight: "18px",
                                    fontVariantNumeric: "tabular-nums",
                                }}
                            >
                                {prettyFormatCode(nextOTP)}
                            </Typography>
                        </Stack>
                    )}
                </Stack>
            </Stack>
        </ButtonBase>
    );
};

const cardSurfaceSx =
    (isPinned: boolean, isClickable: boolean): SxProps<Theme> =>
    (theme) => ({
        position: "relative",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "stretch",
        justifyContent: "flex-start",
        textAlign: "left",
        font: "inherit",
        color: "text.base",
        borderRadius: "20px",
        overflow: "hidden",
        backgroundColor: islandSurfaceLight,
        boxShadow: isPinned ? pinnedCardShadow : "none",
        transition:
            "background-color 150ms ease-in-out, box-shadow 150ms ease-in-out",
        "&.Mui-focusVisible": {
            outline: `2px solid ${progressColor}`,
            outlineOffset: "2px",
        },
        ...(isClickable && { "&:hover": { backgroundColor: "#fafafa" } }),
        [theme.breakpoints.up("sm")]: {
            backgroundColor: islandControlLight,
            ...(isClickable && { "&:hover": { backgroundColor: "#ececec" } }),
        },
        ...theme.applyStyles("dark", {
            backgroundColor: "#212121",
            ...(isClickable && { "&:hover": { backgroundColor: "#282828" } }),
            [theme.breakpoints.up("sm")]: {
                backgroundColor: islandControlDark,
                ...(isClickable && {
                    "&:hover": { backgroundColor: "#1b1b1b" },
                }),
            },
        }),
    });

const PinnedBadge: React.FC = () => (
    <>
        <Box
            sx={{
                position: "absolute",
                top: 0,
                right: 0,
                width: 39,
                height: 39,
                clipPath: "polygon(0 0, 100% 0, 100% 100%)",
                backgroundColor: progressColor,
            }}
        />
        <Box
            component="img"
            src="/images/pin-card.svg"
            alt=""
            draggable={false}
            sx={{
                position: "absolute",
                top: 6,
                right: 6,
                zIndex: 2,
                width: 12,
                height: 12,
                filter: "brightness(0) invert(1)",
                pointerEvents: "none",
            }}
        />
    </>
);

interface CodeValidityBarProps {
    code: Code;
    timeOffset: number;
}

const CodeValidityBar: React.FC<CodeValidityBarProps> = ({
    code,
    timeOffset,
}) => {
    const isCounterBased = code.type == "hotp";
    const [progress, setProgress] = useState(isCounterBased ? 1 : 0);

    useEffect(() => {
        if (isCounterBased) return;
        const periodMs = code.period * 1000;
        const advance = () => {
            const elapsed = (Date.now() + timeOffset) % periodMs;
            setProgress((periodMs - elapsed) / periodMs);
        };
        advance();
        const ticker = setInterval(advance, 16);
        return () => clearInterval(ticker);
    }, [code, timeOffset, isCounterBased]);

    return (
        <Box
            sx={{
                height: "100%",
                width: `${progress * 100}%`,
                backgroundColor:
                    progress > 0.4 ? progressColor : progressWarningColor,
            }}
        />
    );
};

interface UnparseableCodeCardProps {
    code: Code;
    errorMessage: string;
}

const UnparseableCodeCard: React.FC<UnparseableCodeCardProps> = ({
    code,
    errorMessage,
}) => {
    const [openCopied, setOpenCopied] = useState(false);

    const copyRawData = () =>
        void navigator.clipboard.writeText(code.uriString).then(() => {
            setOpenCopied(true);
            setTimeout(() => setOpenCopied(false), 2000);
        });

    return (
        <Box sx={cardSurfaceSx(false, false)}>
            <Stack sx={{ p: 2, gap: 1 }}>
                <Typography sx={{ fontSize: 15, fontWeight: 600 }}>
                    {code.issuer}
                </Typography>
                <Typography variant="small" sx={{ color: "critical.main" }}>
                    {errorMessage}
                </Typography>
                <FocusVisibleButton color="secondary" onClick={copyRawData}>
                    Copy raw data
                </FocusVisibleButton>
                <Snackbar open={openCopied} message={t("copied")} />
            </Stack>
        </Box>
    );
};
