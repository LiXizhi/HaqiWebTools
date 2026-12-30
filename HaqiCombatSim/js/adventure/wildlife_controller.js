import {createLantern} from './lantern_controller.js';
import {createSkywhale} from './skywhale_controller.js';
import {currents,dayOfArrival} from '../weather_relay_core.js';
import {createWeatherTrails} from './weather_trails_controller.js';
import {fieldSkills,habitats,photoKey,wildDay,wildVisit,chooseWildBuddy,recordWildlife} from '../wildlife_core.js';
import {createWildField,renderWildPage} from '../views/adventure/view_wildlife.js';

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const today=()=>wildDay(Date.now());
export function createWildlifeController({getContext,nodes,walk,close,toast,open,commit}){
    let page=null,trail=null,owner=null,day=null,zone=null,snapshot=null,concealed=true;
    const field=createWildField({
        inspect:(id,side)=>seek(id,side),
        trace:id=>weather.trace(id),
        release:()=>{trail=null;sync();},
        album:()=>show({mode:'album'}),
    });
    const weather=createWeatherTrails({getContext,show,valid,write,walk,seek,close,
        resetField(){trail=null;page=null;sync();}});
    const whale=createSkywhale({getContext,show,valid,write,walk,seek,close,
        resetField(){trail=null;page=null;weather.reset();sync();}});
    const lantern=createLantern({getContext,show,valid,write,walk,seek,close,whale,
        resetField(){trail=null;page=null;weather.reset();whale.reset(day);sync();}});
    function valid(){
        const c=getContext();
        return c.stage==='world'&&c.world?.zone===zone&&c.save?.zone===zone&&
            c.roleStorage===owner&&day===today()&&!c.roam?.active&&!c.encounterStarting;
    }
    function sync(){
        const c=getContext(),save=c.save;
        snapshot=save.wildlife;
        const skills=fieldSkills(save);
        skills.known=Object.keys(snapshot?.album||{});
        const spots=habitats.filter(h=>h.zone===zone&&h.required<=skills.total);
        const pending=currents(save);
        const rows=spots.map(p=>({...p,arrival:dayOfArrival(pending,p.id,day),visit:wildVisit(save,p.id,day)}));
        field.update({rows,trail,buddy:snapshot?.buddy,skills});
    }
    function tick(hidden){
        const c=getContext(),save=c.save;
        concealed=hidden||!save||!['camp','town'].includes(save.zone)||c.world?.zone!==save.zone||!!c.roam?.active;
        field.host.hidden=concealed;
        if(concealed){weather.tick(c,true);whale.tick(c,true);lantern.hide();return;}
        if(!nodes.hud.contains(field.host))nodes.hud.prepend(field.host);
        if(owner!==c.roleStorage||day!==today()||zone!==save.zone){
            owner=c.roleStorage;zone=save.zone;day=today();trail=null;page=null;
            weather.reset();whale.reset(day);lantern.reset(day);
            sync();
        }else if(trail&&dist(save.position,habitats[trail.id])>410){
            trail=null;sync();
        }else if(snapshot!==save.wildlife)sync();
        if(lantern.tick(c,trail,weather.idle()&&whale.idle())){
            whale.tick(c,true);weather.tick(c,true);return;
        }
        const whaleActive=whale.tick(c,false,trail,weather.idle());
        weather.tick(c,whaleActive,trail);
    }
    function position(now){
        if(concealed)return;
        const c=getContext();
        field.position(c.renderer,c.save.position,now,c.moving);
        weather.position(field.host,now);
        whale.position(field.host,c,now);
        lantern.position(field.host,c,now);
    }
    function seek(id,side){
        if(!valid()||!habitats[id]||habitats[id].zone!==zone)return;
        const visit=wildVisit(getContext().save,id,day);
        if(side!=null&&trail?.id!==id)return;
        if(side==null)whale.rememberRoad(id);
        const p=side==null?habitats[id]:visit.spots[side];
        trail=side==null?null:trail;
        page=null;
        sync();
        walk({kind:'wildlife',id,side,day,x:p.x,y:p.y,epoch:getContext().roleEpoch});
    }
    function arrive(target){
        const {id,side}=target,c=getContext();
        if(!valid()||target.day!==day||target.epoch!==c.roleEpoch||habitats[id]?.zone!==zone||
            dist(c.save.position,target)>86||habitats[id].required>fieldSkills(c.save).total)return;
        if(target.lantern){lantern.arrive(target);return;}
        if(target.wake){whale.arrive(target);return;}
        if(target.weather){weather.arrive(id);return;}
        const visit=wildVisit(c.save,id,day);
        if(side==null){
            if(visit.today){show({mode:'result',visit,pose:visit.today.pose,care:visit.today.care});return;}
            trail=visit;
        }else{
            if(trail?.id!==id)return;
            if(!visit.spots[side]?.right){
                trail={...visit,miss:side};
            }else{
                trail=null;sync();show({mode:'camera',visit});return;
            }
        }
        sync();
    }
    function show(next){
        if(!valid())return;
        page=next;
        if(getContext().panel==='wildlife')paint();
        else open();
    }
    function write(change){
        try{
            const saved=commit(change,{paint:'none',shouldSave:r=>!!r&&r.changed!==false});
            if(saved?.result?.changed===false)return saved.result;
            if(saved&&!saved.skipped&&saved.result)return saved.result;
        }catch{ /* The previous save still owns the collection. */ }
        toast('没能保存，请检查存储空间再试。');
        return false;
    }
    function act(key,value){
        const c=getContext();
        if(c.panel!=='wildlife'||!page)return;
        if(!valid()){close();toast('天亮了，去草丛看看新脚印吧。');return;}
        // The weather journal also sends "keepsake" for a specific archived discovery.
        const savedView=page.mode==='album'&&key==='keepsake';
        if(page.mode==='lantern'||key==='sounding'||key==='lantern'||savedView||
            page.mode==='album'&&['awakening','trace','flutter','garden'].includes(key)){lantern.act(page,key,value);return;}
        if(page.mode==='whale'||key==='remember'||key==='continueBoat'){whale.act(page,key,value);return;}
        if(page.mode==='weather'||key==='journal'){weather.act(page,key,value);return;}
        const {visit,pose}=page;
        if(key==='shoot')show({mode:'print',visit,pose:value});
        if(key==='retry')show({mode:'camera',visit});
        if(key==='care'){
            if(!visit.spots.some(p=>p.right&&dist(c.save.position,p)<=86)&&
                !(visit.today&&dist(c.save.position,habitats[visit.id])<=86))return;
            const before=fieldSkills(c.save);
            const result=write(next=>recordWildlife(next,visit,pose,value,day));
            if(!result)return;
            const after=fieldSkills(c.save);
            const gains=[];
            if(result.dew)gains.push('采到一滴花露！下次在这座岛闯风失手，它能保住第一袋花粉。');
            if(result.sprout)gains.push('明天去'+habitats[result.sprout.id].name+'，'+(value==='food'?'新朋友会带星光去远方。':'幼崽把星光藏到了附近。')+'改心意也不会改星光的去处。');
            if(!before.friend&&after.friend)gains.push('照片里的小动物可以陪你散步了');
            if(before.colors<12&&after.colors===12)gains.push('收齐了！下次遇到险境，小动物能带你走另一条路。');
            if(!before.guide&&after.guide)gains.push('能看懂没拍过的花色留下的光点了');
            if(!before.wide&&after.wide)gains.push('取景框变宽了');
            for(const n of [4,7])if(before.total<n&&after.total>=n)gains.push('营地多了两处隐蔽足迹');
            show({mode:'result',visit,pose,care:value,result,gains});
        }
        if(key==='lead'){
            const k=c.save.wildlife.buddy===value?'':value;
            if(write(next=>chooseWildBuddy(next,k)))show({...page,notice:k?'它会跟着你在营地和小镇散步。':'它回到自己的家了。'});
        }
        if(key==='album')show({mode:'album',back:page.mode==='result'?page:page.back});
        if(key==='detail')show({mode:'detail',key:value,back:page.back});
        if(key==='back')show(page.back);
        if(key==='paths')show({mode:'paths',back:page.mode==='result'?page:page.back});
        if(key==='go')seek(value);
        if(key==='map'){trail=null;sync();open('worldmap');}
    }
    function paint(){
        const c=getContext();
        if(!valid()||!page){close();return;}
        const current=page;
        if(page.mode==='lantern'){
            lantern.paint(nodes.overlay,page,(key,value)=>{if(page===current)act(key,value);});
            return;
        }
        if(page.mode==='whale'){
            whale.paint(nodes.overlay,page,(key,value)=>{if(page===current)act(key,value);});
            return;
        }
        if(page.mode==='weather'){
            weather.paint(nodes.overlay,page,(key,value)=>{if(page===current)act(key,value);});
            return;
        }
        renderWildPage(nodes.overlay,page,c.save,day,(key,value)=>{
            if(page===current)act(key,value);
        },()=>close());
    }
    return {tick,position,arrive,paint};
}
