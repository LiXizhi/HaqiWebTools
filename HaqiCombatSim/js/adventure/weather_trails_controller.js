import {habitats,wildDay} from '../wildlife_core.js';
import {nextTrip,guidedRoute,finishTrip,forkInRoad,recordsOf,trailRank} from '../weather_trails_core.js';
import {createFrontView,renderTrip} from '../views/adventure/view_weather_trails.js';

const today=()=>wildDay(Date.now());
// Travel is never interrupted automatically. Ignore or dismiss a sign to
// continue walking. A chosen detour uses the normal navigator and arrival.
export function createWeatherTrails({getContext,show,valid,write,walk,seek,close,resetField}){
    let last=null,steps=0,limit=0,serial=0,switchUsed=false;
    let offer=null,travelling=null,original=null,phase=null;
    const view=createFrontView(choose);
    function clear(distance){
        offer=null;travelling=null;phase=null;original=null;
        steps=0;limit=distance;switchUsed=false;
        view.offer(null);
    }
    function reset(){
        last=null;serial=0;
        clear(360);
    }
    function choose(key){
        const c=getContext();
        if(!valid()||!offer||c.panel||c.dialog||view.host.hidden)return;
        if(key==='skip'){clear(940);return;}
        if(key==='switch'){
            if(switchUsed||trailRank(c.save).level<2)return;
            const next=forkInRoad(c.save,today(),original,serial++,offer.id);
            if(next){
                offer=next;switchUsed=true;
                view.offer(next,false);
            }else view.noFork();
            return;
        }
        if(key!=='follow')return;
        if(phase){show(phase);return;}
        if(c.destination?.kind==='wildlife'&&c.destination.side==null)original=c.destination.id;
        if(offer.id===original){clear(430);return;}
        start();
    }
    function trace(id){
        if(!valid())return;
        const trip=nextTrip(getContext().save,id,today(),serial);
        if(!trip?.relay)return;
        clear(940);
        original=id;
        offer=trip;
        view.offer(trip,false);
        start();
    }
    function start(){
        const p=habitats[offer.id];
        travelling=offer;
        resetField();
        view.follow(offer);
        walk({kind:'wildlife',weather:true,id:p.id,x:p.x,y:p.y,day:offer.day,epoch:getContext().roleEpoch});
    }
    function tick(c,hidden,trail){
        view.host.hidden=hidden;
        if(hidden){last=null;return;}
        const {save,destination}=c;
        const pos=save.position;
        const d=last?Math.hypot(last.x-pos.x,last.y-pos.y):0;
        if(!last||d>0)last={...pos};
        if(travelling){
            if(destination?.weather&&destination.id===travelling.id)return;
            // Manual input cancelled navigation. The find is still on the road.
            travelling=null;
            view.offer(offer,false);
        }
        if(phase){
            const p=habitats[offer.id];
            if(Math.hypot(p.x-pos.x,p.y-pos.y)<=86)return;
            clear(500);
        }
        if(!d||d>140||trail||destination?.side!=null)return;
        steps+=d;
        const id=destination?.kind==='wildlife'?destination.id:null;
        if(offer){
            if(steps>=limit||id===offer.id){clear(430);return;}
            original=id;
            return;
        }
        if(steps<limit)return;
        original=id;
        offer=forkInRoad(save,today(),id,serial++);
        if(!offer){clear(740);return;}
        steps=0;limit=1350;
        view.offer(offer,trailRank(save).level>=2);
    }
    function position(host,now){
        if(view.host.hidden)return;
        if(!host.contains(view.host))host.append(view.host);
        view.position(now);
    }
    function arrive(id){
        if(travelling?.id!==id||!valid())return;
        travelling=null;
        present('brief');
    }
    function present(step,more={}){
        phase={mode:'weather',step,trip:offer,original,...more};
        view.resume(offer);
        show(phase);
    }
    function act(page,key,value){
        const {save}=getContext();
        if(key==='journal')return show({mode:'weather',step:'journal',back:page});
        if(key==='record'&&recordsOf(save)[value])return show({mode:'weather',step:'record',id:value,back:page});
        if(key==='trace'&&page.step==='journal')return trace(value);
        if(key==='keepsake'&&page.step==='journal'){
            const record=save.wildlife?.weather?.keepsakes?.[value];
            if(record)return show({mode:'weather',step:'record',id:record.id,record,back:page});
            return;
        }
        if(key==='back'&&page.back)return show(page.back);
        if(key==='home'||key==='local'){
            const id=key==='home'?page.original:key==='local'?page.trip.id:null;
            clear(940);
            if(id!=null)seek(id);
            else close();
            return;
        }
        if(!offer||offer!==page.trip||phase!==page)return;
        if(key==='remodel'&&page.step==='brief'&&offer.stage===3){
            const alternative=nextTrip(save,offer.id,today(),offer.index,value);
            if(!alternative)return;
            offer=alternative;
            return present('brief');
        }
        if(key==='begin'||key==='retry'){
            if(offer.relay)offer.relay.star=false;
            return present('run',{depth:1});
        }
        if(key==='push'&&page.step==='choice')present('run',{depth:2});
        if(key==='guide'&&page.step==='choice'&&guidedRoute(save,offer))present('run',{depth:2,guided:true});
        if(key==='finish'&&page.step==='run'){
            if(!value.won)return present('lost',{depth:page.depth,reason:value.reason});
            if(page.depth===1&&offer.relay)offer.relay.star=!!value.star;
            return present(page.depth===1?'choice':'summit',{depth:page.depth,guided:page.guided});
        }
        if(key==='bank'&&['choice','summit'].includes(page.step)){
            const result=write(next=>finishTrip(next,offer,page.depth,today(),page.guided,!!offer.relay?.star));
            if(!result)return;
            const trip=offer,origin=original;
            clear(940);
            show({mode:'weather',step:'kept',trip,original:origin,guided:page.guided,...result});
        }
    }
    function paint(root,page,send){
        renderTrip(root,page,getContext().save,send,()=>close());
    }
    return {reset,position,arrive,act,paint,tick,trace,idle:()=>!offer&&!travelling&&!phase};
}
