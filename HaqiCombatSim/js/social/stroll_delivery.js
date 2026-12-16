import {hashSeed} from '../rng_core.js';
import {withinReach,strollLine} from '../star_stroll_core.js';
import {createCourierField} from '../learning/courier_field.js';
import {createCourierView} from '../learning/view_star_courier.js';

// One volunteer, one question. Position and the chosen object stay local.
// Only the existing fixed reply is sent, after a second tap next to the peer.
export function createStrollDelivery({canvas,getContext,requestPath,toast,sound,active,session,peer,request,
    partner,watch,listen,reply,quick,miss,exit,walk,rings,makeView=createCourierView}) {
    const {resources,language,native}=session;
    const {data}=resources;
    const {question,answer,receipt}=request;
    const item=question.id;
    const seed=hashSeed(receipt);
    let carrying=false,delay=0,unwatch,closeEnough=false;
    const view=makeView(canvas,getContext().assets,{...resources,language,recipient:peer.profile},{
        exit,quick,relocate:place,
        hint:()=>{if (active() && !delay && !carrying) view.help(item);},
        approach:id=>field.approach(id),
        listen:()=>{if (active()) listen(carrying?answer.card:question.card);},
        give() {
            if (!active() || !carrying) return;
            const ctx=getContext(),other=partner(ctx);
            if (!other) return;
            if (!closeEnough || !withinReach(ctx.save.position,other.position)) {walk();return;}
            reply();
        },
    });
    const field=createCourierField({canvas,getContext,toast,requestPath,view,rings,active:()=>active() && !carrying && !delay});
    const translation=card=>strollLine(data,card,native).text;
    function place() {
        if (!active() || carrying || delay) return;
        const sites=field.place(request.choices,seed);
        unwatch?.();
        if (!sites.length) {view.relocate();return;}
        view.paint({sites,trail:data.trails[question.route],line:{request:question.text},translation:translation(question.card)});
        unwatch=watch(view.prompt(),question.card);
    }
    function tick(ctx,dt,other) {
        if (delay>0) {
            delay=Math.max(0,delay-dt);
            if (!delay) {
                carrying=true;
                field.stop();
                unwatch?.();
                view.handoff(item,answer.text,translation(answer.card));
                unwatch=watch(view.prompt(),answer.card);
            }
        }
        const {position}=ctx.save;
        if (carrying) {
            closeEnough=withinReach(position,other?.position);
            const screen=ctx.renderer.worldToScreen;
            view.approachFriend(screen(position),other && screen(other.position),canvas.clientWidth,canvas.clientHeight,closeEnough);
            return;
        }
        if (!delay && field.needsPlacement(position)) place();
        const near=field.tick(ctx,delay>0);
        if (!near) return;
        const words=data.items[near.id];
        const label=words[language][0]+' · '+words[native][0];
        if (near.id!==item) {
            miss();
            view.feedback(near.id,label+'，再找找！',false);
            return;
        }
        delay=.85;
        view.feedback(item,label+'，找到了！',true);
        sound.play('petJoin');
    }
    function dispose() {
        field.stop();
        unwatch?.();
        view.dispose();
    }
    return {peerId:peer.id,receipt,item,start:place,tick,dispose,key:field.key,show:view.show};
}
