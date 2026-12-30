import {createTrailSocialView} from './view_trail_pair.js';
import {tr,fill} from '../locale_runtime.js';
import {showNearbyCard} from './view_star_nearby.js';
import {heroHeadPortrait,heroPortrait} from '../hero_renderer.js';
import {el, button, svgEl} from '../ui/dom.js';
import {createCloseButton} from '../ui/controls.js';
import {guidePet} from '../companion_guide_core.js';
import {petPortrait} from '../views/adventure/view_adventure_pets.js';
import {facingToward} from '../hero_pose_core.js';
import {WISHES, TRAIL_LANGUAGES, trailLength} from '../star_trail_core.js';
import {openTrailComposer,showTrailLanguages,popup} from './view_trail_letters.js';
import {frameOffer,showTrailRecords} from './view_trail_frame.js';

export function trailStar() {
    const star = svgEl('svg', {viewBox:'0 0 40 40', 'aria-hidden':true, class:'trail-star'});
    star.append(svgEl('path', {d:'M20 2 26 13 38 16 29 25 31 37 20 31 9 37 11 25 2 16 14 13Z', fill:'currentColor', stroke:'#ae691f', 'stroke-width':2, 'stroke-linejoin':'round'}),
        svgEl('path', {d:'M20 6 21 18 7 17 16 15Z', fill:'#fff9cd'}));
    return star;
}

export function sprite(art) {
    const node = el('span','trail-sprite');
    const [x,y,w,h] = art.crop, side = Math.max(w,h);
    const image = el('span');
    Object.assign(image.style, {
        backgroundImage:'url("' + art.url + '")',
        backgroundSize:100*art.atlasWidth/w + '% ' + 100*art.atlasHeight/h + '%',
        backgroundPosition:100*x/(art.atlasWidth-w) + '% ' + 100*y/(art.atlasHeight-h) + '%',
        width:100*w/side+'%', height:100*h/side+'%',
    });
    node.append(image);
    node.setAttribute('aria-hidden','true');
    return node;
}

export function burst(parent) {
    for (let i=0; i<14; i++) {
        const star = trailStar(), angle = i * Math.PI / 7;
        const r = i % 2 ? 70 : 116;
        star.style.setProperty('--tx', r*Math.cos(angle)+'px');
        star.style.setProperty('--ty', r*Math.sin(angle)+'px');
        star.classList.add('trail-spark');
        parent.append(star);
    }
}

const layouts = {
    3:[[19,45],[50,27],[81,45]],
    4:[[15,51],[37,25],[63,25],[85,51]],
    5:[[13,31],[50,21],[87,31],[27,72],[73,72]],
    6:[[15,23],[50,18],[85,23],[18,74],[50,78],[82,74]],
};

// Short screens have room to fan out to the sides, leaving the middle
// open for the hero and keeping the keyboard numbers above the footer.
const shortLanes = {
    3:[19,38,75], 4:[15,34,66,85],
    5:[10,25,40,65,85], 6:[8,24,39,61,76,92],
};

function createWalker(assets, save) {
    const node = el('canvas','trail-walker');
    node.width=260; node.height=300;
    const ctx = node.getContext('2d');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let frame, x=50, y=67, stop;
    const prepared=assets.hero.ensure(assets.hero.appearance(save,{mounted:false}));
    void prepared.then(()=>{ if (node.isConnected && !stop) draw(performance.now()); });
    function draw(time, facing=0, moving=false) {
        node.style.left=x+'%';
        node.style.top=y+'%';
        ctx.clearRect(0,0,260,300);
        ctx.fillStyle='#3929164a';
        ctx.beginPath();ctx.ellipse(130,274,68,14,0,0,Math.PI*2);ctx.fill();
        assets.hero.drawSave(ctx, save, 130, 275, time/1000, moving, 3, {mounted:false, facing, reducedMotion:reduced.matches});
    }
    function cancel() { cancelAnimationFrame(frame); stop?.(); stop=null; }
    function walk(tx,ty) {
        cancel();
        const dx=tx-x,dy=ty-y,ox=x,oy=y,start=performance.now();
        const duration=reduced.matches ? 0 : Math.min(710,200+Math.hypot(dx,dy)*8);
        return new Promise(resolve => {
            stop=resolve;
            const tick=now=>{
                const t=duration ? Math.min(1,(now-start)/duration) : 1;
                x=ox+dx*t;y=oy+dy*t;
                if (t>=1) { draw(now); stop=null; resolve(); return; }
                draw(now,facingToward(dx,dy),true);
                frame=requestAnimationFrame(tick);
            };
            frame=requestAnimationFrame(tick);
        });
    }
    return {node, walk, cancel, center(count){ cancel();x=50;y=count===6?58:74;draw(0); }};
}

export function createTrailView(root, {assets,save}, cb) {
    root.className='overlay visible trail-overlay';
    const page=el('section','star-trail');
    page.setAttribute('role','dialog');
    page.setAttribute('aria-modal','true');
    page.setAttribute('aria-label',tr('星愿寻宝'));
    page.tabIndex=-1;
    root.replaceChildren(page);
    const walker=createWalker(assets,save);
    let partnerWalker, runner=walker;
    const social=createTrailSocialView(page,assets,save,cb);
    const pet=() => petPortrait(assets,guidePet(save,assets.content),0,92);
    function closeActivity(event){
        // The top-right settings button in camp is directly under this close
        // control. Only ignore a second touch at the same point after exit.
        if (event?.pointerType==='touch' || event?.sourceCapabilities?.firesTouchEvents) {
            const {clientX:x,clientY:y,timeStamp}=event;
            const doc=page.ownerDocument;
            const clean=()=>doc.removeEventListener('click',guard,true);
            // A slow camp redraw can queue a touch for longer than the
            // double-tap window. Test when it began, not when JS received it.
            let readyAt=Infinity;
            function guard(next) {
                clean();
                if (!next.detail || next.timeStamp>=readyAt || Math.hypot(next.clientX-x,next.clientY-y)>=24) return;
                next.preventDefault();
                next.stopImmediatePropagation();
            }
            doc.addEventListener('click',guard,true);
            requestAnimationFrame(()=>{
                readyAt=Math.max(timeStamp+350,performance.now());
                setTimeout(clean,350);
            });
        }
        cb.close();
    }
    const exit=()=>createCloseButton(closeActivity,tr('退出星愿寻宝'));
    let clue, note, field, current, composer, stopOffer, picking=false;
    // On a small phone a pick and the next screen's handoff can occupy the same spot.
    // Ignore only repeat taps across a repaint. Keyboard events have detail === 0.
    let lastChoice;
    page.addEventListener('click',event=>{
        if(!event.detail)return;
        const {clientX:x,clientY:y,timeStamp:time}=event;
        if(lastChoice && !lastChoice.button.isConnected && time-lastChoice.time<350 &&
            Math.hypot(x-lastChoice.x,y-lastChoice.y)<24){
            event.preventDefault();
            event.stopPropagation();
            return;
        }
        const button=event.target.closest('.trail-family button,.trail-resume,.trail-restart button,.trail-top .trail-chip,'+
            '.tp-command button,.tp-quick button,.tm-pending button,.tp-screen .tp-option,.tp-screen button.tm-empty,'+
            '.tp-screen .tp-pin,.tp-find button,.tp-sheet button,.tp-head button,.tide-entry,.trail-meet .trail-actions button');
        lastChoice=button ? {button,x,y,time} : null;
    },true);
    function notice(text, ...controls) {
        stopOffer?.();
        page.replaceChildren(el('div','trail-paper trail-notice',exit(),el('p','',text),controls));
    }

    function resumeTicket({paused,items,backgrounds,data}) {
        if (!paused) return null;
        const trail=data.trails[paused.selected];
        const art=el('span','trail-resume-art',sprite(items[trail.art]));
        art.style.backgroundImage='url("'+backgrounds[trail.scene]+'")';
        const languages=TRAIL_LANGUAGES[paused.native].name+' → '+TRAIL_LANGUAGES[paused.language].name;
        const ticket=button([art,
            el('span','trail-resume-copy',el('strong','',tr('继续双人寻宝')),
                el('span','',tr(trail.title),' · ',tr(paused.turn)),el('small','',languages)),
            el('span','trail-resume-count',trailStar(),paused.step+' / 6')],cb.resume,'trail-resume');
        return ticket;
    }

    function confirmRestart(trail,step,fromResult,confirm) {
        const {modal,body,dismiss}=popup(page,tr('另开一局？'));
        modal.classList.add('trail-restart');
        const message=step
            ? fill('从「{route}」第一题开始，原来那局的 {count} 颗星会清零。',{route:trail.title,count:step}).text
            : fill('改玩「{route}」会替换搭档刚交给你的线索。',{route:trail.title}).text;
        const back=button(tr(fromResult?'取消':'返回地图'),dismiss,'primary');
        const restart=button(tr('重新开始'),()=>{ dismiss(); confirm(); },'secondary');
        body.append(el('p','',message),el('div','trail-actions',back,restart));
        modal.showModal();
        back.focus();
    }

    function lobby(m) {
        const {data, selected, album, items, backgrounds}=m;
        const trail=data.trails[selected];
        const language = button(TRAIL_LANGUAGES[m.native].name+' → '+TRAIL_LANGUAGES[m.language].name,
            ()=>showTrailLanguages(page,m,cb),'trail-chip');
        language.title=tr('切换本次寻宝语言');
        const head=el('header','trail-header',el('div','trail-brand',trailStar(),tr('星愿寻宝')),language,exit());
        const routes=el('div','trail-routes');
        for (const [i,t] of data.trails.entries()) {
            const count=album[t.id]?.stickers.length || 0;
            const b=button([el('span','trail-scenery'),sprite(items[t.art]),el('b','',tr(t.title)),
                el('small','', count ? fill('贴纸 {count} / {total}',{count,total:t.items.length}).text
                    : fill('收集{badge}',{badge:t.badge}).text)],()=>cb.select(i),'trail-route');
            b.firstChild.style.backgroundImage='url("'+backgrounds[t.scene]+'")';
            b.setAttribute('aria-pressed',String(selected===i));
            routes.append(b);
        }
        const shelf=el('div','trail-shelf');
        for (const id of trail.items) {
            const found=album[trail.id]?.stickers.includes(id);
            const item=button([sprite(items[id]),el('span','',found ? m.line(id).word : '?')],()=>cb.listen(m.line(id).request),'trail-sticker');
            item.disabled=!found;
            item.title=found ? m.line(id,m.native).word : tr('找到它，收集贴纸');
            shelf.append(item);
        }
        const intro=el('div','trail-intro',pet(),el('div','',el('h1','',tr(trail.title)),el('p','',tr(trail.story))));
        if (m.deliveries[trail.id]) intro.append(button(m.equipped===trail.id?'收起尾迹':'佩戴星光',cb.toggleCharm,'trail-chip'));
        const actions=el('div','trail-actions trail-depart',
            button(tr('和抱抱龙出发'),()=>cb.start('solo'),'primary'),
            button(tr(m.paused?'另开双人局':'同屏双人 · 轮流说'),()=>cb.start('family'),'secondary'),
            button(tr(m.meeting?'在线语伴 · 去会合':'在线语伴'),cb.meet,m.meeting?'primary':'secondary'),
            m.courier && button(tr('星光快递'),cb.deliver,'secondary'));
        const more=el('div','trail-actions trail-extras',
            cb.tide && button([el('b','',tr('潮汐邮局')),el('span','',tr(m.tideSeat?'回到小船':'两部手机同玩'))],
                cb.tide,m.tideSeat?'tide-entry tide-return':'tide-entry'),
            button([trailStar(),el('b','',tr('星光飞毯')),el('span','',tr('双人同时玩'))],cb.fly,'flight-entry'),
            button([sprite(items.sunflower),el('b','',tr('萤火花园')),el('span','',tr('每日拼词'))],cb.grow,'garden-entry'));
        const pilot=cb.pilotStatus();
        const records=button(tr(pilot.canShare?'试玩记录与分享':'试玩记录'),()=>showTrailRecords(page,cb),'trail-record-link');
        const frame=pilot.finished ? frameOffer(page,()=>makePhoto(m),cb) : null;
        stopOffer=frame?.stop;
        page.replaceChildren(el('div','trail-paper trail-lobby',head,resumeTicket(m),routes,intro,shelf,actions,
            el('small','trail-help',m.status || (m.meeting?'会合地点 · 游戏服 '+m.meeting.instanceId+'　'+m.meeting.name+'　点「在线语伴」确认。':
                tr('同屏时，一人说线索，另一人点图寻宝。'))),
            el('div','trail-other',el('b','',tr('更多玩法')),records),more,frame?.offer));
    }

    function progress(run) {
        const stars=el('div','trail-stars');
        for (let i=0;i<trailLength(run);i++) {
            const star=trailStar();
            if(i<run.step) star.classList.add('lit');
            stars.append(star);
        }
        stars.setAttribute('aria-label',fill('已点亮 {count} 颗星',{count:run.step}).text);
        return stars;
    }

    function choose(m) {
        const {round,items,pending,line,native}=m;
        if(m.team&&!m.myTurn) return social.waiting(m);
        const count=(m.run.step+1)+' / '+WISHES;
        const box=el('div','trail-paper trail-choose');
        if(m.team){
            box.append(el('small','','轮到你出题 · '+count),el('h2','',pending?'把线索告诉语伴':'选一样，让语伴来找'));
        }else{
            box.classList.add('trail-family');
            box.append(el('h2','',tr(round.speaker?'小朋友出题':'家长出题'),el('small','',count)),
                el('p','trail-family-tip',tr(pending?'念出这句，或放给搭档听':'请搭档闭眼，再选一件宝物')));
        }
        if(pending) {
            const text=line(pending).request;
            const clue=el('strong','',text),meaning=el('p','',line(pending,native).request);
            clue.lang=m.language;meaning.lang=native;
            box.append(sprite(items[pending]),clue,meaning,
                el('div','trail-actions',button(tr('听示范'),()=>cb.listen(text),'secondary'),
                    m.canReselect ? button(tr('重选宝物'),cb.reselect,'secondary') : null,
                    button(m.team?'发送线索':tr('藏好答案，换人找'),()=>cb.wish(),'primary')));
        } else {
            const row=el('div','trail-picks');
            for(const id of round.choices) row.append(button([sprite(items[id]),line(id).word],()=>cb.wish(id),'trail-pick'));
            box.append(row);
        }
        page.append(box);
    }

    function find(m) {
        const {run,round,line,native,items}=m;
        const {target,relay,choices}=round;
        const req=relay?'word':'request';
        const phrase=line(target)[req];
        const secret=run.mode==='family'&&!relay;
        const spoken=secret?tr('听搭档的线索，找一找'):phrase;
        clue=el('strong','',spoken);
        clue.lang=secret?document.documentElement.lang:m.language;
        const translation=el('span','trail-gloss',line(target,native)[req]);
        translation.hidden=secret||relay||run.step>0;
        const hint=button(tr('提示'),()=>{
            cb.hint();
            clue.textContent=phrase;
            clue.lang=m.language;
            translation.hidden=false;
            hint.hidden=true;
        },'trail-chip');
        hint.hidden=!translation.hidden;
        const voice=button(tr('听一听'),()=>cb.listen(phrase),'trail-chip');
        const watching=m.team&&!m.myTurn;
        const relayStep=relay ? fill('接力 {count} / 3',{count:run.step-WISHES+1}).text : '';
        let speaker;
        if (m.team) speaker=(watching?'语伴正在找':'轮到你找')+(relay?' · 接力':'');
        else if (run.mode==='family') {
            const turn=el('b','trail-turn',tr(round.speaker?'家长找':'小朋友找'));
            turn.dataset.player=round.speaker?'parent':'child';
            speaker=[turn,relay && el('span','trail-leg',relayStep)];
        } else speaker=relay?relayStep:m.guest?assets.content.pets[m.guest]?.name:tr('抱抱龙的心愿');
        const face=m.team?heroHeadPortrait(assets,watching?save:m.team.partner,64):m.guest?petPortrait(assets,m.guest,0,92):pet();
        const who=el('small','',speaker);
        if(run.mode==='family') who.setAttribute('role','status');
        const bubble=el('div','trail-bubble',face,el('div','trail-sentence',who,clue,translation),
            el('div','trail-tools',voice,hint));
        field=el('div','trail-field');
        const points=layouts[choices.length];
        for (const [i,id] of choices.entries()) {
            const b=button([el('span','trail-ring'),sprite(items[id]),el('span','trail-key',i+1)],()=>cb.collect(id),'trail-object');
            b.dataset.item=id;
            b.disabled=!!watching;
            b.setAttribute('aria-label',(i+1)+' · '+line(id).word);
            b.style.setProperty('--spot-x',points[i][0]+'%');
            b.style.setProperty('--spot-y',points[i][1]+'%');
            b.style.setProperty('--lane-x',shortLanes[choices.length][i]+'%');
            b.style.setProperty('--delay',(-i*.47)+'s');
            field.append(b);
        }
        if(m.team && !partnerWalker) partnerWalker=createWalker(assets,m.team.partner);
        runner=watching?partnerWalker:walker;
        field.append(runner.node);
        field.dataset.count=choices.length;
        runner.center(choices.length);
        field.onclick=e=>{
            if (e.target!==field || picking || watching) return;
            const rect=field.getBoundingClientRect();
            void walker.walk((e.clientX-rect.left)*100/rect.width,(e.clientY-rect.top)*100/rect.height);
        };
        note=el('div','trail-note',tr(relay?'再找一次，点亮星光！':'点宝物去拾取，或输入单词施法'));
        note.setAttribute('role','status');
        const input=el('input');
        input.maxLength=90;
        input.autocomplete='off';
        input.spellcheck=false;
        input.placeholder=tr('输入'+TRAIL_LANGUAGES[m.language].label+'（选填）');
        input.setAttribute('aria-label',input.placeholder);
        const cast=el('button','primary',tr('施法'));
        cast.type='submit';
        const form=el('form','trail-spell',input,cast,button(tr('拼句回信'),cb.compose,'trail-chip'));
        form.onsubmit=e=>{e.preventDefault();cb.submit(input.value);};
        if (watching) note.textContent='等语伴捡到宝物，也可以说句话鼓励对方。';
        page.append(bubble,field,el('div','trail-footer',note,watching?null:form));
    }

    let replay;
    function rematch(state) {
        if (!state || !replay?.box.isConnected) return;
        const {box,info,go}=replay;
        if (!box.hidden && go.disabled===state.ready && replay.partnerReady===state.partnerReady) return;
        box.hidden=false;
        replay.partnerReady=state.partnerReady;
        go.disabled=state.ready;
        go.textContent=state.ready?'我已准备好':'一起去'+current.data.trails[state.route].title;
        const who=current.team.seat===1?'你':'语伴';
        info.textContent=state.ready?'等语伴一起出发…':state.partnerReady?'语伴已准备好！下局'+who+'先出题':'两人都准备好就出发，下局'+who+'先出题';
    }
    function makePhoto(m, celebrate=false) {
        const trail=m.data.trails[m.selected];
        const prize=el('div','trail-prize',sprite(m.items[trail.art]));
        const photo=el('div','trail-memento',heroPortrait(assets,save,102,120,{facing:2}),prize,
            m.team?heroPortrait(assets,m.team.partner,102,120,{facing:1}):m.guest?petPortrait(assets,m.guest,0,96):pet());
        photo.style.backgroundImage='url("'+m.backgrounds[trail.scene]+'")';
        if (celebrate) burst(prize);
        return photo;
    }

    function duetVictory(m,photo,finds,stats,offer) {
        const {data,run,items,language,native,selected}=m;
        const currentRoute=run.trail, nextRoute=data.trails[(selected+1)%data.trails.length];
        const thanks=currentRoute.thanks[language];
        const speaking=svgEl('svg',{viewBox:'0 0 24 24','aria-hidden':true});
        speaking.append(svgEl('path',{fill:'currentColor',d:'M2 9h5l6-5v16l-6-5H2z'}),
            svgEl('path',{d:'M16 8q4 4 0 8m3-11q7 7 0 14',fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round'}));
        const line=el('strong','',thanks),meaning=el('small','',currentRoute.thanks[native]);
        line.lang=language; meaning.lang=native;
        const voice=button([speaking,el('span','',line,meaning)],()=>cb.listen(thanks),'trail-thanks');
        voice.title=tr('听一听');
        voice.setAttribute('aria-label',voice.title+' · '+thanks+' · '+meaning.textContent);
        const souvenir=el('div','trail-keepsake',photo,
            el('h1','',tr(currentRoute.badge),' · ',tr('六星达成')),voice);
        const option=(route,label,action,cls)=>button([sprite(items[route.art]),
            el('span','',el('b','',tr(label)),el('small','',tr(route.title)))],action,cls);
        const choices=el('div','trail-rematch',
            el('p','trail-first',tr('下一局'),' · ',el('b','',tr(run.swap?'家长先说':'小朋友先说'))),
            el('div','trail-actions',
                option(currentRoute,'再玩一次',()=>cb.start('family'),'secondary'),
                option(nextRoute,'下一站',cb.next,'primary')));
        page.append(el('div','trail-paper trail-victory trail-duet-result',souvenir,choices,
            el('div','trail-souvenirs',el('p','',tr(currentRoute.ending)),finds,stats,
                m.courier && button(tr('星光快递'),cb.deliver,'secondary'),offer)));
    }

    function victory(m) {
        const {run,line,items,native,language}=m;
        const trail=run.trail;
        const photo=makePhoto(m,true);
        const frame=frameOffer(page,()=>makePhoto(m),cb);
        stopOffer=frame.stop;
        const finds=el('div','trail-finds');
        for(const id of run.wishes) {
            const word=el('strong','',line(id).word),meaning=el('small','',line(id,native).word);
            word.lang=language;meaning.lang=native;
            finds.append(button([sprite(items[id]),word,meaning],()=>cb.listen(line(id).reply),'trail-pick'));
        }
        const stats=el('p','trail-stats',...[
            fill('最佳连击 × {best}',{best:run.best}),fill('施法 {n} 次',{n:run.spells}),
            fill('回信 {n} 封',{n:run.letters}),fill('贴纸 {count} / {total}',{count:m.album[trail.id].stickers.length,total:trail.items.length}),
        ].map(label=>el('span','',label.text)));
        if (run.mode==='family' && !run.visitor) return duetVictory(m,photo,finds,stats,frame.offer);
        const info=el('small'),go=button('',cb.ready,'primary');
        const box=el('div','trail-again',info,go);
        box.hidden=true;
        info.setAttribute('role','status');
        replay={box,info,go};
        page.append(el('div','trail-paper trail-victory',photo,frame.offer,el('h1','',tr(trail.badge),' · ',tr(trailLength(run)===WISHES?'找齐三件':'六星达成')),
            el('p','',tr(m.delivered ? m.thanks : trail.ending)),el('strong','',trail.thanks[language]),finds,stats,
            m.team && box,
            el('div','trail-actions',m.delivered ? [button(tr('带纪念品回广场'),cb.close,'primary'),
                !run.relayRequested&&button(tr('再玩三次接力'),cb.relay,'secondary'),
                button(tr(run.mode==='family'?'换人先说':'两人轮流玩'),()=>cb.start('family'),'secondary')] :
                run.mode==='online' ? button(m.team?'离队回地图':'返回星愿地图',cb.lobby,m.team?'secondary':'primary') :
                [button(tr('再玩一次'),()=>cb.start(run.mode),'secondary'),button(tr(run.mode==='family'?'下一站 · 换人先说':'下一站'),cb.next,'primary')],
                m.courier && button(tr(m.team?'离队送快递':'星光快递'),cb.deliver,'secondary'))));
        rematch(m.rematch);
    }

    page.onkeydown=e=>{
        if(e.key==='Escape') {
            // A held Back key may reach the lobby after a game has closed.
            e.stopPropagation();
            if(!e.repeat&&!e.isComposing&&e.keyCode!==229)cb.close();
            return;
        }
        if(e.target.tagName==='INPUT') { e.stopPropagation();return; }
        if(current?.round?.phase==='find'&&!e.repeat&&/^[1-6]$/.test(e.key)) {
            const id=current.round.choices[Number(e.key)-1];
            if(id) cb.collect(id);
        }
    };

    return {
        message:social.message,confirmRestart,
        badCode:social.badCode,
        nearby:(m,handlers)=>showNearbyCard(page,assets,save,m,handlers),
        travelling:meeting=>notice('正在前往游戏服 '+meeting.instanceId+' · '+meeting.name+'…'),
        closeActivity,
        focusTide(){
            const entry=page.querySelector('.tide-entry');
            entry?.scrollIntoView({block:'nearest'});
            entry?.focus({preventScroll:true});
        },
        activityRoot(kind) {
            stopOffer?.();
            current=null;
            page.dataset.phase=kind;
            page.replaceChildren();
            return page;
        },
        compose(options) {
            composer=openTrailComposer(page,options,sprite(options.image),cb);
        },
        closeComposer() {
            const open=composer;
            composer=null;
            open?.close();
        },
        edit:(...args)=>composer?.edit(...args),
        meet(m) {
            stopOffer?.();
            current=null;
            social.clear();
            social.meet(m);
        },
        loading:()=>notice(tr('正在打开星愿地图…')),
        failed:()=>notice(tr('地图暂时打不开。'),button(tr('再试一次'),cb.retry,'primary')),
        paint(m) {
            stopOffer?.();
            stopOffer=null;
            current=m;
            picking=false;
            const {run,round}=m;
            page.dataset.phase=round?.phase||'lobby';
            page.classList.toggle('trail-same-screen',run?.mode==='family');
            page.style.backgroundImage='url("'+m.backgrounds[m.data.trails[m.selected].scene]+'")';
            page.replaceChildren();
            if(!run) {
                partnerWalker?.cancel();
                partnerWalker=null;
                social.clear();
                lobby(m);
            }
            else {
                page.append(el('header','trail-top',button('‹ '+tr(run.trail.title),cb.lobby,'trail-chip'),progress(run),exit()));
                if(round.phase==='choose') choose(m);
                if(round.phase==='find') find(m);
                if(round.phase==='won') victory(m);
                if(m.team) social.chat(m);
            }
            page.focus({preventScroll:true});
        },
        center:walker.center,
        rematch,
        prompt:()=>clue,
        walk(id, spell) {
            picking=true;
            const obj=field.querySelector('[data-item="'+id+'"]');
            obj.classList.add('target');
            if(spell) {
                const effect=el('span','trail-cast');
                effect.style.left=walker.node.style.left;
                effect.style.top=walker.node.style.top;
                field.append(effect);
                burst(effect);
            }
            // The same treasures form a single row on a short landscape
            // screen. Walk towards the actual button after any rotation.
            const x=100*obj.offsetLeft/Math.max(1,field.clientWidth), y=100*obj.offsetTop/Math.max(1,field.clientHeight);
            return runner.walk(x+(x<50?10:-10),y+10);
        },
        feedback(text, ok, id, run) {
            picking=ok;
            note.textContent=text;
            note.classList.toggle('success',ok);
            if(!id) return;
            const obj=field.querySelector('[data-item="'+id+'"]');
            obj.classList.remove('target');
            if(ok) {
                obj.classList.add('found');
                burst(obj);
                page.querySelector('.trail-stars').replaceWith(progress(run));
                if(run.combo>1) obj.append(el('span','trail-combo',fill('{n} 连击',{n:run.combo}).text));
                page.querySelector('input')?.blur();
            } else obj.classList.add('tried');
        },
        dispose() { stopOffer?.();walker.cancel();partnerWalker?.cancel();social.clear();page.remove(); },
    };
}
