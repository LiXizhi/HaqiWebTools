// Only the matching H5 snapshot can admit an image. Source metadata can
// restore hashes stripped by the runtime projection, never add more URLs.
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';

const imagePath=/^assets\/(?:adventure|hero-preview|era-clothes|child-clothes|prologue)\/(?:[\w-]+\/)*[\w.-]+\.webp$/;
const mountPath=/^(?:demos\/mount-lab\/)?assets\/[a-z0-9-]+-[a-f0-9]{12}\.webp$/;
const permanent=/^https:\/\/cdn\.keepwork\.com\/(?:haqi|keepwork|maisi)\/(?:[\w-]+\/)*[\w.-]+\.webp$/;
const metadata=[
    'data/adventure/npc-art.json','data/adventure/card-frames.json',
    'data/adventure/pets.json','data/adventure/shop-icons.json',
    'data/adventure/skill-art.json','demos/mount-lab/assets.json',
];
const read=file=>JSON.parse(readFileSync(file,'utf8'));

function canonical(local){
    if(typeof local!=='string'||local.includes('..')||!(imagePath.test(local)||mountPath.test(local))){
        throw Error('邀请图片路径无效：'+local);
    }
    return mountPath.test(local)&&local.startsWith('assets/')?'demos/mount-lab/'+local:local;
}

function visit(value,accept){
    if(!value||typeof value!=='object')return;
    // Local-only rows describe source artwork, cutouts and preview drafts.
    if(Object.hasOwn(value,'cdn')&&(/\.webp(?:[?#]|$)/i.test(value.local)||/\.webp(?:[?#]|$)/i.test(value.cdn))){
        accept(value);
    }
    for(const child of Object.values(value))visit(child,accept);
}

function merge(image,row){
    const {local,cdn}=image;
    if(cdn!==row.cdn)throw Error('同一邀请图片路径对应不同 CDN：'+local);
    const hash=row.webpSha256??row.sha256;
    const prefix=local.match(/(?:\/|-)([a-f0-9]{12}|[a-f0-9]{64})\.webp$/)?.[1];
    if(hash!=null){
        if(typeof hash!=='string'||!/^[a-f0-9]{64}$/.test(hash)||(image.sha256&&hash!==image.sha256)||
            (prefix&&!hash.startsWith(prefix)))throw Error('邀请图片 SHA-256 不符：'+local);
        image.sha256=hash;
    }
    const size=row.bytes??row.size;
    if(size!=null){
        if(!Number.isSafeInteger(size)||size<1||size>200000||(image.size!==null&&size!==image.size)){
            throw Error('邀请图片大小不符：'+local);
        }
        image.size=size;
    }
}

export function collectInviteImages(root,dist=join(root,'dist')){
    const data=join(dist,'data'),pack=read(join(data,'adventure.json'));
    const sprites=pack.files?.['data/adventure/media.json']?.entries?.sprites;
    if(pack.schemaVersion!==1||!sprites?.cdn||!sprites.local?.endsWith('.webp'))throw Error('邀请包缺少启动图集');
    const images=new Map();
    function register(row){
        const local=canonical(row.local),cdn=row.cdn;
        if(typeof cdn!=='string'||!permanent.test(cdn)||cdn.includes('..')){
            throw Error('邀请图片必须使用永久 Keepwork CDN 地址：'+local);
        }
        if(!images.has(local))images.set(local,{local,cdn,sha256:null,size:null});
        merge(images.get(local),row);
    }
    visit(pack.files,register);
    // Earth, home, hanzi and the prologue remain separate in a release.
    const lazy=join(data,'adventure');
    if(existsSync(lazy))for(const name of readdirSync(lazy,{recursive:true})){
        if(name.endsWith('.json'))visit(read(join(lazy,name)),register);
    }
    const prologue=read(join(data,'prologue','art.json'));
    if(!Object.keys(prologue.entries??{}).length)throw Error('邀请包缺少序章图集');
    for(const entry of Object.values(prologue.entries))register(entry);
    for(const name of metadata){
        const file=join(root,name);
        if(existsSync(file))visit(read(file),row=>{
            const image=images.get(canonical(row.local));
            if(image)merge(image,row);
        });
    }
    for(const image of images.values()){
        if(!image.sha256)throw Error('邀请图片缺少完整 SHA-256：'+image.local);
    }
    return [...images.values()].sort((a,b)=>a.local<b.local?-1:a.local>b.local?1:0);
}
