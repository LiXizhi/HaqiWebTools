import {crossing,currentBank,landing,launchBoat,ferryAction} from '../brook_core.js';
import {changeSong} from '../whalesong_core.js';
import {habitats} from '../wildlife_core.js';
import {whaleHome,whaleTrail,whaleWays,settleWhale,afterFlight} from '../skywhale_core.js';
import {createWhaleField,paintSkywhale} from '../views/adventure/view_skywhale.js';

export function createSkywhale({getContext,valid,show,write,walk,seek,close,resetField}){
    let returning=null;
    let plan,here,original,phase,travel,steps,last,day,offer,rest,offeredBook;
    const field=createWhaleField(follow);
    const near=(p,r)=>Math.hypot(p.x-habitats[r.id].x,p.y-habitats[r.id].y)<=86;
    function reset(date){
        day=date;returning=null;plan=here=phase=travel=last=offer=original=offeredBook=null;
        steps=0;rest=136;
        field.banner();
    }
    function returnToRoad(id){
        reset(day);rest=1560;
        if(id!=null){returning=id;seek(id);}
        else close();
    }
    // An invitation can outlast the walk that first triggered it. If the
    // next trail is already within reach, walking may finish in one frame.
    function rememberRoad(id){
        if(offer)original=id;
    }
    function move(){
        const p=habitats[here.id];
        travel={kind:'wildlife',id:p.id,x:p.x,y:p.y,day,wake:true,epoch:getContext().roleEpoch};
        phase=null;offer=null;steps=0;
        resetField();
        field.banner('travel',here,plan);
        walk(travel);
    }
    function drift(){
        plan.brook=currentBank(getContext().save,day)||plan.brook;
        const b=plan.brook;
        here={...plan.start,id:b.stage?landing(b):b.from};
        plan.water=true;
        move();
    }
    function resultPage(id){
        const home=whaleHome(getContext().save);
        reset(day);
        show({mode:'whale',step:'kept',here:home,original:id});
    }
    function bankPage(brook,step){
        phase={mode:'whale',step,here,original,brook,deep:brook.stage==='rapid'};
        show(phase);
    }
    function follow(key){
        const c=getContext();
        if(!valid()||c.panel||c.dialog||field.host.hidden)return;
        if(key==='pass'){reset(day);rest=1850;return;}
        if(key==='recall'){
            const home=whaleHome(c.save);
            if(!plan&&home&&near(c.save.position,home))show({mode:'whale',step:'memory',here:home});
            return;
        }
        if(!plan)return;
        if(phase&&near(c.save.position,here)){show(phase);return;}
        if(offer){
            if(c.destination?.kind==='wildlife')original=c.destination.id;
            // A short walk can open the camera while the offer is still up.
            // Re-read the last care even when the save was changed in place.
            plan.brook=crossing(c.save,plan);
        }
        if(key==='brook'||plan.brook?.stage)return drift();
        move();
    }
    function arrive(target){
        if(!plan||!travel||target.id!==travel.id)return;
        travel=null;
        if(plan.water){
            const b=plan.brook;
            field.banner('resume',here,plan);
            if(b.stage==='far'){
                if(write(s=>ferryAction(s,plan.start,b,'finish',null,settleWhale)))resultPage(original);
            }else bankPage(b,b.stage==='rapid'?'puzzle':b.stage==='near'?'bank':'creek');
            return;
        }
        if(plan.song){
            const {home,back}=plan;
            const next={mode:'whale',step:'meeting',here:home,original,back};
            reset(day);rest=1500;
            show(next);
            return;
        }
        if(plan.visit){
            const home=here;
            reset(day);rest=1500;
            show({mode:'whale',step:'memory',here:home});
            return;
        }
        field.banner('resume',here,plan);
        phase={mode:'whale',step:'perch',here,plan,original,ways:whaleWays(getContext().save,plan,here)};
        show(phase);
    }
    function tick(c,hidden,trail,ready){
        // On a short walk the footprints can open just as the whale arrives.
        // Leave the offer until the player chooses a hiding spot or dismisses it.
        field.host.hidden=hidden||!!trail&&!offer;
        field.host.classList.toggle('with-tracks',!!trail);
        const {save,destination}=c;
        if(hidden||trail){last=null;return !!offer;}
        if(destination?.weather){
            if(plan)reset(day);
            return false;
        }
        if(offer&&offeredBook!==save.wildlife){
            offeredBook=save.wildlife;
            plan.brook=crossing(save,plan);
            field.banner('offer',here,plan);
        }
        const pos=save.position;
        const d=last?Math.hypot(last.x-pos.x,last.y-pos.y):0;
        last={...pos};
        if(returning!=null){
            if(destination?.kind==='wildlife'&&destination.id===returning)return true;
            returning=null;
        }
        if(travel){
            if(destination!==travel){
                travel=null;field.banner('resume',here,plan);
            }
            return true;
        }
        if(phase&&!near(pos,here))reset(day);
        if(d>0&&d<140)steps+=d;
        if(plan){
            if(!phase&&steps>1350){reset(day);rest=1600;return false;}
            return true;
        }
        if(!ready||steps<rest||!d||destination&&
            (destination.kind!=='wildlife'||destination.side!=null||destination.weather))return false;
        return encounter(save);
    }
    function encounter(save){
        plan=whaleTrail(save,day);
        if(!plan){steps=0;return false;}
        steps=0;
        plan.brook=crossing(save,plan);
        offeredBook=save.wildlife;
        here=plan.start;original=getContext().destination?.id;offer=true;
        field.banner('offer',here,plan);
        return true;
    }
    function position(host,c,now){
        if(!host.contains(field.host))host.append(field.host);
        if(field.host.hidden)return;
        const home=whaleHome(c.save);
        const local=home&&habitats[home.id].zone===c.save.zone&&home;
        field.position(c,now,plan?here:local,!!plan,!!travel,!!offer,plan?plan.song:c.save.wildlife?.wake?.song,
            plan?(plan.water||offer?plan.brook:null):c.save.wildlife?.wake?.brook);
    }
    function act(page,key,value){
        const c=getContext();
        if(key==='continueBoat'){
            if(!currentBank(c.save,day))return;
            reset(day);
            plan=whaleTrail(c.save,day);
            if(plan)drift();
            return;
        }
        if(key==='remember'){
            const r=whaleHome(c.save);
            if(r)show({mode:'whale',step:'memory',here:r,back:page});
            return;
        }
        if(key==='back'&&page.back){show(page.back);return;}
        if(key==='resume'){returnToRoad(page.original);return;}
        if(key==='visit'&&['kept','memory'].includes(page.step)){
            const home=whaleHome(c.save);
            if(!home||habitats[home.id].zone!==c.save.zone)return;
            reset(day);rest=1750;
            plan={start:home,visit:true};here=home;move();
            return;
        }
        if(key==='drifted'&&page.step==='drifting'){
            if(currentBank(c.save,day)){
                reset(day);
                plan=whaleTrail(c.save,day);
                original=page.original;
                if(plan)drift();
            }else if(whaleHome(c.save)?.day===day)resultPage(page.original);
            return;
        }
        if(page===phase&&plan&&near(c.save.position,here)){
            if(key==='creek'&&page.step==='perch'&&here.bond===1&&here.style==='rest'){
                plan.water=true;
                bankPage(plan.brook,'creek');return;
            }
            if(page.brook){
                const b=page.brook;
                if(key==='unwind'&&!b.stage){
                    plan.water=false;here=plan.start;
                    phase={mode:'whale',step:'perch',here,plan,original,ways:whaleWays(c.save,plan,here)};
                    show(phase);return;
                }
                if(key==='puzzle'&&page.step==='creek'){bankPage(b,'puzzle');return;}
                if(key==='sail'&&page.step==='puzzle'){
                    const ok=write(s=>b.stage?ferryAction(s,plan.start,b,key,value,settleWhale):
                        launchBoat(s,plan,b,value));
                    if(!ok)return;
                    const next={...page,step:'drifting',moves:value};
                    reset(day);
                    show(next);return;
                }
                if(page.step==='bank'&&(key==='moor'||key==='rapid')){
                    if(!write(s=>ferryAction(s,plan.start,b,key,null,settleWhale)))return;
                    if(key==='moor')resultPage(original);
                    else{
                        plan.brook=currentBank(getContext().save,day);
                        bankPage(plan.brook,'puzzle');
                    }
                    return;
                }
            }
        }
        const song=c.save.wildlife?.wake?.song;
        if(song&&page.here?.seed===whaleHome(c.save)?.seed&&song.day===day){
            if(key==='sing'&&['kept','memory'].includes(page.step)&&['ready','risk','held'].includes(song.phase)){
                reset(day);original=page.original;
                plan={song,home:page.here,back:page.back};
                here={...page.here,id:song.to};
                move();return;
            }
            if(key==='hush'&&['kept','memory'].includes(page.step)||page.step==='meeting'&&['pair','risk','snap'].includes(key)){
                if(key==='snap'&&song.phase==='ready'&&!value){
                    show({...page,miss:true});return;
                }
                if(!write(next=>changeSong(next,page.here,day,key,value===true)))return;
                const state=getContext().save.wildlife.wake.song.phase;
                show({...page,step:['held','risk'].includes(state)?'meeting':'kept',miss:false});
                return;
            }
        }
        if(page.step==='memory'||!plan||here!==page.here||!near(c.save.position,here))return;
        if(key==='back'){show(phase);return;}
        if((key==='calm'||key==='wild')&&phase===page&&page.ways.includes(value)&&key===value.style&&here.style!=='lost'){
            show({mode:'whale',step:'flight',here,way:value,original});return;
        }
        if(key==='land'&&page.step==='flight'&&page.way===value.startWay&&value.done){
            phase={mode:'whale',step:'land',here,way:page.way,flight:value,to:afterFlight(c.save,plan,here,value),original};
            show(phase);
            return;
        }
        if(key==='cross'&&page.step==='land'){
            here=page.to;
            move();return;
        }
        if(key==='stay'&&page===phase){
            const result=write(save=>settleWhale(save,here,day));
            if(!result)return;
            const keep={mode:'whale',step:'kept',here,original};
            reset(day);show(keep);
        }
    }
    function paint(root,page,send){
        paintSkywhale(root,page,getContext().save,send,close,day);
    }
    return {reset,arrive,act,paint,tick,position,encounter,rememberRoad,idle:()=>!plan&&returning==null};
}
