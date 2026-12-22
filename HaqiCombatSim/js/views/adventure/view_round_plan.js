import {button,el} from './primitives.js';
import {setText} from '../../locale_runtime.js';

const labels = {focus:'一起进攻',heal:'请求治疗',shield:'请帮我挡一下',combo:'帮我强化',cover:'伙伴先支援'};
const bars = new WeakMap();

// Keep both the DOM hit targets and the turn number stable during the transition
// from spell playback to planning. Never infer the turn from a later click.
export function mountRoundPlan(root,model,cb) {
    const ring = model.openRingUi;
    const turn = model.resolvingTurn ?? model.battle.turn-1;
    if (model.localDuo || model.battle.finished || !ring?.plans?.length || !cb.planRound) {
        bars.delete(root);
        return null;
    }
    const key = [turn,ring.lang,...ring.plans].join(':');
    let bar = bars.get(root);
    if (!bar || bar.battle!==model.battle || bar.key!==key || bar.node.parentNode!==root) {
        const title = el('strong','');
        title.setAttribute('aria-live','polite');
        const node = el('div','round-plan',title);
        const paint = () => {
            const label = bar.animating ? (bar.chosen?'下回合已约好':'下回合怎么打？') :
                (bar.chosen?'再点一次取消':'出牌前可喊话');
            setText(title,label);
            for(const b of bar.buttons)b.setAttribute('aria-pressed',String(bar.chosen===b.dataset.order));
        };
        bar = {node,key,battle:model.battle,buttons:[],paint};
        for (const id of ring.plans) {
            const phrase = ring.commands.find(c=>c.id===id)?.[ring.lang];
            const text = el('span','',labels[id]);
            const label = phrase && ring.lang!=='zh' ? [text, el('small','',phrase)] : text;
            const b = button(label,()=>{
                const next = bar.chosen===id ? null : id;
                if (bars.get(root)!==bar || !bar.send(turn,next)) return;
                bar.chosen = next;
                paint();
            },'round-call');
            b.dataset.order=id;
            bar.buttons.push(b);
            node.append(b);
        }
        root.append(node);
        bars.set(root,bar);
    }
    bar.send = cb.planRound;
    bar.animating = model.animating;
    bar.chosen = ring.planned;
    bar.paint();
    return bar.node;
}
