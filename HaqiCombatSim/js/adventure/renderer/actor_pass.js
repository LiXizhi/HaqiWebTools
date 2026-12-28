import { catalogTracksMonster } from '../../adventure_catalog_quests_core.js';
import { cityEntranceAppearance } from '../../adventure_city_dungeons_core.js';
import { npcCharacter } from '../../adventure_city_people_core.js';
import { createCompanion, stepCompanion, selectCompanionId, selectSocialPetId } from '../../adventure_companion_core.js';
import { currentQuest, questState, questProgress } from '../../adventure_core.js';
import { earthBoatAt, earthBoatRiderPose } from '../../adventure_earth_boat_core.js';
import { earthCityNpcMarker } from '../../adventure_earth_city_config_core.js';
import { activeAdventureHonor } from '../../adventure_honors_core.js';
import { magicStarStatus } from '../../adventure_magic_star_core.js';
import { monsterScenePositions, stepMonsterWander, monsterTerritoryWarning, monsterSceneParams } from '../../adventure_monster_motion_core.js';
import { createMotionTrail, motionStyle, drawMotionTrail, drawMotionAccessory } from '../../adventure_motion_effects.js';
import { sceneMountSave } from '../../adventure_mounts_core.js';
import { npcPurpose } from '../../adventure_npc_core.js';
import { petDisplayScale } from '../../adventure_pet_interactions_core.js';
import { petAppearanceStage } from '../../adventure_pets_core.js';
import { presenceLanguageLabel } from '../../adventure_presence_core.js';
import { createSignpostPainter } from '../../adventure_signposts.js';
import { socialGesturePose, socialHeadAnchor } from '../../adventure_social_actions_core.js';
import { heroSocialLookPeers } from '../../adventure_social_motion_core.js';
import { drawMagicStar, starCompanionVisible } from '../../adventure_star.js';
import { createStarFollower } from '../../adventure_star_motion_core.js';
import { createWorldViewQuery, walkable } from '../../adventure_world_core.js';
import { createHeroActor, updateHeroActor } from '../../hero_pose_core.js';
import { islandCompanionNavigation } from '../../island_companion_navigation.js';
import { tr } from '../../locale_runtime.js';
import { openingJourneyScene, openingGuideAnchor, OPENING_PET } from '../../opening_journey_core.js';
import {
    isPointOnRingDisk,
    spectatorFacingToward,
    spectatorPetSpotOutsideRing,
    spectatorSpotOutsideRing,
} from '../../open_ring_core.js';
import { hashSeed } from '../../rng_core.js';
import { mergeSceneObjects } from '../../scene_order_core.js';
import { petIdleLift } from '../../views/adventure/view_adventure_pet_mood.js';
import { speechPlacement } from '../../views/adventure/view_actor_speech.js';
import { drawSocialPet } from '../../views/adventure/view_adventure_pet_social.js';
import { drawCityHotspot } from '../../views/adventure/view_city_dungeon.js';
import { drawDungeonEntrance } from '../../views/adventure/view_dungeon_entrance.js';
import { drawEarthBoatRider } from '../../views/adventure/view_earth_boat.js';
import { drawForestCommissionSite } from '../../views/adventure/view_forest_scene.js';
import { drawForgeCommissionSite } from '../../views/adventure/view_forge_scene.js';
import { drawLaterIslandRestoration } from '../../views/adventure/view_later_islands_scene.js';
import { drawMemoryNode } from '../../hanzi/view_hanzi_memory.js';
import { drawHanziSignPlaque, drawHanziLandmarkRestoration } from '../../hanzi/view_hanzi_scene.js';
import { drawMonsterTerritory } from '../../views/adventure/view_monster_territory.js';
import { PLATE, ellipse, text, plate, circleRune } from './primitives.js';

export function createActorPass({
    assets,
    ctx,
    cam,
    reducedMotion,
    shadow,
    avatar,
    monster,
    creature,
    starAnchor,
    campToys,
    interactionFeedback,
    terrain,
    openRingPass = null,
}) {
    const worldView = createWorldViewQuery();
    const drawSignpost = createSignpostPainter();
    const motionTrail = createMotionTrail();
    const starFollower = createStarFollower();
    const socialFx = new Map();
    let lastMonsterTime = null;
    let lastPetTime = null;
    let heroActor = null;
    let heroPrevious = null;
    let heroScope = null;
    let heroIdentity = null;
    let localActor = null;
    let localPrevious = null;
    let localScope = null;
    let localIdentity = null;
    let companion = null;
    let companionId = null;
    let companionWorld = null;
    let companionSave = null;

    function drawGesture(o, pose, {options, frame}) {
        const head = socialHeadAnchor(o);
        const {speechHud, spectatedRing, socialGesture} = options;
        if (socialGesture.action !== 'clap' || !spectatedRing || !speechHud) {
            text(ctx, pose.icon, head.x, head.y + 9, 27, '#fff');
            return;
        }
        // A short landscape screen puts the tracker over both heads. Use
        // the outer shoulder if needed and reserve the icon for speech layout.
        const {scale} = cam;
        const size = 30 * scale;
        const x = (o.x - cam.x) * scale, y = (o.y - cam.y) * scale;
        const face = {x:x-23*scale, y:y-80*scale, width:46*scale, height:76*scale};
        const {sideStep} = socialGesture;
        const side = (sideStep && sideStep.to.x < sideStep.anchor.x ? -1 : 1) * (o.kind === 'hero' ? -1 : 1);
        const anchor = {x:x+side*42*scale, y:y-38*scale+3};
        const box = speechPlacement(anchor, {width:size, height:size}, {width:frame.w, height:frame.h},
            [...speechHud.hudRects, face], 3);
        if (!box || Math.hypot(box.x + size/2 - x, box.y + size/2 - y) > 120*scale) return;
        speechHud.hudRects.push(box, face);
        ctx.textBaseline = 'middle';
        text(ctx, pose.icon, cam.x+(box.x+size/2)/scale, cam.y+(box.y+size/2)/scale, 27, '#fff');
    }

    function drawObject(o, state) {
        const { world, save, time, frame, options, visualSave, heroPose, localPose, star, starLevel, motion, streetFocus, petId } = state;
        const { w, t, gestureAt, markerFor, forestScene, hanziScene, laterScene } = frame;
        const {
            localSecondMoving = false,
            graphics = { particles: true, trails: true },
            socialGesture = null,
            petScene = null,
            socialActors = [],
            inParty = false,
            moving = false,
            title = false,
            teleportEffect = null,
            fishingPose = null,
            motionHidden = false,
        } = options;

        if (o.kind === 'ring-unit') {
            openRingPass?.drawRingUnit(o, { save, time });
            return;
        }
        if (o.kind === 'ring-incoming') {
            openRingPass?.drawIncomingAlly(o, { time });
            return;
        }
        if (o.kind === 'hanzi-memory') {
            drawMemoryNode(ctx, o, time, world.memoryArt);
            return;
        }
        if (o.kind === 'hanzi-sign') {
            drawHanziSignPlaque(ctx, o, t, reducedMotion.matches);
            return;
        }
        if (o.kind.startsWith('street')) {
            terrain.streetPainter.draw(ctx, o, save.position, streetFocus);
            return;
        }
        if (o.x < cam.x - 200 || o.x > cam.x + w / cam.scale + 200 || o.y < cam.y - 50 || o.y > cam.y + frame.h / cam.scale + 230) {
            return;
        }
        if (o.kind === 'opening-companion') {
            const hop = reducedMotion.matches ? 0 : Math.sin(t * (o.free ? 4 : 2)) * 2;
            shadow(ctx, o.x, o.y, 17);
            assets.drawPet(ctx, OPENING_PET, 0, o.x - 32, o.y - 60 - hop, 64, 64);
            plate(ctx, o.label, o.x, o.y + 18, PLATE.place);
            if (o.free) circleRune(ctx, o.x, o.y, 22, t, '#9dce8c');
            return;
        }
        if (o.kind === 'pet-social') {
            ctx.save();
            ctx.globalAlpha *= o.row.sceneOpacity ?? 1;
            drawSocialPet(ctx, assets, o.row, petScene?.effects || [], time, reducedMotion.matches, petScene?.now);
            ctx.restore();
            return;
        }
        if (o.kind === 'tree') {
            ctx.save();
            if (Math.abs(save.position.x - o.x) < o.size * 0.4 && save.position.y < o.y && save.position.y > o.y - o.size * 0.85) {
                ctx.globalAlpha = 0.52;
            }
            const custom = (world.isEarth && world.drawEarthDecoration?.(ctx, o)) || terrain.drawCustomTree(ctx, o, world);
            if (!custom && !world.isEarth) assets.tile(ctx, 'sprites', o.tile, o.x - o.size / 2, o.y - o.size + 10, o.size, o.size);
            ctx.restore();
            if (!world.isEarth && !o.snow && assets.sceneryTile) {
                const variant = Math.abs(Math.round(o.x * 7 + o.y * 13)) % 8;
                const size = o.size * 0.36;
                assets.sceneryTile(ctx, 8 + variant, o.x + o.size * 0.18, o.y - size + 14, size, size);
            }
            return;
        }
        if (o.kind === 'building') {
            ctx.save();
            if (!(fishingPose && o.frame === 'harbor') && (o.atlas || world.zone === 'town') && Math.abs(save.position.x - o.x) < o.w * 0.5 && save.position.y < o.y && save.position.y > o.y - o.h) {
                ctx.globalAlpha = 0.52;
            }
            const bob = o.frame === 'boat' && !reducedMotion.matches ? Math.sin(t * 1.4 + o.x) * 2 : 0;
            const scale = o.atlas === 'camp' && o.frame !== 'harbor' ? 1.22 : (world.zone === 'hanzi' && o.frame === 'harbor' ? 1.45 : 1);
            const dw = o.w * scale;
            const dh = o.h * scale;
            const drawAtlas = world.zone === 'hanzi' && o.frame === 'harbor' ? 'hanziHarbor' : o.atlas;
            let drawn = world.isEarth
                ? world.drawEarthBuilding?.(ctx, o)
                : drawAtlas && assets.buildingArt?.draw(ctx, drawAtlas, o.frame, o.x - dw / 2, o.y - dh + bob, dw, dh);
            if (!drawn && !o.atlas && world.zone === 'town') {
                if (Math.hypot(o.x - 3500, o.y - 2710) < 120) {
                    drawn = assets.environmentArt?.draw(ctx, 'islandLandmarks', 'townCastle', o.x - o.w * 0.74, o.y - o.h * 1.42, o.w * 1.48, o.h * 1.45);
                } else if (Math.hypot(o.x - 1540, o.y - 2780) < 120) {
                    drawn = assets.environmentArt?.draw(ctx, 'islandLandmarks', 'townWindmill', o.x - o.w * 0.7, o.y - o.h * 1.36, o.w * 1.4, o.h * 1.4);
                } else {
                    drawn = assets.buildingArt?.draw(ctx, 'town', o.tile === 6 ? 'tower' : 'village', o.x - o.w * 0.62, o.y - o.h * 1.18, o.w * 1.24, o.h * 1.2);
                }
            }
            if (!drawn && !o.decorationOnly && !world.isEarth) assets.tile(ctx, 'sprites', o.tile, o.x - o.w / 2, o.y - o.h, o.w, o.h);
            ctx.restore();
            return;
        }
        if (o.kind === 'landmark') {
            if (world.languageQuestTarget?.kind === 'landmark' && world.languageQuestTarget.id === o.id) {
                plate(ctx, '语言任务 · ' + o.name, o.x, o.y - 35, { ...PLATE.place, text: '#fff1a3' });
            }
            if (o.forgeSite) {
                drawForgeCommissionSite(ctx, assets, o, save.forgeCommission?.phase, (label, x, y, active) =>
                    plate(ctx, label, x, y, active ? { ...PLATE.place, text: '#fff1a3', stroke: '#d9bd65' } : PLATE.place));
            } else if (o.forestSite) {
                drawForestCommissionSite(ctx, assets, o, forestScene?.sites[o.id], (label, x, y, active) =>
                    plate(ctx, label, x, y, active ? { ...PLATE.place, text: '#fff1a3', stroke: '#d9bd65' } : PLATE.place));
                if (forestScene?.sites[o.id]?.active) circleRune(ctx, o.x, o.y, 32, reducedMotion.matches ? 0 : t, '#e9d69a');
            } else if (o.dungeonId && !o.cityDungeon) {
                drawDungeonEntrance(ctx, o, t, reducedMotion.matches, assets.entranceArt);
            } else if (o.cityHotspot && !o.streetArt) {
                drawCityHotspot(ctx, o);
            } else if (!world.isEarth && !o.cityDungeon && !o.streetArt) {
                drawSignpost(ctx, o.name, o.x, o.y);
                if (hanziScene?.landmarks[o.name]) {
                    drawHanziLandmarkRestoration(
                        ctx,
                        o,
                        hanziScene.landmarks[o.name],
                        t,
                        { reduced: reducedMotion.matches, low: !!graphics.low },
                        (label, lx, ly, highlight) => plate(ctx, label, lx, ly, highlight ? { ...PLATE.place, text: '#fff1a3', stroke: '#d9bd65' } : PLATE.place),
                    );
                } else if (laterScene?.landmarks[o.name]) {
                    drawLaterIslandRestoration(
                        ctx,
                        o,
                        laterScene.landmarks[o.name],
                        t,
                        { reduced: reducedMotion.matches, low: !!graphics.low },
                        (label, lx, ly, highlight) => plate(ctx, label, lx, ly, highlight ? { ...PLATE.place, text: '#fff1a3', stroke: '#d9bd65' } : PLATE.place),
                    );
                }
            }
            if (o.cityDungeon && !world.isEarth) {
                const art = cityEntranceAppearance(o.cityLevel, o.cityNodeEntrance);
                plate(ctx, o.name, o.x, o.y - art.h / 2 - 17, { ...PLATE.place, text: art.color });
            } else if (!world.isEarth && o.cityHotspot) {
                plate(ctx, o.name, o.x, o.y + 32);
            }
            return;
        }
        if (o.kind === 'camp-toy') {
            const peer = options.localSecond?.position;
            const near = Math.hypot(o.x - save.position.x, o.y - save.position.y) < 120 ||
                !!peer && Math.hypot(o.x - peer.x, o.y - peer.y) < 120;
            campToys.draw(ctx, o, time, { reduced: reducedMotion.matches, near });
            return;
        }
        if (o.kind === 'npc') {
            shadow(ctx, o.x, o.y, 25);
            const dragon = [36211, 30112].includes(o.id);
            const sw = dragon ? 100 : 64;
            const sh = dragon ? 104 : 86;
            const response = interactionFeedback.npcPose(o, save.position, time);
            ctx.save();
            ctx.translate(0, -response.lift);
            if (response.glow) {
                ctx.shadowColor = '#fff0ad';
                ctx.shadowBlur = graphics.low ? 4 : 10;
            }
            const character = npcCharacter(o, assets.hero?.manifest, world.isCityDungeon === true);
            const npcFacing = o.spectateFacing !== undefined ? o.spectateFacing : response.facing;
            if (character) avatar(ctx, { ...character, facing: npcFacing }, o.x, o.y, t, false, 1, false);
            else if (!assets.draw(ctx, o.portrait, o.x - sw / 2, o.y - sh + Math.sin(t * 1.6 + o.id) * 1.5, sw, sh, true, false)) {
                ellipse(ctx, o.x, o.y - 27, 19, 28, '#668b76');
                ellipse(ctx, o.x, o.y - 65, 14, 16, '#efd6ad');
            }
            ctx.restore();
            const purpose = npcPurpose(assets.content, o);
            plate(ctx, purpose ? `${tr(o.name)} · ${tr(purpose.role)}` : o.name, o.x, o.y + 19, PLATE.npc);
            const forestNpc = forestScene?.phase !== 'done' && forestScene?.goal.kind === 'npc' && forestScene.goal.id === o.id;
            const marker = world.languageQuestTarget?.kind === 'npc' && world.languageQuestTarget.id === o.id
                ? '!'
                : o.earthNpc
                    ? earthCityNpcMarker(save, world.city, o.id)
                    : markerFor(o.id) || (forestNpc ? (forestScene.phase === 'report' ? '?' : '!') : null);
            if (marker) text(ctx, marker, o.x, o.y - sh - 8 + Math.sin(t * 3) * 3, 29, '#fff1a3');
            const sceneNote = forestScene?.npcs[o.id] || world.hanziScene?.npcs[o.id] || world.laterScene?.npcs[o.id];
            if (sceneNote && Math.hypot(o.x - save.position.x, o.y - save.position.y) < 165) {
                plate(ctx, sceneNote, o.x, o.y - sh - 35, PLATE.place);
            }
            return;
        }
        if (o.kind === 'mob') {
            ctx.save();
            ctx.globalAlpha *= o.sceneState?.opacity ?? 1;
            const m = o.monster || assets.content.monsters[o.monsterId] || { name: '缺失怪物' };
            monster(ctx, m, o.x, o.y, t, o.scale, o);
            const q = currentQuest(save, assets.content);
            const goal = q && questProgress(save, q).find(g => g.kind === 'defeat' && g.id === m.goalId && g.value < g.count);
            const trackedMob = (o.monsterIds || [o.monsterId]).some(id => catalogTracksMonster(save, assets.content, assets.content.monsters[id]));
            if (o.index === 0) {
                const purpose = o.blocked?.length ? '待迁移' : goal && questState(save, q.id).accepted ? '任务目标' : trackedMob ? '任务追踪' : '练习战术';
                plate(ctx, tr(m.name) + (o.monster ? ` · ${m.level}级` : '') + (o.groupSize > 1 ? ` · ${tr(`${o.groupSize}只`)}` : '') + ` · ${tr(purpose)}`, o.x, o.y + 18, PLATE.mob);
            }
            if (o.mode === 'warning') {
                const progress = 1 - o.alertRemaining / o.alertDuration;
                const pop = reducedMotion.matches ? 1 : 0.8 + Math.min(1, progress * 6) * 0.2 + Math.sin(progress * Math.PI * 4) * 0.06;
                ctx.save();
                ctx.translate(o.x, o.y - 104 * o.scale - 22);
                ctx.scale(pop, pop);
                ellipse(ctx, 0, 0, 13, 13, '#fff4ce');
                ctx.strokeStyle = '#a43b2a';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(0, 0, 13, 0, Math.PI * 2);
                ctx.stroke();
                ctx.strokeStyle = '#ff7953';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(0, 0, 17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
                ctx.stroke();
                text(ctx, '!', 0, 7, 23, '#a43b2a');
                ctx.restore();
            } else if ((goal && questState(save, q.id).accepted) || trackedMob) {
                text(ctx, '◇', o.x, o.y - 90 + Math.sin(t * 3) * 3, 25, '#fff2a9');
            }
            ctx.restore();
            return;
        }
        if (o.kind === 'remote-player') {
            const peer = o.peer;
            const spectating = o.spectateFacing !== undefined;
            const peerFacing = spectating ? o.spectateFacing : peer.facing;
            const peerMoving = spectating ? false : peer.moving;
            ctx.save();
            ctx.filter = 'saturate(1.12) hue-rotate(8deg)';
            const nameY = avatar(ctx, { ...peer.profile, facing: peerFacing, mountId: null }, o.x, o.y, t, peerMoving, 1, false);
            ctx.restore();
            plate(ctx, peer.profile.name || '哈奇玩家', o.x, nameY + 16, { ...PLATE.social, text: '#a5e8ff' });
            const invite = peer.profile.trail?.phase === 'open';
            plate(ctx, peer.roam || (invite ? '星愿寻宝 · 等语伴' : presenceLanguageLabel(peer.profile.native)), o.x, nameY + 40, { ...PLATE.social, text: '#c5eaf4' });
            return;
        }
        if (o.kind === 'social') {
            const a = o.actor;
            const p = a.profile;
            const fx = o.fx;
            const pose = fx?.poseOut;
            const spectating = o.spectateFacing !== undefined;
            const socialFacing = spectating ? o.spectateFacing : (pose?.facing ?? a.facing);
            const socialMoving = spectating ? false : a.moving;
            const socialPose = spectating ? null : (pose || null);
            const gesturePose = socialGesturePose(socialGesture, p.id, gestureAt, reducedMotion.matches);
            ctx.save();
            ctx.globalAlpha *= a.sceneOpacity ?? 1;
            ctx.translate(0, -(gesturePose?.hop || 0));
            if (graphics.trails && fx?.motion && !title && !motionHidden && !spectating) drawMotionAccessory(ctx, fx.motion, o, time, reducedMotion.matches);
            const onBoat = drawEarthBoatRider(ctx, assets, world, o, socialFacing, (x, y) =>
                avatar(ctx, { ...p, mountId: null, facing: socialFacing }, x, y, 0, false, 1, false, earthBoatRiderPose(socialPose, socialFacing)));
            const nameY = onBoat
                ? o.y + 32
                : avatar(ctx, { ...p, mountId: null, facing: socialFacing }, o.x, o.y, t, socialMoving, 1, false, socialPose);
            if (graphics.trails && fx?.motion && !title && !motionHidden && !spectating) drawMotionAccessory(ctx, fx.motion, o, time, reducedMotion.matches, true);
            plate(ctx, p.sceneLabel || p.name, o.x, nameY + 16, PLATE.social);
            plate(ctx, presenceLanguageLabel(p.native), o.x, nameY + 40, PLATE.social);
            if (gesturePose) drawGesture(o, gesturePose, state);
            ctx.restore();
            return;
        }
        if (o.kind === 'social-pet') {
            const fx = o.fx;
            const id = fx.petId;
            const pet = fx.companion;
            const spectating = o.spectatePetFacing !== undefined;
            const petFacing = spectating ? o.spectatePetFacing : pet.facing;
            const hop = reducedMotion.matches ? 0 : (!spectating && pet.moving) ? Math.abs(Math.sin(pet.phase)) * 5 : petIdleLift(time, reducedMotion.matches);
            ctx.save();
            ctx.globalAlpha *= o.actor.sceneOpacity ?? 1;
            shadow(ctx, o.x, o.y, 18);
            ctx.translate(o.x, o.y);
            ctx.scale(petFacing, 1);
            const drawn = assets.content.pets?.[id]?.art && assets.drawPet(ctx, id, 0, -32, -60 - hop, 64, 64);
            if (!drawn) creature(ctx, 'pet', 0, -hop, t, 0.36, false);
            ctx.restore();
            return;
        }
        if (o.kind === 'local-player') {
            const pose = socialGesturePose(socialGesture, 'local-hero-1', gestureAt, reducedMotion.matches);
            ctx.save();
            ctx.translate(0, -(pose?.hop || 0));
            const peerVisualSave = sceneMountSave(
                earthBoatAt(world, o.x, o.y) ? { ...o.save, mountId: null } : o.save,
                { inParty: inParty || socialActors.some(actor => actor.inParty) },
            );
            const onBoat = drawEarthBoatRider(ctx, assets, world, o, localPose.facing, (x, y) =>
                avatar(ctx, { ...peerVisualSave, mountId: null, facing: localPose.facing }, x, y, 0, false, 1, true, earthBoatRiderPose(localPose, localPose.facing)));
            if (!onBoat) avatar(ctx, { ...peerVisualSave, facing: localPose.facing }, o.x, o.y, t, localSecondMoving || localPose.moving, 1, true, localPose);
            plate(ctx, o.save.name, o.x, o.y + (onBoat ? 50 : 20), PLATE.hero);
            if (pose) {
                const head = socialHeadAnchor(o);
                text(ctx, pose.icon, head.x, head.y + 9, 27, '#fff');
            }
            ctx.restore();
            return;
        }
        if (o.kind === 'hero') {
            const gesturePose = socialGesturePose(socialGesture, 'hero', gestureAt, reducedMotion.matches);
            ctx.save();
            ctx.translate(0, -(gesturePose?.hop || 0));
            if (!star.front) drawMagicStar(ctx, star, assets, starLevel);
            if (graphics.trails) circleRune(ctx, o.x, o.y + 2, 24, t, '#f7e6a088');
            let nameY;
            if (drawEarthBoatRider(ctx, assets, world, o, save.facing || 0, (x, y) =>
                avatar(ctx, { ...visualSave, mountId: null, facing: save.facing || 0 }, x, y, 0, false, 1, true, earthBoatRiderPose(heroPose, save.facing || 0)))) {
                nameY = o.y + 50;
            } else if (fishingPose) {
                ctx.save();
                ctx.translate(o.x, o.y - fishingPose.lift);
                ctx.rotate(fishingPose.lean);
                avatar(ctx, { ...save, mountId: null, facing: fishingPose.facing }, 0, 0, t, false);
                ctx.restore();
                nameY = o.y + 21;
            } else {
                if (graphics.trails && !title && !motionHidden && !teleportEffect) drawMotionAccessory(ctx, motion, o, time, reducedMotion.matches);
                const response = interactionFeedback.heroPose(time);
                ctx.save();
                ctx.translate(o.x, o.y);
                ctx.scale(response.x, response.y);
                ctx.translate(-o.x, -o.y);
                const heroBottom = avatar(ctx, { ...visualSave, facing: heroPose.facing }, o.x, o.y, t, moving, 1, true, heroPose);
                ctx.restore();
                if (graphics.trails && !title && !motionHidden && !teleportEffect) drawMotionAccessory(ctx, motion, o, time, reducedMotion.matches, true);
                nameY = heroBottom + 21;
            }
            if (star.front) drawMagicStar(ctx, star, assets, starLevel);
            if (!title) {
                plate(ctx, save.name, o.x, nameY, PLATE.hero);
                const honor = (save.tacticsRecord || save.dungeonChallengeRecords || save.tacticsChallenges) ? activeAdventureHonor(save) : null;
                if (honor) plate(ctx, '「' + honor.title + '」', o.x, nameY + 21, PLATE.npc);
            }
            if (gesturePose) drawGesture(o, gesturePose, state);
            ctx.restore();
            return;
        }
        if (o.kind === 'pet') {
            const pet = save.pets?.[petId];
            const id = pet?.speciesId || petId;
            const hop = reducedMotion.matches ? 0 : companion.moving ? Math.abs(Math.sin(companion.phase)) * 5 : petIdleLift(time, reducedMotion.matches);
            shadow(ctx, o.x, o.y, 18);
            ctx.save();
            ctx.translate(o.x, o.y);
            ctx.scale(companion.facing, 1);
            const drawn = assets.content.pets?.[id]?.art && assets.drawPet(ctx, id, pet ? petAppearanceStage(pet, assets.content) : 0, -32, -60 - hop, 64, 64);
            if (!drawn) creature(ctx, 'pet', 0, -hop, t, 0.36, false);
            ctx.restore();
        }
    }

    function draw({ world, save, time, frame, options, coldTiles, openRingScene = null }) {
        const { w, h, dpr, t, viewport, viewRect, mark } = frame;
        const {
            localSecond = null,
            localSecondMoving = false,
            localFollowing = false,
            gatheringPets = [],
            graphics = { particles: true, trails: true },
            petScene = null,
            socialActors = [],
            remotePlayers = [],
            inParty = false,
            moving = false,
            title = false,
            teleportEffect = null,
            fishingPose = null,
            membership = {},
            motionHidden = false,
            hideLocalActors = false,
            monstersPaused = false,
        } = options;

        const identity = save.name + ':' + save.appearance + ':' + save.seed;
        if (!heroActor || heroScope !== world || heroIdentity !== identity || !heroPrevious || time - heroPrevious.time > 1000 || Math.hypot(save.position.x - heroPrevious.x, save.position.y - heroPrevious.y) > 100) {
            heroActor = createHeroActor(Number(save.seed) || 7419);
            heroActor.facing = save.facing || 0;
            heroActor.head = [0, 4, 12, 8][heroActor.facing];
            heroPrevious = { ...save.position, time };
            heroScope = world;
            heroIdentity = identity;
        }
        const turnableSocial = heroSocialLookPeers(socialActors, { inParty: inParty || !!save.coopRun });
        if (localSecond && !title && !localFollowing && !localSecondMoving) {
            turnableSocial.push({ id: 'local-hero-1', ...localSecond.position });
        }
        const step = options.socialGesture?.sideStep;
        if (step && !moving && step.anchor.x === save.position.x && step.anchor.y === save.position.y) {
            const partner = socialActors.find(a => a.inParty && a.profile.id === step.id);
            if (partner) turnableSocial.push({id:step.id, ...partner.position});
        }
        // Idle gaze follows a public interaction, never a hidden clue. The
        // normal pose update still gives movement and mutual looks priority.
        const echo = options.echoSpring;
        const landmark = echo?.focus && (echo.phase === 'sign' ? 'fireflies' : echo.landmark);
        const gazeTargets = landmark ? campToys.rows.filter(row => row.id === landmark) : world.npcs;
        const heroPose = updateHeroActor(heroActor, {
            id: 'hero',
            dx: save.position.x - heroPrevious.x,
            dy: save.position.y - heroPrevious.y,
            x: save.position.x,
            y: save.position.y,
            time: t,
            facing: save.facing || 0,
            lookPeers: turnableSocial,
            npcs: gazeTargets,
            reducedMotion: reducedMotion.matches,
        });
        heroPrevious = { ...save.position, time };

        let localPose = null;
        if (localSecond && !title) {
            const peerIdentity = localSecond.name + ':' + localSecond.appearance + ':' + localSecond.seed;
            if (!localActor || localScope !== world || localIdentity !== peerIdentity || !localPrevious || time - localPrevious.time > 1000 || Math.hypot(localSecond.position.x - localPrevious.x, localSecond.position.y - localPrevious.y) > 100) {
                localActor = createHeroActor(Number(localSecond.seed) || 7419);
                localActor.facing = localSecond.facing || 0;
                localActor.head = [0, 4, 12, 8][localActor.facing];
                localPrevious = { ...localSecond.position, time };
                localScope = world;
                localIdentity = peerIdentity;
            }
            const peers = heroSocialLookPeers(socialActors, { inParty: inParty || !!save.coopRun });
            if (!localFollowing && !moving) peers.push({ id: 'hero', ...save.position });
            localPose = updateHeroActor(localActor, {
                id: 'local-hero-1',
                dx: localSecond.position.x - localPrevious.x,
                dy: localSecond.position.y - localPrevious.y,
                ...localSecond.position,
                time: t,
                facing: localSecond.facing || 0,
                lookPeers: peers,
                npcs: gazeTargets,
                reducedMotion: reducedMotion.matches,
            });
            localPrevious = { ...localSecond.position, time };
        } else {
            localActor = null;
            localPrevious = null;
        }

        const visualSave = sceneMountSave(
            earthBoatAt(world, save.position.x, save.position.y) ? { ...save, mountId: null } : save,
            { inParty: inParty || socialActors.some(actor => actor.inParty) },
        );
        const style = motionStyle(visualSave, membership);
        style.pose = { ...style.pose, facing: heroPose.facing, visualHead: heroPose.head, visualBreath: { ...heroPose.breath } };
        const motion = motionTrail.step(save.position, time, style, {
            moving,
            scope: world,
            reducedMotion: reducedMotion.matches,
            hidden: !graphics.trails || title || motionHidden || !!fishingPose || !!teleportEffect,
        });
        const star = starFollower.step(starAnchor({ ...visualSave, facing: heroPose.facing }, t, moving), time, {
            enabled: starCompanionVisible(save, motion.style, { title, motionHidden, fishingPose: !!fishingPose, teleportEffect: !!teleportEffect }),
            reducedMotion: reducedMotion.matches,
            scope: world,
        });
        const starLevel = magicStarStatus(membership, Date.now()).level;
        drawMotionTrail(ctx, motion, time, (c, p) => avatar(c, p.pose, p.x, p.y, p.born / 1000, true, 1, false));

        const monsterRadius = monsterSceneParams(world).territoryRadius;
        const padding = Math.max(320, monsterRadius + 110);
        const queryRect = { x: cam.x - padding, y: cam.y - padding, w: w / cam.scale + padding * 2, h: h / cam.scale + padding * 2 };
        const nearby = worldView.query(world, queryRect);
        const monsterDt = lastMonsterTime !== null && time - lastMonsterTime < 250 ? (time - lastMonsterTime) / 1000 : 0;
        lastMonsterTime = time;

        let objects = [];
        const scenery = [];
        const monsterWorld = world.isEarth ? { ...world, earthBoating: false } : world;
        for (const o of nearby) {
            if (world.isEarth && (o.x < queryRect.x || o.x > queryRect.x + queryRect.w || o.y < queryRect.y || o.y > queryRect.y + queryRect.h)) continue;
            if (o.kind === 'tree' && world.isEarth && world.earthDecorationBaked?.(o)) continue;
            if (o.kind !== 'mob') {
                scenery.push(o);
                continue;
            }
            if (openRingScene?.hiddenEncounterIds?.has(o.id)) continue;
            stepMonsterWander(world, o, monsterDt, viewport, {
                enabled: !title && !motionHidden && !monstersPaused,
                ambient: !reducedMotion.matches,
                hero: save.position,
                canWalk: (x, y) => walkable(monsterWorld, x, y),
            });
            const warning = !title && !motionHidden && monsterTerritoryWarning(world, o, save.position);
            if (warning) drawMonsterTerritory(ctx, o, save.position, monsterSceneParams(world), t, reducedMotion.matches);
            if (!o.hidden) {
                for (const pose of monsterScenePositions(world, o)) {
                    objects.push({ ...o, ...pose, monsterIds: null, groupSize: o.monsterIds?.length || 1 });
                }
            }
        }
        if (!title && (!localSecond || options.echoSpring)) objects.push(...campToys.rows);
        if (!save.observer && !openRingScene?.hideHeroInWorld) objects.push({ ...save.position, kind: 'hero' });
        if (openRingScene?.ringObjects?.length) objects.push(...openRingScene.ringObjects);
        const openingActor = !title && !localSecond && openingJourneyScene(save, world.npcs.find(n => n.id === 36201));
        if (openingActor) {
            if (!walkable(world, openingActor.x, openingActor.y)) {
                const npc = world.npcs.find(n => n.id === 36201);
                openingActor.x = npc.x;
                openingActor.y = npc.y + 12;
            }
            objects.push({ ...openingActor, kind: 'opening-companion' });
        }
        if (localSecond && !title) objects.push({ ...localSecond.position, kind: 'local-player', save: localSecond });

        const petId = selectCompanionId(save, assets.content);
        if (petId && !petScene) {
            if (!companion || companionId !== petId || companionWorld !== world || companionSave !== save) {
                companion = createCompanion(world, save.position, `${save.seed}:${world.zone}:${petId}`);
                companionId = petId;
                companionWorld = world;
                companionSave = save;
                lastPetTime = time;
            }
            const lead = openingGuideAnchor(save, world.npcs.find(n => n.id === 36201));
            stepCompanion(companion, world, lead || save.position, (time - lastPetTime) / 1000, {
                deferSearch: coldTiles > 0,
                inParty,
                ...islandCompanionNavigation.options(companion, world, () => companionWorld === world && companionSave === save),
            });
            if (!gatheringPets.some(row => row.pet.id === petId)) objects.push({ ...companion.position, kind: 'pet' });
        } else {
            companion = petScene?.pets.find(row => row.pet.id === petId) || null;
        }
        lastPetTime = time;

        for (const peer of remotePlayers) {
            if (openRingScene?.activePlayerRing?.helperId===peer.id || openRingScene?.visibleRings?.some(r=>r.live && (r.hostId===peer.id || r.helperId===peer.id))) continue;
            if (
                !title
                && peer.position.x >= viewRect.x - 80
                && peer.position.x <= viewRect.x + viewRect.w + 80
                && peer.position.y >= viewRect.y - 80
                && peer.position.y <= viewRect.y + viewRect.h + 80
            ) {
                objects.push({ ...peer.position, kind: 'remote-player', peer });
            }
        }

        const liveSocial = new Set();
        const lookables = [
            { id: 'hero', x: save.position.x, y: save.position.y, moving },
            ...(localSecond && !title ? [{ id: 'local-hero-1', ...localSecond.position, moving: localSecondMoving }] : []),
            ...socialActors.map(a => ({ id: a.profile.id, x: a.position.x, y: a.position.y, moving: !!a.moving })),
        ];
        for (const actor of socialActors) {
            if (openRingScene?.hiddenSocialIds?.has(actor.profile.id)) continue;
            liveSocial.add(actor.profile.id);
            const onScreen = actor.position.x >= viewRect.x && actor.position.x <= viewRect.x + viewRect.w
                && actor.position.y >= viewRect.y && actor.position.y <= viewRect.y + viewRect.h;
            let fx = socialFx.get(actor.profile.id);
            const petSpecies = selectSocialPetId(actor.profile, assets.content);
            if (!fx || fx.world !== world || fx.petId !== petSpecies) {
                const pose = createHeroActor(hashSeed(actor.profile.id));
                pose.facing = actor.facing;
                pose.head = [0, 4, 12, 8][pose.facing];
                fx = {
                    petId: petSpecies,
                    world,
                    companion: createCompanion(world, actor.position, `${actor.profile.id}:${world.zone}:${petSpecies}`),
                    trail: createMotionTrail(hashSeed(actor.profile.id)),
                    pose,
                    lastPos: { ...actor.position },
                    lastTime: time,
                };
                socialFx.set(actor.profile.id, fx);
            }
            const peers = lookables.filter(p => p.id !== actor.profile.id && !p.moving);
            const dx = actor.position.x - fx.lastPos.x;
            const dy = actor.position.y - fx.lastPos.y;
            const socialPose = updateHeroActor(fx.pose, {
                id: actor.profile.id,
                dx,
                dy,
                x: actor.position.x,
                y: actor.position.y,
                time: t,
                facing: actor.facing,
                lookPeers: peers,
                npcs: [],
                reducedMotion: reducedMotion.matches,
            });
            if (!actor.moving && socialPose.targetId) actor.facing = socialPose.facing;
            fx.lastPos = { ...actor.position };
            fx.poseOut = socialPose;
            const socialStyle = motionStyle({
                school: actor.profile.school,
                level: actor.profile.level || 1,
                appearance: actor.profile.appearance,
                headId: actor.profile.headId,
                bodyId: actor.profile.bodyId,
                facing: socialPose.facing,
                mountId: null,
                equipmentGuids: {},
                equipmentInstances: [],
            });
            socialStyle.pose = { ...socialStyle.pose, facing: socialPose.facing, visualHead: socialPose.head, visualBreath: { ...socialPose.breath } };
            const hidden = title || motionHidden || !onScreen;
            if (onScreen && !title && !petScene) {
                stepCompanion(fx.companion, world, actor.position, (time - fx.lastTime) / 1000, {
                    deferSearch: coldTiles > 0,
                    inParty: !!actor.inParty,
                    ...islandCompanionNavigation.options(fx.companion, world, () => socialFx.get(actor.profile.id) === fx),
                });
                objects.push({ ...fx.companion.position, kind: 'social-pet', fx, actor });
            }
            const socialMotion = fx.trail.step(actor.position, time, socialStyle, {
                moving: !!actor.moving && onScreen,
                scope: world,
                reducedMotion: reducedMotion.matches,
                hidden: hidden || !graphics.trails,
            });
            const suppressTrail = !!openRingScene?.activePlayerRing
                || (openRingScene?.visibleRings || []).some(r => isPointOnRingDisk(r, actor.position, { padX: 1.26, padY: 1.36, bottomPadY: 1.66 }));
            if (!hidden && !suppressTrail) {
                ctx.save();
                ctx.globalAlpha *= actor.sceneOpacity ?? 1;
                drawMotionTrail(ctx, socialMotion, time, (c, p) =>
                    avatar(c, { ...actor.profile, mountId: null, facing: p.pose?.facing ?? socialPose.facing }, p.x, p.y, p.born / 1000, true, 1, false));
                ctx.restore();
            }
            fx.lastTime = time;
            fx.motion = socialMotion;
            objects.push({ ...actor.position, kind: 'social', actor, fx, onScreen });
        }
        for (const id of socialFx.keys()) if (!liveSocial.has(id)) socialFx.delete(id);

        if (petScene && !title) {
            for (const row of petScene.pets) {
                if (!gatheringPets.some(job => job.pet.id === row.pet.id)) objects.push({ ...row.position, kind: 'pet-social', row });
            }
            for (const pet of petScene.babies) {
                objects.push({ ...pet.birth.anchor, kind: 'pet-social', row: { pet, position: pet.birth.anchor, scale: petDisplayScale(pet, assets.content) } });
            }
        }
        if (world.dungeon?.scene.streetscape) objects.push(...terrain.streetPainter.objects(world, viewport, time, save.position, reducedMotion.matches));
        if (!title && !motionHidden) {
            for (const row of gatheringPets) objects.push({ ...row.position, kind: 'pet-social', row: { ...row, scale: petDisplayScale(row.pet, assets.content) } });
            for (const n of world.memoryNodes || []) objects.push({ ...n, kind: 'hanzi-memory' });
            for (const n of world.memorySigns || []) objects.push({ ...n, kind: 'hanzi-sign' });
            for (const n of frame.hanziScene?.signs || []) objects.push({ ...n, kind: 'hanzi-sign' });
        }
        if (hideLocalActors) objects = objects.filter(o => !['hero', 'pet', 'pet-social', 'local-player', 'opening-companion'].includes(o.kind));
        const activeRing = openRingScene?.activePlayerRing || null;
        const visibleRings = !activeRing ? (openRingScene?.visibleRings || []) : [];
        const relocatedNpcPositions = new Map();
        const REMOVABLE_SCENERY_KINDS = new Set(['tree', 'prop', 'camp-toy', 'rock', 'stone', 'bush', 'decoration']);

        if (activeRing) {
            // Exact world-space footprint of the sculpted #battle-canvas disk so the battle ring stays spotless
            // while nearby unrelated characters (NPCs, strolling AI players, remote peers) step outside as spectators.
            const screenR = Math.min(w * 0.46, h * 0.76);
            const activeDiskRing = {
                x: cam.x + (w * 0.5) / cam.scale,
                y: cam.y + (h * 0.52) / cam.scale,
                rx: screenR / cam.scale,
                ry: (screenR * 0.54) / cam.scale,
            };
            const safeBounds = {
                minX: cam.x + 44 / cam.scale,
                maxX: cam.x + w / cam.scale - 44 / cam.scale,
                minY: cam.y + 148 / cam.scale,
                maxY: cam.y + (h * 0.56) / cam.scale,
            };
            const takenSpectators = [];
            const relocatedSocial = new Map();
            const droppedSocialIds = new Set();
            let spectatorSlot = 0;
            const MAX_ACTIVE_SPECTATORS = 6;

            const onActiveDisk = (o, padX = 1.12, padY = 1.24, bottomPadY = 1.44) =>
                isPointOnRingDisk(activeDiskRing, o, { padX, padY, bottomPadY })
                || isPointOnRingDisk(activeRing, o, { padX: 1.28, padY: 1.38, bottomPadY: 1.56 });

            const inActiveClutterZone = (o) =>
                isPointOnRingDisk(activeDiskRing, o, { padX: 1.20, padY: 1.30, bottomPadY: 1.46, frontCanopy: o.kind === 'tree' ? 1.65 : 0 })
                || isPointOnRingDisk(activeRing, o, { padX: 1.85, padY: 1.95, bottomPadY: 2.05, frontCanopy: o.kind === 'tree' ? 2.25 : 0 });

            // First pass on scenery: remove clutter & NPCs directly inside the active battle disk (don't park NPCs awkwardly on random grass).
            for (let i = scenery.length - 1; i >= 0; i--) {
                const o = scenery[i];
                if (REMOVABLE_SCENERY_KINDS.has(o.kind) && inActiveClutterZone(o)) {
                    scenery.splice(i, 1);
                } else if (o.kind === 'npc' && onActiveDisk(o)) {
                    scenery.splice(i, 1);
                }
            }

            // Keep active battle ring clear without teleporting/freezing unrelated passersby as mannequins on raw grass.
            // Players further away in their real plaza/porch/road spots stay natural and alive!
            const nextObjects = [];
            const deferredSocialPets = [];
            for (const o of objects) {
                if (o.kind === 'ring-unit' || o.kind === 'ring-incoming') {
                    nextObjects.push(o);
                    continue;
                }
                if (o.kind === 'social-pet') {
                    deferredSocialPets.push(o);
                    continue;
                }
                if (['mob', 'pet', 'pet-social', 'camp-toy', 'prop'].includes(o.kind)) {
                    if (!onActiveDisk(o, 1.18, 1.28, 1.44) && !isPointOnRingDisk(activeRing, o, { padX: 1.75, padY: 1.85 })) {
                        nextObjects.push(o);
                    }
                    continue;
                }
                if (o.kind === 'social' || o.kind === 'remote-player' || o.kind === 'opening-companion') {
                    const tooClose = onActiveDisk(o, 1.28, 1.38, 1.56)
                        || isPointOnRingDisk(activeRing, o, { padX: 1.48, padY: 1.58, bottomPadY: 1.78 });
                    if (tooClose) {
                        if (o.kind === 'social' && o.actor?.profile?.id) droppedSocialIds.add(o.actor.profile.id);
                        continue;
                    }
                    // Render distant players at their real spot with their real natural movement & facing (never frozen!)
                    nextObjects.push(o);
                    continue;
                }
                nextObjects.push(o);
            }
            for (const petObj of deferredSocialPets) {
                const ownerId = petObj.actor?.profile?.id;
                if (ownerId && droppedSocialIds.has(ownerId)) continue;
                if (onActiveDisk(petObj, 1.22, 1.30, 1.46)) continue;
                nextObjects.push(petObj);
            }
            objects = nextObjects;
        } else if (visibleRings.length) {
            // Outside world view: keep every ambient battle ring disk completely spotless while moving
            // overlapping unrelated characters (NPCs, strolling AI players, pets) right outside as spectators.
            const takenByRing = new Map(visibleRings.map(r => [r, []]));
            const slotByRing = new Map(visibleRings.map(r => [r, 0]));
            const relocatedSocial = new Map();
            const otherRingsClear = (selfRing, x, y) =>
                visibleRings.every(other => other === selfRing || !isPointOnRingDisk(other, { x, y }, { padX: 1.24, padY: 1.34, bottomPadY: 1.66 }));

            const overlappingRingFor = (point, opts) => visibleRings.find(r => isPointOnRingDisk(r, point, opts)) || null;
            const nearestRingWatching = (point) => visibleRings.find(r => {
                const dist = Math.hypot(point.x - r.x, point.y - r.y);
                return dist <= (r.rx || 204) * 1.72 && !isPointOnRingDisk(r, point, { padX: 1.22, padY: 1.32, bottomPadY: 1.62 });
            }) || null;

            // Remove trees/bushes/rocks/props sitting on ambient ring disks & pre-seed already-outside spectators.
            for (let i = scenery.length - 1; i >= 0; i--) {
                const o = scenery[i];
                if (REMOVABLE_SCENERY_KINDS.has(o.kind)) {
                    const hit = overlappingRingFor(o, { padX: 1.16, padY: 1.24, bottomPadY: 1.38, frontCanopy: o.kind === 'tree' ? 2.18 : 0 });
                    if (hit) {
                        scenery.splice(i, 1);
                        continue;
                    }
                }
                if (o.kind === 'npc') {
                    const hit = overlappingRingFor(o, { padX: 1.24, padY: 1.34, bottomPadY: 1.64 });
                    if (!hit) {
                        const near = nearestRingWatching(o);
                        if (near) {
                            takenByRing.get(near).push({ x: o.x, y: o.y });
                            scenery[i] = { ...o, spectateFacing: spectatorFacingToward(o, near) };
                        }
                    }
                }
            }
            for (const o of objects) {
                if (o.kind === 'social' || o.kind === 'remote-player') {
                    const near = nearestRingWatching(o);
                    if (near) takenByRing.get(near).push({ x: o.x, y: o.y });
                }
            }

            // Relocate NPCs overlapping any ambient ring disk to a clean outer spectator spot (cloning to preserve world.npcs).
            for (let i = 0; i < scenery.length; i++) {
                const o = scenery[i];
                if (o.kind !== 'npc') continue;
                const hit = overlappingRingFor(o, { padX: 1.24, padY: 1.34, bottomPadY: 1.64 });
                if (!hit) continue;
                const taken = takenByRing.get(hit);
                const slotIndex = slotByRing.get(hit) || 0;
                slotByRing.set(hit, slotIndex + 1);
                const spot = spectatorSpotOutsideRing(hit, o, {
                    slotIndex,
                    padX: 1.34,
                    padY: 1.44,
                    bottomPadY: 1.76,
                    taken,
                    minSpacing: 56,
                    canStand: (x, y) => otherRingsClear(hit, x, y),
                });
                taken.push({ x: spot.x, y: spot.y });
                scenery[i] = { ...o, x: spot.x, y: spot.y, spectateFacing: spot.facing };
                relocatedNpcPositions.set(o.instanceId || String(o.id), { x: spot.x, y: spot.y });
            }

            // Relocate unrelated social/remote/opening actors off ambient rings; keep hero & fighters untouched.
            const nextObjects = [];
            const deferredSocialPets = [];
            for (const o of objects) {
                if (o.kind === 'ring-unit' || o.kind === 'ring-incoming' || o.kind === 'hero' || o.kind === 'local-player') {
                    nextObjects.push(o);
                    continue;
                }
                if (o.kind === 'social-pet') {
                    deferredSocialPets.push(o);
                    continue;
                }
                if (o.kind === 'mob' || o.kind === 'camp-toy' || o.kind === 'prop') {
                    if (!overlappingRingFor(o, { padX: 1.24, padY: 1.32, bottomPadY: 1.46 })) {
                        nextObjects.push(o);
                    }
                    continue;
                }
                if (o.kind === 'pet' || o.kind === 'pet-social') {
                    const hit = overlappingRingFor(o, { padX: 1.18, padY: 1.28, bottomPadY: 1.48 });
                    if (hit && !isPointOnRingDisk(hit, save.position, { padX: 1.06, padY: 1.10 })) {
                        const spot = spectatorSpotOutsideRing(hit, save.position, {
                            slotIndex: slotByRing.get(hit) || 0,
                            padX: 1.30,
                            padY: 1.40,
                            bottomPadY: 1.68,
                            taken: takenByRing.get(hit),
                            minSpacing: 42,
                            canStand: (x, y) => otherRingsClear(hit, x, y),
                        });
                        if (o.kind === 'pet-social' && o.row) {
                            nextObjects.push({ ...o, x: spot.x, y: spot.y, row: { ...o.row, position: { x: spot.x, y: spot.y } } });
                        } else {
                            nextObjects.push({ ...o, x: spot.x, y: spot.y });
                        }
                    } else {
                        nextObjects.push(o);
                    }
                    continue;
                }
                if (o.kind === 'social' || o.kind === 'remote-player' || o.kind === 'opening-companion') {
                    const hit = overlappingRingFor(o, { padX: 1.22, padY: 1.32, bottomPadY: 1.60 });
                    if (hit) {
                        // Hide momentary overlap while open_ring_controller routes the player smoothly away;
                        // never park passersby as frozen rim mannequins!
                        if (o.kind === 'social' && o.actor?.profile?.id) relocatedSocial.set(o.actor.profile.id, { hidden: true });
                        continue;
                    }
                    // Keep passersby natural (walking on roads, visiting NPCs, or AFK at sensible landmarks — never forced into stiff spectating!)
                    nextObjects.push(o);
                    continue;
                }
                nextObjects.push(o);
            }
            for (const petObj of deferredSocialPets) {
                const ownerId = petObj.actor?.profile?.id;
                const movedOwner = ownerId ? relocatedSocial.get(ownerId) : null;
                if (movedOwner?.hidden) continue;
                const hit = overlappingRingFor(petObj, { padX: 1.18, padY: 1.28, bottomPadY: 1.48 });
                if (hit) continue;
                nextObjects.push(petObj);
            }
            objects = nextObjects;
        }
        objects = mergeSceneObjects(scenery, objects);

        const streetFocus = world.dungeon?.scene.streetscape
            ? [...world.npcs, ...terrain.streetPainter.people()].filter(n => Math.hypot(n.x - save.position.x, n.y - save.position.y) < 120)
            : [];
        mark('earth-render-actors');

        const islandCache = !world.isEarth && !world.isCityDungeon;
        const treeSource = world.zone === 'camp'
            ? assets.environmentArt?.images?.campTrees
            : ['town', 'fire', 'desert', 'dark'].includes(world.zone)
                ? (assets.environmentArt?.images?.islandTrees || assets.environmentArt?.images?.campTrees)
                : assets.environmentArt?.images?.trees;
        if (islandCache) terrain.islandScenery.begin(world, treeSource || assets.images?.get('sprites'), cam.scale * dpr);
        else terrain.islandScenery.clear();

        world.hanziScene = frame.hanziScene || null;
        world.laterScene = frame.laterScene || null;
        const drawState = { world, save, time, frame, options, visualSave, heroPose, localPose, star, starLevel, motion, streetFocus, petId };
        // The pier is the floor for the fishing close-up. Keep the angler
        // and their party above it and the pets, preserving their depth order.
        const anglers = fishingPose ? [] : null;
        for (let objectIndex = 0; objectIndex < objects.length; objectIndex++) {
            const o = objects[objectIndex];
            if (o.hidden) continue;
            if (anglers && (o.kind === 'hero' || (o.kind === 'social' && o.actor.inParty))) {
                anglers.push(o);
                continue;
            }
            if (islandCache && o.kind === 'tree' && !(o.x < cam.x - 200 || o.x > cam.x + w / cam.scale + 200 || o.y < cam.y - 50 || o.y > cam.y + h / cam.scale + 230)) {
                const end = terrain.islandScenery.draw(ctx, objects, objectIndex, save.position, viewport);
                if (end > objectIndex) {
                    objectIndex = end - 1;
                    continue;
                }
            }
            drawObject(o, drawState);
        }
        if (anglers) for (const actor of anglers) drawObject(actor, drawState);
        mark('earth-render-objects');
        return { objects, visualSave, companion, petId, relocatedNpcPositions };
    }

    return {
        draw,
        companionTarget: () => (companion ? { x: companion.position.x, y: companion.position.y } : null),
    };
}
