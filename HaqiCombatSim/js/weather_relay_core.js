// A current is a snapshot of the place that sent it. Restoring the sender again
// must not change something that is already on its way to a different place.
import {createRng,hashSeed} from './rng_core.js';
import {fieldSkills,habitats} from './wildlife_core.js';

const skies=['flood','gust','glow'];
const names={
    bank:{
        flood:['水晶莲','云海睡莲','夜雨灯莲'],
        gust:['白帆花','天羽蒲公英','银翼铃兰'],
        glow:['浮灯花','流萤花伞','星灯蘑菇'],
    },
    deep:{
        flood:['逆流虹桥','双层云虹','月夜彩虹'],
        gust:['海底极光','极光风帆','树梢极光'],
        glow:['镜湖星河','银河风暴','星瀑森林'],
    },
    guide:{
        flood:['潮声幼鲸','云海飞鲸','月光小鲸'],
        gust:['浪尖雏鸟','小小逐风鸟','夜航雏鸟'],
        glow:['水上萤蝶','乘风萤蝶','提灯萤蝶'],
    },
};
const miracles={
    bank:{
        flood:['水滴落进花心，开出了一朵莲。','A drop of water grew into a lotus.'],
        gust:['一阵风，把那粒种子吹成了花。','The wind brought me a flower!'],
        glow:['一颗小种子，照亮了整条路。','One tiny seed lit up the trail.'],
    },
    deep:{
        flood:['水轮送来的晶石，把光拆成了七种颜色。','My water wheel made a rainbow!'],
        gust:['风车转了一圈，极光就飘到了这里。','The windmill sent the northern lights here!'],
        glow:['晶石裂开一条缝，漏出了一整条银河。','A river of stars spilled out of the crystal.'],
    },
    guide:{
        flood:['蛋壳晃了三下，钻出一头会唱歌的小鲸。','A baby whale hatched and sang to me!'],
        gust:['小鸟出壳，第一件事就是追风。','The little bird hatched and chased the wind.'],
        glow:['蛋壳里有光，飞出来的蝴蝶也有。','A glowing butterfly came out of the egg!'],
    },
};
export const parcel=r=>({flood:'水滴',gust:'金羽',glow:'萤光'}[r.fromType]+{bank:'种子',deep:'晶石',guide:'蛋'}[r.mode]);
export const relayName=r=>names[r.relay.mode][r.relay.fromType][skies.indexOf(r.type)];
export const relayWords=r=>miracles[r.relay.mode][r.relay.fromType];
export const relayQuestion=r=>({
    bank:['猜猜上次那粒种子长成了什么？','What do you think grew from that seed?'],
    deep:['一起去找这道光的来处吗？','Want to find out where this light came from?'],
    guide:['你会给刚孵出来的它取什么名字？','What would you name this little one?'],
}[r.relay.mode]);
export const relayKey=r=>[r.relay.fromType,r.relay.mode,r.type].join('-');
export const routeMode=(depth,guided)=>guided?'guide':depth===2?'deep':'bank';
export const relayAction={bank:'先收下',deep:'自己深入',guide:'跟动物走'};
export const cargoEffect={bank:'种子留了 1 点体力',deep:'晶石撞落一块山石',guide:'小脚印能免费走'};
export const dayOfArrival=(s,id,day)=>s[id]?.day<day?s[id]:null;

function chooseTarget(save,trip,mode,streams,legacy=false){
    const p=habitats[trip.id],records=save.wildlife?.weather?.records||{};
    const total=legacy?0:fieldSkills(save).total;
    const open=habitats.filter(h=>h.zone===p.zone&&h.required<=total&&!streams[h.id]);
    // Never fill every clearing. A handoff consumes one arrival and sends
    // another, so three clearings suffice for three distinct future routes.
    if(!trip.relay&&open.length<=3)return null;
    const candidates=open.filter(h=>h.id!==p.id);
    if(!candidates.length)return null;
    // A seed prefers a familiar clearing, a crystal travels further, an egg
    // seeks a previous nest. Keep the three forecasts distinct where possible.
    const home=trip.river?.gift==='harbor'&&candidates.find(h=>h.id===trip.river.trace);
    const order=home?['guide','bank','deep']:['bank','deep','guide'],used=new Set();
    for(const option of order){
        const rng=createRng(hashSeed([trip.seed,trip.id,option,'current'].join('/')));
        const pool=candidates.filter(h=>!used.has(h.id));
        const scores=(pool.length?pool:candidates).map(h=>{
            const record=records[h.id],site=save.wildlife?.sites[h.id];
            const distance=Math.hypot(h.x-p.x,h.y-p.y);
            const memory=site?440:0;
            const bias=option==='bank'?memory-distance*.4:option==='deep'?distance*.32:
                (site?.care==='nest'?1150:memory);
            const recent=trip.relay?.from===h.id||trip.relay?.root===h.id;
            // A singing animal carries the egg away from fruit bowls and
            // back towards quiet landmarks. Forecasts and delivery share it.
            const song=trip.song&&option==='guide';
            const trail=home&&option==='guide'&&home.id===h.id?20000:song?(site?.care==='food'?-2400:0)-
                (save.wildlife?.wake?.recent?.includes(h.id)?1600:0)+
                (record?.type===trip.song.sky?900:0):0;
            return {id:h.id,score:rng.int(0,750)+trail+bias+(record?470:0)-(recent?1650:0)};
        });
        const best=scores.sort((a,b)=>b.score-a.score)[0].id;
        if(option===mode)return best;
        used.add(best);
    }
}
function sent(trip,mode,stage,star){
    const r=trip.relay;
    return {from:trip.id,fromType:trip.type,day:trip.day,mode,stage,
        root:r?.root??trip.id,hops:Math.min(99,(r?.hops||0)+1),bright:star};
}
// A pre-upgrade journal has no currents. Reconstruct a single departure per
// landmark from its recorded depth. Older saves did not store animal guidance.
export function currents(save){
    const w=save.wildlife?.weather;
    if(w?.streams)return w.streams;
    const result={};
    for(const [key,r] of Object.entries(w?.records||{})){
        const trip={...r,id:Number(key)},mode=routeMode(r.depth,false);
        const to=chooseTarget(save,trip,mode,result,true);
        if(to!=null)result[to]=sent(trip,mode,r.stage,false);
    }
    return result;
}
export function forecast(save,trip,mode){
    const streams=currents(save);
    const id=chooseTarget(save,trip,mode,streams);
    return id==null?null:{id,place:habitats[id].name,cargo:parcel({fromType:trip.type,mode})};
}
export function deliver(save,trip,record,guided){
    const w=save.wildlife.weather,streams=w.streams??=currents(save);
    const mode=routeMode(record.depth,guided);
    const to=chooseTarget(save,trip,mode,streams);
    let fresh=false;
    if(record.relay){
        delete streams[trip.id];
        const album=w.keepsakes??={},key=relayKey(record),was=album[key];
        fresh=!was;
        // Keep the first find, replacing it only with a star-bearing print.
        if(!was||(!was.relay.star&&record.relay.star))album[key]={...record,id:trip.id};
    }
    if(to!=null)streams[to]=sent(trip,mode,record.stage,!!record.relay?.star);
    return {to,fresh};
}
