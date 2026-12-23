// open_ring_quest_core.js — Pure quest-line awareness, peer pacing ('ahead' | 'same' | 'behind'),
// quest-aligned open battle ring anchor selection & boss-challenge dialogue for AI companions.
import { peerLine } from './open_ring_dialogue_core.js';
import { currentQuest, questProgress, questReady, questState } from './adventure_quests_core.js';
import { trackedQuestIds, catalogTracksMonster } from './adventure_catalog_quests_core.js';
import { createRng, hashSeed } from './rng_core.js';
import { OPEN_RING_DEFAULTS, openRingSupportsWorld } from './open_ring_core.js';

const MONSTER_EN_NAMES = Object.freeze({
    'fire-scout': 'Fire Scout',
    'ice-scout': 'Ice Scout',
    'storm-scout': 'Storm Scout',
    'life-scout': 'Life Scout',
    'death-scout': 'Shadow Exam Boss',
    'water-bubble': 'Water Bubble',
    'death-bubble': 'Shadow Bubble',
});

const CAMP_PROGRESSION_ORDER = Object.freeze([
    'fire-scout',
    'ice-scout',
    'storm-scout',
    'life-scout',
    'death-scout',
]);

export function monsterEnglishLabel(monster, encounterId = '') {
    const id = encounterId || monster?.id || '';
    if (MONSTER_EN_NAMES[id]) return MONSTER_EN_NAMES[id];
    const name = String(monster?.name || '');
    if (/烈火|火/.test(name)) return 'Fire Boss';
    if (/寒冰|冰|雪/.test(name)) return 'Ice Boss';
    if (/风暴|雷|电/.test(name)) return 'Storm Boss';
    if (/生命|森|木/.test(name)) return 'Forest Guardian';
    if (/死亡|暗|影|幽/.test(name)) return 'Shadow Boss';
    return monster?.level >= 8 ? 'Main Quest Boss' : 'Quest Monster';
}

function encounterMonster(enc, content) {
    if (!enc) return null;
    return enc.monster || content?.monsters?.[enc.monsterId] || null;
}

function isEncounterUnlocked(save, enc) {
    if (!enc || enc.hidden || enc.blocked?.length || enc.legacyOnly) return false;
    if (enc.id === 'death-scout' && !save?.quests?.[63012]?.claimed) return false;
    return true;
}

function findEncounterByGoalId(world, content, goalId) {
    if (goalId === undefined || goalId === null) return null;
    for (const enc of world?.encounters || []) {
        const m = encounterMonster(enc, content);
        if (m && String(m.goalId) === String(goalId)) return enc;
    }
    return null;
}

/**
 * Inspect the player's real active main quest, zone catalog quest, and unlocked progression targets
 * so AI peers know what quest the player is doing, what comes next, and what main-line boss awaits.
 */
export function resolvePlayerQuestContext(save, content, world) {
    const zone = world?.zone || save?.zone || 'camp';
    const encounters = (world?.encounters || []).filter(e => e && !e.hidden && !e.blocked?.length && !e.legacyOnly);
    const unlockedEncounters = encounters.filter(e => isEncounterUnlocked(save, e));
    const sortedByLevel = [...unlockedEncounters].sort((a, b) => {
        const la = encounterMonster(a, content)?.level ?? 1;
        const lb = encounterMonster(b, content)?.level ?? 1;
        return la - lb;
    });

    const chapterQuest = save && content?.quests ? currentQuest(save, content) : null;
    const chapterState = chapterQuest && save ? questState(save, chapterQuest.id) : null;
    const chapterGoals = chapterQuest && save ? questProgress(save, chapterQuest) : [];
    const turnInReady = !!(chapterQuest && save && questReady(save, chapterQuest));

    let questTitle = chapterQuest?.title || '';
    let questId = chapterQuest?.id || null;
    let questStage = chapterQuest
        ? (turnInReady ? 'ready' : (chapterState?.accepted ? 'active' : 'available'))
        : 'free';
    let targetNpc = null;
    let hasPendingDefeatGoal = false;
    let currentEncounter = null;
    let aheadEncounter = null;
    let behindEncounter = null;

    // 1. Resolve chapter main quest target (talk NPC, turn-in NPC, or defeat monster)
    if (chapterQuest) {
        const pendingDefeat = chapterGoals.find(g => g.kind === 'defeat' && g.value < g.count);
        const pendingTalk = chapterGoals.find(g => g.kind === 'talk' && g.value < g.count);
        if (pendingDefeat) {
            currentEncounter = findEncounterByGoalId(world, content, pendingDefeat.id);
            hasPendingDefeatGoal = !!currentEncounter;
        }
        if (turnInReady && chapterQuest.endNpc && world?.npcs) {
            targetNpc = world.npcs.find(n => String(n.id) === String(chapterQuest.endNpc)) || null;
        } else if (pendingTalk && world?.npcs) {
            targetNpc = world.npcs.find(n => String(n.id) === String(pendingTalk.id)) || null;
        } else if (!chapterState?.accepted && chapterQuest.startNpc && world?.npcs) {
            targetNpc = world.npcs.find(n => String(n.id) === String(chapterQuest.startNpc)) || null;
        }

        // Look ahead along the chapter quest chain for the next combat encounter
        const quests = content?.quests || [];
        const curIdx = quests.findIndex(q => q.id === chapterQuest.id);
        for (let i = Math.max(0, curIdx); i < quests.length; i++) {
            const defeatGoal = (quests[i].goals || []).find(g => g.kind === 'defeat');
            if (!defeatGoal) continue;
            const enc = findEncounterByGoalId(world, content, defeatGoal.id);
            if (!enc || !isEncounterUnlocked(save, enc)) continue;
            if (!currentEncounter) {
                currentEncounter = enc;
            } else if (enc.id !== currentEncounter.id) {
                aheadEncounter = enc;
                break;
            }
        }
        // Look behind for the previous combat encounter
        for (let i = curIdx - 1; i >= 0; i--) {
            const defeatGoal = (quests[i].goals || []).find(g => g.kind === 'defeat');
            if (!defeatGoal) continue;
            const enc = findEncounterByGoalId(world, content, defeatGoal.id);
            if (enc && isEncounterUnlocked(save, enc) && enc.id !== currentEncounter?.id) {
                behindEncounter = enc;
                break;
            }
        }
    }

    // 2. Check tracked / island catalog quests when no chapter combat target matched on this zone
    if (!currentEncounter && save && content?.catalogQuests) {
        const trackedIds = trackedQuestIds(save, content) || [];
        for (const qid of trackedIds) {
            const q = content.catalogQuests.byId?.[qid];
            if (!q) continue;
            if (!questTitle) {
                questTitle = q.title || q.name || '';
                questId = q.id;
                questStage = 'active';
            }
            const enc = unlockedEncounters.find(e => catalogTracksMonster(save, content, encounterMonster(e, content)));
            if (enc) {
                currentEncounter = enc;
                break;
            }
        }
    }

    // 3. Fallback progression order on the current zone so AI always tracks a real unlocked target + next step
    if (zone === 'camp') {
        const campOrder = CAMP_PROGRESSION_ORDER
            .map(id => unlockedEncounters.find(e => e.id === id))
            .filter(Boolean);
        if (!currentEncounter && campOrder.length) currentEncounter = campOrder[0];
        const curPos = campOrder.findIndex(e => e.id === currentEncounter?.id);
        if (!aheadEncounter && curPos >= 0 && curPos + 1 < campOrder.length) {
            aheadEncounter = campOrder[curPos + 1];
        }
        if (!behindEncounter && curPos > 0) {
            behindEncounter = campOrder[curPos - 1];
        }
    } else if (sortedByLevel.length) {
        const heroLv = save?.level || 1;
        if (!currentEncounter) {
            currentEncounter = sortedByLevel.find(e => (encounterMonster(e, content)?.level ?? 1) >= heroLv)
                || sortedByLevel[0];
        }
        const curPos = sortedByLevel.findIndex(e => e.id === currentEncounter?.id);
        if (!aheadEncounter && curPos >= 0 && curPos + 1 < sortedByLevel.length) {
            aheadEncounter = sortedByLevel[curPos + 1];
        }
        if (!behindEncounter && curPos > 0) {
            behindEncounter = sortedByLevel[curPos - 1];
        }
    }

    // 4. Identify the zone's main-line Boss / toughest unlocked challenge (and locked graduation boss name if applicable)
    let bossEncounter = null;
    if (zone === 'camp') {
        const deathExam = unlockedEncounters.find(e => e.id === 'death-scout');
        const campCaptain = unlockedEncounters.find(e => e.id === 'life-scout');
        bossEncounter = deathExam || campCaptain || sortedByLevel.at(-1) || aheadEncounter || currentEncounter;
    } else {
        bossEncounter = sortedByLevel.at(-1) || aheadEncounter || currentEncounter;
    }

    const curMonster = encounterMonster(currentEncounter, content);
    const aheadMonster = encounterMonster(aheadEncounter, content);
    const bossMonster = encounterMonster(bossEncounter, content);
    const bossIsFinalExam = bossEncounter?.id === 'death-scout' || (bossMonster?.level ?? 0) >= Math.max(5, (save?.level || 1) + 2);

    return {
        zone,
        questId,
        questTitle: questTitle || (zone === 'camp' ? '营地主线试炼' : '海岛主线冒险'),
        questStage,
        turnInReady,
        hasPendingDefeatGoal,
        targetNpc: targetNpc ? { id: targetNpc.id, name: targetNpc.name, x: targetNpc.x, y: targetNpc.y } : null,
        currentEncounter,
        currentMonsterName: curMonster?.name || '',
        currentMonsterEn: curMonster ? monsterEnglishLabel(curMonster, currentEncounter?.id) : '',
        aheadEncounter,
        aheadMonsterName: aheadMonster?.name || '',
        aheadMonsterEn: aheadMonster ? monsterEnglishLabel(aheadMonster, aheadEncounter?.id) : '',
        behindEncounter,
        bossEncounter,
        bossName: bossMonster?.name || '',
        bossEn: bossMonster ? monsterEnglishLabel(bossMonster, bossEncounter?.id) : '',
        bossLevel: bossMonster?.level ?? 1,
        bossIsFinalExam,
    };
}

/**
 * Deterministically assign each AI peer a natural quest pace relative to the player:
 * - 'ahead': slightly ahead on the questline (starts battle rings early, invites player to main boss)
 * - 'same': right on the player's current main quest step
 * - 'behind': slightly behind (rushes into player's battle ring late asking to team up)
 */
export function assignPeerQuestPace(profile, seed = 1) {
    const key = `${seed}:${profile?.id || profile?.name || 'peer'}:quest-pace`;
    const roll = hashSeed(key) % 10;
    if (roll < 4) return 'ahead';
    if (roll < 7) return 'same';
    return 'behind';
}

/**
 * Deterministically assign each AI peer a human kid-player vibe so plaza & squadmates
 * sound like distinct kids hanging out rather than cloned chatbots.
 */
export function assignPeerVibe(profile, seed = 1) {
    const key = `${seed}:${profile?.id || profile?.name || 'peer'}:vibe`;
    const vibes = ['hyped', 'chill', 'shy', 'joker'];
    return vibes[hashSeed(key) % vibes.length];
}

/**
 * Pick up to `ambientMaxPerZone` diverse, quest-aligned open battle ring encounters so AI players
 * don't repetitively fight only one monster — Ring 1 tracks the player's current/rotating quest target,
 * and Ring 2 hosts the next monster ahead on the questline (played by 'ahead' AI peers).
 */
export function selectQuestAlignedRingAnchors(
    world,
    questCtx,
    {
        heroPos = null,
        params = OPEN_RING_DEFAULTS,
        seed = 1,
        recentEncounterIds = [],
        eligibleIds = null,
    } = {},
) {
    if (!openRingSupportsWorld(world)) return [];
    const all = (world.encounters || []).filter(e =>
        e && !e.hidden && !e.blocked?.length && !e.legacyOnly
        && Number.isFinite(e.x) && Number.isFinite(e.y)
        && (!eligibleIds || eligibleIds.has(e.id)),
    );
    if (!all.length) return [];

    const maxCount = Math.max(1, Math.min(params.ambientMaxPerZone || 2, all.length));
    const recentSet = new Set(recentEncounterIds.slice(-2));
    const minGap = (params.ringRx || OPEN_RING_DEFAULTS.ringRx) * 2.2;
    const chosen = [];

    const tryPush = (enc, role) => {
        if (!enc || chosen.length >= maxCount) return false;
        if (chosen.some(item => item.enc.id === enc.id)) return false;
        if (chosen.some(item => Math.hypot(item.enc.x - enc.x, item.enc.y - enc.y) < minGap)) return false;
        chosen.push({ enc, role });
        return true;
    };

    const byId = id => all.find(e => e.id === id) || null;
    const curEnc = byId(questCtx?.currentEncounter?.id);
    const aheadEnc = byId(questCtx?.aheadEncounter?.id);
    const bossEnc = byId(questCtx?.bossEncounter?.id);
    const behindEnc = byId(questCtx?.behindEncounter?.id);

    // Avoid repeating the exact same encounter back-to-back when another quest-line target is ready
    const orderedCandidates = [];
    if (curEnc && !recentSet.has(curEnc.id)) orderedCandidates.push([curEnc, 'current']);
    if (aheadEnc && !recentSet.has(aheadEnc.id)) orderedCandidates.push([aheadEnc, 'ahead']);
    if (bossEnc && !recentSet.has(bossEnc.id)) orderedCandidates.push([bossEnc, 'boss']);
    if (behindEnc && !recentSet.has(behindEnc.id)) orderedCandidates.push([behindEnc, 'behind']);
    // Fallback if all primary targets were recently used
    if (curEnc) orderedCandidates.push([curEnc, 'current']);
    if (aheadEnc) orderedCandidates.push([aheadEnc, 'ahead']);
    if (bossEnc) orderedCandidates.push([bossEnc, 'boss']);

    for (const [enc, role] of orderedCandidates) {
        tryPush(enc, role);
    }

    // Fill any remaining slot with nearest fresh encounter on the island
    if (chosen.length < maxCount) {
        const rng = createRng(hashSeed(`${seed}:${world.zone}:quest-rings:${recentEncounterIds.length}`));
        const rest = all
            .filter(e => !chosen.some(c => c.enc.id === e.id))
            .map(enc => ({
                enc,
                fresh: recentSet.has(enc.id) ? 1 : 0,
                dist: heroPos ? Math.hypot(enc.x - heroPos.x, enc.y - heroPos.y) : 0,
                tie: rng.float(),
            }))
            .sort((a, b) => a.fresh - b.fresh || a.dist - b.dist || a.tie - b.tie);
        for (const item of rest) tryPush(item.enc, 'nearby');
    }

    return chosen;
}

/**
 * Pick the best next monster for the Magic Camp Plaza showcase ring so it progresses along the
 * player's questline (fire -> ice -> storm -> life -> death) instead of repeating only Fire Scout.
 */
export function pickCampPlazaQuestEncounter(eligibleEncounters = [], questCtx = null, recentEncounterIds = []) {
    if (!eligibleEncounters.length) return null;
    const lastId = recentEncounterIds.at(-1) || null;
    const byId = id => eligibleEncounters.find(e => e.id === id) || null;
    const priority = [
        questCtx?.currentEncounter?.id,
        questCtx?.aheadEncounter?.id,
        questCtx?.bossEncounter?.id,
        ...CAMP_PROGRESSION_ORDER,
    ].filter(Boolean);

    // First prefer a quest-line encounter that is NOT the exact same one just fought
    for (const id of priority) {
        if (id === lastId) continue;
        const found = byId(id);
        if (found) return found;
    }
    for (const id of priority) {
        const found = byId(id);
        if (found) return found;
    }
    return eligibleEncounters[0];
}

/**
 * Generate a natural, kid-like foreign-language line (no bot-speak, no em-dashes, no emojis)
 * tailored to the peer's quest pace and personal vibe, using the learner's target and native languages.
 */
export function buildQuestAwarePeerLine({
    slot = 'plaza',
    pace = 'same',
    vibe = 'chill',
    questCtx = null,
    lang = 'en',
    native,
    translate,
    rng = null,
} = {}) {
    const curCn = questCtx?.currentMonsterName || '侦察兵';
    const curEn = questCtx?.currentMonsterEn || 'this monster';
    const aheadCn = questCtx?.aheadMonsterName || curCn;
    const aheadEn = questCtx?.aheadMonsterEn || curEn;
    const bossCn = questCtx?.bossName || aheadCn;
    const bossEn = questCtx?.bossEn || aheadEn;
    const bossLv = questCtx?.bossLevel || 0;
    const npcName = questCtx?.targetNpc?.name || '';

    const pick = list => list[Math.floor((rng ? rng.float() : 0) * list.length) % list.length];
    const fmt = row => {
        // Resolve names only for the selected line, using already loaded
        // dictionaries. Never insert untranslated Chinese in a JA/KO phrase.
        const localized = {...row};
        for (const id of [lang, native]) {
            if ((id !== 'ja' && id !== 'ko') || !row[id].includes('{foe}')) continue;
            const name = translate?.(row.foe, id);
            const fallback = id === 'ja' ? 'この敵' : '이 몬스터';
            localized[id] = row[id].replace('{foe}', name && name !== row.foe ? name : fallback);
        }
        return peerLine(localized, lang, native);
    };

    if (slot === 'late_join') {
        const lines = pace === 'behind'
            ? [
                {
                    en: `wait for me! i still need ${curEn}`,
                    zh: `等等我！我也还要打${curCn}`,
                    ja: '待って！私も{foe}を倒したい！',
                    ko: '기다려! 나도 {foe} 잡아야 해!',
                    foe: curCn,
                },
                {
                    en: `hold on dont finish ${curEn} yet haha im coming`,
                    zh: `先别打完${curCn}哈哈，我马上进来！`,
                    ja: '{foe}を倒すのは待って！今行くよ！',
                    ko: '{foe} 아직 잡지 마! 지금 갈게!',
                    zhHint: `dont finish ${curEn} yet haha im coming`,
                    foe: curCn,
                },
                {
                    en: `omg save me a spot, i need ${curEn} too`,
                    zh: `留个位子！我也正好要打${curCn}`,
                    ja: '場所を空けて！私も{foe}を倒したい！',
                    ko: '자리 남겨 줘! 나도 {foe} 잡아야 해!',
                    zhHint: `save me a spot, i need ${curEn} too`,
                    foe: curCn,
                },
            ]
            : [
                {
                    en: `oh nice youre fighting ${curEn}, room for one more?`,
                    zh: `正好也在打${curCn}呀，加我一个行吗？`,
                    ja: '{foe}と戦ってるの？入っていい？',
                    ko: '{foe} 잡는 중이야? 나도 껴도 돼?',
                    zhHint: `fighting ${curEn}? room for one more?`,
                    foe: curCn,
                },
                {
                    en: `yo let me jump in too!`,
                    zh: `我也跳进来一起打！`,
                    ja: '私も一緒に戦うよ！',
                    ko: '나도 같이 싸울게!',
                },
            ];
        return fmt(pick(lines));
    }

    if (slot === 'early_ring') {
        const targetCn = pace === 'ahead' ? aheadCn : curCn;
        const targetEn = pace === 'ahead' ? aheadEn : curEn;
        const byVibe = {
            hyped: [
                {
                    en: `yo jump in! fighting ${targetEn} rn`,
                    zh: `快进来！我正在打${targetCn}`,
                    ja: 'おいで！{foe}と戦ってるよ！',
                    ko: '이리 와! {foe} 잡는 중이야!',
                    foe: targetCn,
                },
            ],
            shy: [
                {
                    en: `um help pls? ${targetEn} hits kinda hard`,
                    zh: `能进来帮下忙吗，${targetCn}打人有点疼`,
                    ja: '助けてくれる？{foe}は強いよ。',
                    ko: '도와줄래? {foe} 너무 세!',
                    zhHint: `help pls? ${targetEn} hits kinda hard`,
                    foe: targetCn,
                },
            ],
            joker: [
                {
                    en: `come jump this ${targetEn} with me haha`,
                    zh: `快来一起收拾这只${targetCn}哈哈`,
                    ja: '一緒に{foe}をやっつけよう！',
                    ko: '같이 {foe} 잡자!',
                    zhHint: `come beat this ${targetEn} with me haha`,
                    foe: targetCn,
                },
            ],
            chill: [
                {
                    en: `fighting ${targetEn} here, hop in if u want`,
                    zh: `在打${targetCn}，想一起的话直接踩进来`,
                    ja: '{foe}と戦ってるよ。一緒にどう？',
                    ko: '{foe} 잡는 중이야. 같이 할래?',
                    foe: targetCn,
                },
            ],
        };
        const pool = byVibe[vibe] || byVibe.chill;
        return fmt(pick(pool));
    }

    if (slot === 'boss_invite') {
        const lvTag = bossLv >= 5 ? `lv${bossLv} ` : '';
        const lvCn = bossLv >= 5 ? `${bossLv}级` : '';
        const byVibe = {
            hyped: [
                {
                    en: `wanna try ${bossEn}? bet we can beat it`,
                    zh: `要不要去试试${bossCn}？感觉打得过`,
                    ja: '{foe}に挑もうよ！勝てそう！',
                    ko: '{foe} 잡아 볼래? 이길 것 같아!',
                    foe: bossCn,
                },
            ],
            shy: [
                {
                    en: `is ${bossEn} hard? kinda scared to solo it...`,
                    zh: `${bossCn}难打吗？我一个人有点不敢上…`,
                    ja: '{foe}は強い？一人だと怖いな。',
                    ko: '{foe} 어려워? 혼자 하긴 무서워.',
                    foe: bossCn,
                },
            ],
            joker: [
                {
                    en: `yo wanna go poke the ${lvTag}${bossEn} lol`,
                    zh: `走不走，去碰一下那个${lvCn}${bossCn}哈哈`,
                    ja: 'ねえ、{foe}に挑まない？',
                    ko: '우리 {foe} 잡아 볼까?',
                    zhHint: `wanna go try ${lvTag}${bossEn} lol`,
                    foe: bossCn,
                },
            ],
            chill: [
                {
                    en: `feel like trying ${bossEn} together?`,
                    zh: `要不要一起去试试打${bossCn}？`,
                    ja: '一緒に{foe}に挑んでみる？',
                    ko: '같이 {foe} 잡아 볼래?',
                    foe: bossCn,
                },
            ],
        };
        return fmt(pick(byVibe[vibe] || byVibe.chill));
    }

    if (slot === 'welcome_quest') {
        const chosen = pace === 'ahead'
            ? {
                en: `hey wanna try ${bossEn} together?`,
                zh: `嘿，一起去打${bossCn}吗？`,
                ja: '一緒に{foe}に挑もう！',
                ko: '같이 {foe} 잡아 볼래?',
                foe: bossCn,
            }
            : {
                en: `yo u doing ${curEn} too? team up?`,
                zh: `你也在打${curCn}吗？组个队？`,
                ja: '君も{foe}を倒すの？組もうよ！',
                ko: '너도 {foe} 잡아? 같이 할래?',
                zhHint: `u doing ${curEn} too? team up?`,
                foe: curCn,
            };
        return fmt(chosen);
    }

    // Default: plaza chatter reflecting ahead / same / behind quest pace with human variety
    const pool = [];
    if (pace === 'ahead') {
        pool.push(
            {
                en: `moving on to ${aheadEn} now, anyone coming?`,
                zh: `我先去打${aheadCn}了，有人一起吗？`,
                ja: '次は{foe}だよ。誰か来る？',
                ko: '다음은 {foe} 차례야. 같이 갈 사람?',
                foe: aheadCn,
            },
            {
                en: `anyone wanna try ${bossEn} with me?`,
                zh: `有人想一起去试试打${bossCn}吗？`,
                ja: '誰か{foe}に挑まない？',
                ko: '나랑 {foe} 잡을 사람?',
                foe: bossCn,
            },
        );
    } else if (pace === 'behind') {
        pool.push(
            {
                en: `ugh i still need ${curEn}, wait up`,
                zh: `哎我还没打完${curCn}呢，等等我`,
                ja: '待って！まだ{foe}を倒してないよ。',
                ko: '기다려! 나 아직 {foe} 못 잡았어.',
                foe: curCn,
            },
            {
                en: `if u start ${curEn} lemme join ok?`,
                zh: `你要开打${curCn}的话拉我一下呀`,
                ja: '{foe}と戦うなら呼んでね！',
                ko: '{foe} 잡을 때 불러 줘!',
                foe: curCn,
            },
        );
    } else {
        pool.push({
            en: `u on ${curEn} too? wanna team up`,
            zh: `你也在打${curCn}吗？一起组队呗`,
            ja: '君も{foe}を倒すの？一緒にどう？',
            ko: '너도 {foe} 잡아? 같이 할래?',
            foe: curCn,
        });
        if (npcName) {
            pool.push({
                en: `gotta go talk to ${npcName} first, then ${curEn}`,
                zh: `我先去找${npcName}接一下任务，再去打${curCn}`,
                ja: '先に話を聞いてから{foe}に挑むよ。',
                ko: '먼저 이야기하고 {foe} 잡으러 갈게.',
                zhHint: `gotta talk to ${npcName} first, then ${curEn}`,
                foe: curCn,
            });
        }
    }
    return fmt(pick(pool));
}
