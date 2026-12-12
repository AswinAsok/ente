import { reconcileClusters } from "ente-new/photos/services/ml/cluster";
import { beforeEach, expect, test, vi } from "vitest";

const { savedCGroups, savedFaceClusters, updateFaceClusters } = vi.hoisted(
    () => ({
        savedCGroups: vi.fn(),
        savedFaceClusters: vi.fn(),
        updateFaceClusters: vi.fn(),
    }),
);
vi.mock("ente-new/photos/services/user-entity", () => ({
    savedCGroups,
    pullUserEntities: vi.fn(),
    updateOrCreateUserEntities: vi.fn(),
}));
vi.mock("ente-new/photos/services/ml/db", () => ({
    savedFaceClusters,
    updateFaceClusters,
}));

const local = { id: "local", faces: ["a"] };
const added = { id: "added", faces: ["b"] };
const remote = { id: "remote", faces: ["c"] };

beforeEach(() => {
    vi.clearAllMocks();
    savedCGroups.mockResolvedValue([
        { id: "g", data: { assigned: [remote], rejectedFaceIDs: [] } },
    ]);
});

test("writes nothing when no cluster changed", async () => {
    savedFaceClusters.mockResolvedValue([local]);

    await reconcileClusters([remote, local], new Set(), "key");

    expect(updateFaceClusters).toHaveBeenCalledWith([], []);
});

test("writes only modified local clusters and drops ones now remote", async () => {
    savedFaceClusters.mockResolvedValue([local, remote]);

    await reconcileClusters(
        [remote, local, added],
        new Set(["added", "remote"]),
        "key",
    );

    expect(updateFaceClusters).toHaveBeenCalledWith([added], ["remote"]);
});
