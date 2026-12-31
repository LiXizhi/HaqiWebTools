import {inviteImageUrl} from './invite_image_url.js';
import {assetUrl} from './adventure_media_core.js';
import {skillFrame, validateSkillArt} from './skill_art_core.js';
import {CardRenderer} from './card_renderer.js';
import {loadPainterlySpellArt} from './painterly_spell_art.js';
export {cardDescription} from './card_renderer.js';

import { fetchJson } from './runtime_data.js';
export async function loadSkillArt(effects, mode, read=fetchJson, {preloadFrames=true}={}) {
    const [manifest,frames,painterly]=await Promise.all([read('data/adventure/skill-art.json'),read('data/adventure/card-frames.json'),loadPainterlySpellArt(mode,read).catch(error=>{console.warn('手绘法术清单暂不可用，保留原特效：',error);return null;})]);
    validateSkillArt(manifest,effects);
    const images=new Map(),pending=new Map(),subjectFrames=new Map();
    for(const [base,entry]of Object.entries(manifest.bases)){
        subjectFrames.set(base,{card:skillFrame(manifest,base),animation:entry.effectAtlas?entry.effectFrames.map((_,i)=>skillFrame(manifest,base,(i+.5)/entry.effectFrames.length)):null});
    }
    function load(id,row){
        if(!pending.has(id))pending.set(id,new Promise((resolve,reject)=>{
            const image=new Image();image.crossOrigin='anonymous';
            const fail=()=>{clearTimeout(timer);image.onload=image.onerror=null;pending.delete(id);reject(new Error('技能图集加载失败：'+id));};
            const timer=setTimeout(fail,12000);
            image.onload=async()=>{clearTimeout(timer);image.onload=image.onerror=null;if(image.decode)await image.decode().catch(()=>{});images.set(id,image);resolve(image);};
            image.onerror=fail;
            image.src=inviteImageUrl(assetUrl(row,mode));
        }));
        return pending.get(id);
    }
    // Frames/subjects are cosmetic. Failed requests remain retryable in load().
    async function optionalImages(requests){
        const results=await Promise.allSettled(requests);
        for(const result of results)if(result.status==='rejected')console.warn('卡牌图片暂不可用：',result.reason);
    }
    const ensureFrames=()=>optionalImages(Object.entries(frames.entries).map(([school,row])=>load('frame:'+school,row)));
    // An invitation leads straight to the camp. ensure() still covers every card.
    if(preloadFrames)await ensureFrames();
    function ensure(base){
        const row=manifest.bases[base];if(!row)return Promise.reject(new Error('缺少技能主体：'+base));
        const id=row.effectAtlas||row.atlas;
        return Promise.all([load(id,manifest.sheets[id]),ensureFrames(),painterly?.ensure(base)]).then(([image])=>image);
    }
    function heroFrameCursor(p, count) {
        const t = Math.max(0, Math.min(1, p));
        // Sync the 9-frame hero spell sheet to charge (0..2), strike (3..5), and impact/fade (6..8).
        let pos;
        if (t < 0.34) pos = (t / 0.34) * 2.5;
        else if (t < 0.72) pos = 2.5 + ((t - 0.34) / 0.38) * 3.1;
        else pos = 5.6 + ((t - 0.72) / 0.28) * (count - 1 - 5.6);
        return Math.max(0, Math.min(count - 1, pos));
    }
    function drawSubject(c,base,x,y,w,h,progress=null){
        const cached=subjectFrames.get(base);
        if(!cached)throw new Error('缺少技能主体：'+base);
        const frames=cached.animation;
        if(progress===null||!frames){
            const frame=cached.card,image=images.get(frame.atlas);
            if(!image)return false;
            const size=Math.min(w,h);c.drawImage(image,...frame.rect,x+(w-size)/2,y+(h-size)/2,size,size);return true;
        }
        const cursor=heroFrameCursor(progress,frames.length);
        const idx=Math.min(frames.length-1,Math.floor(cursor));
        const nextIdx=Math.min(frames.length-1,idx+1);
        const blend=cursor-idx;
        const primaryFrame=frames[idx],image=images.get(primaryFrame.atlas);
        if(!image)return false;
        const size=Math.min(w,h),dx=x+(w-size)/2,dy=y+(h-size)/2;
        // Soft motion afterimage on strike frames (3..6) for fluid high-frame-rate feel.
        if(idx>=3&&idx<=6){
            const prevFrame=frames[idx-1];
            const prevImage=images.get(prevFrame.atlas);
            if(prevImage){
                c.save();c.globalAlpha*=0.22*(1-blend*0.5);
                c.drawImage(prevImage,...prevFrame.rect,dx-size*0.035,dy-size*0.01,size,size);
                c.restore();
            }
        }
        // Smooth crossfade near frame boundaries so 9 frames animate smoothly instead of stepping abruptly.
        const crossfade=idx!==nextIdx&&blend>0.62?(blend-0.62)/0.38:0;
        if(crossfade>0.01){
            const nextFrame=frames[nextIdx],nextImage=images.get(nextFrame.atlas);
            c.save();c.globalAlpha*=1-crossfade*0.65;
            c.drawImage(image,...primaryFrame.rect,dx,dy,size,size);
            c.restore();
            if(nextImage){
                c.save();c.globalAlpha*=crossfade;
                c.drawImage(nextImage,...nextFrame.rect,dx,dy,size,size);
                c.restore();
            }
        }else{
            c.drawImage(image,...primaryFrame.rect,dx,dy,size,size);
        }
        // Additive strike flash pulse during release/impact frames (4..5).
        if(cursor>=3.7&&cursor<=5.6){
            const pulse=Math.sin(((cursor-3.7)/1.9)*Math.PI);
            c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=pulse*0.26;
            c.drawImage(image,...primaryFrame.rect,dx-size*0.02,dy-size*0.02,size*1.04,size*1.04);
            c.restore();
        }
        return true;
    }
    const renderer=new CardRenderer({images,effects,drawSubject});
    const drawCard=renderer.draw.bind(renderer);
    return {manifest,images,ensure,painterly,drawSubject,renderer,drawCard,async preload(cards){await optionalImages([...new Set(Object.values(cards).map(c=>effects.cards[c.key]?.base).filter(Boolean))].map(ensure));}};
}
