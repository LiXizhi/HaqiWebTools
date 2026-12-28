import {habitats} from '../wildlife_core.js';
import {whaleHome,whaleTrail,whaleWays,settleWhale,afterFlight} from '../skywhale_core.js';
import {createWhaleField,paintSkywhale} from '../views/adventure/view_skywhale.js';

export function createSkywhale({getContext,valid,show,write,walk,seek,close,resetField}){
    let returning=null;
    let plan,here,original,phase,travel,steps,last,day,offer,rest;
    const field=createWhaleField(follow);
    const near=(p,r)=>Math.hypot(p.x-habitats[r.id].x,p.y-habitats[r.id].y)<=86;
    function reset(date){
        day=date;returning=null;plan=here=phase=travel=last=offer=original=null;
        steps=0;rest=136;
        field.banner();
    }
    function returnToRoad(id){
        reset(day);rest=1560;
        if(id!=null){returning=id;seek(id);}
        else close();
    }
    function move(){
        const p=habitats[here.id];
        travel={kind:'wildlife',id:p.id,x:p.x,y:p.y,day,wake:true,epoch:getContext().roleEpoch};
        phase=null;offer=null;steps=0;
        resetField();
        field.banner('travel',here,plan);
        walk(travel);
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
        if(offer&&c.destination?.kind==='wildlife')original=c.destination.id;
        move();
    }
    function arrive(target){
        if(!plan||!travel||target.id!==travel.id)return;
        travel=null;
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
        plan=whaleTrail(save,day);
        if(!plan){steps=0;return false;}
        steps=0;
        here=plan.start;original=destination?.id;offer=true;
        field.banner('offer',here,plan);
        return true;
    }
    function position(host,c,now){
        if(!host.contains(field.host))host.append(field.host);
        if(field.host.hidden)return;
        const home=whaleHome(c.save);
        const local=home&&habitats[home.id].zone===c.save.zone&&home;
        field.position(c,now,plan?here:local,!!plan,!!travel,!!offer);
    }
    function act(page,key,value){
        const c=getContext();
        if(key==='remember'){
            const r=whaleHome(c.save);
            if(r)show({mode:'whale',step:'memory',here:r,back:page});
            return;
        }
        if(key==='back'&&page.back){show(page.back);return;}
        if(key==='resume'){returnToRoad(page.original);return;}
        if(key==='visit'&&page.step==='memory'){
            const home=whaleHome(c.save);
            if(!home||habitats[home.id].zone!==c.save.zone)return;
            reset(day);rest=1750;
            plan={start:home,visit:true};here=home;move();
            return;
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
        paintSkywhale(root,page,getContext().save,send,close);
    }
    return {reset,arrive,act,paint,tick,position};
}
