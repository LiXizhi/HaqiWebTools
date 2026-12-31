import {whaleTrail} from '../skywhale_core.js';
import {starPath,stepStar} from '../starwake_core.js';
import {visitor,steer} from '../firefly_core.js';
import {sounding,takeSounding,keepScene,placeKept} from '../lantern_core.js';
import {roamPlaces as places} from '../roam_places_core.js';
import {createLanternField,paintLantern} from '../views/adventure/view_lantern.js';

// The small boat gets one invitation on the way. Dismissing it must
// neither force a whale flight nor spend the boat in the field journal.
export function createLantern({getContext,show,valid,write,walk,seek,close,whale,resetField}){
    let day,last,steps,offer,travel,original,returning,seen;
    const field=createLanternField(choose);
    function clear(){
        offer=travel=original=returning=last=null;steps=0;
        field.banner(null);
    }
    function reset(date){day=date;seen=false;clear();field.focusOn(null);}
    function hide(){field.host.hidden=true;last=null;}
    function move(v,visit=false,kept=false,landed=false,wake=false,garden=false){
        const p=places[v.id];
        resetField();seen=true;
        offer=null;
        travel={kind:'wildlife',lantern:true,visit,kept,landed,starwake:wake,day,id:v.id,x:p.x,y:p.y,epoch:getContext().roleEpoch};
        if(garden)travel.garden=true;
        field.banner(garden?'flower':wake?'chase':landed||v.star?'fly':'travel',v);
        walk(travel);
    }
    function choose(k){
        const c=getContext();
        if(!valid()||c.panel||c.dialog||field.host.hidden||!offer)return;
        seen=true;
        if(k==='flutter'){
            const v=visitor(c.save,day);
            if(v&&v.seed===offer.seed){
                original=c.destination?.kind==='wildlife'?c.destination.id:original;
                move(v,false,false,false,false,true);return;
            }
        }else if(k==='trace'){
            const v=starPath(c.save,day);
            if(v&&v.seed===offer.seed){
                original=c.destination?.kind==='wildlife'?c.destination.id:original;
                move(v,false,false,false,true);return;
            }
        }else if(k==='follow'){
            const v=sounding(c.save,day);
            if(v&&v.seed===offer.seed){
                original=c.destination?.kind==='wildlife'?c.destination.id:original;
                move(v);return;
            }
        }
        const id=original;
        clear();
        if(k==='whale'){whale.reset(day);whale.encounter(c.save);}
        else returning=id;
    }
    function tick(c,trail,idle){
        const {destination,save}=c;
        field.host.hidden=false;
        if(returning!=null){
            if(destination?.kind==='wildlife'&&destination.id===returning)return true;
            returning=null;
        }
        if(travel){
            if(destination===travel)return true;
            clear();
        }
        if(!idle||destination?.weather||destination?.wake||destination?.side!=null){
            if(offer)clear();
            last=null;return false;
        }
        if(trail&&!offer){last=null;return false;}
        const p=save.position;
        const d=last?Math.hypot(p.x-last.x,p.y-last.y):0;
        last={...p};
        if(d>0&&d<140)steps+=d;
        if(offer){
            if(steps>=1280||trail&&trail.id!==original){seen=true;clear();return false;}
            if(destination?.kind==='wildlife')original=destination.id;
            return true;
        }
        if(seen||!d||steps<70||destination&&destination.kind!=='wildlife')return false;
        const trip=visitor(save,day)||starPath(save,day)||sounding(save,day);
        if(!trip){seen=true;return false;}
        offer=trip;steps=0;original=destination?.id;
        field.banner(trip.color?'flutter':trip.board?'trace':'offer',offer,!trip.board&&!trip.color&&!!whaleTrail(save,day));
        return true;
    }
    function arrive(target){
        if(!travel||travel.id!==target.id||target.visit!==travel.visit||target.kept!==travel.kept||target.starwake!==travel.starwake||target.garden!==travel.garden)return;
        const save=getContext().save;
        if(target.garden){
            const trip=target.visit?save.wildlife.firefly?.view:visitor(save,day);
            const id=original,notice=travel.notice;
            clear();
            if(!trip||trip.id!==target.id)return;
            if(target.visit)field.focusOn(trip);
            show({mode:'lantern',step:target.visit?'garden':trip.picked==null?'thread':'petals',trip,original:id,onSite:true,notice});
            return;
        }
        const trip=target.starwake?(target.visit?save.wildlife?.starwake?.view:starPath(save,day)):
            target.visit?save.wildlife?.[target.kept?'keepsake':'lantern']:sounding(save,day);
        const id=original;
        clear();
        if(!trip||trip.id!==target.id)return;
        if(target.starwake){
            if(target.visit)field.focusOn(trip);
            show({mode:'lantern',step:target.visit?'grove':'pool',trip,original:id,onSite:true});
            return;
        }
        if(target.visit)field.focusOn(target.kept?trip:null);
        const step=target.landed?'result':target.visit?'memory':trip.star?'star':'dive';
        show({mode:'lantern',step,trip,original:id,onSite:target.visit||!!trip.star,kept:target.kept,whale:!!whaleTrail(save,day)});
    }
    function act(page,key,value){
        const save=getContext().save;
        if(key==='flutter'){
            const trip=visitor(save,day);
            if(trip){clear();move(trip,false,false,false,false,true);}
        }else if(key==='garden'||key==='visitGarden'){
            const trip=save.wildlife?.firefly?.view;
            if(!trip||places[trip.id].zone!==save.zone)return;
            if(key==='garden')show({mode:'lantern',step:'garden',back:page,trip});
            else{clear();move(trip,true,false,false,false,true);}
        }else if(key==='gust'&&page.step==='petals'){
            show({...page,step:'drift'});
        }else if(key==='backPetals'&&page.step==='drift'){
            show({...page,step:'petals'});
        }else if(key==='plant'&&page.step==='petals'||key==='carry'&&['thread','drift'].includes(page.step)){
            const action=key==='plant'?key:page.step==='thread'?'carry':'gust';
            const done=write(next=>steer(next,day,page.trip,action,value?.knots));
            if(!done)return;
            const finish=()=>{
                const ctx=getContext();
                if(!valid()||ctx.panel!=='wildlife'||ctx.roleEpoch!==epoch)return;
                if(done.outcome==='rest')show({...page,trip:visitor(ctx.save,day),step:'petals'});
                else if(done.outcome==='lost')show({...page,step:'wilt'});
                else{
                    original=page.original;
                    move(ctx.save.wildlife.firefly.view,true,false,false,false,true);
                    if(travel)travel.notice=done.outcome;
                }
            };
            const epoch=getContext().roleEpoch;
            if(value?.animate)value.animate(finish);
            else finish();
        }else if(key==='trace'){
            const v=starPath(save,day);
            if(v){clear();move(v,false,false,false,true);}
        }else if(key==='awakening'||key==='visitWake'){
            const v=save.wildlife?.starwake?.view;
            if(!v||places[v.id].zone!==save.zone)return;
            if(key==='awakening')show({mode:'lantern',step:'grove',back:page,trip:v});
            else{clear();move(v,true,false,false,true);}
        }else if((key==='hop'||key==='settle')&&page.step==='pool'){
            const done=write(next=>stepStar(next,day,page.trip,key==='settle'?key:value));
            if(!done)return;
            const now=getContext().save;
            if(done.result==='play')show({...page,trip:starPath(now,day)});
            else if(done.result==='lost')show({...page,step:'vanished',trip:{...page.trip,board:done.board}});
            else{
                original=page.original;
                move(now.wildlife.starwake.view,true,false,false,true);
            }
        }else if(key==='sounding'){
            const trip=sounding(save,day);
            if(trip){clear();move(trip);}
        }else if(key==='lantern'||key==='keepsake'){
            const trip=save.wildlife?.[key];
            if(trip&&places[trip.id].zone===save.zone)show({mode:'lantern',step:'memory',trip,kept:key==='keepsake',back:page});
        }else if(key==='cancelKeep'){
            show({...page,replace:null});
        }else if((key==='keep'||key==='confirm')&&['result','memory'].includes(page.step)&&!page.kept){
            const old=save.wildlife.keepsake;
            if(placeKept(save.wildlife,page.trip))return;
            if(old&&key==='keep'){show({...page,replace:old});return;}
            if(key==='confirm'&&(!old||old.day!==page.replace?.day))return;
            if(write(next=>keepScene(next,page.trip,old?.day)))show({...page,replace:null});
        }else if(key==='visit'){
            const trip=save.wildlife?.[page.kept?'keepsake':'lantern'];
            if(trip&&places[trip.id].zone===save.zone){
                clear();original=page.original;move(trip,true,!!page.kept);
            }
        }else if(key==='resume'){
            clear();
            if(page.original!=null){returning=page.original;seek(returning);}
            else if(page.back)show(page.back);
            else close();
        }else if((key==='sky'||key==='againSky')&&page.trip.friend&&['dive','star'].includes(page.step)){
            show({...page,step:'sky'});
        }else if(key==='backSky'&&page.step==='sky'){
            show({...page,step:page.trip.star?'star':'dive'});
        }else if(key==='dive'&&page.step==='dive'||key==='soar'&&page.step==='sky'||key==='bankSky'&&page.step==='star'){
            // Spend the voyage on takeoff. Closing the window during the animation
            // must not let a missed star reset the boat or an unbanked prize.
            const action=key==='soar'?value.shot:key==='bankSky'?'land':value;
            const done=write(next=>takeSounding(next,day,page.trip,action));
            if(!done){
                if(key==='soar')show(page);
                return;
            }
            const complete=()=>{
                const c=getContext();
                if(key==='soar'&&(!valid()||c.panel!=='wildlife'))return;
                const book=c.save.wildlife;
                if(done.outcome){
                    const lost=done.outcome==='miss';
                    if(!lost)field.focusOn(null);
                    if(!lost&&key==='soar'){original=page.original;move(book.lantern,true,false,true);return;}
                    show({...page,step:lost?'lost':'result',reason:done.reason,trip:lost?page.trip:book.lantern,again:page.trip.pass===1&&done.outcome==='safe'});
                }else if(key==='soar'){
                    original=page.original;
                    move(sounding(c.save,day));
                }else show({...page,trip:sounding(c.save,day)});
            };
            if(key==='soar')value.animate(complete);
            else complete();
        }
    }
    function position(host,c,ms){
        if(!host.contains(field.host))host.append(field.host);
        if(!field.host.hidden)field.position(c,ms,!!(offer||travel));
    }
    function paint(root,page,send){paintLantern(root,page,day,send,close,getContext().save.wildlife);}
    return {reset,hide,tick,position,arrive,act,paint};
}
