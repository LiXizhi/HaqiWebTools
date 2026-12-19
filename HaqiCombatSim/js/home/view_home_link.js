import {watchTreeText} from '../learning/language_tree_capture.js';
import {fill,tr} from '../locale_runtime.js';
import {el,button} from './view_home_modals.js';
import {createCloseButton} from '../ui/controls.js';
import {drawSchoolIcon} from '../card_renderer.js';

// The phrase belongs to the learner's target language, even when its
// Chinese text also happens to be a UI dictionary key.
function commandText(tag,text,lang) {
    const node=el(tag,'home-link-phrase');
    node.lang=lang;
    node.textContent=text;
    watchTreeText(node,{source:'home-link',label:'合练口令',locale:lang,text});
    return node;
}

export function syncHomeLink(stage,model,cb,getModel) {
    const {link,partner}=model;
    let panel=stage.querySelector('.home-link');
    if (!partner || model.build) {panel?.remove();return;}
    const key=link?[link.round,link.phase,link.wrong,link.choice,link.response,link.mistakes,link.detour].join(':'):'offer';
    if (panel?.dataset.key===key) return;
    // Keep the focused or pressed button mounted when the final spark fades.
    if (link?.phase==='done' && panel?.dataset.plan===link.plan) {
        panel.dataset.key=key;
        panel.querySelector('.home-link-info strong').textContent=tr(link.cue[0]);
        return;
    }
    panel?.remove();
    panel=el('aside','home-link');
    panel.dataset.key=key;
    if (!link) {
        const label=model.linkResume
            ?fill('继续合练 · 第 {n} 阵',{n:model.linkResume.round+1}).text
            :fill('和{partner}合练',{partner:partner.name}).text;
        panel.append(button(label,cb.startLink,'primary small'));
    } else {
        panel.classList.add('active');
        const [line,...hint]=link.cue;
        const progress=el('div','home-link-progress');
        for (let n=0;n<3;n++) progress.append(el('i',n<link.round || n===link.round && link.phase==='spark'?'lit':''));
        const request=link.phase==='choose' && link.request && !link.wrong;
        const title=request?commandText('strong',line,link.lang):el('strong','',line);
        const info=el('div','home-link-info',el('small','',fill('{partner} · AI 伙伴',{partner:partner.name}).text),progress,title,el('span','',...hint));
        info.setAttribute('aria-live','polite');
        panel.append(info,createCloseButton(cb.stopLink,tr('结束合练')));
        const actions=el('div','home-link-actions');
        if (link.plan) {
            panel.dataset.plan=link.plan;
            actions.append(button('再来一局',cb.startLink),button('一起回岛',cb.close,'primary'));
        } else if (link.phase==='blocked' || link.detour) actions.append(button('换地继续',cb.relocateLink));
        else for (const p of link.pads) {
            const b=button(p.name,()=>cb.pickRune(p.id),link.choice===p.id?'primary':'secondary');
            b.disabled=link.phase!=='choose';
            b.dataset.rune=p.id;
            const icon=el('canvas');
            icon.width=icon.height=48;
            drawSchoolIcon(icon.getContext('2d'),p.school,24,24,46);
            if (!link.request) {
                b.classList.add('home-link-order');
                b.replaceChildren(el('span','',icon,p.name),commandText('span',p.command,link.lang));
            } else b.prepend(icon);
            actions.append(b);
        }
        panel.append(actions);
        if (link.phase==='choose') panel.onclick=e=>{
            if(e.target!==panel) return;
            const rect=panel.getBoundingClientRect();
            const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2;
            // The partner can already be walking when the player taps a rune.
            const {scale,camera}=getModel();
            const pad=link.pads.find(p=>Math.hypot(x-(p.x-camera.x)*scale,y-(p.y-camera.y)*scale)<scale*.85);
            if(pad) cb.pickRune(pad.id);
        };
    }
    stage.append(panel);
}

export function drawHomeLink(c,link,project,scale,time,reduced) {
    const spark=link.phase==='spark'||link.phase==='done';
    const pulse=reduced?0:Math.sin(time*4);
    const a=project(link.hero.x,link.hero.y),b=project(link.guest.x,link.guest.y);
    c.save();
    if (spark) {
        c.beginPath();
        c.moveTo(a.x,a.y);
        c.quadraticCurveTo((a.x+b.x)/2,Math.min(a.y,b.y)-scale*2,b.x,b.y);
        c.lineWidth=4;
        c.shadowColor='#ffca45';
        c.shadowBlur=14;
        c.strokeStyle='#fff2a8';
        c.stroke();
        c.shadowBlur=0;
    }
    for (const pad of link.pads) {
        const p=project(pad.x,pad.y);
        const active=pad.id===link.choice || pad.id===link.response;
        c.save();
        c.translate(p.x,p.y);
        c.scale(1,.55);
        const r=scale*.71+2*pulse;
        c.fillStyle='#143734c4';
        c.strokeStyle=spark && active?'#fff2a8':pad.color;
        c.lineWidth=active?4:2;
        c.shadowColor=pad.color;
        c.shadowBlur=active?15:7;
        c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.stroke();
        c.rotate(reduced?0:time*.5);
        for(let n=0;n<6;n++){
            c.rotate(Math.PI/3);c.fillStyle=pad.color;c.fillRect(r-5,-2,4,4);
        }
        c.restore();
        drawSchoolIcon(c,pad.school,p.x,p.y,24);
    }
    c.restore();
}

// A projection outside the door, never a resident, reward source or home edit.
export function drawLinkEffects(c,model,drawMonster,project,scale,time,reduced,viewport) {
    const {link,linkMonster}=model;
    const hero=project(link.hero.x,link.hero.y),guest=project(link.guest.x,link.guest.y);
    const center=project(model.camera.x,model.camera.y);
    const size=Math.min(scale*1.4,viewport.height*.105);
    const beside=viewport.height<520 && viewport.width>scale*11;
    const target=beside?{x:center.x+scale*5,y:center.y+scale}:
        {x:center.x,y:Math.min(viewport.height-112,center.y+scale*4.4)};
    const impact=link.phase==='spark';
    const p=impact?Math.min(1,link.elapsed/1.3):0;
    const action=link.choice||link.request;
    c.save();
    if ((beside || target.y-center.y>scale*2.6) && linkMonster && drawMonster) {
        const bob=reduced?0:Math.sin(time*3)*3;
        const recoil=action==='focus' && !reduced?Math.sin(Math.max(0,p-.5)*Math.PI*2)*9:0;
        c.fillStyle='#294835aa';c.strokeStyle='#ffdb89';c.lineWidth=2;
        c.beginPath();c.ellipse(target.x,target.y,size*.66,size*.18,0,0,Math.PI*2);c.fill();c.stroke();
        c.globalAlpha=.87;
        drawMonster(c,linkMonster,target.x-size/2+recoil,target.y-size+bob,size,size);
        c.globalAlpha=1;
        c.textAlign='center';c.font='bold 12px sans-serif';c.lineWidth=3;c.strokeStyle='#284331';c.fillStyle='#fff6d7';
        const label=tr('练习幻影');
        c.strokeText(label,target.x,target.y+15);c.fillText(label,target.x,target.y+15);
        if (!reduced && action==='shield' && !impact) {
            const glow=5+Math.sin(time*5)*2;
            c.fillStyle='#fff69c';c.shadowBlur=16;c.shadowColor='#ff6000';
            c.beginPath();c.arc(target.x-size*.52,target.y-size*.57,glow,0,Math.PI*2);c.fill();
        }
    }
    if (impact) {
        for (const [at,id] of [[hero,link.choice],[guest,link.response]]) {
            const color=link.pads.find(r=>r.id===id).color;
            c.shadowColor=color;c.shadowBlur=10;c.fillStyle=color;c.strokeStyle=color;c.lineWidth=3;
            c.globalAlpha=reduced ? .8 : Math.sin(Math.PI*p);
            if (id==='shield') {
                c.beginPath();c.ellipse(at.x,at.y-scale*.82,scale*.75,scale*1.2,0,0,Math.PI*2);
                c.stroke();c.globalAlpha*=.25;c.fill();
            } else if (id==='heal') {
                for(let i=0;i<4;i++){
                    const x=at.x+Math.cos(i*4)*scale*.8,y=at.y-scale*(i*.33+(reduced ? .5 : p));
                    c.fillRect(x-7,y-2,14,4);c.fillRect(x-2,y-7,4,14);
                }
            } else if (!reduced) {
                for(let i=0;i<9;i++){
                    const t=Math.min(1,Math.max(0,p*1.7-i*.045));
                    const x=at.x+(target.x-at.x)*t,y=at.y-scale+(target.y-size*.5-at.y+scale)*t-Math.sin(t*Math.PI)*scale;
                    c.beginPath();c.arc(x,y,9-i*.85,0,Math.PI*2);c.fill();
                }
            }
        }
    }
    c.restore();
}
