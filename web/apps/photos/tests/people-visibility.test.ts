import type { EnteFile } from "ente-media/file";
import {
    ignoreCGroup,
    ignoreCluster,
    ignorePeople,
    unignoreCGroup,
} from "ente-new/photos/services/ml";
import type { Person } from "ente-new/photos/services/ml/people";
import type { CGroup } from "ente-new/photos/services/user-entity";
import { beforeEach, expect, test, vi } from "vitest";

const { updateOrCreateUserEntities, addUserEntity, deleteUserEntity } =
    vi.hoisted(() => ({
        updateOrCreateUserEntities: vi.fn(),
        addUserEntity: vi.fn(),
        deleteUserEntity: vi.fn(),
    }));

vi.mock("ente-new/photos/services/account-keys", () => ({
    ensureMasterKeyFromSession: () => Promise.resolve("master-key"),
}));
vi.mock("ente-new/photos/services/ml/worker", () => ({}));
vi.mock("ente-new/photos/services/user-entity", () => ({
    updateOrCreateUserEntities,
    addUserEntity,
}));
vi.mock("ente-new/photos/services/user-entity/remote", () => ({
    deleteUserEntity,
}));

beforeEach(() => vi.clearAllMocks());

const cluster = { id: "cluster-1", faces: ["1_0", "2_0"] };
const cgroup: CGroup = {
    id: "person-1",
    updatedAt: 1,
    data: {
        name: "Ada",
        assigned: [{ id: "cluster-2", faces: ["3_0"] }],
        rejectedFaceIDs: ["4_0"],
        manuallyAssigned: [5],
        isHidden: false,
        isPinned: true,
        hideFromMemories: true,
    },
};

const personCard = {
    displayFaceFile: { id: 1 } as EnteFile,
    displayFaceID: "1_0",
    fileIDs: [1],
    isPinned: false,
    hideFromMemories: false,
};

test("single and bulk ignore persist the Rust plan", async () => {
    const named: Person = {
        ...personCard,
        type: "cgroup",
        id: cgroup.id,
        name: cgroup.data.name,
        isHidden: false,
        cgroup,
    };
    const unnamed: Person = {
        ...personCard,
        type: "cluster",
        id: cluster.id,
        name: undefined,
        cluster,
    };
    const existing = { ...cgroup, data: { ...cgroup.data, isHidden: true } };
    const created = {
        name: "",
        assigned: [cluster],
        isHidden: true,
        isPinned: false,
        hideFromMemories: false,
    };

    await ignoreCGroup(cgroup);
    expect(updateOrCreateUserEntities).toHaveBeenCalledExactlyOnceWith(
        "cgroup",
        [existing],
        "master-key",
    );
    expect(addUserEntity).not.toHaveBeenCalled();

    vi.clearAllMocks();
    await ignoreCluster(cluster);
    expect(updateOrCreateUserEntities).not.toHaveBeenCalled();
    expect(addUserEntity).toHaveBeenCalledExactlyOnceWith(
        "cgroup",
        created,
        "master-key",
    );

    vi.clearAllMocks();
    await ignorePeople([unnamed, named]);
    expect(updateOrCreateUserEntities).toHaveBeenCalledExactlyOnceWith(
        "cgroup",
        [existing],
        "master-key",
    );
    expect(addUserEntity).toHaveBeenCalledExactlyOnceWith(
        "cgroup",
        created,
        "master-key",
    );
});

test("Show person restores named groups and deletes legacy placeholders", async () => {
    await unignoreCGroup({
        ...cgroup,
        data: { ...cgroup.data, isHidden: true },
    });
    expect(updateOrCreateUserEntities).toHaveBeenCalledExactlyOnceWith(
        "cgroup",
        [cgroup],
        "master-key",
    );
    expect(deleteUserEntity).not.toHaveBeenCalled();

    for (const name of [undefined, "", "  ", "(hidden)", " \uFEFF(ignored) "]) {
        await unignoreCGroup({
            ...cgroup,
            data: { ...cgroup.data, name, isHidden: true },
        });
    }
    expect(deleteUserEntity.mock.calls).toEqual(
        Array.from({ length: 5 }, () => [cgroup.id]),
    );
    expect(updateOrCreateUserEntities).toHaveBeenCalledTimes(1);
});
