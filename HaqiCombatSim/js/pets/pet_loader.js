// pets/pet_loader.js — 负责分片宠物文件的按需读取、去重与切换角色后的异步失效保护。
export function createPetLoader({ getState }) {
    const downloads = new Map();

    return async function loadPet(id) {
        const state = getState();
        if (state.save.pets[id] || state.save.petWorld?.[id]) {
            return state.save.pets[id] || state.save.petWorld[id];
        }
        const current = state.save;
        const store = state.roleStore;
        const storage = state.roleStorage;
        const epoch = state.roleEpoch;
        const roleId = state.roleStore.catalog.activeId;
        const owner = state.roleStore.owner;
        const ref = state.save.petFileRefs?.[id];
        if (!ref) throw Error('找不到宠物引用');
        const path = ref.path, group = ref.group;
        const isCurrent = () => {
            const latest = getState();
            const latestRef = current.petFileRefs?.[id];
            return latest.save === current && latest.roleStore === store
                && latest.roleStorage === storage && latest.roleEpoch === epoch
                && latest.roleStore.catalog.activeId === roleId && latest.roleStore.owner === owner
                && latestRef?.path === path && latestRef?.group === group;
        };
        try {
            try {
                store.petFileIO(roleId).read(path);
            } catch (error) {
                const client = state.cloudClient;
                if (!owner || client?.owner !== owner) throw error;
                const key = JSON.stringify([owner, roleId, id, path]);
                let download = downloads.get(key);
                if (!download || download.store !== store || download.client !== client) {
                    download = { store, client, task: null };
                    download.task = Promise.resolve().then(() => client.petFile(roleId, path)).finally(() => {
                        if (downloads.get(key) === download) downloads.delete(key);
                    });
                    downloads.set(key, download);
                }
                await download.task;
            }
            if (!isCurrent()) return null;
            const loaded = current.pets[id] || current.petWorld?.[id];
            if (loaded) return loaded;
            const next = store.loadPet(current, id);
            const pet = next[group][id];
            current[group][id] = pet;
            return pet;
        } catch (error) {
            if (!isCurrent()) return null;
            throw error;
        }
    };
}
