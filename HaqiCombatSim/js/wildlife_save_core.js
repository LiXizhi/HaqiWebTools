import {validMooring} from './lantern_core.js';
import {validStarwake} from './starwake_core.js';
import {validFirefly} from './firefly_core.js';
import {validBrook,validRiver} from './brook_core.js';
import {validWhaleSong} from './whalesong_core.js';
import {validWhale,validWhaleRecent} from './skywhale_core.js';
// The album keeps the best pose across visits. Its photo may predate a
// site's current resident and may have been taken somewhere else entirely.
const species = ['hare', 'fox', 'turtle', 'bird'];
const photoKeys = new Set(species.flatMap(kind => [0, 1, 2].map(variant => kind + '-' + variant)));
const integer = (value, max) => Number.isInteger(value) && value >= 0 && value <= max;
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const fields = (row, names) => record(row) && Object.keys(row).length === names.length
    && names.every(name => Object.hasOwn(row, name));
const companion = (key, album) => key === '' || (photoKeys.has(key) && Object.hasOwn(album, key));
function visit(row, names, album) {
    if (!record(row)) return false;
    const paired = Object.hasOwn(row, 'other');
    return fields(row, paired ? [...names, 'other'] : names)
        && integer(row.day, 4000000) && integer(row.pose, 2)
        && (!paired || companion(row.other, album));
}

// A restored landmark may feature an animal the player has never photographed.
const skyTypes=['flood','gust','glow'];
const placeId=k=>integer(Number(k),21)&&String(Number(k))===k;
const inTown=id=>id>=12&&id<18;
const optional=(r,names)=>names.filter(k=>Object.hasOwn(r,k));
function validJourney(r,id,arrived){
    const keys=['from','fromType','mode','day','root','hops','stage','bright'];
    if(arrived)keys.push('star');
    return fields(r,keys)&&integer(r.from,21)&&r.from!==id&&inTown(id)===inTown(r.from)
        &&integer(r.root,21)&&inTown(id)===inTown(r.root)&&integer(r.day,4000000)
        &&Number.isInteger(r.hops)&&r.hops>=1&&r.hops<=99&&(r.hops>1||r.root===r.from)
        &&skyTypes.includes(r.fromType)&&['bank','deep','guide'].includes(r.mode)
        &&[1,2,3].includes(r.stage)&&typeof r.bright==='boolean'&&(!arrived||typeof r.star==='boolean');
}
function validLandmark(r,id,photo){
    const keys=['type','day','depth','rare','stage','kind','variant','seed'];
    if(photo)keys.push('id');
    if(photo||(record(r)&&Object.hasOwn(r,'relay'))){
        keys.push('relay');
        if(!validJourney(r?.relay,id,true)||r.day<=r.relay.day)return false;
    }
    return fields(r,keys)&&skyTypes.includes(r.type)&&integer(r.day,4000000)
        &&[1,2].includes(r.depth)&&typeof r.rare==='boolean'&&[1,2,3].includes(r.stage)
        &&species.includes(r.kind)&&integer(r.variant,2)&&integer(r.seed,0xffffffff);
}
function validateWeather(weather) {
    if (!record(weather)||!fields(weather,['miles','records',...optional(weather,['streams','keepsakes'])])
        ||!integer(weather.miles,1000000)||!record(weather.records))throw Error('野外观察天气记录无效');
    // Rebuilding can change the type, but never rewrites old arrivals.
    const matches=(id,day,type,stage)=>{
        const now=weather.records[id];
        return now&&now.day>=day&&now.stage>=stage&&
            (now.type===type||now.day>day&&now.stage===3);
    };
    const linked=r=>Object.hasOwn(weather.records,r.root)&&matches(r.from,r.day,r.fromType,r.stage);
    for(const [id,row] of Object.entries(weather.records)){
        if(!placeId(id)||!validLandmark(row,Number(id),false)||row.relay&&!linked(row.relay))
            throw Error('野外观察天气地点无效');
    }
    if(Object.hasOwn(weather,'streams')){
        if(!record(weather.streams))throw Error('远方的回响无效');
        for(const [id,row] of Object.entries(weather.streams)){
            if(!placeId(id)||!validJourney(row,Number(id),false)||!linked(row))throw Error('远方的来物无效');
        }
    }
    if(Object.hasOwn(weather,'keepsakes')){
        if(!record(weather.keepsakes))throw Error('远方的珍藏无效');
        for(const [key,row] of Object.entries(weather.keepsakes)){
            if(!integer(row?.id,21)||!validLandmark(row,row.id,true)||!linked(row.relay)
                ||!matches(row.id,row.day,row.type,row.stage)
                ||key!==[row.relay.fromType,row.relay.mode,row.type].join('-'))throw Error('远方的珍藏无效');
        }
    }
}

export function validateWildlife(wildlife) {
    if (wildlife === undefined) return;
    const names = ['sites', 'album', 'buddy'];
    if (record(wildlife) && Object.hasOwn(wildlife, 'wake')) {
        names.push('wake');
        const wake=wildlife.wake;
        if (!record(wake) || Object.keys(wake).some(k=>!['last','recent','song','echo','brook','eddy'].includes(k)) ||
            !validWhale(wake.last) || !validWhaleRecent(wake) || !validRiver(wake) || !validWhaleSong(wake,wildlife.weather?.records)) {
            throw Error('云鲸落脚处无效');
        }
        const {origin,streak}=wildlife.wake.last;
        const records=wildlife.weather?.records;
        if (!records || !Object.keys(records).some(key=>Number(key)<18&&
            (streak===1?Number(key)===origin:inTown(Number(key))===inTown(origin)))) {
            throw Error('云鲸找不到来时的地标');
        }
    }
    if(record(wildlife)&&Object.hasOwn(wildlife,'mooring')){
        if(!validMooring(wildlife))throw Error('守舟的潜水记录无效');
        if(Object.hasOwn(wildlife,'starwake')){
            if(!validStarwake(wildlife.starwake))throw Error('星光足迹无效');
            names.push('starwake');
            if(Object.hasOwn(wildlife,'firefly')){
                if(!validFirefly(wildlife.firefly))throw Error('花路记录无效');
                names.push('firefly');
            }
        }
        names.push('mooring');
        for(const k of ['lantern','lanternEcho','lanternRipple','keepsake','rayHomes'])if(Object.hasOwn(wildlife,k))names.push(k);
    }
    if(record(wildlife)&&Object.hasOwn(wildlife,'ferry')){
        names.push('ferry');
        const {ferry,wake,weather}=wildlife;
        if(!validBrook(ferry,true)||wake?.last?.day>=ferry.day||
            !(weather?.records?.[ferry.from]||wake?.last?.id===ferry.from&&
              Object.keys(weather?.records||{}).some(id=>Number(id)<18&&inTown(Number(id))===inTown(ferry.from)))){
            throw Error('花溪小舟位置无效');
        }
    }
    if (record(wildlife) && Object.hasOwn(wildlife, 'weather')) names.push('weather');
    if (!fields(wildlife, names) || !record(wildlife.sites) || !record(wildlife.album)) {
        throw Error('野外观察记录无效');
    }
    if (Object.hasOwn(wildlife, 'weather')) validateWeather(wildlife.weather);
    const { sites, album, buddy } = wildlife;
    for (const [key, photo] of Object.entries(album)) {
        if (!photoKeys.has(key) || !visit(photo, ['day', 'id', 'pose'], album) || !integer(photo.id, 23)) {
            throw Error('野外观察照片无效');
        }
    }
    if (!companion(buddy, album)) {
        throw Error('野外观察伙伴无效');
    }
    for (const [id, site] of Object.entries(sites)) {
        if (!integer(Number(id), 23) || String(Number(id)) !== id
            || !visit(site, ['day', 'kind', 'variant', 'pose', 'care'], album)
            || !species.includes(site.kind) || !integer(site.variant, 2)
            || !['food', 'nest'].includes(site.care)
            || !Object.hasOwn(album, site.kind + '-' + site.variant)) {
            throw Error('野外观察地点无效');
        }
    }
}
