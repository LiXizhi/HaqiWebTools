import {lampPoint} from '../../camp_lantern_core.js';
import {stormMemento} from '../../storm_lesson_core.js';
import {openingJourneyScene, OPENING_PET} from '../../opening_journey_core.js';
import {sprite} from '../../learning/view_star_trail.js';
import {tr, fill} from '../../locale_runtime.js';
import {button, el} from './primitives.js';
import {petPortrait} from './view_adventure_pets.js';

// Keep the choice to wander through HUD repaints, scoped to this role and step.
export function mountCampSignal(root, model, tracker, mode, cb, playerKey) {
    root.campSignal = null;
    const {assets,save,campScene:scene} = model;
    const first = mode === 'opening' && model.cleanHud && !model.localSecond && tracker.dataset.phase === 'offer';
    if (!first && (!scene || !['quests','opening-card'].includes(mode))) return;
    const key = JSON.stringify([playerKey, scene?.kind, scene?.hint, scene?.count]);
    const host = el('div','camp-signal');
    const paper = first ? tracker : el('section','camp-paper');
    const toggle = button(first ? '叫咕噜噜' : scene.color ? '看看灯下' : '听听伙伴', () => fold(false), 'camp-call');
    const target = button('', () => fold(false), 'camp-touch');
    target.setAttribute('aria-label', toggle.textContent);
    const wander = button('先逛逛', () => fold(true), 'camp-wander');
    const signal = root.campSignal = {host,paper,target,toggle,first,scene,fold};
    function fold(value) {
        root.campPause = value ? key : null;
        root.campExpanded = value ? null : key;
        host.classList.toggle('folded', value);
        if (!value) paper.querySelector('.primary')?.focus({preventScroll:true});
    }
    if (first) {
        paper.querySelector('.first-team-actions').append(wander);
    } else {
        const {visitor,hint,kind,count,last} = scene;
        const go = () => cb.track(hint.id, {pin:false});
        const lead = el('div','camp-words');
        const actions = el('div','camp-options');
        const ribbon = el('div','camp-speaker');
        const story = el('div','camp-copy',ribbon,lead);
        paper.append(story,actions);
        const present = (pet,title,line) => {
            ribbon.replaceChildren(el('strong','',title),wander);
            lead.replaceChildren(petPortrait(assets,pet,0,64),el('p','',line));
        };
        const guest = () => {
            host.classList.add('visiting');
            present(visitor.pet,assets.content.pets[visitor.pet]?.name || '灯下的访客',visitor.line);
            actions.replaceChildren(button('我来找',()=>cb.visitCamp('solo'),'primary'),
                button('两人轮流玩',()=>cb.visitCamp('family'),'secondary'));
            if (hint) actions.append(button(hint.action,go,'camp-link'));
        };
        const callGuest = () => {
            guest();
            fold(false);
        };
        if (kind !== 'light' && (scene.color || hint?.id >= 63002)) {
            const pet = signal.actor = button(petPortrait(assets,visitor.pet,0,70),callGuest,'camp-visitor');
            pet.setAttribute('aria-label',assets.content.pets[visitor.pet]?.name || tr('灯下的访客'));
            host.append(pet);
        }
        if (kind === 'light') {
            present(OPENING_PET,'给下一个人留盏灯',stormMemento(save.tips.campEmblem));
            actions.append(button('暖金灯',()=>cb.lightCamp('gold'),'primary light-gold'),
                button('海蓝灯',()=>cb.lightCamp('blue'),'primary light-blue'));
        } else if (kind === 'visitor' || kind === 'visit') {
            guest();
        } else {
            const pet = save.openingJourney?.petId ? OPENING_PET : visitor.pet;
            present(pet,scene.color ? '引路灯 · 下一场冒险' : '给下一个人留盏灯',hint.line);
            if (scene.spell) {
                lead.lastChild.append(el('small','camp-spell',fill('穿戴时可用「{spell}」',{spell:tr(scene.spell)}).text));
            }
            actions.append(button(hint.action,go,'primary'));
            if (hint.id >= 63002) actions.append(button(count ? '下一位访客' : '看看小猫',callGuest,'secondary'));
        }
        if (last) {
            const gift = signal.gift = button('', kind === 'light' ? () => fold(false) : callGuest, 'camp-gift');
            gift.title = tr(last.thanks);
            gift.setAttribute('aria-label',fill('灯下的纪念品 · 已帮助 {count} 次',{count}).text);
            host.append(gift);
            model.campGift?.then(art => { if (art && gift.isConnected) gift.append(sprite(art)); });
        }
    }
    host.classList.toggle('folded', root.campPause === key || (!first && !scene.hint && root.campExpanded !== key));
    host.append(target,paper,toggle);
    host.hidden = true;
    root.append(host);
}

const clamp = (value,min,max) => Math.max(min,Math.min(max,value));

// Project onto the same world point as the artist sprite, independent of zoom
// and device pixel ratio. Offscreen speakers get a short call by the hero.
export function syncCampSignal(root, ctx, blocked) {
    const s = root?.campSignal;
    if (!s) return false;
    const {host,paper,target,first,scene,gift,actor} = s;
    const npc = ctx.world?.npcs?.find(n => n.id === (first ? 36201 : 36211) && !n.hidden);
    const width = root.clientWidth, height = root.clientHeight;
    if (blocked || !npc || !width || !height || !ctx.renderer?.screenToWorld) {
        host.hidden = true;
        return false;
    }
    const origin = ctx.renderer.screenToWorld(0,0), step = ctx.renderer.screenToWorld(1,1);
    const dx = step.x-origin.x, dy = step.y-origin.y;
    const point = first ? openingJourneyScene(ctx.save,npc) : lampPoint(npc,scene.color || scene.kind === 'light');
    if (!point || !dx || !dy) { host.hidden = true; return false; }
    const x = (point.x-origin.x-(first?0:15))/dx, y = (point.y-origin.y-(first?22:43))/dy;
    const inView = x > 20 && x < width-20 && y > 20 && y < height-24;
    const folded = host.classList.contains('folded');
    host.hidden = !inView && scene?.kind === 'visit';
    if (host.hidden) return false;
    const position = (node,left,top) => {
        const transform = 'translate('+Math.round(left)+'px,'+Math.round(top)+'px)';
        if (node.style.transform !== transform) node.style.transform = transform;
    };
    target.hidden = !inView || !folded;
    if (!target.hidden) position(target,x-27,y-27);
    if (gift) {
        gift.hidden = !inView;
        if (inView) position(gift,x+(scene.color?34:-72),y+9);
    }
    if (actor) {
        actor.hidden = !inView;
        if (inView) {
            const toRight = scene.color && x < width-96;
            position(actor, clamp(x + (toRight?62:-126),2,width-72),y+(gift?46:0));
        }
    }
    if (folded) {
        position(s.toggle,clamp(inView?x-50:width/2-50,8,width-112),inView?clamp(y-79,72,height-108):height-132);
        return false;
    }
    const w = paper.offsetWidth, h = paper.offsetHeight;
    const px = (ctx.save.position.x-origin.x)/dx, py = (ctx.save.position.y-origin.y)/dy;
    const space = first ? 44 : 82;
    const above = inView && y-h-space > 68;
    let left = above ? x-w/2 : px-w/2, top = (above ? y-space : py-94)-h;
    if (!first && width > 2*w+150 && Math.abs(x-px)<220) {
        left = scene.color || scene.kind==='light' ? Math.max(x-50,px+108) : Math.min(x+50-w,px-108-w);
        top = y-h-54;
    } else if (top < 72 && width > 2*w+150) {
        left = px+94;
        top = py-h/2;
    }
    left = clamp(left,10,width-w-10);
    top = clamp(top,Math.min(74,height-h-8),height-h-12);
    host.classList.toggle('anchored',inView && top+h < y-28 && x>left && x<left+w);
    const tail = Math.round(clamp(x-left,24,w-24));
    if (s.tail !== tail) host.style.setProperty('--camp-tail',(s.tail=tail)+'px');
    position(paper,left,top);
    return true;
}
