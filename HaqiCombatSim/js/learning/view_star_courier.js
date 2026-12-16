import {el, button} from '../ui/dom.js';
import {createCloseButton} from '../ui/controls.js';
import {petPortrait} from '../views/adventure/view_adventure_pets.js';
import {burst, sprite, trailStar} from './view_star_trail.js';
import {WISHES} from '../star_trail_core.js';
import {projectCourierSites} from '../star_courier_core.js';

export function createCourierView(canvas, assets, {data, items, language}, cb) {
    const layer = el('section','courier-layer');
    layer.setAttribute('aria-label','星光快递');
    layer.hidden = true;
    canvas.after(layer);
    const friends = data.courier.friends;
    const pet = (id, side) => petPortrait(assets,friends[id].art,friends[id].stage,side);
    let targets = [], carry, note, clue, header, hint, gloss, progress, previous;

    function close() {
        return createCloseButton(cb.exit,'结束星光快递');
    }

    function paint({run, round, line, translation, sites}) {
        const giving = round.phase === 'give';
        const order = round.order;
        layer.dataset.phase = round.phase;
        layer.dataset.route = run.trail.id;
        layer.dataset.step = run.step;
        layer.replaceChildren();
        const badge = giving ? sprite(items[round.item]) : sprite(items[run.trail.art]);
        clue = el('strong','',line.request);
        clue.lang = language;
        gloss = el('span','courier-gloss',translation);
        gloss.hidden = run.step > 0;
        hint = button('提示',cb.hint,'secondary');
        const role = '星光快递　' + (order+1) + ' / ' + WISHES + (giving ? '　送给伙伴' : '　取件');
        header = el('div','courier-clue trail-bubble',badge,el('div','trail-sentence',el('small','',role),clue,gloss),
            el('div','courier-tools',button('听一听',cb.listen,'secondary'),hint),close());
        header.setAttribute('aria-live','polite');
        note = el('span','courier-info',giving ? '带着宝物，去找收件的伙伴。' : '走进光圈，或点宝物带路。');
        note.setAttribute('role','status');
        progress = el('div','courier-parade');
        for (let i=0; i<WISHES; i++) {
            const done = i < order;
            progress.append(el('div',done?'delivered':'',done ? pet(run.friends[i],40) : trailStar()));
        }
        layer.append(header,el('div','courier-bottom',progress,note));
        carry = giving ? el('div','courier-carry',sprite(items[round.item])) : null;
        if (carry) layer.append(carry);
        targets = sites.map(({id,point},i)=>{
            const art = giving ? pet(id,96) : sprite(items[id]);
            const ring = el('span','trail-ring');
            const node = button([ring,art,el('span','trail-key',i+1)],()=>cb.approach(id),'courier-site');
            node.setAttribute('aria-label',(i+1)+' · '+(giving?friends[id][language][0]:data.items[id][language][0]));
            node.style.setProperty('--delay',(-.47*i)+'s');
            node.dataset.item = id;
            layer.append(node);
            return {node,point,id};
        });
        previous = null;
    }

    function place(node, x, y) {
        node.style.transform = 'translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)';
    }

    function position(screen, hero, width, height) {
        if (!targets.length) return;
        const anchor = screen(targets[0].point);
        const pos = screen(hero);
        const signature = [anchor.x,anchor.y,pos.x,pos.y,width,height].join('/');
        if (signature === previous) return;
        previous = signature;
        if (carry) place(carry,pos.x+38,pos.y-76);
        const points = targets.map(t=>screen(t.point));
        const projected = projectCourierSites(points,width,height);
        for (const [i,{node}] of targets.entries()) {
            const p = points[i], {x,y,edge} = projected[i];
            place(node,x,y);
            node.classList.toggle('edge',edge);
            if (edge) node.style.setProperty('--angle',Math.atan2(p.y-y,p.x-x)+'rad');
        }
    }

    function highlight(id) {
        for (const t of targets) t.node.classList.toggle('guided', t.id === id);
    }

    function feedback(id, message, correct, run) {
        const found = targets.find(t=>t.id === id);
        if (!found) return;
        const {node} = found;
        note.textContent = message;
        highlight(null);
        if (correct) {
            node.classList.add('caught');
            burst(node);
            if (run.combo > 1) node.append(el('b','courier-combo',run.combo+' 连击'));
            if (run.step % 2 === 0) {
                const index = run.step / 2 - 1;
                const slot = progress.children[index];
                slot.replaceChildren(pet(id,40));
                slot.classList.add('delivered');
            }
            for (const target of targets) target.node.disabled = true;
        } else {
            node.classList.add('missed');
            gloss.hidden = false;
        }
    }

    function victory(run) {
        targets = [];
        layer.dataset.phase = 'won';
        const medal = el('div','courier-medal',trailStar());
        const smiles = el('div','courier-smiles');
        run.orders.forEach((id,i)=>{
            const friend = run.friends[i];
            smiles.append(el('div','',pet(friend,88),el('b','',friends[friend][language][0]),
                el('div','',sprite(items[id]),data.items[id][language][0])));
        });
        layer.replaceChildren(el('div','trail-paper courier-win',close(),medal,el('h2','','三份快递都送到啦！'),
            el('strong','','解锁「'+run.trail.badge+'」星光尾迹　·　最高 '+run.best+' 连击'),smiles,
            el('div','trail-actions',button('再送一趟',cb.again,'secondary'),
                button('带着星光散步',cb.equip,'primary'))));
        burst(medal);
    }

    function relocate() {
        targets = [];
        layer.dataset.phase = 'move';
        layer.replaceChildren(el('div','courier-clue trail-bubble',el('b','','这里太挤啦，走到开阔的地方再出发。'),
            button('重新出发',cb.relocate,'primary'),close()));
    }

    return {
        paint, victory, position, feedback, highlight, relocate,
        prompt:()=>clue,
        help(id) {
            gloss.hidden = false;
            hint.hidden = true;
            targets.find(t=>t.id===id)?.node.classList.add('hinted');
        },
        show(on) { if (layer.hidden === on) layer.hidden = !on; },
        dispose() { layer.remove(); },
    };
}
