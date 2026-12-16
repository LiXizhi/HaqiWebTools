import {createCourierField} from './courier_field.js';
import {wordTreeKey} from '../word_lexicon_core.js';
import {TRAIL_LANGUAGES} from '../star_trail_core.js';
import {courierLine, courierRound, finishCourier, startCourier, visitCourierSite} from '../star_courier_core.js';
import {cancelBrowserSpeech, speakBrowserText} from './browser_speech.js';
import {languageTreeContext, languageTreeStore, watchTreeText} from './language_tree_capture.js';
import {recordWordPractice} from './language_course.js';
import {createCourierView} from './view_star_courier.js';

export function createStarCourier({canvas, getContext, requestPath, toast, sound, rings, makeView=createCourierView}) {
    let game, charm;

    function owner() {
        const {roleEpoch} = getContext();
        const learner = languageTreeContext();
        return {roleEpoch, key:learner?.key, epoch:learner?.epoch};
    }
    function current(identity) {
        const {roleEpoch,key,epoch} = owner();
        return identity.roleEpoch === roleEpoch && identity.key === key && identity.epoch === epoch;
    }
    function active() {
        const ctx = getContext();
        return game && current(game) && ctx.stage === 'world' && game.world === ctx.world && !ctx.dialog && !ctx.panel && !game.paused;
    }
    function stop() {
        if (!game) return;
        game.field.stop();
        game.stopWatching?.();
        game.view.dispose();
        game = null;
        cancelBrowserSpeech();
    }
    function equip(id) {
        charm = id ? {...owner(), id} : null;
        stop();
    }
    function equipped() {
        if (charm && !current(charm)) charm = null;
        return charm?.id;
    }
    function start(config) {
        stop();
        const {world, assets} = getContext();
        if (world.isEarth || world.isDungeon) {
            toast('回到营地或其他岛屿，就能开始星光快递。');
            return;
        }
        const view = makeView(canvas, assets, config, {
            exit:stop,
            hint() {
                if (!active() || game.busy || !game.round.target) return;
                game.assisted = true;
                view.help(game.round.target);
            },
            listen() {
                if (!active() || !game.line) return;
                if (!speakBrowserText(game.line.request,TRAIL_LANGUAGES[config.language].voice)) toast('当前设备暂时不能朗读。');
            },
            again:()=>start({...config, wishes:null}),
            equip:()=>equip(config.trail.id),
            approach:id=>field.approach(id), relocate:place,
        });
        const field = createCourierField({canvas,getContext,requestPath,toast,view,rings,active:()=>active() && !game.busy});
        const receipt = crypto.randomUUID();
        const seed = parseInt(receipt.slice(0,8),16);
        const run = startCourier(config.data,config.trail,seed,config.wishes,config.album);
        game = {...config,...owner(),view,world,receipt,run,field,busy:false,paused:false};
        beginStep();
    }
    function beginStep() {
        const g = game;
        g.round = courierRound(g.run);
        g.attempts = 0;
        g.assisted = false;
        g.busy = false;
        g.field.stop();
        g.stopWatching?.();
        if (g.round.phase === 'won') {
            g.view.victory(g.run);
            return;
        }
        g.line = courierLine(g.data,g.round,g.language);
        place();
    }
    function place() {
        const g = game;
        const sites = g.field.place(g.round.choices,g.run.seed+g.run.step);
        g.stopWatching?.();
        if (!sites.length) {
            g.view.relocate();
            return;
        }
        g.view.paint({run:g.run, round:g.round, sites, line:g.line, translation:courierLine(g.data,g.round,g.native).request});
        g.stopWatching = watchTreeText(g.view.prompt(),{source:'star-courier',label:'星光快递',text:g.line.request,
            zh:courierLine(g.data,g.round,'zh').request,locale:g.language});
    }
    function record(g) {
        if (!g.key) return;
        const same = ()=>current(g);
        void recordWordPractice({
            language:g.language,words:[g.line.word],input:'read',assisted:g.assisted,attempts:g.attempts,
            source:'star-courier',id:'delivery:'+g.receipt+':'+g.run.step,
        },same).catch(()=>{if(same()) toast('这次阅读未能保存，你可以继续送快递。');});
        if (courierRound(g.run).phase !== 'won') return;
        const won = g.run;
        void languageTreeStore.update(wordTreeKey(g.key,g.language),state=>{
            if (same()) finishCourier(state,won,g.receipt);
        }).then(result=>{
            if (same() && !result.persisted) toast('星光尾迹仅保留到关闭页面。');
        });
    }
    function visit(site) {
        const g = game;
        g.attempts++;
        const next = visitCourierSite(g.run,site.id);
        const correct = next.step !== g.run.step;
        g.run = next;
        if (!correct) {
            g.assisted = true;
            const words = g.round.phase === 'pick' ? g.data.items[site.id] : g.data.courier.friends[site.id];
            g.view.feedback(site.id,words[g.language][0]+' · '+words[g.native][0]+'，再找找！',false,next);
            return;
        }
        g.busy = true;
        g.delay = 1.25;
        sound.play('petJoin');
        g.view.feedback(site.id,g.line.reply+'　'+courierLine(g.data,g.round,g.native).reply,true,next);
        record(g);
    }
    function tick(ctx, dt, visible) {
        if (!game) return;
        const g = game;
        if (!current(g) || g.world !== ctx.world || ctx.stage === 'title' || ctx.panel === 'star-trail') {
            stop();
            return;
        }
        g.paused = !visible || ctx.stage !== 'world';
        g.view.show(!g.paused);
        if (g.paused || g.round.phase === 'won') return;
        if (g.busy) {
            g.delay -= dt;
            if (g.delay <= 0) beginStep();
        }
        if (!g.busy && g.round.phase !== 'won' && g.field.needsPlacement(ctx.save.position)) place();
        const near = g.field.tick(ctx,g.busy);
        if (near) visit(near);
    }
    function key(value) {
        if (!active()) return false;
        if (value === 'escape') { stop(); return true; }
        return game.field.key(value);
    }
    return {start, stop, tick, key, equipped, equip, get playing(){return !!game;}};
}
