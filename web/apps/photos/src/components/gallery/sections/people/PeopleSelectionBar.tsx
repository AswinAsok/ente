import { headerIconButtonSx } from "@/components/gallery/header-styles";
import { SelectAllToggleButton } from "@/components/SelectedFileOptions";
import {
    Cancel01Icon,
    CheckmarkCircle02Icon,
    UserBlock01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import CloseIcon from "@mui/icons-material/Close";
import { IconButton, Stack, Tooltip, Typography } from "@mui/material";
import { SpacedRow } from "ente-base/components/containers";
import { useBaseContext } from "ente-base/context";
import { ignorePeople, resetCGroups } from "ente-new/photos/services/ml";
import type { Person } from "ente-new/photos/services/ml/people";
import { usePhotosAppContext } from "ente-new/photos/types/context";
import { t } from "i18next";
import React from "react";

interface PeopleSelectionBarProps {
    /** The people currently selected, in display order. */
    selectedPeople: Person[];
    isAllSelected: boolean;
    onSelectAll: () => void;
    onClearSelection: () => void;
}

/**
 * The toolbar shown in place of the People title while one or more people
 * are selected in the people overview.
 */
export const PeopleSelectionBar: React.FC<PeopleSelectionBarProps> = ({
    selectedPeople,
    isAllSelected,
    onSelectAll,
    onClearSelection,
}) => {
    const { showMiniDialog } = useBaseContext();
    const { showNotification } = usePhotosAppContext();
    const count = selectedPeople.length;

    const canIgnore = selectedPeople.some(
        (p) => p.type == "cluster" || !p.isHidden,
    );
    // Same rule as mobile: Reset only applies when every selection is a named
    // (cgroup) person that is not already ignored.
    const canReset = selectedPeople.every(
        (p) => p.type == "cgroup" && !p.isHidden,
    );

    const confirmIgnore = () =>
        showMiniDialog({
            title: t("ignore_people_confirm", { count }),
            message: t("ignore_people_confirm_message"),
            continue: {
                text: t("ignore"),
                color: "primary",
                action: async () => {
                    // Already-ignored people in the selection are skipped.
                    const ignoredCount = selectedPeople.filter(
                        (p) => p.type == "cluster" || !p.isHidden,
                    ).length;
                    await ignorePeople(selectedPeople);
                    onClearSelection();
                    showNotification({
                        color: "secondary",
                        startIcon: CheckmarkCircle02Icon,
                        title: t("people_ignored", { count: ignoredCount }),
                    });
                },
            },
        });

    const confirmReset = () =>
        showMiniDialog({
            title: t("reset_people_confirm", { count }),
            message: t("reset_people_confirm_message"),
            continue: {
                text: t("reset"),
                color: "critical",
                action: async () => {
                    await resetCGroups(
                        selectedPeople.flatMap((p) =>
                            p.type == "cgroup" ? [p.cgroup] : [],
                        ),
                    );
                    onClearSelection();
                },
            },
        });

    return (
        <SpacedRow sx={{ flex: 1, minWidth: 0, gap: 1 }}>
            <Stack direction="row" sx={{ alignItems: "center", gap: 1 }}>
                <IconButton
                    onClick={onClearSelection}
                    aria-label={t("close")}
                    sx={headerIconButtonSx}
                >
                    <CloseIcon />
                </IconButton>
                <Typography
                    role="status"
                    sx={{ fontSize: 14, lineHeight: "18px" }}
                >
                    {t("selected_count", { selected: count })}
                </Typography>
                <SelectAllToggleButton
                    isAllSelected={isAllSelected}
                    onClick={isAllSelected ? onClearSelection : onSelectAll}
                />
            </Stack>
            <Stack
                direction="row"
                sx={{ gap: "4px", "& .MuiIconButton-root": headerIconButtonSx }}
            >
                {canIgnore && (
                    <Tooltip title={t("ignore")}>
                        <IconButton
                            aria-label={t("ignore")}
                            onClick={confirmIgnore}
                        >
                            <HugeiconsIcon icon={UserBlock01Icon} aria-hidden />
                        </IconButton>
                    </Tooltip>
                )}
                {canReset && (
                    <Tooltip title={t("reset")}>
                        <IconButton
                            aria-label={t("reset")}
                            onClick={confirmReset}
                            sx={{ color: "critical.main" }}
                        >
                            <HugeiconsIcon icon={Cancel01Icon} aria-hidden />
                        </IconButton>
                    </Tooltip>
                )}
            </Stack>
        </SpacedRow>
    );
};
