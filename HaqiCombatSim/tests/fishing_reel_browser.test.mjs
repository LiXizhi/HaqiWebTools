import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

test('收线时末箭的抖动和放大不会移走或扩大原触摸区域', {skip:!process.env.HAQI_PLAYWRIGHT}, async t=>{
    const {chromium}=createRequire(path.resolve(process.env.HAQI_PLAYWRIGHT,'package.json'))('playwright');
    const browser=await chromium.launch(process.env.HAQI_BROWSER_PATH?{executablePath:process.env.HAQI_BROWSER_PATH}:{channel:'msedge'});
    t.after(()=>browser.close());
    const page=await browser.newPage({viewport:{width:320,height:568},reducedMotion:'no-preference'});
    await page.setContent('<canvas width="320" height="568"></canvas><div class="scene-fishing" data-phase="bite"><button class="fishing-direction" style="left:246px;top:197px"></button></div>');
    await page.addStyleTag({path:fileURLToPath(new URL('../css/adventure_fishing.css',import.meta.url))});
    const button=page.locator('.fishing-direction');
    const original=await button.boundingBox();
    for(const feedback of ['miss','good'])await t.test(feedback,async()=>{
        const samples=await button.evaluate((key,feedback)=>{
            key.parentElement.dataset.phase='reel';
            key.disabled=true;
            key.dataset.feedback=feedback;
            key.classList.add('is-pressed');
            // Seek both shake extremes instead of relying on wall-clock timing.
            return [0,86,173,260,346,480].map(ms=>{
                for(const anim of key.getAnimations()){anim.pause();anim.currentTime=ms;}
                const {x,y,width,height}=key.getBoundingClientRect();
                const hits=[214,220,272,278].map(px=>document.elementFromPoint(px,197)===key);
                return {ms,box:{x,y,width,height},hits};
            });
        },feedback);
        for(const {ms,box,hits} of samples){
            assert.deepEqual(box,original,feedback+' at '+ms+'ms');
            assert.deepEqual(hits,[false,true,true,false]);
        }
    });
});
