import {directionWalk} from '../star_pond_core.js';
import {TRAIL_LANGUAGES} from '../star_trail_core.js';
import {languageTreeContext,watchTreeText} from './language_tree_capture.js';
import {speakBrowserText,cancelBrowserSpeech} from './browser_speech.js';
import {createCompanionView} from './view_garden_companion.js';

// A visiting guide for the current island only. It never becomes a saved
// combat pet, changes movement, or transmits player movement as speech.
export function createGardenCompanion({canvas,getContext,toast,makeView=createCompanionView}) {
    let guest;
    function stop() {
        if (!guest) return;
        guest.unwatch?.();
        guest.view.dispose();
        if (guest.speaking) cancelBrowserSpeech();
        guest=null;
    }
    function show(g,direction) {
        const {pond,language,native}=g.options;
        const phrase=locale=>direction ? pond[direction][locale][2] : pond.end[locale];
        g.last=direction;
        g.remaining=3;
        g.line=phrase(language);
        g.unwatch?.();
        const node=g.view.speak(g.line,phrase(native),direction);
        g.unwatch=watchTreeText(node,{source:'garden-companion',label:'岛上指路',text:g.line,zh:phrase('zh'),locale:language});
    }
    function start(options) {
        stop();
        const ctx=getContext();
        if (ctx.stage!=='world' || ctx.world.isDungeon || ctx.world.isEarth) return;
        const g=guest={options,world:ctx.world,role:ctx.roleEpoch,epoch:languageTreeContext()?.epoch,
            from:{...ctx.save.position},remaining:0,hidden:false};
        g.view=makeView(canvas,ctx.assets,options,{
            stop,
            listen() {
                if (guest!==g || g.hidden) return;
                show(g,g.last);
                g.speaking=speakBrowserText(g.line,TRAIL_LANGUAGES[options.language].voice);
                if (!g.speaking) toast('设备暂时无法朗读，可以看气泡里的话。');
            },
        });
        show(g,null);
        tick(ctx,0,true);
    }
    function tick(ctx,dt,visible) {
        if (!guest) return;
        const g=guest;
        if (ctx.world!==g.world || ctx.roleEpoch!==g.role || ctx.stage==='title' ||
            languageTreeContext()?.epoch!==g.epoch) {stop();return;}
        const hide=!visible || ctx.stage!=='world' || !!ctx.panel || !!ctx.dialog;
        if (hide!==g.hidden) {
            g.hidden=hide;
            g.view.visible(!hide);
            if (hide) {g.unwatch?.();g.remaining=0;g.view.quiet();}
            else g.from={...ctx.save.position};
        }
        if (hide) return;
        const p=ctx.save.position;
        const pos=ctx.renderer.worldToScreen(p);
        g.view.place(pos,canvas.clientWidth,canvas.clientHeight);
        if (g.remaining>0) {
            g.remaining-=dt;
            if (g.remaining<=0) g.view.quiet();
        }
        const dir=directionWalk(g.from,p);
        if (!dir) return;
        g.from={...p};
        if (dir==='reset') {g.last=null;return;}
        if ((!g.last || g.remaining<=1) && dir!==g.last) show(g,dir);
    }
    return {start,tick,stop};
}
