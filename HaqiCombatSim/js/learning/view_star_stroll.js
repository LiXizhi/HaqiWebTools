import {button,el} from '../ui/dom.js';
import {createCloseButton} from '../ui/controls.js';
import {heroHeadPortrait} from '../hero_renderer.js';
import {TRAIL_LANGUAGES} from '../star_trail_core.js';
import {REQUEST_CARD,suggestedTrail} from '../star_trail_pair_core.js';
import {strollBubbles,suggestStrollReplies} from '../star_stroll_core.js';
import {burst,sprite,trailStar} from './view_star_trail.js';

const nameOf=profile=>String(profile.name||'哈奇伙伴').slice(0,16);
const labelOf=key=>TRAIL_LANGUAGES[key].label;

export function createStrollView(canvas,assets,{data,items,language,native,save,selected,line,word},cb) {
    const layer=el('section','stroll-layer');
    layer.setAttribute('aria-label','语伴散步');
    const head=el('div','stroll-head');
    const dock=el('div','stroll-dock');
    const sheet=el('div','stroll-sheet');
    const cheer=el('div','stroll-cheer');
    const rings=[el('div','stroll-circle mine'),el('div','stroll-circle peer')];
    const balloons=['mine','peer'].map(side=>{
        const node=button('',null,'stroll-bubble '+side);
        node.hidden=true;
        return {node};
    });
    sheet.hidden=cheer.hidden=true;
    layer.append(...rings,...balloons.map(b=>b.node),head,dock,sheet,cheer);
    canvas.after(layer);
    let model,menu='',tab=0,route=selected,receipt,feedback,clearTimer,topic,flight;

    function closeSheet() {
        if (sheet.hidden) return false;
        menu='';
        sheet.hidden=true;
        sheet.replaceChildren();
        layer.classList.remove('expanded');
        canvas.focus({preventScroll:true});
        return true;
    }
    function show(title,kind,body) {
        menu=kind;
        sheet.hidden=false;
        layer.classList.add('expanded');
        const header=el('div','stroll-sheet-head',el('strong','',title),createCloseButton(closeSheet,'收起'));
        const panel=el('div','trail-paper stroll-card',header,body);
        panel.setAttribute('role','dialog');
        panel.setAttribute('aria-label',title);
        sheet.replaceChildren(panel);
        sheet.onclick=e=>{if (e.target===sheet) closeSheet();};
        panel.onkeydown=e=>{
            e.stopPropagation();
            if (e.key==='Escape') {e.preventDefault();closeSheet();}
        };
    }

    function peers() {
        const list=el('div','stroll-rows');
        for(const peer of model.rows) {
            const {id,profile}=peer,remote=profile.trail,muted=model.muted.has(id);
            const choose=button('看语伴',()=>{cb.select(id);closeSheet();},'primary');
            choose.disabled=muted;
            list.append(el('div','stroll-row',heroHeadPortrait(assets,profile,46),
                el('div','',el('b','',nameOf(profile)),el('small','',muted?'本次已隐藏':labelOf(remote.language)+' · '+data.trails[remote.route].title)),
                choose,button(muted?'恢复':'隐藏',()=>cb.mute(id),'secondary')));
        }
        if (!model.rows.length) list.append(el('p','','等待朋友在同一游戏服、同一座岛打开「在线语伴」。'));
        list.append(el('small','trail-help','短句在同岛公开。隐藏后，本次散步不再显示对方的气泡和邀请。'));
        show('同岛语伴 · '+model.instanceId,'peers',list);
    }

    function phrases() {
        const peer=model.focus?.profile;
        const remote=peer?.trail;
        const replies=suggestStrollReplies(data,remote);
        topic=remote?.key+':'+remote?.seq;
        const choices=el('div','stroll-phrases');
        const cards=tab===2 ? replies : Array.from({length:8},(_,i)=>tab*8+i);
        for (const i of cards) {
            const item=button([el('b','',line(i).text),el('span','',line(i,native).text)],()=>cb.say(i),'stroll-phrase');
            item.dataset.card=i;
            choices.append(item);
        }
        const tabs=el('div','stroll-tabs');
        const labels=['打招呼','一起逛'];
        if (replies.length) labels.push('接一句');
        for (const [i,name] of labels.entries()) {
            tabs.append(button(name,()=>{tab=i;phrases();},tab===i?'primary':'secondary'));
        }
        const body=el('div','stroll-menu',tabs);
        if (tab===2) {
            const card=remote.card??remote.say;
            choices.classList.add('follow-up');
            body.append(el('div','stroll-question',heroHeadPortrait(assets,peer,46),
                el('div','',el('b','',line(card).text),el('span','',line(card,native).text)),
                button('听一听',()=>cb.listen(card),'secondary')));
        }
        body.append(choices);
        show('说句话 · 同岛可见','phrases',body);
    }
    function ask() {
        const tabs=el('div','stroll-tabs');
        for (const [i,t] of data.trails.entries()) {
            tabs.append(button(t.title,()=>{route=i;ask();},route===i?'primary':'secondary'));
        }
        const choices=el('div','stroll-phrases');
        for(let i=0;i<6;i++) {
            const card=REQUEST_CARD+route*6+i;
            const pick=line(card);
            const item=button([sprite(items[pick.id]),el('div','',el('b','',pick.text),el('span','',line(card,native).text))],
                ()=>cb.say(card),'stroll-phrase illustrated');
            item.dataset.card=card;
            choices.append(item);
        }
        show('请语伴帮忙 · 同岛可见','ask',el('div','stroll-menu',tabs,choices));
    }
    function answer() {
        const request=model.request;
        if (!request) return;
        const token=receipt=request.receipt,question=request.question;
        const clue=el('div','stroll-question',heroHeadPortrait(assets,model.focus.profile,54),
            el('div','',el('b','',question.text),el('span','',line(question.card,native).text)),
            button('听一听',()=>cb.listen(question.card),'secondary'));
        const choices=el('div','trail-finds');
        for (const id of request.choices) {
            const item=button([sprite(items[id]),el('b','',word(id))],()=>cb.answer(token,id),'trail-pick');
            item.dataset.item=id;
            choices.append(item);
        }
        feedback=el('div','stroll-feedback','选出物品，或自己写出物品名。只发送游戏内的固定回话。');
        feedback.setAttribute('role','status');
        const input=el('input');
        input.maxLength=130;
        input.lang=language;
        input.autocomplete='off';
        input.spellcheck=false;
        input.placeholder='试着用'+labelOf(language)+'写出来';
        input.setAttribute('aria-label',input.placeholder);
        const send=button('回话',null,'primary');
        send.type='submit';
        const form=el('form','stroll-write',input,send);
        form.onsubmit=e=>{e.preventDefault();cb.answer(token,null,input.value);};
        const fetch=button('去岛上找，亲手送给语伴',()=>cb.deliver(token),'stroll-go');
        show('帮帮 '+nameOf(model.focus.profile),'answer',el('div','stroll-menu',clue,choices,feedback,form,fetch));
    }

    function sayBubble(slot,profile,badge) {
        const box=balloons[slot],key=badge?.seq ? badge.key+':'+badge.seq : '';
        if (box.key===key) return;
        box.key=key;
        box.unwatch?.();
        box.node.hidden=!key;
        if (!key) return;
        const index=badge.card??badge.say;
        const phrase=line(index),meaning=line(index,native);
        const title=el('b','',slot ? nameOf(profile) : '我');
        const sentence=el('strong','',phrase.text);
        sentence.lang=language;
        box.node.replaceChildren(title,el('span','stroll-speech',sentence,el('span','',meaning.text)));
        if (phrase.answer) box.node.append(sprite(items[phrase.id]));
        box.node.title='点一下听示范';
        box.node.onclick=()=>cb.listen(index);
        box.node.dataset.card=index;
        box.unwatch=cb.watch(sentence,index);
    }

    function update(m) {
        model=m;
        const {focus,rows,invited,muted,request,badge,stars}=m;
        const remote=focus?.profile.trail;
        const asked=remote?.phase==='ask';
        const count=rows.filter(p=>!muted.has(p.id)).length;
        const meter=el('div','stroll-meter');
        for(let i=0;i<3;i++){
            const star=trailStar();
            if (i<stars) star.classList.add('lit');
            meter.append(star);
        }
        meter.setAttribute('aria-label','友谊星 '+stars);
        const title=el('div','stroll-title',el('strong','','语伴散步'),el('small','',labelOf(language)+' · 同岛可见'));
        const roster=button('同岛 '+count,peers,'secondary');
        roster.disabled=!!invited;
        head.replaceChildren(heroHeadPortrait(assets,save,48),title,meter,roster,createCloseButton(cb.exit,'结束语伴散步'));
        const reply=suggestStrollReplies(data,remote).length>0;
        const actions=el('div','stroll-actions',button(reply?'接一句':'说句话',()=>{
            tab=reply?2:0;
            phrases();
        },'primary'));
        const about=el('div','stroll-about');
        if (focus) {
            about.append(heroHeadPortrait(assets,focus.profile,46),
                el('strong','',nameOf(focus.profile)),el('span','',labelOf(remote.language)),button('走近',cb.walk,'stroll-find'));
            const next=suggestedTrail(remote);
            const invite=()=>cb.invite(focus.id,remote.key,next?.route);
            if (invited) {
                actions.append(el('span','','等待接受…'),button('取消邀请',cb.cancel,'secondary'));
            } else if (asked) {
                actions.append(button('暂不参加',cb.decline,'secondary'),button('接受邀请',invite,'stroll-go'));
            } else {
                actions.append(button('请帮忙',ask,'secondary'));
                if (request) actions.append(button('我来帮忙',answer,'stroll-go'));
                actions.append(button(next?.label||'邀寻宝',invite,next?'stroll-go':'secondary'));
            }
        } else {
            about.append(el('strong','','等朋友打开「在线语伴」'));
            actions.append(button('请帮忙',ask,'secondary'));
        }
        const hint=asked?'邀请你去'+data.trails[remote.route].title :
            m.message || (request?'语伴在找东西，点「我来帮忙」回应。':stars>=3?'友谊星点亮啦！一起去寻宝吧。':'一人提问，一人帮忙，点亮友谊星。');
        dock.replaceChildren(el('div','stroll-hint',hint),el('div','stroll-bar',about,actions));
        sayBubble(0,save,badge);
        sayBubble(1,focus?.profile,remote);
        if (menu==='peers') peers();
        if (menu==='answer' && request?.receipt!==receipt) closeSheet();
        if (menu==='phrases' && topic!==remote?.key+':'+remote?.seq) closeSheet();
    }
    function position(self,peer,width,height) {
        if (flight) fly(self,peer,width,height);
        const slots=strollBubbles(self,peer,width,height);
        for (let i=0;i<2;i++) {
            const p=i?peer:self;
            if (rings[i].hidden!==!p) rings[i].hidden=!p;
            if (!p) continue;
            rings[i].style.transform='translate('+Math.round(p.x)+'px,'+Math.round(p.y)+'px)';
            const bubble=balloons[i].node;
            if (bubble.hidden) continue;
            const {x,y,size}=slots[i];
            bubble.style.width=size+'px';
            bubble.style.left=Math.round(x)+'px';
            bubble.style.top=Math.round(y)+'px';
            bubble.style.setProperty('--arrow',Math.round(Math.min(size-26,Math.max(26,size/2+p.x-x)))+'px');
        }
    }
    function exchange(id,received) {
        if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
        flight?.parcel.remove();
        const parcel=el('div','stroll-gift',sprite(items[id]));
        flight={parcel,received,start:performance.now(),peerId:model.focus?.id};
        layer.append(parcel);
    }
    function fly(self,peer,width,height) {
        const {parcel,received,start}=flight;
        const t=(performance.now()-start)/930;
        if (!peer || flight.peerId!==model.focus?.id || peer.x<0 || peer.y<0 || peer.x>width || peer.y>height || t>1.8) {
            parcel.remove();flight=null;return;
        }
        const u=Math.min(1,t),v=received?1-u:u;
        // Pass from hand to hand. When the two heroes overlap, arc around
        // them so the item stays out of the way of their faces and words.
        const dx=peer.x-self.x,arc=4*u*(1-u);
        const offset=Math.abs(dx)<98 ? 44+arc*24 : Math.sign(dx)*34*(1-2*v);
        const x=self.x+dx*v+offset;
        const y=self.y+(peer.y-self.y)*v-35-42*arc;
        parcel.style.transform='translate('+x+'px,'+y+'px) rotate('+(u-1)*30+'deg)';
        if (u===1 && !flight.arrived) {flight.arrived=true;burst(parcel);}
    }
    function celebrate(stars) {
        clearTimeout(clearTimer);
        cheer.hidden=false;
        cheer.replaceChildren(trailStar(),el('strong','',stars===3?'三颗友谊星，全点亮啦！':'默契回应　+1'));
        if (!matchMedia('(prefers-reduced-motion:reduce)').matches) burst(cheer);
        clearTimer=setTimeout(()=>{cheer.hidden=true;},1900);
    }
    return {
        visible:yes=>{if (layer.hidden===yes) layer.hidden=!yes;},update,position,closeSheet,celebrate,exchange,answer,
        tryAgain:message=>{if (feedback) feedback.textContent=message;},
        dispose() {clearTimeout(clearTimer);for (const b of balloons) b.unwatch?.();layer.remove();},
    };
}
