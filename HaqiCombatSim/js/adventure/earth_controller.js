import { locationSnapshot } from '../adventure_coordinates_core.js';
import { createEarthPlaces } from '../earth/adventure_earth_places.js';
import { gearScoreV2 } from '../combat_formulas_core.js';
import { magicStarCombatLevel } from '../adventure_magic_star_core.js';
import { renderEarthAtlas, renderEarthLoading, renderEarthStory } from '../views/adventure/view_adventure_earth.js';
import { renderEarthLocalMap } from '../views/adventure/view_adventure_earth_local_map.js';
import { earthGeo, earthChapterEvent } from '../adventure_earth_core.js';
import {
    earthCityChapterProgress,
    earthCityQuestOffers,
    applyEarthCityQuest,
    earthCityQuestTarget,
    earthCityStory,
} from '../adventure_earth_city_config_core.js';
import { createIslandSceneLoadingView } from '../views/adventure/view_island_scene_loading.js';
import * as A from '../adventure_core.js';
import * as W from '../adventure_world_core.js';
import { dungeonFor } from '../adventure_dungeons_core.js';
import { createSaveCommitter } from '../adventure_reward_persistence.js';
import { createLearningVoice } from '../audio/language_adventure_voice.js';
import { createStoryChat } from '../learning/language_story.js';

export function routeWorldPortal(portal, target, { travelEarth, close, setAtlasPortalFocus, setPanel, openEarthMap, openPanel }) {
    if (target === 'earth' && portal.travel) {
        void travelEarth(portal.earth);
        return;
    }
    // Unconfigured portals and the return direction only switch map views.
    setAtlasPortalFocus(portal.id);
    if (target === 'earth') {
        close({ silent: true });
        setPanel('earthmap');
        void openEarthMap({ ...portal.earth, portalFocus: true });
    } else {
        openPanel('worldmap');
    }
}

export function createEarthController({
    nodes,
    getContext,
    services,
    close = services?.navigation?.close,
    openPanel = services?.navigation?.openPanel,
    persist = services?.persistence?.persist,
    queueCloudSave = services?.persistence?.queueCloudSave,
    commitSave = services?.persistence?.commitSave,
    commitReward = services?.persistence?.commitReward,
    paintHud = services?.navigation?.paintHud,
    toast = services?.feedback?.toast,
    showTitle = services?.navigation?.showTitle,
    enterWorld = services?.navigation?.enterWorld,
    showTeleportEffect,
    attachMapServers,
    openFreeTalk,
    awardLanguageSpeech,
    membership,
    islandSocial,
    showEarthSceneLoadingFn,
    getEarthFn,
    earthPlacesClient,
}) {
    const saveCommitter = createSaveCommitter({ getContext, queueCloudSave, paintHud });
    if (commitSave) saveCommitter.commitSave = commitSave;
    if (commitReward) saveCommitter.commitReward = commitReward;
    let earthPractice = null;
    let earthService = null;
    let earthServiceTask = null;
    let earthView = null;
    let earthViewTicket = 0;
    let earthTraveling = false;
    let earthOwner = null;
    let earthLoadingRetry = null;
    let earthLoadingExit = null;

    const earthLoadingView = showEarthSceneLoadingFn
        ? { show() {}, hide() {} }
        : createIslandSceneLoadingView({
              retry: () => earthLoadingRetry?.(),
              exit: () => earthLoadingExit?.(),
          });
    const earthPlaces = earthPlacesClient || createEarthPlaces();

    function showEarthSceneLoading(state, actions = {}) {
        if (showEarthSceneLoadingFn) {
            showEarthSceneLoadingFn(state, actions);
            return;
        }
        const { retry, exit } = actions;
        if (retry) earthLoadingRetry = retry;
        if (exit) earthLoadingExit = exit;
        const { assets, save, roleStore } = getContext();
        earthLoadingView.show(state, { assets, save, scope: earthViewTicket, roleId: roleStore?.catalog.activeId });
    }

    async function getEarth() {
        if (getEarthFn) return getEarthFn();
        if (!earthServiceTask) {
            const { assets } = getContext();
            earthServiceTask = import('../earth/adventure_earth.js').then(({ createEarthService }) => {
                earthService = createEarthService({
                    content: assets.content,
                    getPlayerLevel: () => getContext().save?.level || 1,
                    getPlayerPower: () => {
                        const ctx = getContext();
                        return gearScoreV2(
                            A.playerSpec(
                                ctx.save,
                                ctx.assets.content,
                                magicStarCombatLevel(ctx.assets.content, {
                                    keepworkVip: membership().state.isVip,
                                    expiresAt: membership().state.expiresAt,
                                    now: Date.now(),
                                }),
                            ),
                        );
                    },
                    registerImage: assets.registerImage,
                    releaseImage: assets.releaseImage,
                    prepareAssets: target => assets.prepareEarthScene(target, getContext().save),
                });
                return earthService;
            });
        }
        return earthServiceTask;
    }

    function switchWorldMap(id) {
        getContext().setAtlasPortalFocus(null);
        openPanel(id === 'earth' ? 'earthmap' : 'worldmap');
    }

    function browseWorldPortal(portal, target) {
        routeWorldPortal(portal, target, {
            travelEarth,
            close,
            setAtlasPortalFocus: id => getContext().setAtlasPortalFocus(id),
            setPanel: name => getContext().setPanel(name),
            openEarthMap,
            openPanel,
        });
    }

    function bindWorldObjectsChanged(targetWorld) {
        targetWorld.onObjectsChanged = (change = {}) => {
            W.invalidateWorldObjects(targetWorld, change);
            const ctx = getContext();
            if (ctx.world === targetWorld) {
                void ctx.assets.warmNearby?.(ctx.world, ctx.save);
                if (!change.wildOnly && change.socialChanged !== false) void islandSocial().refreshEarth();
            }
        };
    }

    async function openEarthMap(focus = null) {
        const ctx = getContext();
        if (ctx.stage !== 'world' || ctx.panel !== 'earthmap') return;
        const ticket = ++earthViewTicket;
        const current = ctx.save;
        const epoch = ctx.roleEpoch;
        const storage = ctx.roleStorage;
        const owner = ctx.roleStore?.owner;
        const role = ctx.roleStore?.catalog.activeId;
        const isCurrent = () => {
            const latest = getContext();
            return ticket === earthViewTicket && current === latest.save && epoch === latest.roleEpoch &&
                storage === latest.roleStorage && owner === latest.roleStore?.owner &&
                role === latest.roleStore?.catalog.activeId && latest.stage === 'world' && latest.panel === 'earthmap';
        };
        const guarded = action => (...args) => isCurrent() ? action(...args) : undefined;
        renderEarthLoading(nodes.overlay, {
            close: guarded(close),
            localMap: ctx.world.isEarth ? guarded(() => openPanel('localmap')) : null,
            switchWorld: guarded(switchWorldMap),
        });
        try {
            const service = await getEarth();
            if (!isCurrent()) return;
            const data = await service.atlas();
            if (!isCurrent()) return;
            let places;
            try {
                places = await earthPlaces.read();
            } catch {
                if (isCurrent()) toast('本机地图收藏读取失败，可重试打开地图');
            }
            const latest = getContext();
            if (!isCurrent()) return;
            earthView = renderEarthAtlas(
                nodes.overlay,
                {
                    ...data,
                    places,
                    assetMode: latest.assets.mode,
                    current: focus || (latest.world.isEarth ? earthGeo(latest.save.position, service.rules) : null),
                    focus,
                },
                {
                    close: guarded(close),
                    localMap: guarded(() => openPanel('localmap')),
                    localMapLabel: latest.world.isEarth ? '返回当前城市地图' : '返回当前岛屿地图',
                    switchWorld: guarded(switchWorldMap),
                    portal: guarded(browseWorldPortal),
                    viewport: bounds => isCurrent() ? service.viewport(bounds) : Promise.resolve({ tiles: [], cities: [] }),
                    addFavorite: guarded(geo => earthPlaces.add(geo)),
                    removeFavorite: guarded(id => earthPlaces.remove(id)),
                    travel: guarded(travelEarth),
                },
            );
            attachMapServers();
        } catch (e) {
            const latest = getContext();
            if (isCurrent()) {
                renderEarthLoading(nodes.overlay, {
                    close: guarded(close),
                    localMap: latest.world.isEarth ? guarded(() => openPanel('localmap')) : null,
                    message: e.message,
                    retry: guarded(() => openEarthMap(focus)),
                    switchWorld: guarded(switchWorldMap),
                });
            }
        }
    }

    async function travelEarth(geo) {
        if (earthTraveling) return;
        const ctx = getContext();
        if (ctx.stage !== 'world') return;
        if (ctx.save.pendingEncounter || ctx.save.coopRun || dungeonFor(ctx.assets.content, ctx.save.zone)) {
            toast('请先完成战斗或退出副本');
            return;
        }
        const current = ctx.save;
        const role = ctx.roleStore?.catalog.activeId;
        const owner = ctx.roleStore?.owner;
        const storage = ctx.roleStorage;
        const epoch = ctx.roleEpoch;
        const panel = ctx.panel;
        const zone = current.zone;
        const ticket = earthViewTicket;
        let entered = false;
        const isOwner = () => {
            const latest = getContext();
            return latest.save === current && latest.roleEpoch === epoch && latest.roleStorage === storage &&
                latest.roleStore?.owner === owner && latest.roleStore?.catalog.activeId === role;
        };
        const isCurrent = () => {
            const latest = getContext();
            return isOwner() && latest.stage === 'world' && latest.panel === panel &&
                latest.save.zone === zone && ticket === earthViewTicket;
        };
        const isReturned = () => {
            const latest = getContext();
            return isOwner() && latest.stage === 'world' && latest.save.zone === 'earth' &&
                (!latest.panel || (latest.panel === panel && ticket === earthViewTicket));
        };
        earthTraveling = true;
        earthView?.busy('正在准备目的地，关闭地图可取消…');
        showEarthSceneLoading({ phase: 'assets' }, { retry: () => void travelEarth(geo), exit: () => void showTitle() });
        try {
            const service = await getEarth();
            if (!isCurrent()) return;
            const prepared = await service.prepare(geo, {
                onProgress: progress => {
                    if (isCurrent()) {
                        showEarthSceneLoading({ phase: 'map', ...progress });
                    }
                },
            });
            const latest = getContext();
            if (!isCurrent()) return;
            const committed = saveCommitter.commitSave(next => {
                if (next.zone !== 'earth') next.earthReturn = locationSnapshot(next, latest.assets.content);
                next.zone = 'earth';
                next.position = prepared.position;
            }, { expected: { save: current, epoch, owner, roleId: role }, mutateInPlace: true, paint: 'none', cloud: false });
            if (!committed || committed.skipped || committed.rejected) return;
            latest.assets.content.earthWorld = prepared.world;
            earthOwner = current;
            earthTraveling = false;
            bindWorldObjectsChanged(prepared.world);
            entered = true;
            await enterWorld(latest.save);
            if (!isReturned()) return;
            if (geo.id && geo.name && !geo.favorite) {
                void earthPlaces.visit(geo).catch(() => { if (isReturned()) toast('最近访问城市保存失败'); });
            }
            showTeleportEffect();
            toast('已抵达现实世界。沿陆地探索，或打开地图前往远方。');
        } catch (e) {
            if (entered ? isReturned() : isCurrent()) {
                earthView?.error(e.message);
                showEarthSceneLoading({ phase: 'error', message: e.message });
            }
        } finally {
            if (ticket === earthViewTicket) earthTraveling = false;
        }
    }

    async function practiceEarth(npc, learning) {
        const ctx = getContext();
        if (ctx.stage !== 'world') return;
        if (!ctx.save.languageLearning.enabled) {
            toast('请先在双语学习中选择目标语言。');
            return;
        }
        const current = ctx.save;
        const role = ctx.roleStorage;
        const expected = { save: current, epoch: ctx.roleEpoch, owner: ctx.roleStore?.owner, roleId: ctx.roleStore?.catalog.activeId };
        const panel = ctx.panel;
        const ticket = earthViewTicket;
        const sameContext = () => {
            const now = getContext();
            return now.save === expected.save && now.roleEpoch === expected.epoch && now.roleStorage === role
                && now.roleStore?.owner === expected.owner && now.roleStore?.catalog.activeId === expected.roleId
                && now.stage === 'world';
        };
        await Promise.resolve();
        const latest = getContext();
        if (!sameContext() || ticket !== earthViewTicket || latest.panel !== panel) return;
        close();
        const activeTicket = earthViewTicket;
        let practice;
        const isOwner = () => earthPractice === practice && activeTicket === earthViewTicket && sameContext();
        const isCurrent = () => isOwner() && getContext().panel === 'earthpractice';
        practice = createStoryChat({
            allowedZone: latest.save.zone,
            onClosed: () => {
                if (isCurrent()) {
                    getContext().setPanel(null);
                    paintHud();
                }
            },
            onSpeech: key => {
                if (!isCurrent()) return null;
                const result = awardLanguageSpeech(key);
                expected.save = getContext().save;
                return result;
            },
            getState: () => {
                const nowCtx = getContext();
                return {
                    save: nowCtx.save,
                    content: nowCtx.assets.content,
                    role: nowCtx.roleStorage,
                    identity: nowCtx.roleStore?.owner,
                    roleId: nowCtx.roleStore?.catalog.activeId,
                    roleEpoch: nowCtx.roleEpoch,
                    world: nowCtx.world,
                    stage: nowCtx.stage,
                };
            },
            voice: createLearningVoice({ getSettings: () => getContext().save.languageLearning }),
            saveSettings: settings => {
                if (!isCurrent()) return false;
                return !!saveCommitter.commitSave(next => {
                    Object.assign(next.languageLearning, settings);
                }, { expected, mutateInPlace: true, paint: 'none' });
            },
            openSettings: () => { if (isOwner()) openPanel('settings'); },
            onFreeTalk: (profile, options) => {
                if (!isCurrent()) return;
                practice.close();
                void openFreeTalk(profile, options);
            },
            commit: completion => {
                if (!isCurrent()) throw Error('练习已结束，请重新打开。');
                const committed = saveCommitter.commitReward(
                    { type: 'language-complete', completion },
                    { learningCompletion: completion },
                    { expected, mutateInPlace: true, paint: 'hud' },
                );
                return committed.result;
            },
        });
        earthPractice = practice;
        const cityId = npc.cityId || 'shenzhen';
        const story = {
            id: `earth-${cityId}:${learning.id}`,
            title: learning.title,
            context: learning.context,
            rewardGroup: 'help',
            opening: { 'zh-CN': '我们先问清楚，再一起出发。', en: 'Let us ask first, then go together.' },
            turns: learning.prompts.map((row, i) => ({
                id: learning.id.startsWith('city:') ? row.id : `earth-${cityId}:help:${i}`,
                pattern: row.en,
                hint: row.zh,
                question: row.question,
                answer: { 'zh-CN': row.zh, en: row.en },
                response: { 'zh-CN': '谢谢你说清楚。我们一起去吧。', en: 'Thank you. Let us go together.' },
            })),
        };
        getContext().setPanel('earthpractice');
        practice.open({ ...npc, stories: [story] }, story, null);
    }

    async function openEarthNpc(npc) {
        close();
        getContext().setPanel('earthstory');
        const origin = getContext();
        const current = origin.save;
        const expected = { save: current, epoch: origin.roleEpoch, owner: origin.roleStore?.owner, roleId: origin.roleStore?.catalog.activeId };
        const storage = origin.roleStorage;
        const stage = origin.stage;
        const ticket = ++earthViewTicket;
        const isCurrent = () => {
            const ctx = getContext();
            return current === ctx.save && ticket === earthViewTicket && ctx.panel === 'earthstory'
                && ctx.stage === stage && ctx.roleEpoch === expected.epoch && ctx.roleStorage === storage
                && ctx.roleStore?.owner === expected.owner && ctx.roleStore?.catalog.activeId === expected.roleId;
        };
        renderEarthLoading(nodes.overlay, {
            close,
            localMap: getContext().world.isEarth ? () => openPanel('localmap') : null,
            message: '正在读取这段故事…',
        });
        try {
            const data = await earthService.story();
            const latest = getContext();
            if (!isCurrent()) return;
            const progress = earthCityChapterProgress(latest.save, data.quests);
            const story = earthCityStory(latest.save, data.city, npc);
            const done = () => {
                if (!isCurrent()) return false;
                try {
                    const committed = saveCommitter.commitSave(
                        next => earthChapterEvent(next, data.quests, story.event),
                        { expected, mutateInPlace: true, shouldSave: changed => changed === true },
                    );
                    if (!committed) return false;
                    close();
                    return true;
                } catch (e) {
                    toast(e.message);
                    return false;
                }
            };
            const questOffers = earthCityQuestOffers(latest.save, data.city, npc.id);
            renderEarthStory(
                nodes.overlay,
                { ...data, assets: latest.assets, npc, story, progress, questOffers },
                {
                    close: () => { if (isCurrent()) close(); },
                    advance: done,
                    choose: choice => {
                        if (!isCurrent()) return;
                        if (!choice.correct || done()) toast(choice.reply);
                    },
                    quest: offer => {
                        if (!isCurrent()) return;
                        try {
                            const committed = saveCommitter.commitSave(
                                next => applyEarthCityQuest(next, data.city, npc.id, offer.quest.id, offer.kind),
                                { expected, mutateInPlace: true },
                            );
                            if (!committed) return;
                            const result = committed.result;
                            toast(
                                offer.kind === 'complete'
                                    ? offer.quest.completion
                                    : offer.kind === 'talk'
                                        ? result.objective.reply
                                        : offer.quest.description,
                            );
                            void openEarthNpc(npc);
                        } catch (e) {
                            toast(e.message);
                        }
                    },
                    service: kind => {
                        if (!isCurrent()) return;
                        close();
                        openPanel(kind === 'map' ? 'localmap' : kind);
                    },
                    chat: () => {
                        if (!isCurrent()) return;
                        openFreeTalk({
                            ...npc,
                            description: `${npc.background} ${npc.role}。常用语言：${npc.languages.join('、')}。${story.text}`,
                            cityName: data.city.name,
                        });
                    },
                    practice: () => { if (isCurrent()) void practiceEarth(npc, data.learning); },
                    go: () => {
                        if (!isCurrent()) return;
                        const focus =
                            earthCityQuestTarget(getContext().save, data.city)?.destination
                            || story.destination
                            || data.quests.steps[earthCityChapterProgress(getContext().save, data.quests).step]?.destination;
                        close();
                        getContext().setPanel('earthmap');
                        void openEarthMap(focus);
                    },
                },
            );
        } catch (e) {
            if (isCurrent()) {
                renderEarthLoading(nodes.overlay, {
                    close,
                    localMap: getContext().world.isEarth ? () => openPanel('localmap') : null,
                    message: e.message,
                    retry: () => openEarthNpc(npc),
                });
            }
        }
    }

    async function restoreEarthWorld(newSave, restoredBattle, { announceBeans = false } = {}) {
        const ctx = getContext();
        if (ctx.save !== newSave) return false;
        const ticket = ++earthViewTicket;
        const { roleEpoch, roleStorage, stage } = ctx;
        const owner = ctx.roleStore?.owner;
        const role = ctx.roleStore?.catalog.activeId;
        const zone = newSave.zone;
        let panel = ctx.panel;
        const isCurrent = () => {
            const latest = getContext();
            return latest.save === newSave && ticket === earthViewTicket && latest.roleEpoch === roleEpoch &&
                latest.roleStorage === roleStorage && latest.roleStore?.owner === owner &&
                latest.roleStore?.catalog.activeId === role && latest.stage === stage && latest.panel === panel && newSave.zone === zone;
        };
        const actions = {
            exit: () => { if (isCurrent()) void showTitle(); },
            retry: () => { if (isCurrent()) void enterWorld(newSave, restoredBattle, { announceBeans }); },
        };
        const beginRestore = () => {
            panel = 'earth-restore';
            getContext().setPanel('earth-restore');
            nodes.entry.hidden = true;
        };
        try {
            const service = await getEarth();
            if (!isCurrent()) return false;
            if (earthOwner !== newSave || !service.world) {
                beginRestore();
                showEarthSceneLoading({ phase: 'assets', message: '正在恢复这片地球区域，原存档会保留…' }, actions);
                const result = await service.prepare(earthGeo(newSave.position, service.rules), {
                    restore: true,
                    onProgress: progress => {
                        if (isCurrent()) {
                            showEarthSceneLoading({ phase: 'map', ...progress });
                        }
                    },
                });
                if (!isCurrent()) return false;
                getContext().assets.content.earthWorld = result.world;
                newSave.position = result.position;
                earthOwner = newSave;
                bindWorldObjectsChanged(result.world);
            }
        } catch (e) {
            if (!isCurrent()) return false;
            beginRestore();
            showEarthSceneLoading({ phase: 'error', message: `${e.message}。原存档和未结束的战斗已保留。` }, actions);
            return false;
        }
        return true;
    }

    function renderLocalEarthMap() {
        const { world, save, renderer } = getContext();
        earthView?.dispose();
        earthView = renderEarthLocalMap(nodes.overlay, world, save, {
            close,
            switchWorld: switchWorldMap,
            travel: travelEarth,
            viewport: bounds => getEarth().then(service => service.localViewport(bounds)),
            draw: (canvas, options) => renderer.minimap(canvas, world, save, options),
        });
        attachMapServers();
    }

    function updateFrame(now, dt) {
        const { stage, world, panel, dialog, save, renderer } = getContext();
        if (stage === 'world' && world.isEarth && !panel && !dialog) {
            earthService?.update(save.position, now);
            earthService?.updateVisible(save.position, renderer.viewRect(), dt);
            if (world.error && world.error !== world.reportedError) {
                world.reportedError = world.error;
                toast(world.error);
            }
        }
    }

    function tickPractice() {
        earthPractice?.tick();
    }

    function closeAll() {
        earthLoadingView.hide();
        earthLoadingRetry = null;
        earthLoadingExit = null;
        earthPractice?.close();
        earthViewTicket++;
        earthView?.dispose();
        earthView = null;
        if (earthTraveling) {
            earthService?.cancelPending();
            earthTraveling = false;
        }
    }

    function resetSession() {
        earthViewTicket++;
        earthTraveling = false;
        earthService?.cancel();
        earthOwner = null;
        const { assets } = getContext();
        if (assets?.content) delete assets.content.earthWorld;
    }

    function nextTicket() {
        return ++earthViewTicket;
    }

    function currentTicket() {
        return earthViewTicket;
    }

    function getChapter() {
        return earthService?.chapter;
    }

    return {
        getEarth,
        getChapter,
        switchWorldMap,
        browseWorldPortal,
        openEarthMap,
        travelEarth,
        practiceEarth,
        openEarthNpc,
        restoreEarthWorld,
        renderLocalEarthMap,
        updateFrame,
        tickPractice,
        closeAll,
        resetSession,
        nextTicket,
        currentTicket,
    };
}
